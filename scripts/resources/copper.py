# /// script
# requires-python = ">=3.13"
# dependencies = ["lxml", "openpyxl", "pymupdf", "pyproj==3.8.0", "shapely==2.2.0"]
# ///
"""Chile copper. Rebuild with uv run scripts/resources/copper.py.

The 2025 COCHILCO workbook is a single vintage. The PDF has a different table
numbering and displays a shorter series. Units and table IDs below refer to
the workbook. Use corporate reports separately for operator-defined metrics.
See research/resources-coverage.md for licensing, joins and source details.
"""

import csv
import hashlib
import io
import json
import re
from pathlib import Path

import openpyxl
import pymupdf
import pyproj
import shapely
from lxml import html
from shapely.geometry import Point, Polygon, shape
from sources import DEST, source, write

FILES = {
    "cu-annual.pdf": "https://www.cochilco.cl/web/download/1036/2026/16853/anuario-de-estadisticas-del-cobre-y-otros-minerales-2025.pdf",
    "cu-annual.xlsx": "https://www.cochilco.cl/web/download/1036/2026/16850/base-de-datos-anuario-de-estadisticas-cochilco-2000-2025.xlsx",
    "cu-places.csv": "https://www.sciencebase.gov/catalog/file/get/5809354ee4b0f497e78f3f02?f=__disk__11%2F05%2F9a%2F11059a104cefcf72b29555043717214b1bb33cad",
    "cu-regions.geojson": "https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/CHL/ADM1/geoBoundaries-CHL-ADM1_simplified.geojson",
    "cu-kozan.pdf": "https://snifa.sma.gob.cl/General/Descargar/1104195272",
    "cu-pampa.pdf": "https://snifa.sma.gob.cl/General/Descargar/1104217703",
    "cu-acid.pdf": "https://www.cochilco.cl/web/download/1039/2026/17014/mercado-del-acido-sulfurico-en-chile-2026.pdf",
    "cu-fy2015.pdf": "https://www.antofagasta.co.uk/media/2905/q4-production-report-2015.pdf",
    "cu-fy2017.pdf": "https://www.antofagasta.co.uk/media/3320/aplc17q4prodreport-final.pdf",
    "cu-fy2019.pdf": "https://www.antofagasta.co.uk/media/3744/aplc19q4prodreport-vf.pdf",
    "cu-fy2021.pdf": "https://www.antofagasta.co.uk/media/4241/aplc21q4prodreport-vf.pdf",
    "cu-fy2023.pdf": "https://www.antofagasta.co.uk/media/4600/20240117_aplc23q4prodreport-jan24-vf-clean.pdf",
    "cu-fy2011.pdf": "https://www.antofagasta.co.uk/media/2368/aplc11q4prodreport20120201.pdf",
    "cu-fy2013.pdf": "https://www.antofagasta.co.uk/media/2315/aplc13q4prodreport20130129.pdf",
    "pelambres-2025-q4.pdf": "https://www.antofagasta.co.uk/media/4885/20260129_aplc25q4prodreport-jan26-vf.pdf",
    "iea-power.html": "https://www.iea.org/data-and-statistics/charts/minerals-used-in-clean-energy-technologies-compared-to-other-power-generation-sources",
    "iea-auto.html": "https://www.iea.org/data-and-statistics/charts/minerals-used-in-electric-cars-compared-to-conventional-cars",
}
DIGESTS = {
    "cu-annual.pdf": "1f4afae4412d40cd60cb49df783919758503724068be60a19f02003c5a1545b1",
    "cu-annual.xlsx": "80d620da33f59f5913802b9eea924fd895c6e4f4534103afad7107e8c26c1b45",
    "cu-places.csv": "265fae659e9c28fe72edc5f44bb3f0a6e2640d8287dc2bcf3f496b93cfaa757d",
    "cu-regions.geojson": "7ebc5833ecc1542493e9ec73085f95572dc8ab06057eccad4cb3c029967f9e0d",
    "cu-kozan.pdf": "c3aed257d21ea215e239b89b534db05f18582276626dca45bfa59f33776103cc",
    "cu-pampa.pdf": "5a2dc749c7987a2a3e8c84870fdb4eff3246eb269f596d4c0758dced91621378",
    "cu-acid.pdf": "4fcebff0fcb80469f6603973b6a9e77b9f34601859ac8dad6e8c2f986d53c6fa",
    "cu-fy2015.pdf": "be3b13a430b1242dbc883c22fd071f8ec814b2756be616a1132dfd4fbe6b5cae",
    "cu-fy2017.pdf": "4a6f599e549e680d53c6e887d225d1eda29d0fa85e30848a8f5b66ef44bce99a",
    "cu-fy2019.pdf": "6dde5cd76b007b76cbd993ad02ae84a62c6c89b068010df0b73fc1751663d860",
    "cu-fy2021.pdf": "eeee2d28c14d5cbf644f623d5b30526abfa5b8c35f048a7ec15799018f2de385",
    "cu-fy2023.pdf": "f2403c15d96108a6012e581c8ee0c770cec30b523502eea4c490b7c45fc68d5f",
    "cu-fy2011.pdf": "09c602b167bde2459078c5ad8b3183dd4955e0025dcbde33b666cbd0e08a1575",
    "cu-fy2013.pdf": "4bd2dff6fb2f4b74603bdfe48334fe57421ca40b34d396c80dbc724abd5cfcdd",
    "pelambres-2025-q4.pdf": "eacab1e8dca61c011ccfe0b37973aaed3670ef19a084abbf0600660b90dffc9b",
}
CHART_DIGESTS = {
    "iea-auto.html": "cda9ae8e22c1b57309e8c77cf80e1e40be7f5559b8588db492658225cd6a9542",
    "iea-power.html": "ae52d1e6a3ea050ac4c204d61f1bfbe865ba85690a990b46f2a7bb7048498ef3",
}
# COCHILCO 2.3 row, short label, slug, region (north to south), USGS 2014 ROWID.
# Positions identify reference sites only. Two newer locations use Chilean SMA reports.
# Las Cenizas is a group and Others is a residual. Neither gets a single point.
MINES = [
    (9, "El Teniente", "teniente", 7, 601),
    (10, "Radomiro Tomic", "tomic", 2, 860),
    (11, "Chuquicamata", "chuquicamata", 2, 551),
    (12, "Andina", "andina", 5, 865),
    (13, "Ministro Hales", "hales", 2, 700),
    (14, "Gabriela Mistral", "mistral", 2, 631),
    (15, "Salvador", "salvador", 3, 642),
    (18, "Escondida", "escondida", 2, 619),
    (19, "Collahuasi", "collahuasi", 1, 560),
    (20, "Los Pelambres", "pelambres", 4, 670),
    (21, "Spence", "spence", 2, 876),
    (22, "Centinela", "centinela", 2, 532),
    (23, "Quebrada Blanca", "quebrada-blanca", 1, 857),
    (24, "Sierra Gorda", "sierra-gorda", 2, 875),
    (25, "Los Bronces", "bronces", 6, 666),
    (26, "Caserones", "caserones", 3, 531),
    (27, "Candelaria", "candelaria", 3, 526),
    (28, "Mantoverde", "mantoverde", 3, 685),
    (29, "El Abra", "abra", 2, 579),
    (30, "Antucoya", "antucoya", 2, 514),
    (31, "Zaldívar", "zaldivar", 2, 899),
    (32, "Mantos Blancos", "mantos-blancos", 2, 680),
    (33, "Lomas Bayas", "lomas-bayas", 2, 661),
    (34, "Carmen de Andacollo", "andacollo", 4, 529),
    (35, "El Soldado", "soldado", 5, 597),
    (36, "Las Cenizas", "cenizas", -1, 0),
    (37, "Michilla", "michilla", 2, 696),
    (38, "Ojos del Salado", "ojos", 3, 754),
    (39, "Atacama Kozán", "kozan", 3, 0),
    (40, "Franke", "franke", 2, 629),
    (41, "Cerro Negro", "cerro-negro", 5, 829),
    (42, "Pampa Camarones", "pampa-camarones", 0, 0),
    (43, "Tres Valles", "tres-valles", 4, 887),
    (44, "Cerro Colorado", "cerro-colorado", 1, 538),
    (45, "Otros", "other", -1, 0),
]
REGIONS = [
    "Arica y Parinacota",
    "Tarapacá",
    "Antofagasta",
    "Atacama",
    "Coquimbo",
    "Valparaíso",
    "Santiago",
    "O'Higgins",
]
ISO_ACID = [
    "DEU",
    "AUS",
    "BEL",
    "BGR",
    "CAN",
    "CHN",
    "KOR",
    "ESP",
    "USA",
    "PHL",
    "FIN",
    "IND",
    "ITA",
    "JPN",
    "MEX",
    "PER",
    "POL",
    "SWE",
    "CHE",
    "TWN",
    "TUR",
    "XOT",
]
# Table 2.5 cost accounts are corporate entities. Never attribute group costs to an individual mine.
COSTS = [
    "Anglo American Sur",
    "Candelaria",
    "Cerro Colorado",
    "Collahuasi",
    "El Abra",
    "Escondida",
    "Los Pelambres",
    "Mantos Copper",
    "Quebrada Blanca",
    "Zaldívar",
    "GMP-10",
    "Codelco",
    "GMP-10 + Codelco",
]

