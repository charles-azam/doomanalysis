"""Reproduce the world liquids account from the atlas EIA release."""

import argparse
import csv
import json
import math
from pathlib import Path

from doom_pipeline.balances import DOWNLOADS, ROOT, cached

SOURCE = next(s for s in DOWNLOADS if s.file == "petroleum.csv")
OUTPUT = ROOT / "src/data/atlas/oil.json"
PRODUCTS = {
    "petroleum and other liquids": "total",
    "motor gasoline": "gasoline",
    "distillate fuel oil": "distillate",
    "jet fuel": "jet",
    "Liquefied Petroleum Gases": "lpg",
    "kerosene": "kerosene",
    "residual fuel oil": "residual",
    "other petroleum liquids": "other",
}


def build(*, path: Path) -> dict[str, object]:
    series: dict[int, dict[str, float]] = {}
    with path.open(encoding="utf-8-sig", newline="") as stream:
        for record in csv.DictReader(stream):
            if (record["GEOGRAPHY"] != "World" or record["UNIT"] != "MBPD" or record["ACTIVITY"] != "consumption"
                    or record["PRODUCT"] not in PRODUCTS):
                continue
            year = int(record["DATE"][-4:])
            if not 2000 <= year <= 2025:
                continue
            if record["SOURCE_NAME"] != "Energy Information Administration, United States" or record["NOTE"] != "Derived":
                raise ValueError(f"Check source attribution for {record}")
            key = PRODUCTS[record["PRODUCT"]]
            row = series.setdefault(year, {})
            value = float(record["DATAVALUE_UNROUNDED"])
            if key in row or not math.isfinite(value) or value < 0:
                raise ValueError(f"Invalid record {record}")
            row[key] = value
    for year in range(2000, 2026):
        row = series[year]
        if set(row) != set(PRODUCTS.values()) or abs(sum(row.values()) - 2 * row["total"]) > 0.5:
            raise ValueError(f"Check EIA component reconciliation for {year}")
    return {"series": series, "source": vars(SOURCE), "unit": "thousand barrels/day", "status": "Derived"}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--out", type=Path, default=OUTPUT)
    args = parser.parse_args()
    result = build(path=cached(directory=args.cache, source=SOURCE))
    args.out.write_text(json.dumps(result, sort_keys=True, allow_nan=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
