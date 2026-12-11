"""Extract annual dietary energy availability from the pinned FAO food balances."""

import argparse
import csv
import json
import math
from pathlib import Path
from typing import TypedDict
from zipfile import ZipFile

from doom_pipeline.balances import DOWNLOADS, FBS_URL, FOOD_UNITS, RETRIEVED, ROOT, STATUS, cached

OUTPUT = ROOT / "src/data/atlas/supply-history.json"
FOOD = next(source for source in DOWNLOADS if source.file == "food.zip")


class Supply(TypedDict):
    name: str
    series: dict[int, tuple[float, str]]


def history(*, directory: Path) -> dict[str, Supply]:
    iso: list[list[str]] = json.loads((ROOT / "node_modules/i18n-iso-countries/codes.json").read_bytes())
    areas = {row[2]: row[1] for row in iso}
    observations: dict[str, Supply] = {}
    with ZipFile(cached(directory=directory, source=FOOD)) as archive:
        (member,) = [name for name in archive.namelist() if name.endswith("_(Normalized).csv")]
        with archive.open(member) as binary:
            # One line per row in this archive. Skip unrelated foods before parsing the CSV.
            lines = (line.decode("latin-1") for line in binary if b'"2901"' in line and b'"664"' in line)
            for record in csv.reader(lines):
                if record[3] != "2901" or record[6] != "664":
                    continue
                iso3 = areas.get(record[1].removeprefix("'"))
                if not iso3 or record[12] in {"L", "M"} or not record[11]:
                    continue
                year = int(record[9])
                value = float(record[11])
                if (record[5] != "Grand Total" or record[10] != FOOD_UNITS["kcal"] or record[12] not in STATUS
                        or not 2010 <= year <= 2024 or not math.isfinite(value) or value <= 0):
                    raise ValueError(f"Unexpected dietary supply record {record}")
                area = observations.setdefault(iso3, {"name": record[2].replace(";", ","), "series": {}})
                if year in area["series"]:
                    raise ValueError(f"Duplicate dietary supply for {iso3} in {year}")
                area["series"][year] = (value, record[12])
    if not {"CHN", "EGY", "FRA"} <= observations.keys() or "WLD" in observations:
        raise ValueError("Check dietary supply coverage")
    return observations


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--out", type=Path, default=OUTPUT)
    args = parser.parse_args()
    countries = history(directory=args.cache)
    flags = {flag for area in countries.values() for _, flag in area["series"].values()}
    result = {
        "countries": countries, "source": vars(FOOD), "retrieved": RETRIEVED, "url": FBS_URL,
        "unit": FOOD_UNITS["kcal"], "status": {flag: STATUS[flag] for flag in flags},
    }
    args.out.parent.mkdir(exist_ok=True, parents=True)
    args.out.write_text(json.dumps(result, sort_keys=True, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n")
    print(f"Dietary energy supply for {len(countries)} countries and territories")


if __name__ == "__main__":
    main()
