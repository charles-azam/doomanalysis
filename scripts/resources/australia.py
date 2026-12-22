# /// script
# requires-python = ">=3.13"
# dependencies = ["lxml", "pyproj==3.8.0", "shapely==2.2.0"]
# ///
"""Australia, 31 December 2025. Geoscience Australia, CC BY 4.0.

AIMR 2026 preliminary tables, Australian Operating Mines and Australian
Critical Minerals. Display each source independently. A site count in one
survey cannot be used to divide resources from another.
"""

import csv
import hashlib
import json
from pathlib import Path

import pyproj
import shapely
from lxml import etree, html
from shapely.geometry import Point, Polygon, shape
from sources import DEST, source, write

FILES = {
    "au-ga.html": "https://www.ga.gov.au/scientific-topics/minerals/aimr/2026-preliminary-tables",
    "au-op-csv.csv": "https://services.ga.gov.au/gis/services/AustralianOperatingMines/MapServer/WFSServer?service=WFS&version=2.0.0&request=GetFeature&typeNames=AustralianOperatingMines:Operating_Mines&outputFormat=CSV",
    "au-op-1.json": "https://services.ga.gov.au/gis/services/AustralianOperatingMines/MapServer/WFSServer?service=WFS&version=2.0.0&request=GetFeature&typeNames=AustralianOperatingMines:Developing_Mines&outputFormat=GEOJSON",
    "au-op-2.json": "https://services.ga.gov.au/gis/services/AustralianOperatingMines/MapServer/WFSServer?service=WFS&version=2.0.0&request=GetFeature&typeNames=AustralianOperatingMines:Care_Maintenance_Mines&outputFormat=GEOJSON",
    "au-crit-0.json": "https://services.ga.gov.au/gis/services/AustralianCriticalMineralsOperatingMinesAndDeposits/MapServer/WFSServer?service=WFS&version=2.0.0&request=GetFeature&typeNames=AustralianCriticalMineralsOperatingMinesAndDeposits:OperatingMines&outputFormat=GEOJSON",
    "au-crit-1.xml": "https://services.ga.gov.au/gis/services/AustralianCriticalMineralsOperatingMinesAndDeposits/MapServer/WFSServer?service=WFS&version=2.0.0&request=GetFeature&typeNames=AustralianCriticalMineralsOperatingMinesAndDeposits:DevelopingMines",
    "au-crit-2.xml": "https://services.ga.gov.au/gis/services/AustralianCriticalMineralsOperatingMinesAndDeposits/MapServer/WFSServer?service=WFS&version=2.0.0&request=GetFeature&typeNames=AustralianCriticalMineralsOperatingMinesAndDeposits:CareMaintenanceMines",
    "au-crit-3.json": "https://services.ga.gov.au/gis/services/AustralianCriticalMineralsOperatingMinesAndDeposits/MapServer/WFSServer?service=WFS&version=2.0.0&request=GetFeature&typeNames=AustralianCriticalMineralsOperatingMinesAndDeposits:MineralDeposit&outputFormat=GEOJSON",
    "au-regions.geojson": "https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/AUS/ADM1/geoBoundaries-AUS-ADM1_simplified.geojson",
}
DIGESTS = {
    "au-op-csv.csv": "ba6a7a354e1eb50f8ae99d6d6e0d49c2e657b8622131a5a3d7bbf8ed1a9c9118",
    "au-op-1.json": "a0b2654e8053f907c35724841004076dbd9081511e0fe757570508b6e7fa039e",
    "au-op-2.json": "d5f24e6fda0fce834ed761b69d70b4996a96a878172544c63344555b026efae8",
    "au-crit-0.json": "7b8c3cb986103fc54cb09e2ad5d9e3e9f457aaf630f4e12527a26bbb43adb441",
    "au-crit-3.json": "e197f315693fa7856b41d2b1d245bc9d84c458b7ca5d367a506e90f282a23383",
    "au-regions.geojson": "ab7c1a266eacfc8c93a409c3f87800430788b1c2d715393ad0d92c0a8193f703",
}
# WFS timestamps and site navigation change. Pin these six tables and GML rows.
CONTENT = {
    "0": "3e0e1fda2b60eeacedba189c799739f986c844632f72cdbf80677c07175d18af",
    "1": "0a037e9a4553aa5b9ca3c2b547a51ff8904d0d154169e99a7010b00aed15521d",
    "2": "976f4d47f88da4eb7bdeda723a6c2293f6d860279e7b4a5fa05c5d2569881455",
    "9": "b2bf2a624715e2393f80e9b0ba27639c7c43311dc2ba760f3d2173a767f99410",
    "10": "a6328847f454d1e9f287d9fea554968589a3659be694c6d640b262bb766a7dde",
    "11": "d061068ca768512599c18b72ba4a0fc3600d5cb20df3adfa12fbe8f3a63a549f",
    "au-crit-1.xml": "64c920aa751a4446682b16253d6fca2eb110d8bc8a127def99bf634985de4957",
    "au-crit-2.xml": "f0b62b3a7f8521c4cef91a4a595e80d4e1df93e4977ebdbb3286ca50dbe501b8",
}
# One row per assessed commodity. Recoverable coal and potash, total iron ore,
# phosphate rock and elemental titanium avoid summing incompatible subtotals.
COMMODITIES = [
    (4, "antimony", "Antimony"),
    (5, "bauxite", "Bauxite"),
    (6, "bismuth", "Bismuth"),
    (9, "black-coal", "Black coal"),
    (12, "brown-coal", "Brown coal"),
    (13, "chromium", "Chromium"),
    (14, "cobalt", "Cobalt"),
    (15, "copper", "Copper"),
    (16, "diamond", "Diamond"),
    (17, "fluorine", "Fluorine"),
    (18, "gold", "Gold"),
    (19, "graphite", "Graphite"),
    (20, "alumina", "High-purity alumina ore"),
    (21, "indium", "Indium"),
    (25, "iron", "Iron ore"),
    (27, "lead", "Lead"),
    (28, "lithium", "Lithium"),
    (29, "magnesite", "Magnesite"),
    (30, "manganese", "Manganese ore"),
    (32, "ilmenite", "Ilmenite"),
    (33, "rutile", "Rutile"),
    (34, "zircon", "Zircon"),
    (35, "molybdenum", "Molybdenum"),
    (36, "nickel", "Nickel"),
    (37, "niobium", "Niobium"),
    (38, "pgm", "Platinum group"),
    (40, "phosphate", "Phosphate rock"),
    (44, "potash", "Potash"),
    (45, "rare-earths", "Rare earths"),
    (46, "rhenium", "Rhenium"),
    (47, "scandium", "Scandium"),
    (48, "silicon", "Silicon"),
    (49, "silver", "Silver"),
    (50, "tantalum", "Tantalum"),
    (51, "thorium", "Thorium"),
    (52, "tin", "Tin"),
    (56, "titanium", "Titanium"),
    (57, "tungsten", "Tungsten"),
    (58, "uranium", "Uranium"),
    (59, "vanadium", "Vanadium"),
    (60, "zinc", "Zinc"),
]
MINE_FAMILIES = {
    "Base metals - Cu (Zn, Pb, Mo, Ag, Au)": "copper",
    "Base metals - Cu, Au, U, Ag": "copper uranium gold silver",
    "Base metals - Zn, Pb (Cu, Ag)": "zinc lead",
    "Battery/alloy metals - Li, Ta": "lithium tantalum",
    "Battery/alloy metals - Ni (Co, Cu, PGE, Sc)": "nickel",
    "Battery/alloy metals - V (Mo, Ti)": "vanadium",
    "Bauxite": "bauxite",
    "Coal": "black-coal brown-coal",
    "Fertiliser elements - P,K": "phosphate potash",
    "Graphite": "graphite",
    "Heavy mineral sands - Ti, Zr": "ilmenite rutile zircon titanium",
    "Heavy mineral sands - Ti, Zr, REE": "ilmenite rutile zircon titanium rare-earths",
    "High-purity elements - Al, Si": "alumina silicon",
    "Iron ore": "iron",
    "Magnesium": "magnesite",
    "Manganese": "manganese",
    "Precious metals - Au, Ag": "gold silver",
    "Rare earth elements": "rare-earths",
    "Tin, Tungsten": "tin tungsten",
    "Uranium": "uranium",
}
# Match named families, including explicit possible associations on the critical-mineral layer.
# Preserve the original category on each point. No presence or production is inferred.
CRITICAL_FAMILIES = {
    "Antimony": "antimony",
    "Bismuth +/- Cobalt +/- Indium": "bismuth cobalt indium",
    "Chromium +/- Cobalt +/- PGE +/- Nickel": "chromium cobalt pgm nickel",
    "Cobalt": "cobalt",
    "Fluorine": "fluorine",
    "Graphite": "graphite",
    "Heavy mineral sands - Titanium, Zirconium": "ilmenite rutile zircon titanium",
    "Heavy mineral sands - Titanium, Zirconium, REE": "ilmenite rutile zircon titanium rare-earths",
    "High Purity Alumina": "alumina",
    "Indium": "indium",
    "Lithium +/- Tantalum +/- Niobium": "lithium tantalum niobium",
    "Magnesium": "magnesite",
    "Manganese Ore": "manganese",
    "Molybdenum +/- Rhenium": "molybdenum rhenium",
    "Nickel +/- Cobalt +/- PGE": "nickel cobalt pgm",
    "Platinum Group Elements (PGE) +/- Cobalt +/- Nickel": "pgm cobalt nickel",
    "REE, Niobium +/- Zirconium, Hafnium, Tantalum, Gallium": "rare-earths niobium zircon tantalum",
    "Rare Earth Elements (REE)": "rare-earths",
    "Scandium +/- Cobalt +/- PGE +/- Nickel": "scandium cobalt pgm nickel",
    "Silicon (High purity silica/quartz)": "silicon",
    "Titanium": "titanium",
    "Titanium, Vanadium": "titanium vanadium",
    "Tungsten": "tungsten",
    "Tungsten, Molybdenum": "tungsten molybdenum",
    "Vanadium": "vanadium",
    "Vanadium +/- REE +/- Gallium": "vanadium rare-earths",
    "Vanadium, Molybdenum": "vanadium molybdenum",
}


