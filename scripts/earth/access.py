# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy", "rasterio", "shapely", "fiona"]
# ///
"""FAO and IIASA GAEZ v5. Match suitability, exclusions and cover at 30″.
Assign land to present-day countries and compute spherical area before reducing
to the display grid. No inference of unused land, water or economic potential.
"""

from contextlib import ExitStack
from hashlib import file_digest
from gzip import compress
import json
import math
from pathlib import Path

import numpy as np
from numpy.typing import NDArray
import rasterio
from rasterio.windows import Window

from exposure_weights import IDS, NATURAL_EARTH, areas, region
from source import CACHE, PUBLIC, fetch, publish
from suitability import GROUPS, BUCKET

OUT = "land/screen/"
EXCL = "https://storage.googleapis.com/fao-gismgr-gaez-v5-data/DATA/GAEZ-V5/MAP/GAEZ-V5.EXCL.tif"
SET = "RES05-SIX30AS"
PREFIX = BUCKET + SET + "/GAEZ-V5." + SET + ".HP0120.AGERA5.HIST."
W = 43200
H = 21600
STRIP = 240
GRID = W // 10
LIMIT = 3  # 'good', 'high' or 'very high' in the official SCX legend
# The two files are byte-identical in the source bucket. The ~10 km product
# differs, so no low-input maize results enter the 30″ comparison.
AMBIGUOUS = ("MZELRLM", "MZELILM")
TAGS = ("all", "outside", "crop", "grass")
type Metric = NDArray[np.float64]
type Index = NDArray[np.int32]
type Labels = NDArray[np.uint8]


def sources() -> dict[str, Path]:
    checks: dict[str, str] = json.loads(
        Path(__file__).with_name("access-manifest.json").read_text()
    )
    layers = {"Exclusions.tif": EXCL, "gh10.zip": NATURAL_EARTH}
    for code in ("LC02", "LC03", "LC05"):
        layers[code + ".tif"] = BUCKET + "LR-LCC/GAEZ-V5.LR-LCC." + code + ".tif"
    for crop in GROUPS:
        for mode in ("HRLM", "HILM", "LRLM", "LILM"):
            layers["fine" + crop + mode + ".tif"] = PREFIX + crop + "." + mode + ".tif"
    assert set(layers) == set(checks)
    result: dict[str, Path] = {}
    for name, url in layers.items():
        path = fetch(name=name, url=url)
        with path.open(mode="rb") as stream:
            assert file_digest(stream, "sha256").hexdigest() == checks[name], name
        result[name] = path
    assert checks["fineMZELRLM.tif"] == checks["fineMZELILM.tif"]
    assert len(set(checks.values())) == len(checks) - 1
    return result


def map_counts(*, pixels: Index, weight: Metric, length: int) -> Metric:
    return np.bincount(pixels, weights=weight, minlength=length)


def emit(*, key: str, stats: Metric) -> None:
    # Each country and class stores total matched mask area, four disjoint flags
    # and three land-cover fractions outside the flagged area, all in ha.
    country = stats.reshape(len(IDS), 11, 8)
    world = country.sum(axis=0)
    assert np.max(country[:, :, 1:].sum(axis=2) - country[:, :, 0]) < 0.1
    local = {
        iso: row.round(3).tolist()
        for i, (iso, row) in enumerate(zip(IDS, country, strict=True))
        if i and row[:, 0].sum() >= 1
    }
    local["world"] = world.round(3).tolist()
    local["outside"] = country[0].round(3).tolist()
    publish(path=OUT + key + ".json", data=local)
    print(
        key,
        len(local) - 2,
        "areas (Mha)",
        np.round(world[1:4].sum(axis=0) / 1e6, 3),
        flush=True,
    )


