# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy", "pypdf==7.4.2", "shapely>=2.1"]
# ///
"""Audit Egypt's irrigation and purified water accounts using CAPMAS's English editions.

Run with uv run scripts/earth/egypt.py. The independent boundary file contains
only modified OSM geometry and ISO identifiers. The statistical files can be
rebuilt separately and make no use of OSM attributes or boundaries.
"""

from functools import lru_cache
from hashlib import sha256
import json
import logging
import re
from collections.abc import Sequence

import numpy as np
from pypdf import PdfReader
from shapely import get_parts
from shapely.geometry import shape

from source import fetch, publish

BASE = "https://metadata.capmas.gov.eg/en/index.php/catalog/"
GEOMETRY = "https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/EGY/ADM1/geoBoundaries-EGY-ADM1_simplified.geojson"
# Prefixes pin each edition and catch e.g. a web error delivered as a PDF.
FILES = {
    "2017": ("egirr17.pdf", "567/download/1399", "3bc3c21ebc3cbe4d2b53"),
    "2018": ("egirr18.pdf", "568/download/1418", "f19c54be4d168a80bbad"),
    "2019": ("egirr19.pdf", "569/download/1424", "f6fa9cf7efd001af1a14"),
    "2020": ("egirr20e.pdf", "565/download/1377", "557e90d3b18d94065c8b"),
    "2022/23": ("egwat22.pdf", "675/download/2008", "d364ce02dca42047cc39"),
    "2023/24": ("egwat23.pdf", "811/download/2397", "d3ab6223bbbf5d7c0afa"),
}
# The two editions use different English transliterations and sort orders.
NAMES = {
    "C": "Cairo",
    "ALX": "Alexandria",
    "PTS": "Port Said",
    "SUZ": "Suez",
    "DT": "Damietta",
    "DK": "Dakahlia",
    "SHR": "Sharkia",
    "KB": "Qalyubia",
    "KFS": "Kafr El Sheikh",
    "GH": "Gharbia",
    "MNF": "Menoufia",
    "BH": "Beheira",
    "IS": "Ismailia",
    "GZ": "Giza",
    "BNS": "Beni Suef",
    "FYM": "Fayoum",
    "MN": "Minya",
    "AST": "Asyut",
    "SHG": "Sohag",
    "KN": "Qena",
    "ASN": "Aswan",
    "LX": "Luxor",
    "BA": "Red Sea",
    "WAD": "New Valley",
    "MT": "Matrouh",
    "SIN": "North Sinai",
    "JS": "South Sinai",
}
CODES = {v.lower(): k for k, v in NAMES.items()} | {
    "kalyoubia": "KB",
    "qaliubiya": "KB",
    "kafr_ el sheikh": "KFS",
    "monoufia": "MNF",
    "behaira": "BH",
    "behera": "BH",
    "beni sweif": "BNS",
    "menia": "MN",
    "assuit": "AST",
    "asyout": "AST",
    "suhag": "SHG",
    "elwadi el gidid": "WAD",
}
SEASONS = ("winter", "summer", "nile", "fruit")
PAGES = {"2017": 45, "2018": 45, "2019": 47, "2020": 46}
logging.getLogger("pypdf").setLevel(logging.ERROR)


@lru_cache(maxsize=6)
def edition(*, year: str) -> PdfReader:
    filename, location, digest = FILES[year]
    data = fetch(name=filename, url=BASE + location)
    assert sha256(data.read_bytes()).hexdigest().startswith(digest)
    return PdfReader(stream=data)


def text(*, year: str, page: int) -> list[str]:
    extracted = edition(year=year).pages[page - 1].extract_text(extraction_mode="layout")
    return [
        " ".join(re.sub(r"[^\x20-\x7e]", "", line).split())
        for line in extracted.splitlines()
        if re.search("[a-zA-Z]", line)
    ]


def numeric(*, lines: Sequence[str], size: int) -> list[tuple[str, list[float]]]:
    found: list[tuple[str, list[float]]] = []
    for line in lines:
        match = re.fullmatch(r"([a-zA-Z_ +.]+) ((?:[0-9. ]*[0-9]))", line)
        if not match:
            continue
        numbers = match[2].split()
        if len(numbers) == size:
            found.append((match[1].strip(), [float(num) for num in numbers]))
    return found


def integers(*, values: Sequence[float]) -> list[int]:
    assert all(v >= 0 and v.is_integer() for v in values)
    return [int(v) for v in values]


def crop_id(*, name: str, season: str) -> str:
    label = name.lower().replace("sugar. cane", "sugar cane").replace("fully grown ", "")
    if label == "lfalfa crop":
        label = "alfalfa crop"
    return season + "-" + label.replace(" ", "-")


