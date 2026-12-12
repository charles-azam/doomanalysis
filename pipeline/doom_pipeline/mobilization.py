# /// script
# requires-python = ">=3.13,<3.14"
# dependencies = ["pyreadr==0.5.9", "polars==2.2.0"]
# ///
"""Project the first release's outcome fields without refitting. See research/v1/mobilization.md."""

import argparse
import csv
import hashlib
import math
from pathlib import Path

import polars as pl
import pyreadr


def integer(*, value: float | None, rating: bool) -> int | str:
    if value is None or math.isnan(value):
        return "NA"
    if not math.isfinite(value) or int(value) != value or value < 0 or (rating and value > 4):
        raise ValueError(f"Unexpected expert count or ordinal rating {value}")
    return int(value)


def extract(*, source: Path, sha256: str, version: int, out: Path) -> None:
    if hashlib.sha256(source.read_bytes()).hexdigest() != sha256:
        raise ValueError("Check release checksum")
    data: pl.DataFrame = pyreadr.read_r(path=str(source), output_format="polars")["vdem"]
    year = version + 2009
    if data["year"].max() != year:
        raise ValueError(f"Expected last year {year}")
    columns = ["country_text_id", "year", "v2csantimv_ord", "v2csantimv_nr"]
    records = data.filter(pl.col("year") == year).select(*columns).sort("country_text_id")
    if records.height == 0 or records["country_text_id"].n_unique() != records.height:
        raise ValueError("Missing or repeated source keys")
    with out.open(mode="x", encoding="utf-8", newline="") as file:
        writer = csv.writer(file, lineterminator="\n")
        writer.writerow(columns)
        for iso, _, rating, experts in records.iter_rows():
            writer.writerow([iso, year, integer(value=rating, rating=True), integer(value=experts, rating=False)])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--sha256", required=True)
    parser.add_argument("--version", type=int, required=True, choices=[16, 18])
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    extract(source=args.source, sha256=args.sha256, version=args.version, out=args.out)
