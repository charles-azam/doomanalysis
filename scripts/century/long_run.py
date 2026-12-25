# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5"]
# ///
"""How fast the middle country grew before the record of the panel begins, and how much of a pace lasts, told from the years before 1980 alone.

uv run scripts/century/long_run.py --raw <raw> --out src/data/century/long-run.json

The Maddison Project has incomes for many countries in 1870 and in 1950. Their middle growth between the two joins the panel's years in fit.py, so that each start knows
the average since 1870. The second part takes the countries with a figure for nearly every year from 1870 to 1979 and asks what would have forecast their next decades best:
the pace just seen, the average since 1870, or half of each. No year after 1979 enters it, so it holds for every start of the replay.
"""

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd

FIRST, JOIN, KNOWN = 1870, 1950, 1979


def incomes(*, raw: Path) -> pd.DataFrame:
    table = pd.read_csv(raw / "maddison2" / "m.csv").dropna(subset=["code"])
    # Codes of the file's own are regions and states that no longer exist.
    return np.log(table[~table["code"].str.startswith("OWID")].pivot(index="year", columns="code", values="gdp_per_capita"))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raw", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    options = parser.parse_args()
    table = incomes(raw=options.raw)
    both = table.columns[table.loc[FIRST].notna() & table.loc[JOIN].notna()]
    middle = float((table.loc[JOIN, both] - table.loc[FIRST, both]).median()) / (JOIN - FIRST)
    known = table.loc[FIRST:KNOWN]
    growth = known.loc[:, known.notna().mean() > 0.95].interpolate().diff()
    tried: list[dict[str, float | int]] = []
    for back, ahead in ((20, 20), (30, 30), (20, 45), (30, 45)):
        cases = [(growth.loc[at - back + 1 : at].mean(), growth.loc[:at].mean(), growth.loc[at + 1 : at + ahead].mean()) for at in range(FIRST + back + 20, KNOWN - ahead + 1, 5)]
        recent, usual, came = (pd.concat(objs=list(part)).to_numpy(dtype=float) for part in zip(*cases, strict=True))
        misses = {name: round(100 * float(np.abs(came - said).mean()), 3) for name, said in (("recent", recent), ("usual", usual), ("half", (recent + usual) / 2))}
        tried.append({"back": back, "ahead": ahead, "cases": len(came), **misses})
        print(f"{back} years seen, the next {ahead}: {len(came)} cases, typical miss in points a year {misses}")
    print(f"{len(both)} countries grew by {100 * middle:.2f}% a year from {FIRST} to {JOIN} in the middle; {growth.shape[1]} countries have nearly every year to {KNOWN}")
    options.out.write_text(data=json.dumps(obj={"from": FIRST, "to": JOIN, "countries": len(both), "growth": round(middle, 6), "yearly": growth.shape[1], "tried": tried}, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
