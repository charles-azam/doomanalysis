"""Extract EIA international annual electricity histories using the existing atlas cache."""

import argparse
import csv
import json
import math
from pathlib import Path
from typing import TypedDict

from doom_pipeline.balances import EIA_URL, ROOT, Snapshot, cached

OUTPUT = ROOT / "src/data/atlas/power.json"
SOURCE = Snapshot(
    file="electricity_annual.csv",
    url=EIA_URL + "csv/electricity_annual.csv",
    release="2026-11-19",
    sha256="d1830e20b062c8d67dc50c62117c5dc0fc73579ce57593c6bba77829a0b93b26",
)
ACTIVITIES = {"capacity": "capacity", "generation": "generation", "consumption": "consumption",
              "distribution losses": "losses", "imports": "imports", "exports": "exports"}
IGNORE = {"Wake Island", "Netherlands Antilles", "Former Serbia and Montenegro", "U.S. Pacific Islands", "Antarctica"}


class Observation(TypedDict):
    year: int
    values: dict[str, float]
    estimates: list[str]


def names() -> dict[str, str]:
    directory = ROOT / "node_modules/i18n-iso-countries"
    iso: list[list[str]] = json.loads((directory / "codes.json").read_bytes())
    labels: dict[str, str | list[str]] = json.loads((directory / "langs/en.json").read_bytes())["countries"]
    result: dict[str, str] = {}
    for row in iso:
        aliases = labels[row[0]]
        for name in [aliases] if isinstance(aliases, str) else aliases:
            result[name] = row[1]
    result.update({
        "The Bahamas": "BHS", "Burma": "MMR", "Brunei": "BRN", "Congo-Brazzaville": "COG",
        "Congo-Kinshasa": "COD", "Cabo Verde": "CPV", "Falkland Islands": "FLK", "Micronesia": "FSM",
        "Gambia, The": "GMB", "Laos": "LAO", "Macau": "MAC", "Moldova": "MDA", "Palestinian Territories": "PSE",
        "Syria": "SYR", "Turkiye": "TUR", "Saint Vincent/Grenadines": "VCT", "British Virgin Islands": "VGB",
        "U.S. Virgin Islands": "VIR", "World": "WLD",
    })
    return result


def build(*, path: Path) -> dict[str, object]:
    iso_by_name = names()
    countries: dict[str, dict[int, Observation]] = {}
    labels: dict[str, str] = {}
    with path.open(encoding="utf-8-sig", newline="") as stream:
        for record in csv.DictReader(stream):
            if (record["PRODUCT"] != "electricity" or record["UNIT"] not in {"MMKW", "BKWH"}
                    or record["SOURCE_NAME"] != "Energy Information Administration, United States"):
                continue
            year = int(record["DATE"][-4:])
            area = record["GEOGRAPHY"].strip()
            if not 2000 <= year <= 2025 or area in IGNORE or (year < 2012 and area in {"Sudan", "South Sudan"}):
                continue
            if record["NOTE"] in {"Data are included elsewhere for this time period", "No Data"}:
                continue
            iso = iso_by_name[area]
            key = ACTIVITIES[record["ACTIVITY"]]
            unit = "MMKW" if key == "capacity" else "BKWH"
            if record["UNIT"] != unit or record["FREQUENCY"] != "A":
                raise ValueError(f"Unexpected electricity unit or period in {record}")
            labels[iso] = area
            row = countries.setdefault(iso, {}).setdefault(year, {"year": year, "values": {}, "estimates": []})
            value = float(record["DATAVALUE_UNROUNDED"])
            if key in row["values"] or not math.isfinite(value):
                raise ValueError(f"Invalid electricity record {record}")
            row["values"][key] = value
            if record["NOTE"] == "EIA estimates based on time series analysis":
                row["estimates"].append(key)
            elif record["NOTE"]:
                raise ValueError(f"Review source status in {record}")
    for iso, dates in countries.items():
        for year, row in dates.items():
            v = row["values"]
            if {"generation", "imports", "exports", "consumption", "losses"} <= v.keys():
                error = v["generation"] + v["imports"] - v["exports"] - v["consumption"] - v["losses"]
                if abs(error) > 0.000001:
                    raise ValueError(f"Unbalanced electricity {iso} {year} {error}")
    return {
        "countries": {iso: [dates[y] for y in sorted(dates)] for iso, dates in countries.items()},
        "names": labels, "source": {**vars(SOURCE), "retrieved": "2026-12-12"},
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--out", type=Path, default=OUTPUT)
    args = parser.parse_args()
    result = build(path=cached(directory=args.cache, source=SOURCE))
    args.out.parent.mkdir(exist_ok=True, parents=True)
    args.out.write_text(json.dumps(result, sort_keys=True, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n")
    print(f"EIA electricity series saved to {args.out}")


if __name__ == "__main__":
    main()
