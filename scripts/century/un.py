# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5", "country-converter==1.3.1"]
# ///
"""What the United Nations expected of each country in 2000: the change from 2000 to 2023 in its 2000 revision, medium variant.

uv run scripts/century/un.py --revision <folder> --out src/data/century/world/un-2000.json

<folder> holds WPP2000_Period_Indicators_Medium.csv and WPP2000_TotalPopulationBySex.csv from
https://population.un.org/wpp/assets/Excel%20Files/5_Archive/WPP2000-CSV-data.zip

Births per woman, years of life and child deaths were printed for five years at a time, from the middle of one year to the middle of another. They are read
at the middle of 2000 and of 2023 by a straight line between the centres of these periods. Changes are differences for births and life, and differences
of logarithms for people and child deaths. The engine is scored against the same countries (scoreOf in src/model/century/replay.ts).
"""

import argparse
import json
from pathlib import Path

import country_converter as coco
import numpy as np
import pandas as pd

FIRST, LAST = 2000, 2023
MEASURES: dict[str, tuple[str, bool]] = {"life": ("LEx", False), "fertility": ("TFR", False), "child": ("Q5", True)}


def change(*, years: pd.Series, values: pd.Series, logarithm: bool) -> float:
    """From the middle of the first year to the middle of the last."""
    start, end = np.interp([FIRST + 0.5, LAST + 0.5], years.to_numpy(), values.to_numpy())
    return float(np.log(end / start) if logarithm else end - start)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--revision", type=Path, required=True)
    parser.add_argument("--starts", type=Path, default=Path("src/data/century/starts/2000.json"))
    parser.add_argument("--out", type=Path, required=True)
    options = parser.parse_args()
    rates = pd.read_csv(options.revision / "WPP2000_Period_Indicators_Medium.csv", encoding="latin-1")
    people = pd.read_csv(options.revision / "WPP2000_TotalPopulationBySex.csv", encoding="latin-1")
    people = people[people["Variant"].str.lower() == "medium"]
    wanted = [country["iso3"] for country in json.loads(options.starts.read_text())["countries"]]
    numbers = dict(zip(wanted, coco.convert(names=wanted, src="ISO3", to="ISOnumeric", not_found=None), strict=True))
    changes: dict[str, dict[str, float]] = {}
    for iso3, number in numbers.items():
        own, counted = rates[rates["LocID"] == number].sort_values("MidPeriod"), people[people["LocID"] == number].sort_values("Time")
        if own.empty or counted.empty:
            continue
        row = {name: change(years=own["MidPeriod"], values=own[column], logarithm=logarithm) for name, (column, logarithm) in MEASURES.items()}
        row["pop"] = change(years=counted["Time"] + 0.5, values=counted["PopTotal"], logarithm=True)
        changes[iso3] = {name: round(value, 4) for name, value in row.items()}
    about = (
        "What the United Nations expected in its 2000 revision, medium variant: the change of each country from the middle of 2000 to the middle of 2023. "
        "life in years, fertility in births per woman, child (deaths under five per 1,000 births) and pop as differences of logarithms. Written by scripts/century/un.py."
    )
    source = "https://population.un.org/wpp/assets/Excel%20Files/5_Archive/WPP2000-CSV-data.zip"
    lines = ",\n".join(f'"{iso3}":{json.dumps(row, separators=(",", ":"))}' for iso3, row in sorted(changes.items()))
    options.out.write_text(f'{{"about":{json.dumps(about)},"source":"{source}","start":{FIRST},"last":{LAST},"changes":{{\n{lines}\n}}}}\n')
    print(len(changes), "countries;", "without:", [iso3 for iso3 in wanted if iso3 not in changes])


if __name__ == "__main__":
    main()