# BHP operational reports, Production and Sales, Escondida (100%).
# Annual columns independently transcribed from the PDF pages. Commodity
# groups in the text layer of several documents interleave Q4 and FY.
# Report year -> page, prior and current FY ending June (milled kt, Cu %, ex mill kt).
BHP = {
    2011: (12, (71878, 1.37, 816.3), (70878, 1.18, 686.6)),
    2013: (11, (65781, 1.13, 601), (73905, 1.4, 863)),
    2015: (16, (80349, 1.28, 856.1), (83296, 1.36, 936.9)),
    2017: (16, (84989, 0.98, 670), (67484, 0.99, 557.5)),
    2019: (16, (118275, 0.99, 956.1), (125566, 0.87, 909.6)),
    2021: (17, (135810, 0.84, 957.9), (135593, 0.81, 900.6)),
    2023: (12, (133868, 0.78, 835.8), (130864, 0.82, 866.3)),
    2025: (10, (134114, 0.88, 961.4), (137160, 1.02, 1166.3)),
    2026: (8, (137160, 1.02, 1166.3), (142436, 0.9, 1082.5)),
}
BHP_URLS = {
    2025: "https://www.bhp.com/-/media/documents/media/reports-and-presentations/2025/250718_bhpoperationalreviewfortheyearended30june2025.pdf",
    2023: "https://www.bhp.com/-/media/documents/media/reports-and-presentations/2023/230720_bhpoperationalreviewfortheyearended30june2023.pdf",
    2021: "https://www.bhp.com/es/-/media/project/bhp1ip/bhp-com-en/documents/investors/presentations/2021/210720_bhpoperationalreviewfortheyearended30june2021.pdf",
    2019: "https://www.bhp.com/-/media/documents/media/reports-and-presentations/2019/190717_bhpoperationalreviewfortheyearended30june2019.pdf",
    2017: "https://www.bhp.com/-/media/documents/media/reports-and-presentations/2017/170719_operationalreviewfortheyearended30june2017.pdf",
    2015: "https://www.bhp.com/-/media/bhp/documents/investors/reports/2015/150722_bhpbillitonoperationalreviewfortheyearended30june2015.pdf",
    2026: "https://www.bhp.com/es/-/media/documents/media/reports-and-presentations/2026/260716_bhpoperationalreviewfortheyearended30june2026.pdf",
    2013: "https://www.bhp.com/-/media/bhp/documents/investors/reports/2013/130717_bhpbillitonproductionreportfortheyearended30june2013.pdf",
    2011: "https://www.bhp.com/-/media/bhp/documents/investors/reports/2011/110720_bhp-billiton-production-report-for-the-year-ended-30-june-2011.pdf",
}


