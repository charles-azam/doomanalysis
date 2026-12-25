# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5", "scikit-learn==1.7.2", "scipy==1.16.3", "country-converter==1.3.1"]
# ///
"""Simple forecasts of new conflicts for the replays to beat: logistic regressions on four facts, fitted in two ways.

uv run scripts/century/rival.py --panel <panel.csv> --out src/data/century/rival.json

For each start they read the panel up to that year only, and every year a state was at peace before it. The facts are income per person, population
(up to 100 million, as in fit.py), the share of the last 20 years with conflict and liberal democracy.

`yearly` asks whether a conflict (25 battle deaths) began the year after. The yearly chance of each country at the start is held to 2025: the chance of at least one conflict is 1 - (1 - yearly) ** years.
`whole` asks what is scored: whether a conflict came within as many years as lie between the start and 2025. It is fitted on every such window that ends by the start.
It reads the years from 1960, as history.json holds them, or from 1950 where no window fits after 1960 (1990). From 1980 and 1985 the windows are 45 and 40 years long and none fits.

`tried` holds the other versions, for the table of research/century/replay.md that scores them all: windows of 5, 10 and 20 years held to 2025, and the whole span fitted from 1950,
or with the years of places that were not states yet, or with the years of countries that were fighting already.
The replay compares the engine with whichever of the first two scores better from each start.
"""

import argparse
import json
import sys
from pathlib import Path

import pandas as pd
from sklearn.linear_model import LogisticRegression

sys.path.insert(0, str(Path(__file__).resolve().parent))
from fit import features  # noqa: E402

STARTS = (1980, 1985, 1990, 1995, 2000, 2005, 2010)
LAST = 2025
FACTS = ["income", "size", "fought", "open"]
type Form = dict[str, object]


def facts(*, panel: pd.DataFrame, start: int) -> pd.DataFrame:
    rows = features(panel=panel, until=start)
    rows["fought"] = rows.groupby("iso3")["fighting"].transform(lambda values: values.rolling(window=20, min_periods=1).mean())
    return rows


def fitted(*, panel: pd.DataFrame, start: int, window: int, since: int, unborn: bool = False, fighting: bool = False) -> Form | None:
    """The chance of a new conflict by 2025, from windows of this many years that end by the start. None where no window fits."""
    rows = facts(panel=panel[panel["year"] >= since], start=start)
    civil = rows.groupby("iso3")["civil"]
    ahead = pd.concat(objs=[civil.shift(periods=-year) for year in range(window + 1)], axis=1)
    # A new conflict is a year with one after a year without.
    begins = pd.concat(objs=[(ahead.iloc[:, year] > 0) & (ahead.iloc[:, year - 1] == 0) for year in range(1, window + 1)], axis=1).any(axis=1)
    known = rows[((rows["state"] == 1) | unborn) & ((rows["civil"] == 0) | fighting) & ahead.notna().all(axis=1)]
    if known.empty:
        return None
    began = begins.loc[known.index].to_numpy(dtype=bool)
    # No penalty: four inputs on hundreds or thousands of years need none.
    model = LogisticRegression(penalty=None, max_iter=5000, solver="newton-cholesky", tol=1e-10).fit(X=known[FACTS].to_numpy(dtype=float), y=began)
    now = rows[rows["year"] == start]
    chances = 1 - (1 - model.predict_proba(X=now[FACTS].to_numpy(dtype=float))[:, 1]) ** ((LAST - start) / window)
    return {
        "since": since,
        "window": window,
        "years": len(known),
        "began": int(began.sum()),
        "base": round(float(model.intercept_[0]), 4),
        "weights": {name: round(float(weight), 4) for name, weight in zip(FACTS, model.coef_[0], strict=True)},
        "chances": {str(iso3): float(f"{chance:.5g}") for iso3, chance in zip(now["iso3"], chances, strict=True)},
    }


def forecast(*, panel: pd.DataFrame, start: int) -> dict[str, Form | None | dict[str, Form]]:
    whole = LAST - start
    since = 1960 if start - whole >= 1960 else 1950
    tried = {f"windows of {window} years": fitted(panel=panel, start=start, window=window, since=1950) for window in (5, 10, 20)} | {
        "the whole span, from 1950": fitted(panel=panel, start=start, window=whole, since=1950) if since > 1950 else None,
        "the whole span, with places not yet states": fitted(panel=panel, start=start, window=whole, since=since, unborn=True),
        "the whole span, with countries already fighting": fitted(panel=panel, start=start, window=whole, since=since, fighting=True),
    }
    return {
        "yearly": fitted(panel=panel, start=start, window=1, since=1950),
        "whole": fitted(panel=panel, start=start, window=whole, since=since),
        "tried": {name: form for name, form in tried.items() if form is not None},
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--panel", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    options = parser.parse_args()
    panel = pd.read_csv(options.panel)
    table = {str(start): forecast(panel=panel, start=start) for start in STARTS}
    options.out.write_text(data=json.dumps(obj=table, separators=(",", ":")) + "\n")
    for start, entry in table.items():
        for name in ("yearly", "whole"):
            form = entry[name]
            print(start, name, None if form is None else {key: value for key, value in form.items() if key != "chances"})


if __name__ == "__main__":
    main()