def main() -> None:
    paths = sources()
    tiles = areas()
    keys = [
        file[4:-4]
        for file in paths
        if file.startswith("fine") and file[4:-4] not in AMBIGUOUS
    ]
    assert len(keys) == 22
    target = PUBLIC / OUT
    target.mkdir(parents=True, exist_ok=True)
    stats = {key: np.zeros((11 * len(IDS), 8), dtype=np.float64) for key in keys}
    directory = CACHE / "screen-fine"
    directory.mkdir(exist_ok=True)
    angle = math.pi / H
    ha = (
        100
        * 6371.0072**2
        * angle
        * (np.cos(np.arange(H) * angle) - np.cos((np.arange(H) + 1) * angle))
    )
    excess = 0
    with ExitStack() as stack:

        def opened(*, name: str) -> rasterio.DatasetReader:
            layer = stack.enter_context(rasterio.open(fp=paths[name]))
            assert layer.shape == (H, W) and layer.bounds == (-180, -90, 180, 90)
            assert layer.crs.to_epsg() == 4326
            return layer

        base = [
            opened(name=name)
            for name in ("Exclusions.tif", "LC02.tif", "LC03.tif", "LC05.tif")
        ]
        files = {key: opened(name="fine" + key + ".tif") for key in keys}
        written = {
            key: stack.enter_context((directory / key).open(mode="wb")) for key in keys
        }
        for start in range(0, H, STRIP):
            window = Window(col_off=0, row_off=start, width=W, height=STRIP)
            top = 90 - start // 120
            countries = region(tiles=tiles, rate=120, top=top, bottom=top - 2)
            mask = base[0].read(indexes=1, window=window)
            assert mask.min() >= 0 and mask.max() <= 6
            fine_index = np.flatnonzero(mask)
            group = mask.ravel()[fine_index].astype(np.int32)
            open_land = group == 1
            keep = np.flatnonzero(open_land)
            unit = countries.ravel()[fine_index].astype(np.int32) * 11
            y = fine_index // W
            weights = ha[y + start]
            pixel = ((y // 10) * GRID + (fine_index % W) // 10).astype(np.int32)
            row_area = 10 * ha[start : start + STRIP].reshape(-1, 10).sum(axis=1)
            surface = np.repeat(row_area, GRID)
            n = len(surface)
            lc = np.empty((3, len(keep)), dtype=np.float64)
            for i, layer in enumerate(base[1:]):
                samples = layer.read(indexes=1, window=window)
                assert samples.min() >= 0 and samples.max() <= 100.001
                lc[i] = samples.ravel()[fine_index[keep]]
            total = lc.sum(axis=0)
            assert np.max(total, initial=0) < 100.1
            excess += int(np.sum(total > 100.01))
            # Correct tiny rounding excesses proportionally at the source pixel.
            lc *= weights[keep] / np.maximum(100, total)
            for key, source in files.items():
                classes = source.read(indexes=1, window=window)
                assert classes.min() >= 0 and classes.max() <= 10
                selected = classes.ravel()[fine_index]
                # Keep 0 (ungraded), 9 (no cropland) and 10 (water) apart.
                zone = unit + selected
                by_flag = np.bincount(
                    zone * 7 + group, weights=weights, minlength=7 * len(IDS) * 11
                ).reshape(-1, 7)
                sums = stats[key]
                sums[:, 0] += by_flag.sum(axis=1)
                sums[:, 1] += by_flag[:, 2] + by_flag[:, 3]
                sums[:, 2:5] += by_flag[:, 4:7]
                outside = zone[keep]
                for i in range(3):
                    sums[:, 5 + i] += np.bincount(
                        outside, weights=lc[i], minlength=11 * len(IDS)
                    )
                good = (selected > 0) & (selected <= LIMIT)
                live = (
                    np.bincount(
                        pixel, weights=(selected > 0) & (selected <= 8), minlength=n
                    )
                    > 0
                )
                suitable = map_counts(
                    pixels=pixel[good], weight=weights[good], length=n
                )
                chosen = np.flatnonzero(good[keep])
                pos = pixel[keep[chosen]]
                cleared = map_counts(pixels=pos, weight=weights[keep[chosen]], length=n)
                crop = map_counts(pixels=pos, weight=lc[0, chosen], length=n)
                grass = map_counts(
                    pixels=pos, weight=lc[1, chosen] + lc[2, chosen], length=n
                )
                assert (crop + grass <= cleared + 1e-5).all() and (
                    cleared <= suitable + 1e-5
                ).all()
                assert np.all(suitable <= surface + 0.0001)
                result = np.zeros((4, n), dtype="<u2")
                for i, weight in enumerate([suitable, cleared, crop, grass]):
                    q = np.rint(1000 * weight / surface)
                    result[i] = np.where((q == 0) & (weight > 0), 1001, q)
                result[:, ~live] = 65535
                written[key].write(result.tobytes())
            print("latitude", top - 2, flush=True)
    print("Adjusted pixels", excess, flush=True)
    common = stats[keys[0]].reshape(len(IDS), 11, 8).sum(axis=1)
    for key in keys:
        stats_here = stats[key].reshape(len(IDS), 11, 8).sum(axis=1)
        np.testing.assert_allclose(stats_here, common, rtol=1e-8, atol=0.01)
        emit(key=key, stats=stats[key])
        maps = np.fromfile(file=directory / key, dtype="<u2").reshape(
            -1, 4, STRIP // 10, GRID
        )
        for i, tag in enumerate(TAGS):
            data = maps[:, i].tobytes()
            (target / (key + "-" + tag + ".bin")).write_bytes(
                data=compress(data=data, compresslevel=5, mtime=0)
            )


if __name__ == "__main__":
    main()
