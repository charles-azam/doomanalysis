# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy", "h5py", "rasterio", "scipy", "pycountry"]
# ///
"""Gentry et al. (2017), KNB doi:10.5063/F1CF9N69.
Aggregate their final rasters and independently reconstruct intermediate masks.
Run 'uv run scripts/resources/sea_access.py' first for the PortWatch points.
"""

import csv
import gzip
import json
from pathlib import Path

import numpy as np
import pycountry
import rasterio
from scipy.spatial import cKDTree
from sea_access import packed, salmon_sites
from sources import DEST, PUBLIC, countries, source, write

KNB = "https://knb.ecoinformatics.org/knb/d1/mn/v2/object/"
FILES = {
    "bivalve": ("karakoenig.66.1", "fc808e846014898b3882ddf0a04415aa1a3cef3774559da46890b7732f44cc60"),
    "fish": ("karakoenig.67.1", "63d8ec7a8735913190d62c04b2d65ce36ff2f7fdab6d5a1cec3bedac13ebc107"),
    "depth": ("kengmiller.27.1", "6b1c0176a4c97a46e26c04d9874b5f8a924fd78e769399a4066eb3d7fe88a995"),
    "o2": ("kengmiller.29.1", "b348308601b7a81b6164f70ee60442346bf4d9251998e7564923ba61eed8197f"),
    "chl": ("kengmiller.26.1", "3f1f14c76e1893a45671d5ef9d0ca82a77edea043bd27cd2b69d21835a4c61a5"),
    "chlmonth": ("kengmiller.25.1", "d021a80f9412ca2aec4ee803daa91a1df157e5dd9037fc742291551b47c9de38"),
}
MISSING = 65535
SHAPE = (2160, 4320)


def raster(*, name: str) -> Path:
    id, digest = FILES[name]
    return source(name="gentry-" + name + ".tif", url=KNB + id, digest=digest)


def coastal_areas() -> dict[str, dict]:
    # The archived table uses historical Ocean Health Index zones. Keep exact
    # national matches only. Do not assign dependent or joint regions to a state.
    path = source(
        name="gentry-suitable-country.csv",
        url=KNB + "karakoenig.94.1",
        digest="53a56c4cc6007f95956c931561a4867e283c9048275cf169782421b464398795",
    )
    aliases = {
        "Micronesia": "FSM",
        "Cape Verde": "CPV",
        "Russia": "RUS",
        "Turkey": "TUR",
        "Ivory Coast": "CIV",
        "Democratic Republic of the Congo": "COD",
        "East Timor": "TLS",
    }
    atlas = countries()
    matched = {}
    with path.open(newline="") as file:
        rows = list(csv.DictReader(file))
    assert len(rows) == 186
    for row in rows:
        label = row["LABEL"]
        if label in aliases:
            code = aliases[label]
        else:
            try:
                code = pycountry.countries.lookup(label).alpha_3
            except LookupError:
                continue
        if code not in atlas:
            continue
        assert code not in matched
        zone, fish, bivalves = [float(row[k]) for k in ["totalEEZarea", "sumareafish", "sumareabivalve"]]
        assert 0 < zone and 0 <= min(fish, bivalves) <= max(fish, bivalves) <= zone
        matched[code] = {
            "key": row["ID"],
            "label": label,
            "zone": zone,
            "finfish": fish,
            "bivalves": bivalves,
        }
    assert len(matched) == 152
    return matched


class Constraint:
    """Nearest-neighbour to source centres, mirroring Gentry's overlay."""

    def __init__(self, *, name: str):
        with rasterio.open(raster(name=name)) as grid:
            assert grid.crs.to_epsg() == 4326
            # 30″ samples sit on integer multiples of 30″. The half-step shifts
            # in the source transforms matter along the original land mask.
            x = np.arange(43200) / 120 - 180 + 2 / 3e9
            y = 90 - (np.arange(21600) + 1) / 120 - 1 / 3e9
            c = np.floor((x - grid.transform.c) / grid.transform.a).astype(int)
            r = np.floor((y - grid.transform.f) / grid.transform.e).astype(int)
            self.col = np.where((c >= 0) & (c < grid.width), c, grid.width)
            self.row = np.where((r >= 0) & (r < grid.height), r, grid.height)
            self.kept = np.pad(grid.read(1) > 0, ((0, 1), (0, 1)))

    def apply(self, *, start: int, stop: int) -> np.ndarray:
        return self.kept[self.row[start:stop, None], self.col[None, :]]


def count(mask: np.ndarray) -> np.ndarray:
    return mask.reshape(-1, 10, 4320, 10).sum(axis=(1, 3), dtype=np.uint16)


def retained(
    *,
    name: str,
    shelf: np.ndarray,
    early: np.ndarray,
    grid: rasterio.DatasetReader,
    window: tuple,
    sites: list[dict] | None = None,
) -> np.ndarray:
    # Only cells passing through the study's final constraints survive. Do not
    # estimate tonnage or ascribe individual exclusions to stages we cannot test.
    raw = grid.read(1, window=window)
    keep = raw > 0
    assert raw[keep].min(initial=10) >= (1 if name == "bivalves" else 2) and raw.max() < 6
    lost = keep & ~early
    if lost.any():
        raise ValueError((name, window[0], int(lost.sum()), int((keep & ~shelf).sum())))
    if sites:
        # Exact native pixel containing the registered coordinate. A farm can
        # span more than one pixel, irrespective of how a point is classified.
        first, last = window[0]
        for site in sites:
            lon, lat = site["point"]
            if not first <= int((90 - 1 / 240 - lat) * 120) < last:
                continue
            r, c = grid.index(lon, lat)
            assert first <= r < last and "sample" not in site
            at = (r - first, c)
            site["sample"] = (
                "kept" if keep[at] else "other" if early[at] else "oxygen" if shelf[at] else "depth"
            )
    # Drop barren deep-water blocks, but preserve zero passing within the shelf.
    return count(early) * 101 + count(keep)


