# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5", "country-converter==1.3.1", "scikit-learn==1.7.2"]
# ///
"""The great disasters on record that carry no name in world/hazards.json: how often an earthquake, a flood or a storm kills many people in each country, and how many.

uv run scripts/century/disasters.py --deaths <raw>/emdat/deaths.csv --exposure <raw>/inform/risk.csv --panel <panel.csv> --out src/data/century/disasters.json

The table is EM-DAT, by country and year, through Our World in Data. Earthquakes hold tsunamis, floods hold landslides, storms hold the sea they push ashore. Droughts and heat are left out: they
kill as famines and in the usual deaths. Eruptions are left out too: three great ones came in sixty years, and hazards.json names the volcanoes. What a country loses in its middle year is part of its
usual deaths, so only the dead beyond that count.
A disaster enters the fit when it kills 1,000 people more than usual, or one in 10,000, and 100 at least. The yearly chance is a logistic model on income, people, the place and the country
itself, all drawn together by one ridge penalty, so that a country stays near those like it until its own record says otherwise. For floods the place is the area and the region. For earthquakes and
storms it is what the ground and the sea do there: the share of the people who live through shaking, or through the winds of a tropical cyclone, in a year (INFORM Risk Index). Where next to nobody does
and the record before the start holds no deadly one, none comes. The sizes are those of the record, as multiples of that threshold. Above three times it they follow a Pareto law, so that one can kill
more than any since 1965, up to the deadliest of its kind in history. Its shape is drawn toward the one of all kinds together. The dead of a disaster in the fit do not follow the income of the country: income tells only how often one comes.
A history counts one as great when it kills 10,000, or one person in 2,000. No one is given a larger share of a people than the worst on record. All four bounds are judged.
Each start in the past is fitted on the years before it.
"""

import argparse
import json
from pathlib import Path

import country_converter as coco
import numpy as np
import pandas as pd
from fit import AREAS
from numpy.typing import NDArray
from sklearn.linear_model import LogisticRegression

Floats = NDArray[np.float64]
STARTS = (1980, 1985, 1990, 1995, 2000, 2005, 2010, 2025)
KINDS = {"earthquake": ["earthquake"], "flood": ["flood", "landslide"], "storm": ["extreme_weather"]}
# EM-DAT is thin before the first, and its last year is still being counted.
FIRST, LAST = 1965, 2024
# The dead beyond a usual year that make a disaster enter the fit, and those that make it great: a share of the people, and the bounds of the number.
LEAST, GREAT = (1e-4, 100.0, 1000.0), (5e-4, 100.0, 10_000.0)
PENALTY = 1.0
# The dead by which the rule is held beside the record.
STEPS = (10_000, 30_000, 100_000, 300_000, 1_000_000)
# From this multiple of the threshold up the dead follow a Pareto law, and the shape common to all kinds counts as this many disasters.
TAIL, SHARED = 3.0, 5
# The deadliest of each kind in history: Shaanxi in 1556, China in 1931 (EM-DAT) and the highest count for East Pakistan in 1970. https://en.wikipedia.org/wiki/List_of_natural_disasters_by_death_toll
MOST = {"earthquake": 830_000, "flood": 3_700_000, "storm": 500_000}
# What is counted: the people who live in a year through shaking above VIII on the Mercalli scale, or through the winds of a tropical cyclone of category 3 or more.
EXPOSURE = {"earthquake": "Physical exposure to earthquakes of MMI categories higher than VIII", "storm": "Physical exposure to tropical cyclone of Saffir-Simpson category 3"}
# Under this many in a million a year, for storms those of a cyclone of any strength, a country with no deadly one on its record gets none (judged).
SAFE = {"earthquake": (EXPOSURE["earthquake"], 2.0), "storm": ("Physical exposure to tropical cyclone of Saffir-Simpson category 1", 100.0)}
# The four places the index leaves out, and the neighbour each takes after.
LIKE = {"TWN": "JPN", "HKG": "CHN", "PRI": "DOM", "XKX": "ALB"}