def download(*, name: str) -> Path:
    return source(name=name, url=FILES[name], digest=DIGESTS.get(name))


def page_text(*, name: str, page: int) -> str:
    with pymupdf.open(download(name=name)) as doc:
        return " ".join(doc[page - 1].get_text().split())


type Series = list[float | None]


class Workbook:
    def __init__(self) -> None:
        b = openpyxl.load_workbook(filename=download(name="cu-annual.xlsx"), read_only=True, data_only=True)
        self.sheets = {
            k: list(b["Tabla " + k].values)
            for k in (
                "2.1",
                "2.2",
                "2.3",
                "2.4",
                "2.5",
                "6.1",
                "6.3",
                "6.5",
                "6.8",
                "6.9",
                "6.12",
                "6.14",
                "6.15",
            )
        }
        b.close()

    def label(self, *, table: str, row: int) -> str:
        return str(self.sheets[table][row - 1][0]).strip()

    def series(self, *, table: str, row: int) -> Series:
        data = self.sheets[table]
        years = [int(v) for v in data[6][1:] if v is not None]
        assert years == list(range(years[0], 2025 if table == "6.9" else 2026))
        values = data[row - 1][1 : len(years) + 1]
        assert all(isinstance(v, int | float) or v in ("n.a.", "n.d.") for v in values), (table, row)
        output: Series = [None] * 26
        for year, v in zip(years, values, strict=True):
            if isinstance(v, int | float):
                assert abs(v - round(v, 3)) < 1e-6 and v >= 0, (table, row, year, v)
                output[year - 2000] = round(v, 3)
        return output

    def reconcile(self, *, table: str, total: int, parts: list[int], tolerance: float = 0) -> None:
        target = self.series(table=table, row=total)
        series = [self.series(table=table, row=r) for r in parts]
        for i, value in enumerate(target):
            if value is not None:
                assert abs(value - sum(r[i] or 0 for r in series)) < tolerance + 1e-5, (
                    table,
                    total,
                    i + 2000,
                )

    def verify(self) -> None:
        self.reconcile(table="2.1", total=10, parts=[11, 12, 13], tolerance=0.1)
        self.reconcile(table="2.3", total=8, parts=list(range(9, 16)))
        self.reconcile(table="2.3", total=17, parts=list(range(18, 46)))
        self.reconcile(table="2.3", total=47, parts=[8, 17])
        for total in (17, 28, 39):
            self.reconcile(table="2.2", total=total, parts=list(range(total - 8, total)))
        for i in range(9):
            self.reconcile(table="2.2", total=31 + i, parts=[9 + i, 20 + i])
            j = 8 + i * 9
            self.reconcile(table="6.1", total=j + 1, parts=[j + 2, j + 3, j + 4])
            self.reconcile(table="6.1", total=j + 5, parts=[j + 6, j + 7])
            self.reconcile(table="6.1", total=j + 8, parts=[j + 1, j + 5])
        for j in (81, 85, 86, 87, 88):
            self.reconcile(table="6.1", total=j, parts=list(range(j - 72, j, 9)))
        self.reconcile(table="6.5", total=42, parts=[10, 14, 18, 22, 26, 30, 34, 37])
        for t in ("6.14", "6.15"):
            self.reconcile(table=t, total=31, parts=list(range(8, 30)))
        assert (
            self.series(table="2.1", row=8)
            == self.series(table="2.3", row=47)
            == self.series(table="2.2", row=39)
        )
        assert self.series(table="2.1", row=11) == self.series(table="2.2", row=17)
        for t, row in (("2.5", 8), ("6.5", 18), ("6.8", 12), ("6.9", 12)):
            assert self.series(table=t, row=row)[5] is not None

    def regional(self, *, region: int) -> dict[str, Series]:
        water = 8 + region * 9
        return {
            "output": self.series(table="2.2", row=31 + region),
            "sx": self.series(table="2.2", row=9 + region),
            "other": self.series(table="2.2", row=20 + region),
            "continental": self.series(table="6.1", row=water + 1),
            "desal": self.series(table="6.1", row=water + 6),
            "raw": self.series(table="6.1", row=water + 7),
            "water": self.series(table="6.1", row=water + 8),
        }

    def national(self) -> dict[str, object]:
        output: dict[str, object] = dict(self.regional(region=8))
        for table, rows in {
            "2.1": {"smelter": 9, "refined": 10, "electro": 12, "fire": 13},
            "2.3": {"codelco": 8},
            "2.4": {"mill": 8, "heap": 9, "dump": 10, "grade": 12},
            "6.3": {"millWater": 11, "hydroWater": 16, "allMillWater": 19, "allHydroWater": 20},
            "6.5": {"millPower": 18, "seaPower": 37, "electricity": 42},
            "6.8": {"copperEnergy": 12},
            "6.9": {"oreEnergy": 12},
        }.items():
            for key, row in rows.items():
                output[key] = self.series(table=table, row=row)
        return output

    def costs(self) -> dict[str, Series]:
        for row, name in enumerate(COSTS, 8):
            assert self.label(table="2.5", row=row).startswith(name)
        rows = {name: self.series(table="2.5", row=i) for i, name in enumerate(COSTS, 8)}
        # The 2019–22 cells for the aggregates are numeric 0 in the workbook.
        # Both published rows on page 22 explicitly mark all four years n.a.
        text = page_text(name="cu-annual.pdf", page=22)
        for key, prefix in (("GMP-10", "GMP-10 217,1 227,5 211,9"),
                            ("GMP-10 + Codelco", "GMP-10 y Codelco 212,5 221,0 219,1")):
            assert prefix + " n.a. n.a. n.a. n.a." in text
            assert rows[key][19:23] == [0] * 4
            rows[key][19:23] = [None] * 4
        assert all(n is None or n > 0 for row in rows.values() for n in row)
        return rows

    def acid(self) -> dict[str, object]:
        origins = []
        for i, iso in enumerate(ISO_ACID, 8):
            name = self.label(table="6.15", row=i).split("/")[-1].strip()
            assert self.label(table="6.14", row=i).split("/")[-1].strip() == name
            origins.append(
                {
                    "name": name,
                    "id": iso,
                    "value": self.series(table="6.14", row=i),
                    "tonnes": self.series(table="6.15", row=i),
                }
            )
        use, made, imports, exports = (self.series(table="6.12", row=i) for i in range(8, 12))
        tonnes = self.series(table="6.15", row=31)
        cif = self.series(table="6.14", row=31)
        for year, (u, m, i, e, t) in enumerate(zip(use, made, imports, exports, tonnes, strict=True), 2000):
            assert u and m and i and e is not None and t
            assert abs(u - m - i + e) < 1e-5 and abs(i * 1000 - t) <= 50.001, year
        report = page_text(name="cu-acid.pdf", page=3)
        assert "fundiciones" in report and "Potrerillos" in report
        return {
            "use": use,
            "made": made,
            "imports": imports,
            "exports": exports,
            "tonnes": tonnes,
            "value": cif,
            "origins": origins,
        }