def irrigation(*, year: str) -> dict[str, object]:
    page = PAGES[year]
    lines = text(year=year, page=page)
    assert any("Quantity: Thousand M3" in t for t in lines)
    values = numeric(lines=lines, size=3)
    assert values[0][0] == "G.Total"
    amounts = {"all": integers(values=values[0][1])}
    totals: list[list[int]] = []
    group: list[list[int]] = []
    for name, row in values[1:]:
        amount = integers(values=row)
        season = SEASONS[len(totals)]
        if name.startswith("Total "):
            assert name.lower().startswith("total " + season), name
            assert np.array_equal(np.sum(group, axis=0), amount)
            totals.append(amount)
            group = []
            key = season
        else:
            group.append(amount)
            key = crop_id(name=name, season=season)
        assert key not in amounts
        amounts[key] = amount
    assert len(totals) == 4 and not group
    assert np.array_equal(np.sum(totals, axis=0), amounts["all"])
    anomalies = [key for key, (a, b, c) in amounts.items() if not a >= b >= c]
    assert anomalies == {"2019": ["summer-soybean"], "2020": ["winter-chickpeas"]}.get(year, [])
    fields = text(year=year, page=page - 11)
    assert any("Quantity: Thousand M3" in t for t in fields)
    areas: dict[str, list[int]] = {}
    total = [amounts["all"][2], *[row[2] for row in reversed(totals)]]
    for name, row in numeric(lines=fields, size=5):
        if name == "G.Total":
            assert integers(values=row) == total
            continue
        if name.lower().endswith("egypt"):
            continue
        iso = CODES[name.lower()]
        assert iso not in areas and sum(row[1:]) == row[0]
        areas[iso] = integers(values=[row[0], *reversed(row[1:])])
    assert len(areas) == 22
    # In 2020 the individual governorates sum to 3,000 m³ more than the bulletin's total.
    assert list(np.sum(list(areas.values()), axis=0) - [total[0], *reversed(total[1:])]) == (
        [3, 0, 3, 0, 0] if year == "2020" else [0] * 5
    )
    print(year, len(amounts) - 5, "crop-season pairs", len(areas), "governorates", anomalies)
    return {"page": page, "flows": amounts, "fields": areas}


def technologies(*, flood: dict[str, list[int]]) -> dict[str, list[int]]:
    result: dict[str, list[int]] = {}
    for number, season in enumerate(SEASONS, start=64):
        rows = numeric(lines=text(year="2020", page=number), size=7)
        block: list[list[int]] = []
        for name, raw in rows[1:]:
            key = crop_id(name=name, season=season)
            numbers = integers(values=raw)
            drip, sprinkle, base = numbers[2], numbers[5], numbers[6]
            assert key not in result and base == flood[key][2]
            assert 0 < drip < sprinkle < base
            # Independently subtract the printed volumes. A few difference
            # columns are off by one unit (1,000 m³) after rounding.
            assert abs((base - drip) - numbers[1]) <= 1 and abs((base - sprinkle) - numbers[4]) <= 1
            result[key] = [base, sprinkle, drip]
            block.append(result[key])
        row = integers(values=rows[0][1])
        assert np.array_equal(np.sum(block, axis=0), [row[6], row[5], row[2]])
    assert len(result) == 33
    return result


def yield_cases(*, systems: dict[str, list[int]]) -> dict[str, int]:
    # Tables 42–44 hold output fixed. Use their six unambiguously named crops.
    # "Fully" lacks a crop name and does not enter the productivity calculation.
    result: dict[str, int] = {}
    for method in range(3):
        data = numeric(lines=text(year="2020", page=69 + method), size=3)
        assert len(data) == 8 and sum(v[2] for k, v in data[1:]) == data[0][1][2]
        for name, row in data[1:]:
            if name == "Fully":
                continue
            key = crop_id(name=name, season="winter" if name in {"Wheat", "Sugar Beet"} else "summer")
            assert abs(systems[key][method] / 1000 - row[1]) < 1.01
            assert row[2].is_integer()
            assert result.setdefault(key, int(row[2])) == row[2]
    assert len(result) == 6
    return result


def reuse() -> dict[str, object]:
    # The table spans August to July despite a calendar-year bulletin.
    lines = text(year="2020", page=55)
    assert any("August 2019" in item for item in lines) and any("January 2020" in item for item in lines)
    data = numeric(lines=[re.sub(r"\b(?:2019|2020)\b", "", s).strip() for s in lines], size=8)
    total = integers(values=data[0][1])
    monthly = [integers(values=row) for key, row in data[1:]]
    assert len(monthly) == 12 and np.array_equal(np.sum(monthly, axis=0), total)
    assert all(row[0] == sum(row[1:]) for row in monthly)
    names = ["GZ", "BH", "KFS", "GH", "MNF", "DK", "SHR"]
    return {
        "areas": dict(zip(names, total[1:], strict=True)),
        "monthly": [r[0] for r in monthly],
        "total": total[0],
    }


