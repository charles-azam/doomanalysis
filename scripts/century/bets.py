# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5", "country-converter==1.3.1", "scikit-learn==1.7.2", "scipy==1.16.3"]
# ///
"""What the forecast of 2027 to 2029 has to beat: one simple formula for each question, and the public forecasts of VIEWS.

uv run scripts/century/bets.py --panel <panel.csv> --views <views.json> --seen <seen.json> --out src/data/century/bets-rivals.json

Each formula is a logistic regression like the one of rival.py, on the same four facts: income per person, population (up to 100 million), liberal
democracy, and the share of the last 20 years with conflict, or with a coup attempt where coups are asked. Where conflict matters it also knows
whether there is one now, and whether it is a war. It is fitted on what came one to three years after every country-year since 1975. Tried on
1998 to 2025 from the years before, formulas fitted from 1975, 1950 and 1989 scored about the same.
Neither the engine nor the country files enter here, so this does not run again when the engine changes. scripts/century/bets.ts reads the weights.

<views.json> is the answer, in one page, of https://api.viewsforecasting.org/fatalities003_2026_11_t01/cm/sb?pagesize=7000
<seen.json> holds the deaths UCDP has counted in 2026 so far, provisional, as VIEWS passes them on: https://api.viewsforecasting.org/predictors_fatalities003_0000_00/cm?date_start=2026-01-01&date_end=2026-12-01&pagesize=5000
They enter no chance. They show where the country files and the record of 2026 may differ.
"""

import argparse
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression

sys.path.insert(0, str(Path(__file__).resolve().parent))
from rival import facts  # noqa: E402

FIRST, LAST = 1975, 2025
YEARS = (2027, 2028, 2029)
CONFLICT = ["income", "size", "open", "fought", "now", "war"]
FACTS = {"start": CONFLICT, "coup": ["income", "size", "open", "tried"], "active": CONFLICT, "war": CONFLICT, "famine": CONFLICT}


def record(*, panel: pd.DataFrame) -> pd.DataFrame:
    """The facts of each country-year, and what came in the three years after it."""
    rows = facts(panel=panel, start=LAST)
    famines = json.loads(Path("src/data/century/famines.json").read_text())
    began = {(iso3, first) for iso3, first, _, _ in famines["began"]}
    rows["now"], rows["war"] = (rows["civil"] > 0).astype(float), (rows["civil"] == 2).astype(float)
    rows["tried"] = rows.groupby("iso3")["coups"].transform(lambda values: (values > 0).astype(float).rolling(window=20, min_periods=1).mean())
    rows["famine"] = [float((iso3, year) in began) for iso3, year in zip(rows["iso3"], rows["year"], strict=True)]
    by = rows.groupby("iso3")
    civil = [by["civil"].shift(periods=-ahead) for ahead in range(4)]
    known = civil[3].notna()
    starts = [(civil[ahead] > 0) & (civil[ahead - 1] == 0) for ahead in (1, 2, 3)]
    came = {
        "start": starts[0] | starts[1] | starts[2],
        "coup": np.logical_or.reduce([by["coups"].shift(periods=-ahead) > 0 for ahead in (1, 2, 3)]),
        "active": civil[3] > 0,
        "war": civil[3] == 2,
        "famine": np.logical_or.reduce([by["famine"].shift(periods=-ahead) > 0 for ahead in (1, 2, 3)]),
    }
    for question, happened in came.items():
        # The list of famines ends before the other records.
        rows[f"came_{question}"] = pd.Series(data=happened, index=rows.index).astype(float).where(known & ((question != "famine") | (rows["year"] + 3 <= famines["last"])))
    return rows[(rows["state"] == 1) & (rows["year"] >= FIRST)]


def formula(*, rows: pd.DataFrame, question: str) -> dict[str, object]:
    names = FACTS[question]
    known = rows.dropna(subset=[f"came_{question}"])
    came = known[f"came_{question}"].to_numpy(dtype=bool)
    # As in rival.py, no penalty: a few inputs on thousands of country-years need none.
    model = LogisticRegression(penalty=None, max_iter=5000, solver="newton-cholesky", tol=1e-10).fit(X=known[names].to_numpy(dtype=float), y=came)
    return {
        "rows": len(known),
        "yes": int(came.sum()),
        "base": round(float(model.intercept_[0]), 4),
        "weights": {name: round(float(weight), 4) for name, weight in zip(names, model.coef_[0], strict=True)},
    }


def deaths(*, path: Path) -> dict[str, list[int]]:
    """Deaths in state-based conflict that VIEWS expects in each country and year. Countries with fewer than one in every year are left out."""
    rows = pd.DataFrame(data=json.loads(path.read_text())["data"])
    table = rows.pivot_table(index="isoab", columns="year", values="main_mean", aggfunc="sum")[list(YEARS)].round().astype(int)
    return {str(iso3): [int(value) for value in line] for iso3, line in zip(table.index, table.to_numpy(), strict=True) if line.max() > 0}


def counted(*, path: Path, year: int) -> dict[str, int]:
    """Deaths in state-based conflict of any kind that fell in each country in the months of one year known so far."""
    rows = pd.DataFrame(data=json.loads(path.read_text())["data"])
    total = rows[rows["year"] == year].groupby("isoab")["ucdp_ged_sb_best_sum"].sum().astype(int)
    return {str(iso3): int(value) for iso3, value in total.items() if value > 0}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--panel", type=Path, required=True)
    parser.add_argument("--views", type=Path, required=True)
    parser.add_argument("--seen", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    options = parser.parse_args()
    rows = record(panel=pd.read_csv(options.panel))
    formulas = {question: formula(rows=rows, question=question) for question in FACTS}
    views = {
        "run": "fatalities003_2026_11_t01", "title": "VIEWS Conflict Forecasts v. 2026_11_t01", "url": "https://viewsforecasting.org/data/", "licence": "CC BY-SA 4.0",
        "months": "December 2026 to November 2029, so the last year lacks its December", "deaths": deaths(path=options.views),
    }
    seen = {"months": "January to November 2026", "deaths": counted(path=options.seen, year=2026)}
    options.out.write_text(data=json.dumps(obj={"fitted": [FIRST, LAST], "formulas": formulas, "views": views, "seen": seen}, separators=(",", ":")) + "\n")
    for question, entry in formulas.items():
        print(question, entry)


if __name__ == "__main__":
    main()