def bound(*, people: pd.Series, by: tuple[float, float, float]) -> pd.Series:
    share, low, high = by
    return (share * people).clip(lower=low, upper=high)


def table_of(*, deaths: Path, panel: Path) -> pd.DataFrame:
    """One row for each country, year and kind, with the dead beyond the country's middle year."""
    dead = pd.read_csv(deaths).rename(columns={"code": "iso3"})
    for kind, columns in KINDS.items():
        dead[kind] = dead[[f"total_dead_{column}_yearly" for column in columns]].fillna(value=0).sum(axis=1)
    rows = pd.read_csv(panel)[["iso3", "year", "pop", "gdp"]]
    rows = rows[rows["year"].between(FIRST, LAST)].merge(right=dead[["iso3", "year", *KINDS]], on=["iso3", "year"], how="left").fillna(value=dict.fromkeys(KINDS, 0.0))
    ids = [str(iso3) for iso3 in rows["iso3"].unique()]
    rows["region"] = rows["iso3"].map(dict(zip(ids, coco.convert(names=ids, src="ISO3", to="UNregion", not_found="Southern Europe"), strict=True)))
    rows["area"] = rows["region"].map(AREAS)
    rows["income"], rows["people"] = np.log(rows["gdp"]) - 9, np.log(rows["pop"]) - 16
    return rows.sort_values(by=["iso3", "year"], ignore_index=True)


def exposed(*, index: Path, rows: pd.DataFrame) -> pd.DataFrame:
    """How many people in a million live through each danger in a year, by country."""
    table = pd.read_csv(index)
    table["IndicatorName"] = table["IndicatorName"].astype(dtype=str).str.strip()
    names = [*EXPOSURE.values(), *[name for name, _ in SAFE.values()]]
    # The index gives each both as people and as a mark from 0 to 10.
    people = table[(table["Unit"] == "Number") & table["IndicatorName"].isin(values=names)].pivot_table(index="Iso3", columns="IndicatorName", values="IndicatorScore", aggfunc="max")
    now = rows[rows["year"] == rows["year"].max()].set_index("iso3")["pop"]
    shares = people.reindex(index=now.index).div(other=now, axis=0) * 1e6
    for place, neighbour in LIKE.items():
        shares.loc[place] = shares.loc[neighbour]
    return shares


def beyond_usual(*, rows: pd.DataFrame, kind: str) -> pd.Series:
    """The dead beyond the middle year of each country, as multiples of the threshold."""
    return (rows[kind] - rows.groupby("iso3")[kind].transform("median")) / bound(people=rows["pop"], by=LEAST)


def shape_of(*, sizes: Floats, common: float) -> float:
    """The Pareto shape of the sizes above `TAIL` (Hill), drawn toward the common one."""
    high = np.log(sizes[sizes >= TAIL] / TAIL)
    return float((len(high) + SHARED) / (high.sum() + SHARED / common))


