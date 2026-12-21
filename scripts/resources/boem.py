# /// script
# requires-python = ">=3.13"
# dependencies = ["pymupdf==2.3","shapely==2.2.0","pyproj==3.8.0"]
# ///
"""BOEM 2026 National Assessment, exact price pairs and planning areas.

Use the 22 rows with both technical and economic tables. Do not mix in
geologic play polygons, which can overlap and have no corresponding prices.
"""

import json
import re
from collections.abc import Sequence

import pymupdf
import shapely
from pyproj import Geod
from shapely.geometry import shape
from sources import DEST, source, write

REPORT = "https://www.boem.gov/sites/default/files/documents/oil-gas-energy/resource-evaluation/resource-assessment/2026-National-Assessment-Report.pdf?VersionId=3Wz6ZddfsQvdVxJ3Is5ZqfD2pOYC29Dm"
GEOGRAPHY = "https://services7.arcgis.com/G5Ma95RzqJRPKsWL/arcgis/rest/services/OCS_Planning_Area_Polygons/FeatureServer/5/query?where=1%3D1&outFields=PLANNING_AREA%2CREGION&outSR=4326&returnGeometry=true&f=geojson"
SECTIONS = {
    "Alaska": (
        60,
        {
            "AK": "Alaska OCS",
            "BFT": "Beaufort Sea",
            "CHU": "Chukchi Sea",
            "COK": "Cook Inlet",
            "GOA": "Gulf of Alaska",
            "HOP": "Hope Basin",
            "NAV": "Navarin Basin",
            "NAL": "North Aleutian Basin",
            "NOR": "Norton Basin",
            "GEO": "St. George Basin",
            "SHU": "Shumagin",
            "KOD": "Kodiak",
        },
    ),
    "Atlantic": (
        67,
        {"AT": "Atlantic OCS", "NOA": "North Atlantic", "MDA": "Mid-Atlantic", "SOA": "South Atlantic"},
    ),
    "Gulf": (
        76,
        {
            "GU": "Gulf of America OCS",
            "WG": "Western Gulf of America",
            "CG": "Central Gulf of America",
            "EG": "Eastern Gulf of America",
            "FLS": "Straits of Florida",
        },
    ),
    "Pacific": (
        93,
        {
            "PA": "Pacific OCS",
            "WAO": "Washington/Oregon",
            "NOC": "Northern California",
            "CEC": "Central California",
            "SOC": "Southern California",
        },
    ),
}
PRICES = [30, 40, 60, 100, 160]
LOWER = [1.60, 2.14, 3.20, 5.34, 8.54]
ALASKA = [5.34, 7.12, 10.68, 17.79, 28.47]


def read(*, name: str, content: str, columns: int) -> list[float]:
    cells = re.findall(re.escape(name) + r"\*?((?: \d+\.\d{2}){" + str(columns) + "})", content)
    assert len(cells) == 1, (name, cells, columns)
    return list(map(float, cells[0].split()))


def text(*, doc: pymupdf.Document, p: int) -> str:
    return " ".join(doc[p - 1].get_text().split())


def prices(*, page: str, gas: Sequence[float]) -> None:
    oil_prices = re.findall(r"\$(\d+)/Bbl", page)
    gas_prices = re.findall(r"\$([0-9.]+)/Mcf", page)
    assert list(map(int, oil_prices)) == PRICES, oil_prices
    assert list(map(float, gas_prices)) == gas, gas_prices


def records() -> dict:
    report = source(
        name="boem-report.pdf",
        url=REPORT,
        digest="9daed114c812143b0c79bce7dfb46ebcbebb892ac6738888cd7a44b0625e03b0",
    )
    doc = pymupdf.open(report)
    technical = text(doc=doc, p=42)
    economic = text(doc=doc, p=43)
    book = {}
    for region, (p, names) in SECTIONS.items():
        page = text(doc=doc, p=p)
        full = page[page.index("Risked Undiscovered Technically Recoverable") :]
        first, second = full.split("$30/Bbl")
        pairs = ALASKA if region == "Alaska" else LOWER
        prices(page="$30/Bbl" + second, gas=pairs)
        parts = []
        for i, (code, name) in enumerate(names.items()):
            tech = read(name=name, content=first, columns=9)
            econ = read(name=name, content=second, columns=10)
            if i == 0:
                assert tech == read(name=name, content=technical, columns=9)
                assert econ == read(name=name, content=economic, columns=10)
            row = {"name": name, "region": region, "group": i == 0, "page": p}
            for offset, commodity in enumerate(("oil", "gas")):
                low, mean, high = tech[3 * offset : 3 * (offset + 1)]
                volumes = econ[offset::2]
                assert (
                    0 <= low <= mean <= high
                    and volumes == sorted(volumes)
                    and 0 <= volumes[0] <= volumes[-1] <= mean
                )
                row[commodity] = {"low": low, "technical": mean, "high": high, "economic": volumes}
            parts.append(row)
            book[code] = row
        for commodity in ("oil", "gas"):
            for column in range(6):

                def n(r: dict, commodity: str = commodity, column: int = column) -> float:
                    return r[commodity]["technical"] if column == 5 else r[commodity]["economic"][column]

                # Area and region values rounded separately to 0.01.
                assert abs(n(parts[0]) - sum(map(n, parts[1:]))) < 0.005 * len(parts)
    assert len(book) == 26
    return book


def polygons(*, book: dict) -> dict:
    file = source(
        name="boem-planning-full.geojson",
        url=GEOGRAPHY,
        digest="9ae063932aebba939db601bb5da21d5f6a4ba35d4e6ba04b52b3f171a32a39a7",
    )
    areas = json.loads(file.read_text())["features"]
    geod = Geod(ellps="WGS84")
    assert len(areas) == 27
    shapes = {}
    for f in areas:
        code = f["properties"]["PLANNING_AREA"]
        if code not in book:
            assert code in ("ALA", "ALB", "BOW", "MAT", "HAR")
            continue
        assert code not in shapes
        geom = shape(f["geometry"])
        if not geom.is_valid:
            # FileGDB through ArcGIS GeoJSON can serialize interior islands as
            # nested polygons. Even-odd ring reconstruction preserves holes.
            assert code in ("GOA", "NAL", "SHU") and shapely.is_valid_reason(geom).startswith("Nested shells")
            geom = shapely.make_valid(geom)
        assert geom.geom_type in ("Polygon", "MultiPolygon") and geom.is_valid
        geom = shapely.orient_polygons(geom, exterior_cw=True)
        surface = abs(geod.geometry_area_perimeter(geom)[0])
        for epsilon in (0.03, 0.015, 0.0075, 0.003):
            reduced = shapely.set_precision(geom.simplify(epsilon), 1e-5)
            reduced = shapely.orient_polygons(reduced, exterior_cw=True)
            diff = abs(abs(geod.geometry_area_perimeter(reduced)[0]) / surface - 1)
            if reduced.is_valid and diff < 0.006:
                break
        assert reduced.is_valid and diff < 0.006
        shapes[code] = json.loads(shapely.to_geojson(reduced))
    assert len(shapes) == 22
    return shapes


if __name__ == "__main__":
    book = records()
    boundaries = polygons(book=book)
    print(len(book), "rows", len(boundaries), "areas")
    write(
        path=DEST / "boem.json",
        data={"areas": book, "oil": PRICES, "gas": LOWER, "alaska": ALASKA, "boundaries": boundaries},
    )
