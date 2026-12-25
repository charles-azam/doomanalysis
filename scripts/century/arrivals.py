# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5", "country-converter==1.3.1", "scikit-learn==1.7.2", "scipy==1.16.3", "statsmodels==0.14.5"]
# ///
"""Do more immigrants, or arrivals from countries at war, come before a conflict inside the country that takes them in?

uv run scripts/century/arrivals.py --panel <panel.csv> --migrants src/data/atlas/society/migration.json.gz --report research/century/arrivals.md

Immigrants by country of origin are the United Nations' counts of 1990 to 2024, one every five years. Each year uses the last count already
taken, so nothing in it comes after the conflict. The test adds each number to the inputs of the fitted rate of new conflicts (`fit.py`).
"""

import argparse
import gzip
import json
from pathlib import Path

import numpy as np
import pandas as pd
import statsmodels.api as sm
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import log_loss, roc_auc_score

from fit import INPUTS, features

# A country at war: 1,000 battle deaths a year in two of the last ten years.
WAR_YEARS, LOOK_BACK = 2, 10
MANY = 0.5
SAID = {
    "share": "Immigrants, for each 1% of the people", "war": "Immigrants from countries at war, for each 1%", "rise": "Arrivals in five years, for each 1%",
    "riseWar": "Arrivals from countries at war in five years, for each 1%",
}


def counts(*, panel: pd.DataFrame, migrants: Path) -> pd.DataFrame:
    """For each country and year, immigrants by the last count and the change since the count before, in per cent of the people."""
    table = json.loads(gzip.decompress(data=migrants.read_bytes()))
    taken: list[int] = table["years"]
    war = (panel.set_index(keys=["iso3", "year"])["soil"] == 2).unstack().T.rolling(window=LOOK_BACK, min_periods=1).sum() >= WAR_YEARS
    people = panel.set_index(keys=["iso3", "year"])["pop"]
    rows: list[dict[str, str | int | float]] = []
    for host in panel["iso3"].unique():
        origins: dict[str, list[float | None]] = table["origins"].get(host, {})
        stock = pd.DataFrame(data=origins, index=taken).astype(dtype=float).fillna(value=0)
        for year in range(taken[1] + 1, 2025):
            at = max(place for place, when in enumerate(taken) if when <= year)
            fled = [origin for origin in stock.columns if origin in war.columns and bool(war.loc[taken[at], origin])]
            size = float(people.loc[(host, year)]) / 100
            now, before = stock.loc[taken[at]], stock.loc[taken[at - 1]]
            rows.append({"iso3": host, "year": year, "share": now.sum() / size, "war": now[fled].sum() / size, "rise": (now.sum() - before.sum()) / size, "riseWar": (now[fled].sum() - before[fled].sum()) / size})
    return pd.DataFrame(data=rows)


def odds(*, rows: pd.DataFrame, name: str) -> tuple[float, float, float]:
    """How much the odds of a new conflict are multiplied by one more unit, with the range that holds 95 in 100. Years of one country count together."""
    x = rows[INPUTS].astype(dtype=float)
    x = (x - x.mean()) / x.std().replace(to_replace=0, value=1)
    x = sm.add_constant(data=x.assign(added=rows[name].clip(lower=-10, upper=10)))
    fitted = sm.GLM(endog=rows["starts"], exog=x, family=sm.families.Binomial()).fit(cov_type="cluster", cov_kwds={"groups": rows["iso3"].astype(dtype="category").cat.codes})
    middle, error = float(fitted.params["added"]), float(fitted.bse["added"])
    return float(np.exp(middle)), float(np.exp(middle - 1.96 * error)), float(np.exp(middle + 1.96 * error))


def forecast(*, rows: pd.DataFrame, added: list[str], cut: int) -> tuple[float, float]:
    """Fitted before the cut and scored after it: how well countries are ranked, and the log loss."""
    before, after, names = rows[rows["year"] < cut], rows[rows["year"] >= cut], [*INPUTS, *added]
    mean, spread = before[names].mean(), before[names].std().replace(to_replace=0, value=1)
    model = LogisticRegression(C=0.1, max_iter=2000).fit(X=(before[names] - mean) / spread, y=before["starts"])
    chance = model.predict_proba(X=(after[names] - mean) / spread)[:, 1]
    return float(roc_auc_score(y_true=after["starts"], y_score=chance)), float(log_loss(y_true=after["starts"], y_pred=chance))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--panel", type=Path, required=True)
    parser.add_argument("--migrants", type=Path, required=True)
    parser.add_argument("--report", type=Path, required=True)
    options = parser.parse_args()
    panel = pd.read_csv(filepath_or_buffer=options.panel)
    rows = features(panel=panel, until=2025).merge(right=counts(panel=panel, migrants=options.migrants), on=["iso3", "year"])
    rows = rows[(rows["civil"] == 0) & rows["next_civil"].notna()].copy()
    rows["starts"] = (rows["next_civil"] > 0).astype(dtype=int)
    many, rich = rows["riseWar"] > MANY, rows["gdp"] > 25_000
    lines = [
        "# Immigration and conflicts inside the country that takes people in", "", "Written by `scripts/century/arrivals.py`.", "",
        f"{len(rows):,} peaceful country-years from 1996 to 2024, {int(rows['starts'].sum())} followed by a new conflict. Each number is added to the inputs of the fitted rate of new conflicts. ×1 means no effect.", "",
        "| Added | Odds of a new conflict | 95 in 100 between |", "|---|---|---|",
    ]
    for name, said in SAID.items():
        middle, low, high = odds(rows=rows, name=name)
        lines.append(f"| {said} | ×{middle:.2f} | {low:.2f} and {high:.2f} |")
    lines += ["", "Fitted before a year and scored on the years after it. Lower log loss is better.", "", "| Cut | New conflicts after it | Log loss without | With arrivals from countries at war | With the share of immigrants |", "|---|---|---|---|---|"]
    for cut in (2005, 2010, 2015):
        scores = [forecast(rows=rows, added=added, cut=cut)[1] for added in ([], ["riseWar"], ["share"])]
        lines.append(f"| {cut} | {int(rows[rows['year'] >= cut]['starts'].sum())} | {' | '.join(f'{score:.4f}' for score in scores)} |")
    lines += [
        "", f"In {int(many.sum())} country-years, more than {MANY}% of the people had come from countries at war since the count before. {100 * rows[many]['starts'].mean():.1f} in 100 were followed by a new conflict, against {100 * rows[~many]['starts'].mean():.1f} in 100 of the others.",
        f"{rows[many & rich]['iso3'].nunique()} of these countries had an income over $25,000, for {int((many & rich).sum())} country-years. New conflicts there: {int(rows[many & rich]['starts'].sum())}.",
        "", "A conflict is fighting between a state and an organised group with 25 battle deaths a year. Riots, attacks and crime are not in it.",
    ]
    options.report.write_text(data="\n".join(lines) + "\n")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