def fit(*, rows: pd.DataFrame, kind: str, exposure: pd.DataFrame, common: float) -> dict[str, object]:
    over = rows[kind] - rows.groupby("iso3")[kind].transform("median")
    least = bound(people=rows["pop"], by=LEAST)
    came = over >= least
    if kind in SAFE:
        name, few = SAFE[kind]
        risky = rows["iso3"].map(exposure[name] >= few) | came.groupby(rows["iso3"]).transform("max")
        rows, over, least, came = rows[risky], over[risky], least[risky], came[risky]
        groups = [np.log10(rows["iso3"].map(exposure[EXPOSURE[kind]]) + 1).to_frame(), pd.get_dummies(data=rows["iso3"], dtype=float)]
    else:
        groups = [pd.get_dummies(data=rows[name], dtype=float) for name in ("area", "region", "iso3")]
    x = np.column_stack(tup=[rows["income"], rows["people"], *groups]).astype(np.float64)
    model = LogisticRegression(C=PENALTY, max_iter=5000, solver="newton-cholesky", tol=1e-10).fit(X=x, y=came)
    weights = model.coef_[0]
    # What the place and the country itself add to the log-odds. A country that is missing here gets none.
    adds = pd.Series(data=x[:, 2:] @ weights[2:], index=rows["iso3"])
    here = {str(iso3): round(float(value), 4) for iso3, value in adds[~adds.index.duplicated()].items()}
    chance, sizes = model.predict_proba(X=x)[:, 1], np.sort((over / least)[came].to_numpy(dtype=float))
    great = bound(people=rows["pop"], by=GREAT)
    # How many great ones this rule gives over the years it was fitted on, against those that came.
    beyond = np.array(object=[float((sizes >= times).mean()) for times in great / least])
    print(f"  {kind}: {came.sum()} in the fit, {int((over >= great).sum())} great, {float((chance * beyond).sum()):.1f} by the rule; income {weights[0]:.2f}, people {weights[1]:.2f}; worst share {float((over / rows['pop']).max()):.4f}")
    return {
        "base": round(float(model.intercept_[0]), 4), "income": round(float(weights[0]), 4), "people": round(float(weights[1]), 4), "places": here,
        "sizes": [round(float(size), 3) for size in sizes],
        "tail": {"from": TAIL, "share": round(float((sizes >= TAIL).mean()), 4), "shape": round(shape_of(sizes=sizes, common=common), 4), "most": MOST[kind]}, "came": int(came.sum()), "great": int((over >= great).sum()),
        "dead": [int(value) for value in np.quantile(a=over[over >= great], q=[0.1, 0.5, 0.9])], "yearly": round(1 - float(np.exp(-(over >= great).sum() / rows["year"].nunique())), 3),
    }


def expected(*, rows: pd.DataFrame, rule: dict[str, object], kind: str, steps: tuple[int, ...], tail: bool = True) -> Floats:
    """How many disasters of a kind the rule of a start expects in these country-years, by the number they kill at least. Without the tail, the sizes on the list alone, as src/model/century/deadly.ts draws them with it."""
    held = rule["kinds"][kind]
    part = rows[rows["iso3"].isin(values=held["places"])]
    often = 1 / (1 + np.exp(-(held["base"] + held["income"] * part["income"] + held["people"] * part["people"] + part["iso3"].map(held["places"]))))
    least, sizes = bound(people=part["pop"], by=LEAST), np.array(object=held["sizes"])
    first, share, shape = held["tail"]["from"], held["tail"]["share"], held["tail"]["shape"]
    top = np.minimum(MOST[kind], rule["worst"] * part["pop"]) / least
    end = (first / top) ** shape
    counts: list[float] = []
    for dead in steps:
        times = dead / least
        listed = pd.Series(data=[float((sizes >= value).mean()) for value in times], index=part.index)
        beyond = listed.where(cond=(times <= first) | (top <= first) | (not tail), other=share * ((first / times) ** shape - end) / (1 - end))
        counts.append(float((often * beyond.where(cond=times <= top, other=0.0)).sum()))
    return np.array(object=counts)