# The narrow region of interest fits UTM zone 19S. Preserve the aspect ratio.
PROJECT = pyproj.Transformer.from_crs(crs_from=4326, crs_to=32719, always_xy=True).transform
WGS = pyproj.Transformer.from_crs(crs_from=32719, crs_to=4326, always_xy=True).transform


def km(*, east: float, north: float) -> tuple[int, int]:
    x, y = round(east / 1000) - 200, 8080 - round(north / 1000)
    assert 0 <= x <= 520 and 0 <= y <= 1970
    return (x, y)


def regions(*, book: Workbook) -> tuple[list[dict[str, object]], list[Polygon]]:
    features = json.loads(s=download(name="cu-regions.geojson").read_text())["features"]
    original: list[Polygon] = []
    for name in REGIONS:
        [feature] = [
            f for f in features if name in f["properties"]["shapeName"].encode("latin-1").decode("utf-8")
        ]
        raw = shape(feature["geometry"])
        main = raw if raw.geom_type == "Polygon" else max(raw.geoms, key=lambda p: p.area)
        original.append(shapely.transform(main, PROJECT, interleaved=False))
    assert shapely.coverage_is_valid(original)
    small = shapely.coverage_simplify(original, tolerance=1850)
    assert shapely.coverage_is_valid(small)
    out = []
    for i, polygon in enumerate(small):
        points = [km(east=x, north=y) for x, y in polygon.exterior.coords[:-1]]
        left, bottom, right, top = polygon.bounds
        box = (*km(east=left, north=top), *km(east=right, north=bottom))
        assert not polygon.interiors
        path = "M" + " ".join(f"{x},{y}" for x, y in points) + "Z"
        region = {"name": REGIONS[i], "path": path, "box": box, **book.regional(region=i)}
        out.append(region)
    return out, original