def download(*, name: str) -> Path:
    return source(name=name, url=FILES[name], digest=DIGESTS.get(name))


def verify(*, key: str, value: object) -> None:
    actual = hashlib.sha256(json.dumps(value, ensure_ascii=False).encode()).hexdigest()
    assert CONTENT[key] == actual, (key, actual)


def number(cell: str) -> float | None:
    if cell in ("n.a.", "n.a", "n/a"):
        return None
    v = float(cell.replace(",", "").removesuffix("%"))
    assert v >= 0
    return v


def figure(cell: str) -> float | None | str:
    if cell.startswith("<"):
        n = cell.removesuffix(" Mt")
        assert n in {"<1", "<0.1"}
        return n
    return number(cell)


def read_tables() -> dict[int, list[list[str]]]:
    doc = html.parse(str(download(name="au-ga.html")), parser=html.HTMLParser(encoding="UTF-8"))
    tables = doc.xpath("//table")

    def clean(el: etree._Element) -> str:
        return " ".join(
            " ".join(t.strip() for t in el.xpath(".//text()[not(ancestor::sup)]") if t.strip()).split()
        )

    records = {}
    for i in [0, 1, 2, 9, 10, 11]:
        assert f"table-{i + 1}-section" in tables[i].xpath("ancestor::section/@id")
        payload = [[clean(c) for c in r.xpath("./td|./th")] for r in tables[i].xpath(".//tr")]
        verify(key=str(i), value=payload)
        records[i] = payload
    return records


