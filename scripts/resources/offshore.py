# /// script
# requires-python = ">=3.13"
# dependencies = ["pycountry>=24.6","openpyxl>=3.1","numpy>=2.0","rasterio>=1.4","pyshp>=3"]
# ///
"""World Bank offshore screening. Keep official GW totals apart from the display raster."""

import gzip
from collections import defaultdict
from pathlib import Path
from unicodedata import normalize as unicode_normalize
from zipfile import ZipFile

import numpy as np
import openpyxl
import pycountry
import shapefile
from rasterio.features import rasterize
from rasterio.transform import from_origin
from sources import DEST, PUBLIC, countries, source, write

ROOT = "https://datacatalogfiles.worldbank.org/ddh-published/0037787/3/"
FILES = {
    "wind-eap.zip": [
        "DR0045685/eap_techpotential_offshorewind_shp_.zip",
        "8c9aaf04110580ec452b40a6704b6c2f8845071c6a10968bfb6e17e923d1d72a",
    ],
    "wind-europe.zip": [
        "DR0045683/eca_techpotential_offshorewind_shp.zip",
        "57f836fed359c6329bc012f359795a19aa914ca89dfb3d14ffb90d6bd21a75e7",
    ],
    "wind-lac.zip": [
        "DR0045695/lac_techpotential_offshorewind_shp.zip",
        "305c8916ac8e2e76d942a78f29821a04b75bf4d7d376b97763821196eb48200d",
    ],
    "wind-mena.zip": [
        "DR0045689/mena_techpotential_offshorewind_shp.zip",
        "c9928fab047b7b8f97915c17a41b84407fa0a161364c9ba34586f25717cc7a3d",
    ],
    "wind-na.zip": [
        "DR0045693/na_techpotential_offshorewind_shp_revised.zip",
        "c334d2663eb389f7d311d43d67533c0489fc437788583f13d075d7f5db5160db",
    ],
    "wind-sa.zip": [
        "DR0045687/sa_techpotential_offshorewind_shp.zip",
        "9d6c6f40b02b0417000963da1e45f1b9de33e14d2622029630e2667aad75f090",
    ],
    "wind-ssa.zip": [
        "DR0045691/ssa_techpotential_offshorewind_shp.zip",
        "bfeb142e4077955da590e74711a9adf1cf6a07f06369b47af88c1bcbf675a8ba",
    ],
    "wind.xlsx": [
        "DR0045697/technicalpotential_countrylevel_wbg_esmap.xlsx",
        "e37191e00a6531ee6ff3ba777723ccd10ed0e7dcadb74f5f68e4e7192c9043a9",
    ],
    "wind-metadata.xlsx": [
        "DR0045698/metadata.xlsx",
        "9c4ae201dca107593da599339e3cd3c1799d2c72b72ae1eab3e13094c0aea7b4",
    ],
}
NAMES = {
    "Faeroe": "FRO",
    "Russia": "RUS",
    "Turkey": "TUR",
    "Curacao": "CUW",
    "Saint-Barthelemy": "BLM",
    "Collectivity of Saint Martin": "MAF",
    "Sint-Maarten": "SXM",
    "United States Virgin Islands": "VIR",
    "Cape Verde": "CPV",
    "Reunion": "REU",
    "South Korea": "KOR",
    "North Korea": "PRK",
}
SPECIAL = {
    "Macquarie Island",
    "Wake Island",
    "Jan Mayen",
    "Azores",
    "Madeira",
    "Canary Islands",
    "Svalbard",
    "Bonaire",
    "Easter Island",
    "Islas San Félix and San Ambrosio",
    "Quitasueño Bank",
    "Serrana Bank",
    "Galapagos",
    "Saba",
    "Sint-Eustatius",
    "Hawaii",
    "Alaska (US)",
}
SENTINEL = 65535
WIDTH = 4320
type Zone = dict[str, str | int | float | list[float]]
type Entry = tuple[str, str]