def environmental_pin(*, slug: str) -> tuple[float, float]:
    text = page_text(name="cu-" + ("kozan" if slug == "kozan" else "pampa") + ".pdf", page=5)
    assert "WGS 84" in text and "19" in text
    match = re.search(r"UTM N: ([\d.]+)(?: m)? UTM E: ([\d.]+)", text)
    assert match
    north, east = (int(n.replace(".", "")) for n in match.groups())
    assert (east, north) == {"kozan": (374681, 6957019), "pampa-camarones": (370416, 7907591)}[slug]
    return WGS(east, north)


def mines(*, book: Workbook, polygons: list[Polygon]) -> list[dict[str, object]]:
    with download(name="cu-places.csv").open(encoding="latin-1", newline="") as file:
        places = {
            int(r["ROWID"]): r
            for r in csv.DictReader(file)
            if r["COUNTRY"] == "Chile" and "copper" in r["COMMODITY"].lower()
        }
    out = []
    for row, name, slug, region, place in MINES:
        assert name in book.label(table="2.3", row=row)
        record: dict[str, object] = {
            "name": "Others" if slug == "other" else name,
            "id": slug,
            "output": book.series(table="2.3", row=row),
        }
        if row <= 15:
            record["division"] = True
        if region >= 0:
            if place:
                feature = places[place]
                assert feature["YEAR"] in {"2014", "2015"} and feature["LOCACC"] == "E"
                record["survey"] = int(feature["YEAR"])
                lon, lat = float(feature["DDLONG"]), float(feature["DDLAT"])
                record["usgs"] = place
            else:
                lon, lat = environmental_pin(slug=slug)
            east, north = PROJECT(lon, lat)
            point = Point(east, north)
            assert polygons[region].contains(point), (name, region)
            assert sum(p.contains(point) for p in polygons) == 1
            x, y = km(east=east, north=north)
            record.update(region=region, x=x, y=y, lat=round(lat, 4), lon=round(lon, 4))
        out.append(record)
    assert len(out) == 35 and sum("x" in m for m in out) == 33
    return out