def canonical(s: str) -> str:
    return s.split(",")[0].lower().replace("-", " ").replace("platinum group", "pge")


def item(*, table: list[list[str]], label: str) -> list[str] | None:
    matches = [row for row in table if len(row) > 6 and canonical(row[0]) == canonical(label)]
    assert len(matches) <= 1
    return matches[0] if matches else None


def accounts() -> list[dict[str, object]]:
    tables = read_tables()
    result = []
    units = {"Mt K 2 O": "Mt K₂O", "Mt MgCO 3": "Mt MgCO₃", "Mt SiO 2": "Mt SiO₂", "Mc": "M carats"}
    for index, key, label in COMMODITIES:
        row = tables[2][index]
        res = item(table=tables[1], label="Total" if key == "titanium" else label)
        assert res and row[1] == res[1] and figure(row[7]) == figure(res[6]), key
        site = item(table=tables[0], label=label)
        share = item(table=tables[9], label=label)
        ratios = item(table=tables[10], label=label)
        concentration = item(table=tables[11], label=label)
        edr = number(row[2])
        accessible = number(row[6])
        reserve = number(res[5])
        assert edr is not None and accessible is not None and accessible <= edr
        record: dict[str, object] = {
            "id": key,
            "name": label,
            "unit": units.get(row[1], row[1]),
            "economic": edr,
            "limited": figure(row[3]),
            "major": figure(row[4]),
            "inferred": figure(row[5]),
            "accessible": accessible,
            "production": figure(row[7]),
            "reserve": reserve,
        }
        if ratios:
            assert (
                edr == number(ratios[3]) and accessible == number(ratios[4]) and reserve == number(ratios[2])
            ), key
            record["reserveShare"] = number(ratios[5])
        if site:
            assert site[1] == row[1] and figure(site[6]) == figure(row[7]), key
            record.update(operating=number(site[2]), operatingReserves=number(site[3]))
        if share:
            assert edr == number(share[2]) and share[1] == row[1], key
            record.update(
                edrDeposits=number(share[3]),
                edrOperatingMines=number(share[4]),
                allMines=number(share[5]),
                operatingShare=number(share[6]),
                mineShare=number(share[7]),
                otherShare=number(share[8]),
            )
        if concentration:
            assert edr == number(concentration[2]) and concentration[1] == row[1], key
            count = number(concentration[4].split(" ")[0])
            assert record.get("edrDeposits", count) == count, key
            record.update(
                deposits=number(concentration[3]),
                edrDeposits=count,
                top10=number(concentration[5]),
                top20=number(concentration[6]),
            )
        result.append(record)
    assert len(result) == 41
    return result