def original(*, name: str) -> Path:
    url, digest = FILES[name]
    return source(name=name, url=ROOT + url, digest=digest)


def clean(*, label: str) -> str:
    if label.startswith("Cura"):
        return "Curaçao Exclusive Economic Zone"
    if label.startswith("Saint-Barth"):
        return "Saint-Barthélemy Exclusive Economic Zone"
    return label.replace("Ã±", "ñ").replace("Ã©", "é").replace("Svalvard", "Svalbard").strip()


def slug(*, label: str) -> str:
    return unicode_normalize("NFD", clean(label=label)).encode("ascii", "ignore").decode().lower()


def parse(*, file: Path) -> tuple[list[Zone], dict[Entry, int]]:
    atlas = countries()
    w = openpyxl.load_workbook(filename=file, data_only=True, read_only=True)
    by_zone: dict[Entry, int] = {}
    zones: list[Zone] = []
    ids: set[str] = set()
    for ws in w:
        for index, cells in enumerate(ws.iter_rows(min_row=2, values_only=True), 2):
            name, territory, _, fixed, floating = cells[:5]
            if not name:
                continue
            zone_name = clean(label=name)
            key = (ws.title, slug(label=zone_name))
            assert key not in by_zone
            by_zone[key] = len(zones)
            row: Zone = {"name": zone_name, "sheet": ws.title, "row": index}
            for field, value in [("fixed", fixed), ("floating", floating)]:
                if value == "#N/A":
                    continue
                assert isinstance(value, (int, float)) and value >= 0
                row[field] = round(value, 9)
            # Do not silently roll a territorial zone or shared claim into a sovereign state.
            if not name.startswith(("Overlapping", "Joint regime", "Protected Zone")):
                place = territory.replace("Ã±", "ñ").replace("Ã©", "é")
                if place not in SPECIAL:
                    iso = NAMES.get(place) or pycountry.countries.lookup(place).alpha_3
                    if iso in atlas:
                        assert iso not in ids, (iso, key)
                        row["id"] = iso
                        ids.add(iso)
            zones.append(row)
    w.close()
    assert len(zones) == 179
    print(len(zones), "zones,", len(ids), "direct territory matches")
    return zones, by_zone