def intensities() -> dict[str, dict[str, float]]:
    result = {}
    for product in ("power", "auto"):
        file = "iea-" + product + ".html"
        page = html.parse(str(download(name=file)), parser=html.HTMLParser(encoding="UTF-8"))
        [data] = [s for s in page.xpath("//*[@data-chart-csv]/@data-chart-csv") if "Copper" in s]
        assert hashlib.sha256(data.encode()).hexdigest() == CHART_DIGESTS[file]
        result[product] = {r[""]: float(r["Copper"]) for r in csv.DictReader(io.StringIO(data))}
    assert result["power"]["Offshore wind"] == 8000 and result["auto"]["Electric car"] == 53.2
    return result


def column(*, text: str, fields: str, offset: int) -> list[float]:
    m = re.search(fields + r" ([\d.() \-]+)", text)
    assert m, fields
    cells = m.group(1).split()
    assert len(cells) >= offset + 2
    return [float(cells[offset + 1]), float(cells[offset])]


def operator_reports() -> dict[str, list[dict[str, object]]]:
    # Keep every report's own period, route and denominator intact.
    result: dict[str, list[dict[str, object]]] = {}
    for report, (page, prior, current) in BHP.items():
        url = BHP_URLS[report] + "#page=" + str(page)
        for year, (ore, grade, metal) in [(report - 1, prior), (report, current)]:
            if year == 2025 and report == 2026:
                assert prior == BHP[2025][2]
                continue
            assert 0.79 < metal / (ore * grade / 100) < 0.86
            result.setdefault("escondida", []).append(
                {"year": year, "url": url, "ore": ore, "grade": grade, "metal": metal}
            )

    files = {**{year: f"cu-fy{year}.pdf" for year in range(2011, 2024, 2)}, 2025: "pelambres-2025-q4.pdf"}
    for year, name in files.items():
        # First two columns are Q4/Q3 in 2013 and 2015, FY/FY-1 thereafter.
        offset = 4 if year == 2011 else 3 if year <= 2015 else 0
        with pymupdf.open(download(name=name)) as doc:
            pages = [" ".join(p.get_text().split()) for p in doc]
        pel = {2011: 5, 2013: 2, 2015: 3, 2017: 3, 2019: 3, 2021: 4, 2023: 5, 2025: 5}[year]
        series = {"pelambres": (pel, 0)}
        if year >= 2015:
            cent = {2015: 4, 2017: 5, 2019: 5, 2021: 6, 2023: 7, 2025: 7}[year]
            series.update(centinela=(cent, 0), cathodes=(cent, 1))
            if year >= 2017:
                series["antucoya"] = (cent, 2) if year == 2017 else (cent + 1, 0)
            if year >= 2019:
                # The earlier Zaldívar recovery basis covered the full leach cycle.
                series["zaldivar"] = (cent + 1, 1)
        for site, (page, seq) in series.items():
            text = pages[page - 1]
            fields = {}
            if year == 2011:
                for key, pattern in {
                    "ore": r"Daily average ore treated \(‘000 tonnes\)",
                    "grade": r"Average copper ore grade \(%\)",
                    "recovery": r"Average copper recovery \(%\)",
                    "metal": r"Payable copper in concentrate \(‘000 tonnes\)",
                    "net": r"Cash costs \(cents per pound\)",
                }.items():
                    fields[key] = column(text=text, fields=pattern, offset=offset)
                fields["net"] = [v / 100 for v in fields["net"]]
            else:
                feed = "Daily ore throughput kt"
                chunk = feed + text.split(feed)[seq + 1]
                for key, pattern in {
                    "ore": feed,
                    "grade": "Copper grade %",
                    "recovery": r"Copper recovery(?: \(1\))? %",
                }.items():
                    fields[key] = column(text=chunk, fields=pattern, offset=offset)
                if site == "pelambres":
                    for key, pattern in {
                        "metal": "Copper production kt",
                        "cost": r"Cash costs before by-product credits[ *()\d]*\$/lb",
                        "net": r"Net cash costs[ ()\d]*\$/lb",
                    }.items():
                        fields[key] = column(text=chunk, fields=pattern, offset=offset)
                if site in ("antucoya", "zaldivar"):
                    fields["cost"] = column(text=chunk, fields=r"Cash costs(?: \(1\))? \$/lb", offset=offset)
            for i, period in enumerate((year - 1, year)):
                record = {k: round(v[i], 3) for k, v in fields.items()}
                assert 0.1 < record["grade"] < 2 and 40 < record["recovery"] < 95
                assert 10 < record["ore"] < 200
                if site == "pelambres":
                    estimated = (
                        record["ore"]
                        * (366 if period % 4 == 0 else 365)
                        * record["grade"]
                        * record["recovery"]
                        / 10000
                    )
                    assert 0.93 < record["metal"] / estimated < 0.99, (period, record, estimated)
                    if "cost" in record:
                        assert record["cost"] >= record["net"] > 0
                result.setdefault(site, []).append(
                    {"year": period, "url": FILES[name] + "#page=" + str(page), **record}
                )
    for records in result.values():
        years = [int(str(r["year"])) for r in records]
        assert years == list(range(min(years), max(years) + 1))
    return result


def main() -> None:
    book = Workbook()
    book.verify()
    areas, polygons = regions(book=book)
    sites = mines(book=book, polygons=polygons)
    measures = book.national()
    studies = operator_reports()
    data = {
        "regions": areas,
        "mines": sites,
        "national": measures,
        "costs": book.costs(),
        "acid": book.acid(),
        "intensity": intensities(),
        "reports": studies,
    }
    write(path=DEST / "copper.json", data=data)
    print(
        f"{len(sites) - 1} operations, {len(areas)} regions, {sum(map(len, studies.values()))} operator-route years"
    )


if __name__ == "__main__":
    main()