REGIONS = {
    "New South Wales": "NSW",
    "Queensland": "QLD",
    "Victoria": "VIC",
    "Western Australia": "WA",
    "South Australia": "SA",
    "Northern Territory": "NT",
    "Tasmania": "TAS",
    "Australian Capital Territory": "ACT",
    "Other Territories": "IOT",
}
STATUS = {
    "Operating mine": "operating",
    "Developing mine": "developing",
    "Mine - under development": "developing",
    "Care and maintenance": "suspended",
    "Mine - care and maintenance": "suspended",
    "Mineral deposit": "deposit",
}
PROJECT = pyproj.Transformer.from_crs(crs_from=4326, crs_to=9473, always_xy=True).transform


def km(*, east: float, north: float) -> tuple[int, int]:
    x, y = round(east / 1000) + 3050, -round(north / 1000) - 900
    assert 0 <= x <= 5350 and 0 <= y <= 4050, (x, y)
    return x, y


def features(*, name: str, count: int) -> list[dict[str, str]]:
    filename = download(name=name)
    if name.endswith(".csv"):
        with filename.open(encoding="utf-8-sig", newline="") as file:
            rows = list(csv.DictReader(file))
    elif name.endswith(".xml"):
        doc = etree.parse(str(filename), parser=etree.XMLParser(resolve_entities=False, no_network=True))
        assert int(doc.getroot().get("numberMatched")) == count
        rows = [
            {x.tag.split("}")[-1].lower(): x.text.strip() for x in m.iter() if x.text and x.text.strip()}
            for m in doc.xpath('//*[local-name()="member"]')
        ]
        verify(key=name, value=rows)
    else:
        raw = json.loads(s=filename.read_text())
        assert raw["crs"]["properties"]["name"] == "EPSG:4326"
        rows = [{k.lower(): str(v) for k, v in f["properties"].items()} for f in raw["features"]]
    assert len(rows) == count, name
    return rows