def compile_data() -> None:
    sourcebook = original(name="wind.xlsx")
    zones, by_zone = parse(file=sourcebook)
    methods = openpyxl.load_workbook(
        filename=original(name="wind-metadata.xlsx"), read_only=True, data_only=True
    )["Methodology"]
    text = " ".join(str(v) for row in methods.values for v in row if v is not None)
    assert "200 km" in text and "3 MW" in text and "4 MW" in text and "1,000 m" in text
    total: dict[tuple[int, str], float] = defaultdict(float)
    shapes: list[tuple[object, int]] = []
    for name in FILES:
        if not name.endswith(".zip"):
            continue
        path = original(name=name)
        with ZipFile(file=path) as archive:
            members = sorted(fn for fn in archive.namelist() if fn.endswith(".shp"))
        for member in members:
            region = member.split("_")[0]
            category = "fixed" if "Fixed" in member else "floating"
            reader = shapefile.Reader(str(path) + "/" + member)
            for entry in reader.iterShapeRecords():
                r = {k.lower(): v for k, v in entry.record.as_dict().items()}
                geopair = (region, slug(label=r["geoname"]))
                zone = by_zone[geopair]
                speed = int(r["wscategory"])
                assert speed in (7, 8)
                assert r["wdepthcat"] == (-50 if category == "fixed" else -1000)
                total[(zone, category)] += float(r["installcap"])
                # Upper bits carry the two depth and two wind speed classes.
                key = (1 + (2 if category == "floating" else 0) + speed - 7) * 256 + zone
                geom = entry.shape
                if geom.bbox[2] - geom.bbox[0] > 270:
                    # Rings crossing ±180° must be unwrapped before GDAL rasterizes them.
                    points = geom.points
                    for shift in [0, -360]:
                        geom.points = [(lon + (360 if lon < 0 else 0) + shift, lat) for lon, lat in points]
                        shapes.append((geom.__geo_interface__, key))
                else:
                    shapes.append((geom.__geo_interface__, key))
    # Compare every matching published capacity with the original high-resolution
    # polygons. Do not infer GW by counting the centres in the compressed map.
    differences = []
    for i, zone in enumerate(zones):
        for kind in ("fixed", "floating"):
            listed = float(zone.get(kind, 0))
            value = total[(i, kind)]
            if abs(listed - value) > 0.01:
                differences.append((zone["name"], kind, listed, value))
    print("workbook vs source GIS exceptions (>10 MW)", differences)
    assert {(row[0], row[1]) for row in differences} == {
        ("United States Exclusive Economic Zone", "floating"),
        ("Kuwaiti Exclusive Economic Zone", "floating"),
    }
    for i, zone in enumerate(zones):
        if any(v[0] == zone["name"] for v in differences):
            zone["floatingGIS"] = round(total[(i, "floating")], 6)
    transform = from_origin(-180, 90, 360 / WIDTH, 360 / WIDTH)

    def burn(*, reverse: bool):
        return rasterize(
            shapes=reversed(shapes) if reverse else shapes,
            out_shape=(WIDTH // 2, WIDTH),
            fill=SENTINEL,
            dtype="uint16",
            transform=transform,
        )

    result = burn(reverse=False)
    conflict = result != burn(reverse=True)
    result[conflict] = SENTINEL
    used = result[result != SENTINEL]
    print(
        len(shapes),
        "geometries",
        int(conflict.sum()),
        "overlapping centres excluded",
        used.size,
        "display cells",
        len(set(used % 256)),
        "zones sampled",
    )
    assert set(used // 256) == {1, 2, 3, 4}
    # Pick a real sampled cell nearest each zone's area-weighted spherical centre.
    # This avoids sending maritime readers to an inland capital or putting a
    # centroid in an excluded area. It is a display anchor, never a site ranking.
    rows, cols = np.nonzero(result != SENTINEL)
    lat = np.radians(90 - (rows + 0.5) * 360 / WIDTH)
    lon = np.radians((cols + 0.5) * 360 / WIDTH - 180)
    xyz = np.column_stack((np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)))
    # Prefer a pin surrounded by the same zone, away from tiny coastal slivers.
    # A one-cell zone is still selectable when no neighbours exist.
    room = np.zeros(len(rows), dtype=int)
    for radius in (1, 2):
        inside = np.ones(len(rows), dtype=bool)
        for dy in range(-radius, radius + 1):
            for dx in range(-radius, radius + 1):
                if max(abs(dx), abs(dy)) != radius:
                    continue
                near = result[rows + dy, (cols + dx) % WIDTH]
                inside &= (near != SENTINEL) & (near % 256 == used % 256)
        room[inside & (room == radius - 1)] = radius
    for i, rec in enumerate(zones):
        ids = np.flatnonzero(used % 256 == i)
        if not len(ids):
            continue
        coords = xyz[ids]
        middle = np.average(coords, axis=0, weights=np.cos(lat[ids]))
        inner = ids[room[ids] == room[ids].max()]
        j = inner[np.argmax(xyz[inner] @ middle)]
        x, y = round(float(np.degrees(lon[j])), 6), round(float(np.degrees(lat[j])), 6)
        assert result[int((90 - y) * WIDTH / 360), int((x + 180) * WIDTH / 360)] % 256 == i
        rec["pin"] = [x, y]
    dest = PUBLIC / "offshore.bin"
    dest.write_bytes(gzip.compress(data=result.astype("<u2").tobytes(), mtime=0))
    write(path=DEST / "offshore.json", data=zones)


if __name__ == "__main__":
    compile_data()
