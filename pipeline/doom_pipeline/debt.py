"""One Eurostat vintage for annual debt, interest, net lending and nominal GDP."""

import argparse
import hashlib
import json
from pathlib import Path
from typing import TypedDict
import urllib.request

BASE = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10dd_edpt1?lang=en&"
URLS = {
    "ratio": BASE + "sector=S13&freq=A&unit=PC_GDP",
    "national": BASE + "sector=S13&freq=A&unit=MIO_NAC",
    "gdp": BASE + "freq=A&unit=MIO_NAC&na_item=B1GQ",
}
# Hash canonical JSON since JSON-stat may return its sparse cells in different orders.
DIGESTS = {
    "ratio": "ad90e1f8b2c202d88c56aea7d6797e70e6d2dab198425386dd92385d79eaa0f6",
    "national": "09a6dfd35d5d2b25545cbad9e0bd38bde65534a592c218a25d461ea16251ab4d",
    "gdp": "7081259236c1e4723866d958c3fd19fb8f503b13e24bf9ced0614e859cb4ab7b",
}
UPDATED = "2026-10-21T11:00:00+0200"
CODES = {
    "BE": "BEL", "BG": "BGR", "CZ": "CZE", "DK": "DNK", "DE": "DEU", "EE": "EST",
    "IE": "IRL", "EL": "GRC", "ES": "ESP", "FR": "FRA", "HR": "HRV", "IT": "ITA",
    "CY": "CYP", "LV": "LVA", "LT": "LTU", "LU": "LUX", "HU": "HUN", "MT": "MLT",
    "NL": "NLD", "AT": "AUT", "PL": "POL", "PT": "PRT", "RO": "ROU", "SI": "SVN",
    "SK": "SVK", "FI": "FIN", "SE": "SWE",
}


class Dimension(TypedDict):
    category: dict[str, dict[str, int]]


class Dataset(TypedDict):
    updated: str
    id: list[str]
    size: list[int]
    dimension: dict[str, Dimension]
    value: dict[str, float]
    status: dict[str, str]


def dataset(*, directory: Path, key: str) -> Dataset:
    path = directory / (key + ".json")
    if not path.exists():
        with urllib.request.urlopen(url=URLS[key], timeout=120) as response:
            raw = response.read()
    else:
        raw = path.read_bytes()
    source: Dataset = json.loads(raw)
    canonical = json.dumps(source, separators=(",", ":"), sort_keys=True).encode()
    if hashlib.sha256(canonical).hexdigest() != DIGESTS[key] or source["updated"] != UPDATED:
        raise ValueError(f"{key} differs from the reviewed Eurostat release")
    if not path.exists():
        path.write_bytes(raw)
    return source


def cell(*, source: Dataset, unit: str, geo: str, year: int, item: str) -> tuple[float | None, str]:
    keys = {
        "freq": "A", "unit": unit, "sector": "S1" if item == "B1GQ" else "S13",
        "na_item": item, "geo": geo, "time": str(year),
    }
    index = 0
    for axis, length in zip(source["id"], source["size"], strict=True):
        index = index * length + source["dimension"][axis]["category"]["index"][keys[axis]]
    return source["value"].get(str(index)), source["status"].get(str(index), "")


def generate(*, directory: Path, output: Path) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    inputs = {key: dataset(directory=directory, key=key) for key in URLS}
    fields = {
        "ratio": ("ratio", "GD"), "stock": ("national", "GD"),
        "balance": ("national", "B9"), "interest": ("national", "D41PAY"), "gdp": ("gdp", "B1GQ"),
    }
    countries: dict[str, list[dict[str, object]]] = {}
    for geo, iso in CODES.items():
        rows: list[dict[str, object]] = []
        for year in range(1995, 2026):
            row: dict[str, object] = {"year": year}
            for name, (key, item) in fields.items():
                value, flag = cell(
                    source=inputs[key], unit="PC_GDP" if key == "ratio" else "MIO_NAC",
                    geo=geo, year=year, item=item,
                )
                if flag and flag != "b":
                    raise ValueError(f"Unknown Eurostat flag {flag} for {iso}")
                if flag:
                    row["break"] = True
                if value is not None:
                    row[name] = value
            if "ratio" in row:
                rows.append(row)
        countries[iso] = rows
    data = {
        "source": "Eurostat · gov_10dd_edpt1", "url": "https://doi.org/10.2908/GOV_10DD_EDPT1",
        "updated": UPDATED, "retrieved": "2026-12-11",
        "urls": URLS, "sha256": DIGESTS, "countries": countries,
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n", encoding="utf-8")
    print(f"{len(countries)} members and {sum(map(len, countries.values()))} annual debt ratios")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", required=True, type=Path)
    parser.add_argument("--output", type=Path, default=Path("../src/data/atlas/debt.json"))
    args = parser.parse_args()
    generate(directory=args.cache, output=args.output)