def checked(*, deaths: Path, rows: pd.DataFrame, sets: dict[str, dict[str, object]]) -> dict[str, object]:
    """The rule beside what came since 1965, beside 1900 to 1964, which it never saw, and from each past start on the years after it; and what the income of a country says of the dead."""
    old = pd.read_csv(deaths)
    old = old[old["year"].between(1900, FIRST - 1) & old["code"].notna() & ~old["code"].astype(dtype=str).str.startswith("OWID")]
    last, years = sets[str(STARTS[-1])], int(rows["year"].nunique())
    kinds = {
        kind: {
            "rule": [round(float(value) / years * 100, 2) for value in expected(rows=rows, rule=last, kind=kind, steps=STEPS)],
            "since": [int((rows[kind] >= dead).sum()) for dead in STEPS],
            "before": [int((old[[f"total_dead_{column}_yearly" for column in columns]].fillna(value=0).sum(axis=1) >= dead).sum()) for dead in STEPS],
        }
        for kind, columns in KINDS.items()
    }
    unseen = {"rule": np.zeros(shape=len(STEPS)), "list": np.zeros(shape=len(STEPS)), "came": np.zeros(shape=len(STEPS))}
    for start in STARTS[:-1]:
        later = rows[rows["year"] > start]
        for kind in KINDS:
            unseen["rule"] += expected(rows=later, rule=sets[str(start)], kind=kind, steps=STEPS)
            unseen["list"] += expected(rows=later, rule=sets[str(start)], kind=kind, steps=STEPS, tail=False)
            unseen["came"] += np.array(object=[(later[kind] >= dead).sum() for dead in STEPS])
    came = pd.concat(objs=[rows.assign(kind=kind, size=beyond_usual(rows=rows, kind=kind)) for kind in KINDS]).query(expr="size >= 1")
    x = np.column_stack(tup=[came["income"], came["people"], pd.get_dummies(data=came["kind"], dtype=float)])
    y = np.log(came["size"]).to_numpy(dtype=float)
    slopes = np.linalg.lstsq(a=x, b=y, rcond=None)[0]
    error = np.sqrt(np.diag(v=np.linalg.inv(a=x.T @ x)) * ((y - x @ slopes) ** 2).sum() / (len(y) - x.shape[1]))
    return {"steps": STEPS, "years": years, "kinds": kinds, "unseen": {name: [round(float(value), 1) for value in values] for name, values in unseen.items()}, "income": [round(float(slopes[0]), 3), round(float(error[0]), 3)]}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("--deaths", "--exposure", "--panel", "--out"):
        parser.add_argument(name, type=Path, required=True)
    options = parser.parse_args()
    rows = table_of(deaths=options.deaths, panel=options.panel)
    exposure = exposed(index=options.exposure, rows=rows)
    sets: dict[str, dict[str, object]] = {}
    for start in STARTS:
        known = rows[rows["year"] <= start].reset_index(drop=True)
        print(start)
        worst = max(float(((known[kind] - known.groupby("iso3")[kind].transform("median")) / known["pop"]).max()) for kind in KINDS)
        every = pd.concat(objs=[beyond_usual(rows=known, kind=kind) for kind in KINDS]).to_numpy(dtype=float)
        common = 1 / float(np.log(every[every >= TAIL] / TAIL).mean())
        sets[str(start)] = {"worst": round(worst, 5), "kinds": {kind: fit(rows=known, kind=kind, exposure=exposure, common=common) for kind in KINDS}}
        print("  tails, all kinds", round(common, 2), {kind: value["tail"] for kind, value in sets[str(start)]["kinds"].items()})
    source = {"title": "Deaths from natural disasters, EM-DAT, by country and year", "publisher": "CRED / UCLouvain, processed by Our World in Data", "url": "https://ourworldindata.org/grapher/natural-disasters-deaths", "date": "2026"}
    ground = {"title": "INFORM Risk Index, physical exposure to earthquakes and tropical cyclones", "publisher": "European Commission, Joint Research Centre, through the Humanitarian Data Exchange", "url": "https://data.humdata.org/dataset/inform-risk-index", "date": "2026"}
    check = checked(deaths=options.deaths, rows=rows, sets=sets)
    print(json.dumps(obj=check))
    options.out.write_text(data=json.dumps(obj={"source": source, "ground": ground, "check": check, "first": FIRST, "last": LAST, "least": LEAST, "great": GREAT, "sets": sets}, separators=(",", ":")) + "\n")
    print(round(options.out.stat().st_size / 1000), "kB")


if __name__ == "__main__":
    main()