def block_counts(*, sites: list[dict]) -> dict[str, np.ndarray]:
    oxygen, annual, month = [Constraint(name=k) for k in ["o2", "chl", "chlmonth"]]
    result = {k: np.zeros(SHAPE, dtype=np.uint16) for k in ["depth", "bivalves", "finfish"]}
    with (
        rasterio.open(raster(name="depth")) as depth,
        rasterio.open(raster(name="bivalve")) as bivalves,
        rasterio.open(raster(name="fish")) as fish,
    ):
        for g in [fish, bivalves, depth]:
            assert (
                g.shape == (21600, 43200) and g.crs.to_epsg() == 4326 and np.isclose(g.transform.a, 1 / 120)
            )
            assert np.isclose(g.transform.f, 90 - 1 / 240)
        assert np.isclose(depth.transform.c, 1 / 240)
        assert fish.transform == bivalves.transform and np.isclose(fish.transform.c, -180 - 1 / 240)
        for start in range(0, 21600, 100):
            stop = start + 100
            here = slice(start // 10, stop // 10)
            window = ((start, stop), (0, 43200))
            # The depth file starts one source pixel east of 0°, whereas
            # production starts on 180°W. Alignment is checked at every cell.
            shelf = np.roll(depth.read(1, window=window) > 0, 21601, axis=1)
            result["depth"][here] = count(shelf)
            if not shelf.any():
                continue
            oxygenated = shelf & oxygen.apply(start=start, stop=stop)
            food = shelf & annual.apply(start=start, stop=stop) & month.apply(start=start, stop=stop)
            result["finfish"][here] = retained(
                name="finfish", shelf=shelf, early=oxygenated, grid=fish, window=window, sites=sites
            )
            result["bivalves"][here] = retained(
                name="bivalves", shelf=shelf, early=food, grid=bivalves, window=window
            )
    assert all("sample" in site for site in sites)
    return result


def cartesian(coords: np.ndarray) -> np.ndarray:
    lon, lat = np.radians(coords.T)
    return np.stack((np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)), axis=1)


def km(chord: np.ndarray) -> np.ndarray:
    return 12742 * np.arcsin(chord / 2)


def coordinates(*, mask: np.ndarray) -> np.ndarray:
    r, c = np.nonzero(mask)
    return np.stack(((c + 0.5) / 12 - 180, 90 - (r + 0.5) / 12), axis=1)


def ports(*, layers: dict[str, np.ndarray], areas: dict[str, dict]) -> None:
    points = json.loads((PUBLIC / "sea-ports.json").read_text())
    assert len(points) == 2071
    xyz = cartesian(np.array([p["point"] for p in points]))
    shelf = layers["depth"] > 0
    distances, _ = cKDTree(xyz).query(cartesian(coordinates(mask=shelf)))
    distance = np.full(SHAPE, MISSING, dtype=np.uint16)
    distance[shelf] = np.rint(km(distances))
    packed(name="sea-distance", values=distance)
    # A reproducible example of a nearby block, never an EEZ assignment.
    # Among ports in each reporting country, find the closest retained sample
    # block centre. Do not send the map to a distant coast if there is no match.
    thermal = np.frombuffer(gzip.decompress((PUBLIC / "sea-warm.bin").read_bytes()), dtype="<u2").reshape(
        720, 1440
    )
    # Prefer samples where independent temperature context is available.
    temperature = np.repeat(np.repeat(thermal != MISSING, 3, axis=0), 3, axis=1)
    for layer, raw in layers.items():
        for mask in [temperature, True]:
            centers = coordinates(mask=((raw % 101) > 0) & mask)
            distances, nearest = cKDTree(cartesian(centers)).query(xyz)
            reach = km(distances)
            for i in np.argsort(reach):
                id = points[i]["country"]
                if reach[i] > 60:
                    break
                if id in areas and (layer == "depth" or areas[id][layer] > 0):
                    areas[id].setdefault("pins", {}).setdefault(layer, centers[nearest[i]].round(6).tolist())
        print(
            layer,
            len(centers),
            np.sum(raw // 101),
            np.sum(raw % 101),
            sum(layer in a.get("pins", {}) for a in areas.values()),
        )


if __name__ == "__main__":
    areas = coastal_areas()
    sites = salmon_sites()
    with rasterio.Env(GDAL_CACHEMAX=64 * 1024 * 1024):
        layers = block_counts(sites=sites)
    write(path=PUBLIC / "salmon-sites.json", data=sites)
    ports(layers=layers, areas=areas)
    for k, v in layers.items():
        packed(name="sea-" + k, values=np.where(layers["depth"] > 0, v, MISSING))
    write(path=DEST / "aquaculture.json", data=areas)
