"""UN WPP 2024 estimates and medium projections by publication area, July population in people."""

import argparse
import csv
from dataclasses import asdict, dataclass, field
import gzip
import hashlib
import json
from pathlib import Path
import shutil
import urllib.request
from collections.abc import Iterator

ROOT = Path(__file__).resolve().parents[2]
BASE = "https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/"
DATA = {
    "wpp.csv.gz": ("WPP2024_Demographic_Indicators_Medium.csv.gz", "286ac36bb1415e2e1ade03acfef0a29f0e4c087e2f78e38c48f50c5df89082bc"),
    "wpp-age.csv.gz": ("WPP2024_PopulationByAge5GroupSex_Medium.csv.gz", "a04d7d1486a5eb2832cc812d599448f0a71e8ac9e1e7e6fa4066673d6a2487cd"),
}
YEARS = (1950, 1975, 2000, 2010, 2020, 2023, 2024, 2030, 2040, 2050, 2075, 2100)


@dataclass
class Entry:
    year: int
    population: int
    medianAge: float
    fertility: float
    births: int
    deaths: int
    migration: int
    children: int = 0
    adults: int = 0
    older: int = 0


@dataclass
class Area:
    name: str
    series: list[Entry] = field(default_factory=list)


def records(*, cache: Path, key: str) -> Iterator[dict[str, str]]:
    file, digest = DATA[key]
    destination = cache / key
    path = destination if destination.exists() else destination.with_suffix(".part")
    if path != destination:
        cache.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(url=BASE + file, timeout=180) as source, path.open("wb") as stream:
            shutil.copyfileobj(fsrc=source, fdst=stream)
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != digest:
            raise ValueError(f"{path} differs from reviewed WPP version")
    if path != destination:
        path.replace(destination)
    with gzip.open(destination, mode="rt", encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            if row["Variant"] == "Medium" and row["LocTypeName"] in ("Country/Area", "World") and int(row["Time"]) in YEARS:
                yield row


def people(*, value: str) -> int:
    return round(float(value) * 1000)


def code(*, row: dict[str, str]) -> str:
    return "WLD" if row["LocTypeName"] == "World" else row["ISO3_code"]


def build(*, cache: Path) -> dict[str, Area]:
    areas: dict[str, Area] = {}
    years: dict[tuple[str, int], Entry] = {}
    for row in records(cache=cache, key="wpp.csv.gz"):
        iso, year = code(row=row), int(row["Time"])
        if (iso, year) in years or len(iso) != 3:
            raise ValueError(f"Bad WPP key {iso} {year}")
        entry = Entry(year=year, population=people(value=row["TPopulation1July"]), medianAge=float(row["MedianAgePop"]),
                      fertility=float(row["TFR"]), births=people(value=row["Births"]), deaths=people(value=row["Deaths"]),
                      migration=people(value=row["NetMigrations"]))
        years[iso, year] = entry
        areas.setdefault(iso, Area(name=row["Location"])).series.append(entry)
    seen: set[tuple[str, int, int]] = set()
    for row in records(cache=cache, key="wpp-age.csv.gz"):
        iso, year, age = code(row=row), int(row["Time"]), int(row["AgeGrpStart"])
        if (iso, year, age) in seen or age not in range(0, 101, 5):
            raise ValueError(f"Bad age bracket {iso} {year} {age}")
        seen.add((iso, year, age))
        entry = years[iso, year]
        size = people(value=row["PopTotal"])
        if age < 15:
            entry.children += size
        elif age < 65:
            entry.adults += size
        else:
            entry.older += size
    if len(areas) != 238 or len(years) != len(areas) * len(YEARS) or len(seen) != 21 * len(years):
        raise ValueError("Incomplete WPP geography, age or year coverage")
    for area in areas.values():
        area.series.sort(key=lambda row: row.year)
        for entry in area.series:
            # 21 independently rounded age bands and one total, each to the nearest person.
            if abs(entry.children + entry.adults + entry.older - entry.population) > 11:
                raise ValueError(f"Age counts do not reconcile for {area.name} in {entry.year}")
    return areas


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ROOT / "src/data/atlas/population.json")
    args = parser.parse_args()
    areas = build(cache=args.cache)
    data = {
        "source": "United Nations, Department of Economic and Social Affairs, Population Division (2024). World Population Prospects 2024.",
        "url": "https://population.un.org/wpp/", "retrieved": "2026-12-11",
        "files": [{"url": BASE + file, "sha256": digest} for file, digest in DATA.values()],
        "lastEstimate": 2023,
        "countries": {iso: asdict(area) for iso, area in sorted(areas.items())},
    }
    args.output.parent.mkdir(exist_ok=True, parents=True)
    args.output.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(areas)} areas including World, {len(YEARS)} dates each")


if __name__ == "__main__":
    main()
