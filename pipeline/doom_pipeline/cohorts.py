"""Lower bound on the share of the projected world population born by July 2026."""

import argparse
from collections.abc import Iterator
import csv
import gzip
import hashlib
import json
from pathlib import Path

from doom_pipeline.population import BASE, DATA, ROOT, people

REFERENCE = 2026
YEARS = range(REFERENCE + 1, 2051)
AGES = range(0, 101, 5)


def world(*, cache: Path, key: str) -> Iterator[dict[str, str]]:
    # The atlas extract samples twelve dates. Read annual rows from the same
    # two pinned archives locally, without updating the atlas or using the network.
    path = cache / key
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != DATA[key][1]:
            raise ValueError(f"{path} differs from reviewed WPP version")
    with gzip.open(path, mode="rt", encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            if row["Variant"] == "Medium" and row["LocTypeName"] == "World" and int(row["Time"]) in YEARS:
                yield row


def extract(*, cache: Path) -> list[dict[str, int | float]]:
    totals: dict[int, int] = {}
    groups: dict[int, dict[int, int]] = {year: {} for year in YEARS}
    for row in world(cache=cache, key="wpp.csv.gz"):
        year = int(row["Time"])
        if year in totals:
            raise ValueError(f"Duplicated world population in {year}")
        totals[year] = people(value=row["TPopulation1July"])
    for row in world(cache=cache, key="wpp-age.csv.gz"):
        year, age = int(row["Time"]), int(row["AgeGrpStart"])
        if age in groups[year] or float(row["MidPeriod"]) != year + 0.5:
            raise ValueError(f"Unexpected age record in {year} at {age}")
        groups[year][age] = people(value=row["PopTotal"])

    result: list[dict[str, int | float]] = []
    for year, bands in groups.items():
        population = totals.get(year, 0)
        if bands.keys() != set(AGES) or population <= 0 or min(bands.values()) < 0:
            raise ValueError(f"Incomplete WPP coverage in {year}")
        # As in population.py, allow independent rounding of 21 bands and one total.
        if abs(sum(bands.values()) - population) > 11:
            raise ValueError(f"Age bands do not reconcile in {year}")
        # A person aged at least (year - 2026) on July 1 was born by July 1,
        # 2026. Exclude the whole straddling band instead of assuming a uniform
        # age distribution. The resulting bound steps down at five-year intervals.
        minimum = min(age for age in AGES if age >= year - REFERENCE)
        included = sum(count for age, count in bands.items() if age >= minimum)
        result.append({
            "year": year, "minAge": minimum, "people": included, "population": population,
            "percent": 100 * included / population,
        })
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ROOT / "research/astra/national/cohorts.json")
    args = parser.parse_args()
    data = {
        "source": "United Nations, Department of Economic and Social Affairs, Population Division (2024). World Population Prospects 2024.",
        "url": "https://population.un.org/wpp/", "retrieved": "2026-12-11",
        "license": "https://creativecommons.org/licenses/by/3.0/igo/",
        "files": [{"url": BASE + file, "sha256": digest} for file, digest in DATA.values()],
        "asOf": f"{REFERENCE}-07-01",
        "method": "World, medium projection, 1 July. Sum complete age groups born by the reference date. Divide by the UN world total. Counts in people. The share is a lower bound within this projection.",
        "rows": extract(cache=args.cache),
    }
    args.output.write_text(json.dumps(data, indent=2, allow_nan=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
