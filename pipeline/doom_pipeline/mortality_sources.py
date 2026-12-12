"""Cross-check published WDI baseline years against the UN WPP 2024 estimates."""

import argparse
import csv
import gzip
import hashlib
import json
import math
from pathlib import Path
from typing import TypedDict

from doom_pipeline.population import BASE, DATA, ROOT

FILE = "wpp.csv.gz"
YEARS = (2020, 2021, 2022, 2023)
STUDY = ROOT / "research/astra/national"


class Place(TypedDict):
    name: str
    life: list[float]


def extract(*, cache: Path, places: set[str]) -> dict[str, Place]:
    path = cache / FILE
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != DATA[FILE][1]:
            raise ValueError(f"{path} differs from reviewed WPP version")
    values: dict[str, dict[int, float]] = {}
    names: dict[str, str] = {}
    with gzip.open(path, mode="rt", encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            # Medium labels the whole time series. Only years through 2023 are estimates.
            if row["Variant"] != "Medium" or row["LocTypeName"] != "Country/Area":
                continue
            iso, year = row["ISO3_code"], int(row["Time"])
            if iso not in places or year not in YEARS:
                continue
            if year in values.setdefault(iso, {}):
                raise ValueError(f"Duplicated UN estimate for {iso} in {year}")
            if row["Location"] != names.setdefault(iso, row["Location"]):
                raise ValueError(f"Changed place for {iso}")
            life = float(row["LEx"])
            if not math.isfinite(life) or life <= 0:
                raise ValueError(f"Invalid UN life expectancy for {iso} in {year}")
            values[iso][year] = life

    if values.keys() != places - {"CHI"} or any(series.keys() != set(YEARS) for series in values.values()):
        raise ValueError("Check unmatched codes or missing UN estimates")
    return {iso: Place(name=names[iso], life=[values[iso][year] for year in YEARS]) for iso in sorted(values)}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=STUDY / "sources.json")
    args = parser.parse_args()
    places = set(json.loads((STUDY / "history.json").read_text(encoding="utf-8")))
    filename, digest = DATA[FILE]
    countries = extract(cache=args.cache, places=places)
    data = {
        "source": "United Nations, Department of Economic and Social Affairs, Population Division (2024). World Population Prospects 2024.",
        "url": "https://population.un.org/wpp/",
        "method": "https://population.un.org/wpp/assets/Files/WPP2024_Methodology.pdf#page=10",
        "releaseNote": "https://population.un.org/wpp/assets/Files/WPP2024_Release-Note.pdf#page=3",
        "license": "https://creativecommons.org/licenses/by/3.0/igo/",
        "download": BASE + filename,
        "sha256": digest,
        "retrieved": "2026-12-11",
        "measure": "LEx · Estimated life expectancy at birth · Both sexes · Years",
        "years": YEARS,
        "unmatched": sorted(places - countries.keys()),
        "comparison": "Join by code and year. Difference in years equals World Bank minus UN. Shared inputs are possible.",
        "countries": countries,
    }
    args.output.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