def municipal() -> dict[str, object]:
    years: dict[str, list[list[float]]] = {}
    for date in ("2022/23", "2023/24"):
        records = [row for _, row in numeric(lines=text(year=date, page=21), size=10)]
        assert len(records) == 4
        # In 2022/23 both the agencies and the four sources sum to 11,287.1.
        # The printed total is 11,287.5. Store both without allocating this residual.
        delta = 0.4 if date == "2022/23" else 0.0
        for i, row in enumerate(records):
            assert abs(sum(row[2::2]) + (delta if i == 0 else 0.0) - row[0]) < 0.001
            assert sum(row[3::2]) == row[1]
        base = records[0].copy()
        base[0] -= delta
        assert np.allclose(np.sum(records[1:], axis=0), base, rtol=0, atol=0.001)
        years[date] = records
    # Annex for the holding company. Each technology reports annual volume,
    # actual and design daily rate, and station count, in that exact order.
    entries = numeric(lines=text(year="2023/24", page=30), size=18)
    group = entries[0][1]
    companies = {CODES[key.lower()]: v for key, v in entries[1:]}
    assert set(companies) == NAMES.keys()
    for item in companies.values():
        assert abs(sum(item[2::4]) - item[0]) < 0.001 and sum(item[5::4]) == item[1]
    assert np.allclose(np.sum(list(companies.values()), axis=0), group, rtol=0, atol=0.001)
    assert (
        group[:2] + [x for start in range(2, 18, 4) for x in (group[start], group[start + 3])]
        == years["2023/24"][1]
    )
    # Table 17's printed city rows span lines. Only recover desalination,
    # whose city-level values can all be reconciled with the agency subtotal.
    cities = text(year="2023/24", page=37)
    selected = {
        "Port Said East Port Said": "PTS",
        "Dakahlia New Mansoura": "DK",
        "Matrouh Tourist villages": "MT",
        "El Alamein": "MT",
        "Menoufia Sadat": "MNF",
    }
    new: dict[str, list[float]] = {}
    for name, key in selected.items():
        relevant = [s for s in cities if s.startswith(name + " ")]
        assert len(relevant) == 1
        series = numeric(lines=relevant, size=8 if name == "El Alamein" else 10)
        values = series[0][1][-6:-2]
        new[key] = [round(a + b, 1) for a, b in zip(new.get(key, [0.0] * 4), values, strict=True)]
    assert np.allclose(np.sum(list(new.values()), axis=0), years["2023/24"][3][2:6], rtol=0, atol=0.001)
    assert years["2023/24"][2][2:6] == [0] * 4
    return {"totals": years, "holding": companies, "capacity": group, "urban": new}


def geography() -> None:
    raw = fetch(name="eg27.geojson", url=GEOMETRY)
    assert sha256(raw.read_bytes()).hexdigest().startswith("334a827ef98d151dead5")
    paths: dict[str, str] = {}
    # Equirectangular projection with the standard parallel through 27° N.
    for feature in json.loads(raw.read_text())["features"]:
        iso = feature["properties"]["shapeISO"].removeprefix("EG-")
        path = ""
        for polygon in get_parts(shape(feature["geometry"])):
            for ring in [polygon.exterior, *polygon.interiors]:
                points: list[tuple[int, int]] = []
                for lon, lat, *_ in ring.coords:
                    assert 24 < lon < 38 and 21 < lat < 33
                    point = round((lon - 24.5) * 89.1), round((31.9 - lat) * 100)
                    if not points or point != points[-1]:
                        points.append(point)
                if len(points) > 3:
                    path += "M" + " ".join(f"{x},{y}" for x, y in points[:-1]) + "Z"
        assert path and iso not in paths
        paths[iso] = path
    assert paths.keys() == NAMES.keys()
    publish(
        path="egypt/boundaries.json",
        data={
            "source": GEOMETRY,
            "credit": "© OpenStreetMap contributors via Wambacher and geoBoundaries · 2017",
            "license": "ODbL 1.0",
            "licenseUrl": "https://opendatacommons.org/licenses/odbl/1-0/",
            "paths": paths,
        },
    )


def main() -> None:
    calendar = {year: irrigation(year=year) for year in PAGES}
    flows = calendar["2020"]["flows"]
    assert isinstance(flows, dict)
    systems = technologies(flood=flows)
    data = {
        "editions": {k: BASE + url for k, (_, url, _) in FILES.items()},
        "areas": NAMES,
        "irrigation": calendar,
        "systems": systems,
        "output": yield_cases(systems=systems),
        "drain": reuse(),
        "municipal": municipal(),
    }
    geography()
    publish(path="egypt/water.json", data=data)


if __name__ == "__main__":
    main()