def polygons() -> dict[str, Polygon]:
    data = json.loads(s=download(name="au-regions.geojson").read_text())
    land = {
        REGIONS[r["properties"]["shapeName"]]: shapely.transform(
            shape(r["geometry"]), PROJECT, interleaved=False
        )
        for r in data["features"]
    }
    assert shapely.coverage_is_valid(list(land.values()))
    return land


def boundaries(*, land: dict[str, Polygon], points: list[Point]) -> dict[str, str]:
    # The source contains thousands of tiny offshore islands. Retain every
    # landmass with a mapped point and other islands of at least 100 km².
    shapes = []
    zones = []
    for state, region in land.items():
        parts = region.geoms if region.geom_type == "MultiPolygon" else [region]
        for poly in parts:
            if poly.area > 1e8 or shapely.contains(poly, points).any():
                shapes.append(poly)
                zones.append(state)
    assert shapely.coverage_is_valid(shapes)
    simplified = shapely.coverage_simplify(shapes, tolerance=3600)
    assert shapely.coverage_is_valid(simplified)
    paths = {state: "" for state in land}
    for zone, polygon in zip(zones, simplified, strict=True):
        for ring in [polygon.exterior, *polygon.interiors]:
            points_xy = [km(east=x, north=y) for x, y in ring.coords[:-1]]
            if len(set(points_xy)) >= 3:
                paths[zone] += "M" + " ".join(f"{x},{y}" for x, y in points_xy) + "Z"
    assert all(paths.values())
    return paths


def sites(
    *, sources: dict[str, int], critical: bool, land: dict[str, Polygon], pins: list[Point]
) -> dict[str, object]:
    groups = CRITICAL_FAMILIES if critical else MINE_FAMILIES
    names = list(groups)
    seen = set()
    output = []
    for name, count in sources.items():
        for r in features(name=name, count=count):
            uid = int(r["objectid"])
            assert uid not in seen
            seen.add(uid)
            label = r["projectname" if critical else "name"].strip()
            group = r["commodities" if critical else "commodity_group"].strip()
            assert r["source"].endswith(
                "2025, https://doi.org/10.26186/" + ("150802" if critical else "150821")
            )
            region = r["state"].strip()
            lon, lat = float(r["longitude"]), float(r["latitude"])
            p = Point(PROJECT(lon, lat))
            assert land[region].contains(p), (label, region)
            pins.append(p)
            x, y = km(east=p.x, north=p.y)
            output.append(
                {
                    "id": uid,
                    "name": label,
                    "group": names.index(group),
                    "state": region,
                    "status": STATUS[r["status"]],
                    "x": x,
                    "y": y,
                    "lon": round(lon, 4),
                    "lat": round(lat, 4),
                }
            )
    assert len(output) == 538
    assert {q["group"] for q in output} == set(range(len(names)))
    return {
        "groups": [{"name": label, "related": groups[label].split()} for label in names],
        "places": sorted(output, key=lambda row: row["id"]),
    }


def main() -> None:
    resources = accounts()
    land = polygons()
    pins: list[Point] = []
    mines = sites(
        sources={"au-op-csv.csv": 347, "au-op-1.json": 55, "au-op-2.json": 136},
        critical=False,
        land=land,
        pins=pins,
    )
    critical = sites(
        sources={"au-crit-0.json": 47, "au-crit-1.xml": 28, "au-crit-2.xml": 42, "au-crit-3.json": 421},
        critical=True,
        land=land,
        pins=pins,
    )
    paths = boundaries(land=land, points=pins)
    write(
        path=DEST / "australia.json",
        data={"resources": resources, "mines": mines, "critical": critical, "paths": paths},
    )
    print(f"{len(resources)} commodities and {len(pins)} records in two overlapping 2025 maps")


if __name__ == "__main__":
    main()
