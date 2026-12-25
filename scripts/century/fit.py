# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5", "country-converter==1.3.1", "scikit-learn==1.7.2", "scipy==1.16.3"]
# ///
"""Fits the yearly rates of the century engine on the country-year panel, once for each start year.

uv run scripts/century/fit.py --panel <panel.csv> --out src/data/century/rates.json --report research/century/fit.md

A set for start year Y is fitted on a panel cut at Y. How fast lives lengthen, births fall and carbon grows is fitted by landing: the rule is stepped through the
twenty years before the start as the engine steps it, and must end where countries stood. What a war or a boom does to a single year is fitted on single years. panel.py leaves no gap in income and democracy and names every value that is not the
country's own: these serve as inputs, but a year of growth counts in the fits only where both its incomes are the country's own.
--starts 2000 fits those years only, keeps the other sets of the file and writes no report.
Every yes-or-no rate is a logistic model with a ridge penalty, on inputs known the year before. A gradient-boosted model is
fitted beside it and both are scored on years neither saw. The engine uses the logistic one unless the other is clearly better.
"""

import argparse
import json
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from typing import TypedDict

import country_converter as coco
import numpy as np
import pandas as pd
from numpy.typing import NDArray
from scipy import optimize, special, stats
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, brier_score_loss, log_loss, roc_auc_score

# Workers come to these for some years and go home.
GULF = ("ARE", "BHR", "KWT", "OMN", "QAT", "SAU")
STARTS = (1980, 1990, 2000, 2025)
# How widely the air of a country's people is spread around its average, as a logarithm.
WITHIN = 0.3
# How many times each rate is fitted again on countries drawn with replacement. A century uses one of these fits.
AGAIN = 24
# COVID-19 took years of life expectancy away and gave most of them back by 2024. The engine draws such epidemics as events, so these years count at their average.
EPIDEMIC = (2019, 2024)
# For how many years a country remembers its best income. With twenty the pull back to it comes out alike from the four starts after 1980; with ten or thirty it does not.
MEMORY = 20
Floats = NDArray[np.float64]
# Neighbouring regions of the United Nations put together as the World Bank does, with Europe in two halves. Slow luck is partly shared inside each.
AREAS = {
    "Eastern Africa": "Sub-Saharan Africa", "Middle Africa": "Sub-Saharan Africa", "Southern Africa": "Sub-Saharan Africa", "Western Africa": "Sub-Saharan Africa",
    "Northern Africa": "North Africa and West Asia", "Western Asia": "North Africa and West Asia", "Southern Asia": "South Asia",
    "Eastern Asia": "East Asia and the Pacific", "South-eastern Asia": "East Asia and the Pacific", "Melanesia": "East Asia and the Pacific",
    "Caribbean": "Latin America", "Central America": "Latin America", "South America": "Latin America",
    "Eastern Europe": "Eastern Europe and Central Asia", "Central Asia": "Eastern Europe and Central Asia",
    "Northern America": "The West", "Northern Europe": "The West", "Southern Europe": "The West", "Western Europe": "The West", "Australia and New Zealand": "The West",
}

# Famines that killed 100,000 people or more: country, first year, last year, deaths (World Peace Foundation 2025).
_RECORD = json.loads(Path("src/data/century/famines.json").read_text())
FAMINES: list[tuple[str, int, int, int]] = [(iso3, first, last, dead) for iso3, first, last, dead in _RECORD["began"]]
FAMINE_LAST: int = _RECORD["last"]
FAMINE_INPUTS = ["income", "war", "open", "people"]
INPUTS = ["income", "size", "order", "growth", "shut", "open", "openSquared", "quiet", "past", "nearby", "youth", "infant", "coupLately", "noEpr"]
# Among countries at peace, income tells little until it is high: a bend at $25,000 forecasts better on years the fits never saw.
RICH = 25_000
# Over how many years the spread between countries is measured.
SPANS = (10, 25, 45)
# A year in which income falls by more than this is a slump, as in the engine.
SLUMP = -0.045
# Over how many years a rule must land where countries stood. Fitted on single years, a country that is low because it has just fallen looks like one that is slow because it is low.
SPAN = 20
# The last year for which the United Nations counted births, deaths and people. Its later years are a projection.
COUNTED = 2023
# The share of the best simple rule in the engine's yearly change, and the quantities that have one: equal weights, the usual choice (Clemen 1989).
EVENLY, COMBINED = 0.5, ("life", "births")
# Below this many births a woman a country heads for its settling point, by this share of the way each year, and keeps this much of its distance from 1.6: as in the engine.
SETTLED, NEARING, KEPT = 2.1, 0.045, 0.25
# The yearly luck of births there, as in the engine.
LUCK = 0.035
# Where child deaths a thousand births are this few, half of any further fall is out of reach: read by income_health.py on the years before each start. The engine slows each fall by the same.
STUBBORN: dict[str, float] = {year: edge["slowing"] for year, edge in json.loads(Path("src/data/century/edges.json").read_text()).items()}
# The logarithm of a middling year of small conflict: about 150 battle deaths, the mean of the record since 1989. As in the engine.
MIDDLING = 5.0
# The same for a war: about 3,000.
MIDDLING_WAR = 8.0
# A war is counted from 1,000 deaths a year, so what each person bears of it falls with their number. Told for 10 million people, and never more than this many times that: as in the engine.
BORNE = 2.0
# Growth of the middle country before the panel begins, from the Maddison Project (long_run.py).
LONG = json.loads(Path("src/data/century/long-run.json").read_text())


def years_of(*, text: str) -> tuple[int, ...]:
    return tuple(int(year) for year in text.split(","))


def borne(*, people: pd.Series) -> pd.Series:
    """How much of a conflict each person of a country bears, against a country of 10 million."""
    return (1e7 / people).clip(upper=BORNE)


def features(*, panel: pd.DataFrame, until: int = 2025) -> pd.DataFrame:
    """What is known at the end of a year about each country."""
    rows = panel[panel["year"] <= until].sort_values(by=["iso3", "year"]).copy()
    by = rows.groupby("iso3")
    for name in ("gdp", "libdem"):
        if rows[name].isna().any():
            raise SystemExit(f"No {name} for {sorted(rows.loc[rows[name].isna(), 'iso3'].unique())}. Give it a source in panel.py.")
    rows["income"] = np.log(rows["gdp"]) - 9
    # Only a dozen countries pass 100 million, too few to say what the next hundred million adds.
    rows["size"] = np.log(rows["pop"].clip(upper=1e8)) - 16
    # A level carried from another year, or by another state's growth, says nothing about this country's growth.
    own = ~rows["gdpHow"].fillna(value="").str.startswith("its level")
    rows["change"] = by["gdp"].transform(lambda values: np.log(values).diff()).where(own & own.groupby(rows["iso3"]).shift(periods=1, fill_value=False))
    rows["growth"] = rows.groupby("iso3")["change"].transform(lambda values: values.rolling(window=3, min_periods=1).mean()).clip(lower=-0.15, upper=0.15).fillna(value=0) * 10
    # The worst of the last three years, to tell a slump.
    rows["worst"] = rows.groupby("iso3")["change"].transform(lambda values: values.rolling(window=3, min_periods=1).min()).fillna(value=0)
    rows["rich"] = (np.log(rows["gdp"]) - np.log(RICH)).clip(lower=0)
    rows["noEpr"] = rows["excluded"].isna().astype(float)
    rows["shut"] = rows["excluded"].fillna(value=0.0)
    rows["open"] = rows["libdem"] - 0.4
    rows["openSquared"] = rows["open"] ** 2
    rows["order"] = rows["income"] * rows["libdem"]
    fighting = (rows["civil"] > 0).astype(float)
    quiet: list[float] = []
    past: list[float] = []
    since_coup: list[float] = []
    for _, group in rows.groupby("iso3"):
        calm, memory, coup = 20.0, 0.0, 30.0
        for at_war, tried in zip(group["civil"] > 0, group["coups"] > 0, strict=True):
            calm = 0.0 if at_war else calm + 1
            memory = memory * 0.93 + (0.07 if at_war else 0.0)
            coup = 0.0 if tried else coup + 1
            quiet.append(np.exp(-calm / 5))
            past.append(memory)
            since_coup.append(np.exp(-coup / 6))
    # How long the fighting has gone on, and how long it has been a war: a fight that has just begun often ends within the year, an old war seldom does.
    for name, level in (("lasted", 1), ("warYears", 2)):
        there = by["civil"].transform(lambda values, level=level: (values >= level).astype(int))
        rows[name] = there.groupby([rows["iso3"], (there == 0).groupby(rows["iso3"]).cumsum()]).cumsum()
    # The worst the present fighting has been: 2 once it was a war.
    rows["peak"] = rows.groupby([rows["iso3"], (rows["civil"] == 0).groupby(rows["iso3"]).cumsum()])["civil"].cummax()
    rows["oldFight"] = np.log(rows["lasted"].clip(lower=1, upper=10))
    rows["oldWar"] = np.log(rows["warYears"].clip(lower=1, upper=6))
    # How long a conflict has stayed small: since it began, or since it was last a war.
    small = (rows["civil"] == 1).astype(int)
    rows["stayed"] = np.log(small.groupby([rows["iso3"], (small == 0).groupby(rows["iso3"]).cumsum()]).cumsum().clip(lower=1, upper=15))
    # Conflicts under way inside one country, counted as UCDP numbers them: how many, how many beyond the first, and whether there is more than one.
    rows["several"] = np.log(rows["fronts"].clip(lower=1))
    rows["further"] = rows["fronts"].clip(lower=1, upper=4) - 1.0
    rows["split"] = (rows["fronts"] > 1).astype(float)
    for name, span in (("warLately", 5), ("wasWar", 11)):
        rows[name] = by["civil"].transform(lambda values, span=span: (values == 2).astype(float).rolling(window=span, min_periods=1).max())
    rows["quiet"], rows["past"], rows["coupLately"] = quiet, past, since_coup
    # How many a small conflict killed this year, against a middling one. UCDP counts from 1989: before that nothing is known, and it says nothing.
    rows["toll"] = (np.log(rows["battle"].clip(lower=25)) - MIDDLING).where((rows["civil"] == 1) & (rows["battle"] > 0), other=0.0)
    rows["warToll"] = (np.log(rows["battle"].clip(lower=1000)) - MIDDLING_WAR).where((rows["civil"] == 2) & (rows["battle"] > 0), other=0.0)
    # The first year after a fight is far more dangerous than the slow fading of `quiet` says.
    rows["just"] = np.isclose(rows["quiet"], np.exp(-1 / 5)).astype(float)
    # Long fighting weighs on a young peace and fades with it.
    rows["unhealed"] = rows["quiet"] * rows["past"]
    rows["nearby"] = (rows["nearby"] >= 1).astype(float)
    rows["youth"] = (rows["youth"] - 0.25) * 10
    rows["infant"] = np.log(rows["infant"].clip(lower=1.5)) - 3
    rows["fighting"] = fighting
    for name in ("civil", "fronts", "coups", "coupsWon", "libdem", "change"):
        rows[f"next_{name}"] = rows.groupby("iso3")[name].shift(periods=-1)
    # The same for democracy: a score judged from other places, or carried, says nothing about how scores move.
    scored = rows["libdemHow"].isna() | rows["libdemHow"].fillna(value="").str.startswith("V-Dem")
    rows["next_libdem"] = rows["next_libdem"].where(scored & scored.groupby(rows["iso3"]).shift(periods=-1, fill_value=False))
    return rows


@dataclass(frozen=True)
class Target:
    name: str
    said: str
    rows: str
    yes: str
    inputs: list[str]
    # Ridge strength (smaller is stronger). Rates whose inputs did not help on unseen years are held close to one rate for all.
    penalty: float = 0.5
    # Whether the gap between calm and dangerous countries may widen with time. It does for new conflicts and for nothing else.
    widens: bool = False
    # Whether the rate draws, for each century, how much of what sets rich countries apart from poor ones also comes to a country that grows rich.
    drawn: bool = False
    # Whether a country carries what it did beside what the rule expected of it.
    own: bool = False


# What changes in a country that develops. The product of income and democracy moves with income.
DEVELOPMENT = ("income", "rich", "infant", "youth")
TARGETS = [
    Target(name="onset", said="an internal conflict starts (25 battle deaths)", rows="civil == 0", yes="next_civil > 0", inputs=[*INPUTS, "rich", "unhealed"], widens=True, drawn=True),
    Target(name="onsetWar", said="of those that start, it is a war at once (1,000)", rows="civil == 0 and next_civil > 0", yes="next_civil == 2", inputs=[]),
    Target(name="rise", said="a conflict becomes a war", rows="civil == 1", yes="next_civil == 2", inputs=["income", "warLately", "wasWar", "open", "order", "toll", "stayed"], penalty=0.2, drawn=True),
    Target(name="fade", said="a conflict falls quiet", rows="civil == 1", yes="next_civil == 0", inputs=["income", "size", "growth", "shut", "open", "past", "nearby", "oldFight", "toll", "further"]),
    Target(name="cool", said="a war cools to a conflict", rows="civil == 2", yes="next_civil == 1", inputs=["income", "oldWar", "warToll"]),
    Target(name="stop", said="a war stops at once", rows="civil == 2", yes="next_civil == 0", inputs=["income", "oldFight", "warToll", "split"]),
    Target(name="joins", said="a further conflict begins in a country that already fights", rows="civil > 0 and next_civil > 0", yes="next_fronts > fronts", inputs=["size"]),
    Target(name="leaves", said="one of several conflicts in a country falls quiet", rows="fronts > 1 and next_civil > 0", yes="next_fronts < fronts", inputs=["size", "several"]),
    Target(name="coup", said="a coup is tried", rows="year > 0", yes="next_coups > 0", inputs=["income", "size", "growth", "open", "openSquared", "coupLately", "fighting", "infant"], drawn=True, own=True),
    Target(name="coupWins", said="a coup that is tried succeeds", rows="next_coups > 0", yes="next_coupsWon > 0", inputs=["income", "open", "coupLately"], penalty=0.003),
]


def matrix(*, rows: pd.DataFrame, target: Target, start: int) -> Floats:
    """The inputs, and a slow change of era measured from the start year (flat after it)."""
    era = ((rows["year"].to_numpy(dtype=float) - start) / 20).clip(min=-3, max=0)
    return np.column_stack(tup=[rows[target.inputs].to_numpy(dtype=float), era])


def logistic(*, x: Floats) -> Floats:
    return 1 / (1 + np.exp(-x))


def solve(*, x: Floats, y: NDArray[np.bool_], target: Target) -> Floats:
    """The base and the weights of a rate, as they stand at the start year.

    New conflicts have come more and more to the same countries: on unseen years the fitted log-odds are too close together, by 1.1 from 1980 to 1.5 from 2010.
    So the log-odds of the plain fit are stretched by a slope that changes in a line with time, read at the start, and moved so that the last twenty years keep their total.
    """
    model = LogisticRegression(C=target.penalty, max_iter=5000, solver="newton-cholesky", tol=1e-9).fit(X=x, y=y)
    plain = np.concatenate([model.intercept_, model.coef_[0]])
    if not target.widens:
        return plain
    odds, era = model.decision_function(X=x), x[:, -1]
    slope = float(LogisticRegression(C=1000, max_iter=5000).fit(X=np.column_stack(tup=[odds, odds * era, era]), y=y).coef_[0][0])
    recent = odds[era >= -1]
    total = float(logistic(x=recent).sum())
    level = float(optimize.brentq(f=lambda level: float(logistic(x=level + slope * recent).sum()) - total, a=-15, b=15))
    return np.concatenate([[level + slope * plain[0]], slope * plain[1:]])


def chances(*, rows: pd.DataFrame, target: Target, start: int) -> pd.Series:
    """The chance that the fit gives each country-year it was made on, with the slope of that year. Their sum is what happened."""
    known = rows[(rows["year"] < start) & (rows["state"] == 1)].query(expr=target.rows).dropna(subset=["next_civil", "next_coups"])
    x, y = matrix(rows=known, target=target, start=start), known.eval(expr=target.yes).to_numpy(dtype=bool)
    odds, era = LogisticRegression(C=target.penalty, max_iter=5000, solver="newton-cholesky", tol=1e-9).fit(X=x, y=y).decision_function(X=x), x[:, -1]
    stretched = np.column_stack(tup=[odds, odds * era, era])
    return pd.Series(data=LogisticRegression(C=1000, max_iter=5000).fit(X=stretched, y=y).predict_proba(X=stretched)[:, 1], index=pd.MultiIndex.from_frame(df=known[["iso3", "year"]]))


def shares(*, rows: pd.DataFrame, target: Target, start: int) -> list[float]:
    """How likely each share from 0 to 1 is, in steps of a tenth, of the difference between rich and poor countries that also comes to one country as it develops.

    Each country's income, child deaths and youth are moved to its own mean plus that share of its distance from it, and the rate is fitted again. Every share is as likely before the record speaks."""
    states = rows[rows["state"] == 1]
    known = states[states["year"] < start].query(expr=target.rows).dropna(subset=["next_civil", "next_coups"])
    yes = known.eval(expr=target.yes).to_numpy(dtype=bool)
    means = {name: known["iso3"].map(states.groupby("iso3")[name].mean()) for name in DEVELOPMENT}
    fits: list[float] = []
    for tenth in range(11):
        moved = known.assign(**{name: mean + tenth / 10 * (known[name] - mean) for name, mean in means.items()})
        x = matrix(rows=moved.assign(order=moved["income"] * moved["libdem"]), target=target, start=start)
        odds = LogisticRegression(C=target.penalty, max_iter=5000, solver="newton-cholesky", tol=1e-9).fit(X=x, y=yes).decision_function(X=x)
        fits.append(-float(np.logaddexp(0, np.where(yes, -odds, odds)).sum()))
    likely = np.exp(np.array(object=fits) - max(fits))
    return [round(float(value), 4) for value in likely / likely.sum()]


# What a country did beside what the rule expected of it is drawn toward one by this many cases that nobody saw. With 1, 2 and 4 the years after each of seven starts come out alike.
UNSEEN = 2.0


def own_ways(*, known: pd.DataFrame, x: Floats, yes: NDArray[np.bool_], weights: Floats) -> pd.Series:
    """What each country's own past adds to its log-odds: the cases it had against those the rule expected of it, over all its years before the start."""
    odds = weights[0] + x @ weights[1:]
    table = pd.DataFrame(data={"iso3": known["iso3"].to_numpy(), "came": yes.astype(float), "expected": logistic(x=odds)}).groupby("iso3").sum()
    own = np.log((UNSEEN + table["came"]) / (UNSEEN + table["expected"]))
    # They say where and not how many: together they keep the total of the record.
    moved = odds + known["iso3"].map(arg=own).to_numpy(dtype=float)
    return own + float(optimize.brentq(f=lambda level: float(logistic(x=level + moved).sum()) - float(yes.sum()), a=-1, b=1))


def fit_rate(*, rows: pd.DataFrame, target: Target, start: int) -> dict[str, object]:
    known = rows[(rows["year"] < start) & (rows["state"] == 1)].query(expr=target.rows).dropna(subset=["next_civil", "next_coups"])
    yes = known.eval(expr=target.yes).to_numpy(dtype=bool)
    x = matrix(rows=known, target=target, start=start)

    weights = solve(x=x, y=yes, target=target)
    # The same fit on countries drawn again with replacement: how much the rates could differ with another history.
    places = {iso3: np.flatnonzero(known["iso3"].to_numpy() == iso3) for iso3 in sorted(rows["iso3"].unique())}
    again: list[list[float]] = []
    for seed in range(AGAIN):
        chosen = np.random.default_rng(seed=seed).choice(a=list(places), size=len(places))
        at = np.concatenate([places[iso3] for iso3 in chosen])
        again.append([round(float(weight), 4) for weight in (solve(x=x[at], y=yes[at], target=target) if 1 < yes[at].sum() < len(at) else weights)])
    names = [*target.inputs, "era"]
    return {
        "said": target.said,
        "base": round(float(weights[0]), 5),
        "weights": {name: round(float(weight), 5) for name, weight in zip(names, weights[1:], strict=True)},
        "again": again,
        **({"shares": shares(rows=rows, target=target, start=start)} if target.drawn else {}),
        **({"own": {str(iso3): round(float(value), 3) for iso3, value in own_ways(known=known, x=x, yes=yes, weights=weights).items()}} if target.own else {}),
        "rows": int(len(known)),
        "yes": int(yes.sum()),
    }


def score(*, before: pd.DataFrame, after: pd.DataFrame, target: Target, start: int, until: int) -> dict[str, float | int]:
    """Both models, fitted up to `start`, on the years after it, one year ahead."""
    old, new = (rows.query(expr=target.rows).dropna(subset=["next_civil", "next_coups"]) for rows in (before, after))
    old, new = (part[part["state"] == 1] for part in (old, new))
    old, new = old[old["year"] < start], new[(new["year"] >= start) & (new["year"] < until)]
    y_old, y_new = old.eval(expr=target.yes).to_numpy(dtype=bool), new.eval(expr=target.yes).to_numpy(dtype=bool)
    if y_new.sum() < 5 or y_old.sum() < 10:
        return {"start": start, "yes": int(y_new.sum())}
    x_old, x_new = (matrix(rows=part, target=target, start=start) for part in (old, new))
    weights = solve(x=x_old, y=y_old, target=target)
    own = new["iso3"].map(own_ways(known=old, x=x_old, yes=y_old, weights=weights)).fillna(value=0.0).to_numpy(dtype=float) if target.own else 0.0
    simple = logistic(x=weights[0] + x_new @ weights[1:] + own)
    trees = HistGradientBoostingClassifier(max_iter=150, learning_rate=0.04, max_leaf_nodes=8, min_samples_leaf=40, l2_regularization=5, random_state=1)
    boosted = trees.fit(X=x_old, y=y_old).predict_proba(X=x_new)[:, 1]
    flat = np.full(shape=len(y_new), fill_value=y_old.mean())
    return {
        "start": start,
        "yes": int(y_new.sum()),
        "expected": round(float(simple.sum()), 1),
        "aucLogit": round(float(roc_auc_score(y_true=y_new, y_score=simple)), 3),
        "aucTrees": round(float(roc_auc_score(y_true=y_new, y_score=boosted)), 3),
        "apLogit": round(float(average_precision_score(y_true=y_new, y_score=simple)), 3),
        "apTrees": round(float(average_precision_score(y_true=y_new, y_score=boosted)), 3),
        "logLogit": round(float(log_loss(y_true=y_new, y_pred=simple)), 4),
        "logTrees": round(float(log_loss(y_true=y_new, y_pred=boosted)), 4),
        "logFlat": round(float(log_loss(y_true=y_new, y_pred=flat)), 4),
        "brierLogit": round(float(brier_score_loss(y_true=y_new, y_proba=simple)), 4),
    }


def areas_of(*, places: pd.Index) -> list[str]:
    """The area of each country, by its region on the United Nations' list."""
    codes = [str(place) for place in places]
    return [AREAS[region] for region in coco.convert(names=codes, src="ISO3", to="UNregion", not_found="Southern Europe")]


def landing(*, path: Callable[[Floats], Floats], stood: Floats, guess: list[float], size: list[float]) -> Floats:
    """The numbers of a rule with which countries, stepped year by year from where they stood, end closest to where they stood later: the smallest typical miss, as the replay counts it."""
    here = ~np.isnan(stood) & ~np.isnan(path(np.array(object=guess)))
    corners = np.vstack(tup=[guess, *(np.array(object=guess) + step for step in np.diag(v=size))])
    found = optimize.minimize(fun=lambda at: float(np.abs(path(at) - stood)[here].mean()), x0=guess, method="Nelder-Mead", options={"initial_simplex": corners, "maxiter": 4000, "xatol": 1e-7, "fatol": 1e-7})
    return np.asarray(a=found.x, dtype=np.float64)


def by_year(*, rows: pd.DataFrame, name: str, first: int, last: int) -> Floats:
    """One row for each year from `first` to `last`, one column for each country."""
    return rows[rows["year"].between(first, last)].pivot(index="year", columns="iso3", values=name).to_numpy(dtype=np.float64)


def lasting(*, own: pd.DataFrame, start: int, carry: float) -> float:
    """How much of its own pace a country keeps: ten years against the ten to twenty that follow, over all years before the start.

    `own` holds iso3, year and the distance from the rule. Told as the share of the last ten years' pace to start from, when `carry` of it is left after every ten years."""
    away = own.assign(own=own["own"].groupby(own["year"]).transform(lambda values: values - values.median()))
    table = away.pivot(index="year", columns="iso3", values="own")
    left = {turn: float(np.mean(carry ** (np.arange(1, min(20, start - turn) + 1) / 10))) for turn in range(1960, start - 9, 5)}
    pairs = [(share * table.loc[turn - 10 : turn - 1].mean(), table.loc[turn : turn + 19].mean()) for turn, share in left.items()]
    past, later = (pd.concat(objs=list(side)).to_numpy(dtype=float) for side in zip(*pairs, strict=True))
    both = ~(np.isnan(past) | np.isnan(later))
    return min(1.0, max(0.0, float((past[both] * later[both]).sum() / (past[both] ** 2).sum())))


def keep(*, slow: dict[str, object], own: pd.DataFrame, start: int) -> None:
    """Writes into a slow part the share of a country's own pace that lasts, and scales the pace it starts from by it."""
    carry, trend = slow["carry"], slow["trend"]
    assert isinstance(carry, float) and isinstance(trend, dict)
    slow["kept"] = lasting(own=own, start=start, carry=carry)
    # slow_part draws a trend towards the middle by the years it rests on, ten in twelve. What lasts of it is learned instead.
    slow["trend"] = {iso3: round(value * 1.2 * slow["kept"], 5) for iso3, value in trend.items()}


def luck_to_come(*, own: pd.DataFrame, start: int) -> float:
    """How far the jumps a country has had tell the ones to come: the slope, in logarithms, of its spread over the 25 years after a turn on its spread over the forty before, for all turns before the start.

    `own` holds iso3, year and the yearly luck. At 1 a country would keep its luck for good, at 0 the past would say nothing."""
    table = own.pivot(index="year", columns="iso3", values="own")
    turns = range(1960, start - 9, 5)
    past, later = (pd.concat(objs=[part.std().where(part.count() >= 8) for part in side]).to_numpy(dtype=float) for side in ([table.loc[turn - 40 : turn - 1] for turn in turns], [table.loc[turn : turn + 24] for turn in turns]))
    both = ~(np.isnan(past) | np.isnan(later))
    return min(1.0, max(0.0, float(np.polyfit(x=np.log(past[both]), y=np.log(later[both]), deg=1)[0])))


def shared(*, own: pd.DataFrame, start: int) -> dict[str, object]:
    """What all countries share of a pace, over all years before the start: how far it strays from one decade to the next, and from year to year within a decade."""
    whole = own.groupby("year")["own"].mean().dropna()

    def cut(*, late: int) -> tuple[float, float, float]:
        blocks = (start - 1 - late - whole.index[whole.index < start - late]) // 10
        yearly = whole[whole.index < start - late]
        counted = yearly.groupby(blocks).transform("count") >= 8
        yearly, blocks = yearly[counted], blocks[counted]
        within = yearly - yearly.groupby(blocks).transform("mean")
        spread, carry = float(within.std()), max(0.0, min(0.95, float(within.autocorr(lag=1))))
        return spread, carry, float(yearly.groupby(blocks).mean().var()) - spread**2 / 10 * (1 + carry) / (1 - carry)

    # Where the decades are cut is chance: the average of the ten ways to cut them stands.
    spreads, carries, slow = np.array(object=[cut(late=late) for late in range(10)]).T
    return {"world": {"spread": float(spreads.mean()), "carry": float(carries.mean())}, "shared": max(0.0, float(slow.mean())) ** 0.5}


def slow_part(*, rows: pd.DataFrame, left: str, start: int) -> dict[str, object]:
    """What a yearly rule misses about a country for ten years running: how large it is, how much carries to the next ten years, and where each country stands now."""
    known = rows.dropna(subset=[left]).copy()
    known["decade"] = (start - 1 - known["year"]) // 10
    means = known.groupby(["iso3", "decade"])[left].agg(["mean", "count"])
    table = means[means["count"] >= 8]["mean"].unstack()
    # Neighbours do well or badly together. What a whole area shares is told apart from what is a country's own.
    away = table - table.mean()
    grouped = away.groupby(areas_of(places=away.index))
    area, held = grouped.mean().where(grouped.count() >= 3), grouped.count()
    # A mean of few countries holds some of their own luck, which comes off.
    shared = max(0.0, float(np.nanmean((area**2 - grouped.var() / held).to_numpy())))
    late, early = area.iloc[:, :-1].to_numpy().ravel(), area.iloc[:, 1:].to_numpy().ravel()
    pairs = ~(np.isnan(late) | np.isnan(early))
    lasts = float(np.mean(late[pairs] * early[pairs])) / shared if pairs.sum() >= 10 and shared > 0 else 0.3
    alone = away - area.reindex(index=areas_of(places=away.index)).set_axis(labels=away.index)
    now, before = alone.iloc[:, :-1].to_numpy().ravel(), alone.iloc[:, 1:].to_numpy().ravel()
    both = ~(np.isnan(now) | np.isnan(before))
    carry = float(np.corrcoef(x=before[both], y=now[both])[0, 1]) if both.sum() > 20 else 0.3
    # Ten years of independent yearly noise leave a mean of their own. It is not a slow part, so it comes off.
    noise = float(known.groupby("iso3")[left].std().median()) ** 2 / 10
    spread = float(np.nanmean((table.to_numpy() - np.nanmean(table.to_numpy())) ** 2))
    latest = known[known["year"] >= start - 10].groupby("iso3")[left].agg(["mean", "count"])
    trend = latest["mean"] * latest["count"] / (latest["count"] + 2)
    # What all countries share in a year (an epidemic, a price, a fashion) is drawn for the whole world at once.
    world = known.groupby("year")[left].mean()
    return {
        "world": {"spread": float(world.std()), "carry": float(max(0.0, min(0.95, world.autocorr(lag=1))))},
        "area": {"spread": shared**0.5, "carry": max(0.05, min(0.9, lasts))},
        "carry": max(0.05, min(0.9, carry)),
        "spread": max(0.3 * spread, spread - noise - shared) ** 0.5,
        "trend": {str(iso3): round(float(value), 5) for iso3, value in trend.items()},
    }


def fit_democracy(*, rows: pd.DataFrame, start: int) -> dict[str, object]:
    """Yearly change of the liberal democracy index: a pull toward what income predicts, a wave shared by the world, and shocks with long tails.

    Waves are drawn, not forecast: the average change of each year is taken out before the pull is fitted."""
    known = rows[(rows["year"] < start) & (rows["year"] >= 1955)].dropna(subset=["next_libdem"]).copy()
    known = known[known["next_coupsWon"].fillna(value=0) == 0]
    known["change_in"] = known["next_libdem"] - known["libdem"]
    wave = known.groupby("year")["change_in"].mean()
    y = (known["change_in"] - known["year"].map(wave)).to_numpy(dtype=float)
    x = np.column_stack(tup=[np.ones(shape=len(known)), known["libdem"], known["income"]])
    weights, *_ = np.linalg.lstsq(a=x, b=y, rcond=None)
    # Settled democracies and settled dictatorships move least: shocks are measured against how open to change a level is.
    level = known["libdem"].clip(lower=0.02, upper=0.95)
    left = (y - x @ weights) / (level**0.8 * (1 - level) ** 1.5 / 0.2216).to_numpy(dtype=float).clip(min=0.12)
    small = known["change_in"].abs() <= 0.0005
    # Scores move further, up and down, in the three years after a slump and the four after a coup or an attempt.
    moving = ~small.to_numpy()
    after = np.column_stack(tup=[known["worst"] < SLUMP, known["coupLately"] >= np.exp(-3.5 / 6)]).astype(np.float64)[moving]
    moves = left[moving].astype(np.float64)

    def unlikely(at: Floats) -> float:
        return -float(stats.t.logpdf(x=moves, df=np.exp(at[1]), scale=np.exp(at[0] + after @ at[2:])).sum())

    best = optimize.minimize(fun=unlikely, x0=np.array(object=[np.log(0.012), np.log(1.5), 0.0, 0.0]), method="Nelder-Mead", options={"maxiter": 4000, "xatol": 1e-6, "fatol": 1e-6})
    scale, freedom, slump, coup = float(np.exp(best.x[0])), float(np.exp(best.x[1])), float(best.x[2]), float(best.x[3])
    coups = rows[(rows["year"] < start) & (rows["next_coupsWon"] > 0)].dropna(subset=["next_libdem"])
    # What the rule leaves is shared out as for births and lives: how far averages of ten years lie apart, and the years within them. A decade keeps three tenths of the slow part, as there.
    tide = shared(own=known[["iso3", "year"]].assign(own=known["change_in"] - x @ weights), start=start)
    yearly = tide["world"]
    assert isinstance(yearly, dict)
    return {
        "base": float(weights[0]), "level": float(weights[1]), "income": float(weights[2]),
        "still": float(small.mean()), "tails": float(max(1.3, freedom)), "scale": float(scale),
        "stir": {"slump": max(0.0, slump), "coup": max(0.0, coup)},
        "wave": {**yearly, "slow": {"spread": tide["shared"], "carry": 0.3}},
        "afterCoup": float((coups["next_libdem"] / coups["libdem"].clip(lower=0.02)).clip(upper=1.5).median()),
    }


def best_years(*, rows: pd.DataFrame, start: int) -> dict[str, list[list[float]]]:
    """The years of the last twenty whose income no later year has reached, and how far above the start it was, as a logarithm. A country at its best has none."""
    incomes = rows[rows["year"].between(start - MEMORY + 1, start)].pivot(index="year", columns="iso3", values="gdp")
    above = np.log(incomes / incomes.loc[start])
    later = above[::-1].cummax()[::-1].shift(periods=-1)
    return {str(iso3): [[int(year), round(float(above.loc[year, iso3]), 4)] for year in above.index[:-1] if above.loc[year, iso3] > max(0.0, float(later.loc[year, iso3]))] for iso3 in above.columns if above[iso3].max() > 0}


def apart(*, rows: pd.DataFrame, start: int) -> dict[str, dict[str, float]]:
    """How far countries grow apart: the spread of the change of log income over 10, 25 and 45 years, and the share that ends poorer, in the middle window of the record that ends by the start."""
    own = rows[~rows["gdpHow"].fillna(value="").str.startswith("its level") & (rows["year"] <= start)]
    incomes = np.log(own.pivot(index="year", columns="iso3", values="gdp"))
    found: dict[str, dict[str, float]] = {}
    for span in SPANS:
        moved = [(incomes.loc[first + span] - incomes.loc[first]).dropna() for first in range(int(incomes.index[0]), start - span + 1)]
        if moved:
            found[str(span)] = {"spread": float(np.median([change.std() for change in moved])), "poorer": float(np.median([(change < 0).mean() for change in moved])), "windows": len(moved)}
    return found


def fit_growth(*, rows: pd.DataFrame, start: int) -> dict[str, object]:
    """Growth of income per person: the world's year, a pull toward the frontier and one back to the country's own best years, a slow part of its own, shocks with long tails.

    A country's growth is told against the middle country of the year, so what sets it apart must be told against the others of that year too. Read as they are, longer lives and more
    people at the ages of work would let the whole world grow faster and faster, which no year of the fit can say."""
    rows = rows.assign(fallen=np.log(rows.groupby("iso3")["gdp"].transform(lambda values: values.rolling(window=MEMORY, min_periods=1).max()) / rows["gdp"]))
    known = rows[(rows["year"] < start) & (rows["year"] >= 1955)].dropna(subset=["next_change"]).copy()
    frontier = known.groupby("year")["gdp"].transform(lambda values: values.nlargest(n=25).median())
    known["gap"] = np.log(known["gdp"]) - np.log(frontier)
    known["next"] = known["next_change"].clip(lower=-0.35, upper=0.35)
    world = known[(known["next_civil"] < 2)].groupby("year")["next"].median()
    known["shared"] = known["year"].map(world)
    known["own"] = known["next"] - known["shared"]
    known["lives"] = (known["life"] - 70) / 10
    # The pull toward the frontier is a straight line. A square of the distance never counted (t of -1.4, -0.8, 0.9 and -1.2 from the four starts), and it left the poorest without a pull.
    names = ["gap", "above", "conflict", "war", "open", "work", "lives"]
    known["working"] = (known["work"].clip(upper=0.72) - 0.6) * 10
    beside = {name: known[name] - known.groupby("year")[name].transform("mean") for name in ("gap", "open", "working", "lives")}
    parts = [beside["gap"], known["gap"].clip(lower=0), (known["next_civil"] == 1) * borne(people=known["pop"]), (known["next_civil"] == 2) * borne(people=known["pop"]), beside["open"], beside["working"], beside["lives"]]
    x = np.column_stack(tup=[np.ones(shape=len(known)), *parts]).astype(np.float64)
    # A light ridge on everything but the constant keeps small samples from bending the poorest countries' path.
    ridge = np.diag(v=[0.0, *([len(known) * 0.004] * len(names))])
    own_growth, fallen = known["own"].to_numpy(dtype=float), known["fallen"].to_numpy(dtype=float)

    def plain(growth: Floats) -> Floats:
        return np.linalg.solve(a=x.T @ x + ridge, b=x.T @ growth)

    def pull_lately(growth: Floats, weights: Floats) -> float:
        """The pull that fits the last thirty years before the start, the span that also gives the pace just seen, with every other weight as fitted on all years."""
        since, gap = (known["year"] >= start - 30).to_numpy(), x[:, 1]
        rest = growth - x @ weights + gap * weights[1]
        return float((gap[since] @ rest[since]) / (gap[since] @ gap[since]))

    # How much faster a country grows for each step of e under its best income of the last twenty years, at the same pace last year and over the last ten:
    # a fall comes from a bad pace that lasts, and without the pace the two would hide each other. On made-up histories of the same size this gives back the pull that was put in, or a little less.
    known["left"] = own_growth - x @ plain(own_growth)
    lately = known.groupby("iso3")["left"].shift(periods=1)
    pace = known.groupby("iso3")["left"].transform(lambda values: values.shift(periods=1).rolling(window=10, min_periods=5).mean())
    seen = (lately.notna() & pace.notna()).to_numpy()
    held = np.column_stack(tup=[x, lately, pace, fallen])[seen].astype(np.float64)
    regain = max(0.0, float(np.linalg.lstsq(a=held, b=own_growth[seen], rcond=None)[0][-1]))
    weights = plain(own_growth - regain * fallen)
    # Poor countries have caught up faster in some decades than in others, faster since the 1990s than before (Patel, Sandefur and Subramanian 2021, Kremer, Willis and You 2022). A century lies somewhere between the two fits.
    lately_gap = pull_lately(growth=own_growth - regain * fallen, weights=weights)
    known["left"] = own_growth - regain * fallen - x @ weights
    slow = slow_part(rows=known, left="left", start=start)
    keep(slow=slow, own=known[["iso3", "year"]].assign(own=known["left"]), start=start)
    before = known.groupby("iso3")["left"].shift(periods=1)
    both = before.notna()
    momentum = float(np.corrcoef(x=before[both].clip(lower=-0.15, upper=0.15), y=known.loc[both, "left"].clip(lower=-0.15, upper=0.15))[0, 1])
    quick = (known["left"] - momentum * before)[both]
    # How much a country jumps is taken from its last forty years: China of the 1960s says nothing about China of the 2030s.
    late = both & (known["year"] >= start - 40)
    own = quick[late].groupby(known.loc[late, "iso3"]).std().fillna(value=quick.groupby(known.loc[both, "iso3"]).std())
    freedom, _, scale = stats.t.fit(data=(quick / known.loc[both, "iso3"].map(own)).dropna().to_numpy(dtype=float), floc=0)
    # A country that has jumped twice as much as the middle one will not do so for good: the record says how much of that lasts.
    lasts = luck_to_come(own=known[both][["iso3", "year"]].assign(own=quick), start=start)
    own = own.median() * (own / own.median()) ** lasts
    # The pace of the last thirty years and the average since 1870, half and half: of the three rules tried on the years up to 1979 the one that missed least (long_run.py).
    recent, usual = float(world.tail(n=30).mean()), ((LONG["to"] - LONG["from"]) * LONG["growth"] + float(world.sum()) + float(world.head(n=10).mean()) * (int(world.index[0]) - LONG["to"])) / (start - LONG["from"])
    return {
        "world": {"mean": (recent + usual) / 2, "recent": recent, "usual": usual, "spread": float(world.tail(n=40).std()), "carry": float(world.autocorr(lag=1))},
        "base": float(weights[0]), **{name: float(weight) for name, weight in zip(names, weights[1:], strict=True)},
        "gapLately": lately_gap, "apart": apart(rows=rows, start=start),
        "regain": regain, "best": best_years(rows=rows, start=start), "momentum": max(0.0, momentum), "slow": slow,
        "tails": float(max(2.2, freedom)), "scale": float(scale), "luck": lasts,
        "spread": {str(iso3): round(float(value), 4) for iso3, value in own.items() if np.isfinite(value)},
    }


def fit_tie(*, rows: pd.DataFrame, start: int) -> dict[str, float]:
    """Child deaths that go with a life expectancy, as a logarithm, and how far 99 country-years in 100 lie from them.

    `together`: how a country's ten-year changes of the two go with each other, once their levels are taken out."""
    known = rows[(rows["year"] <= start) & (rows["child"] > 0)].dropna(subset=["life", "child"]).sort_values(by=["iso3", "year"]).copy()
    known["log"] = np.log(known["child"])
    lives = (known["life"].to_numpy(dtype=float) - 70) / 10
    x = np.column_stack(tup=[np.ones(shape=len(known)), lives, lives**2])
    weights, *_ = np.linalg.lstsq(a=x, b=known["log"].to_numpy(dtype=float), rcond=None)
    low, high = np.quantile(a=known["log"].to_numpy(dtype=float) - x @ weights, q=[0.005, 0.995])
    changes = known.assign(more=known.groupby("iso3")["life"].diff(periods=10), fewer=known.groupby("iso3")["log"].diff(periods=10)).dropna(subset=["more", "fewer"])
    levels = np.column_stack(tup=[np.ones(shape=len(changes)), changes["life"], changes["log"]]).astype(np.float64)
    left = [values - levels @ np.linalg.lstsq(a=levels, b=values, rcond=None)[0] for values in (changes["more"].to_numpy(dtype=float), changes["fewer"].to_numpy(dtype=float))]
    return {"base": float(weights[0]), "level": float(weights[1]), "squared": float(weights[2]), "low": float(low), "high": float(high), "together": float(np.corrcoef(x=left[0], y=left[1])[0, 1])}


def breathing(*, particles: pd.Series) -> pd.Series:
    """The share of people who breathe less than 35 micrograms of fine particles, from the average of their country.

    The World Bank stopped counting these people in 2017, in an older edition of the measures than its averages have. So the share is told from the average for every country and year alike,
    with the air of its people spread as a lognormal. The width is the one that fits the 2,088 counts from 1990 to 2017 best."""
    return pd.Series(data=stats.norm.cdf(np.log(35 / particles.clip(lower=1)) / WITHIN + WITHIN / 2), index=particles.index)


def fit_air(*, rows: pd.DataFrame, start: int) -> dict[str, float]:
    """How much of the way to clean air a country goes each year, by its income: the share of people breathing less than 35 micrograms of fine particles, over each ten years back from the last measure.

    Told as one share for all incomes and one that grows with income, each country counting by the root of its people. The averages begin in 1990, so a start before 2000 gets no change of its own."""
    known = rows[rows["year"] <= start].dropna(subset=["pm25"]).set_index(["iso3", "year"])
    clean = breathing(particles=known["pm25"])
    ends = known.index.get_level_values("year")
    spans = [(last - 10, last) for last in range(ends.max(), ends.min() + 9, -10)] if len(known) > 0 else []
    table = [
        (float(known.loc[(iso3, first), "income"]), float((clean[(iso3, last)] - clean[(iso3, first)]) / (last - first)), float(1 - clean[(iso3, first)]), float(known.loc[(iso3, first), "pop"]) ** 0.5 * (last - first) / 10)
        for first, last in spans
        for iso3 in sorted(known.index.unique(level="iso3"))
        if (iso3, first) in known.index and (iso3, last) in known.index and clean[(iso3, first)] < 0.98
    ]
    if not table:
        return {"base": 0.0, "income": 0.0}
    income, pace, left, weight = np.array(object=table).T
    x = np.column_stack(tup=[left, left * income.clip(min=-1, max=2)])
    root = np.sqrt(weight)
    base, slope = np.linalg.lstsq(a=x * root[:, None], b=pace * root, rcond=None)[0]
    return {"base": float(base), "income": float(slope)}


class Simple(TypedDict):
    """The simple rule that came closest on one quantity before a start."""

    rule: str
    # The rule as replay.ts has it: a yearly change as a line on the level. The pace of each country alone is no line, and has none.
    line: list[float]
    # The line as the engine steps it. For life expectancy the first number is told by people, wars apart.
    base: float
    slope: float
    weight: float
    miss: dict[str, float]
    spans: dict[str, dict[str, float]]


def fit_health(*, rows: pd.DataFrame, start: int, simple: dict[str, Simple]) -> dict[str, object]:
    """Child deaths, births per woman, life expectancy and carbon: a yearly change, and a slow part of each country's own.

    Child deaths fall at the pace of the typical country, whatever the level: on starts in 1980 and 1990 scored in 2000, level and income made the
    forecast worse. Life expectancy keeps its level (gains slow down at the top) and loses income for the same reason.

    `simple` holds the simple rules that take part. The level of the one for life expectancy is told here, as the engine's own is."""
    recent = rows[(rows["year"] < start) & (rows["year"] >= start - 20)].copy()
    known = rows[(rows["year"] < start) & (rows["year"] >= start - 30)].copy()
    for name in ("child", "fertility", "life", "co2"):
        for frame in (known, recent):
            frame[f"next_{name}"] = frame.groupby("iso3")[name].shift(periods=-1)
    fought = rows["year"].where(rows["civil"] == 2).groupby(rows["iso3"]).ffill()
    recent["fought"] = (recent["next_civil"] == 2) * borne(people=recent["pop"])
    recent["after"] = ((recent["next_civil"] < 2) & (recent["year"] + 1 - fought.reindex(index=recent.index) <= 5)) * borne(people=recent["pop"])
    recent = recent.dropna(subset=["next_child", "next_fertility", "next_life"])
    before = rows[rows["year"] < start].copy()
    for name in ("child", "fertility", "life"):
        before[f"next_{name}"] = before.groupby("iso3")[name].shift(periods=-1)
    last = min(start, COUNTED)
    first = last - SPAN

    def yearly(*, change: pd.Series, parts: list[pd.Series]) -> Floats:
        return np.asarray(a=np.linalg.lstsq(a=np.column_stack(tup=[np.ones(shape=len(change)), *parts]).astype(np.float64), b=change.to_numpy(dtype=float), rcond=None)[0], dtype=np.float64)

    def rule(*, frame: pd.DataFrame, change: pd.Series, parts: list[pd.Series], names: list[str], weights: Floats, middle: bool = False, swing: Callable[[pd.Series], pd.Series] | None = None) -> dict[str, object]:
        x = np.column_stack(tup=[np.ones(shape=len(frame)), *parts]).astype(np.float64)
        if middle:
            weights[0] = (change - x[:, 1:] @ weights[1:]).groupby(frame["iso3"]).mean().median()
        rest = frame[["iso3", "year"]].assign(left=change.to_numpy(dtype=float) - x @ weights)
        slow = slow_part(rows=rest if swing is None else rest.assign(left=rest["left"] / swing(frame["life"])), left="left", start=start)
        return {**{name: float(weight) for name, weight in zip(["base", *names], weights, strict=True)}, "slow": slow, "yearly": float(rest.groupby("iso3")["left"].std().median())}

    def swings(*, gain: pd.Series, parts: list[pd.Series], weights: Floats) -> float:
        """How the distance of a country's ten-year pace from the rule changes with each year of life expectancy, as a logarithm."""
        x = np.column_stack(tup=[np.ones(shape=len(recent)), *parts]).astype(np.float64)
        rest = recent[["iso3", "life"]].assign(left=gain.to_numpy(dtype=float) - x @ weights, decade=(start - 1 - recent["year"]) // 10)
        paces = rest.groupby(["iso3", "decade"])[["left", "life"]].mean()
        return float(np.polyfit(x=paces["life"].clip(lower=50, upper=85), y=np.log(paces["left"].abs().clip(lower=0.01)), deg=1)[0])


    def falling(*, table: pd.DataFrame) -> pd.Series:
        """The yearly change of child deaths as the engine steps it: before what is hard to save slows a fall."""
        change = np.log(table["next_child"].clip(lower=1.2) / table["child"].clip(lower=1.2)).clip(lower=-0.15, upper=0.1)
        return change.where(change >= 0, change * (1 + STUBBORN[str(start)] / table["child"]))

    fall, wars = falling(table=recent), [recent["fought"]]
    child = rule(frame=recent, change=fall, parts=wars, names=["war"], weights=yearly(change=fall, parts=wars), middle=True)
    # How fast children stop dying in the world is told by the average person and not by the middle country, as the growth of the world is told by its output.
    child["base"] = float(np.average(a=fall - float(str(child["war"])) * recent["fought"], weights=recent["pop"]))
    lately = recent["year"] >= start - 10
    child["baseLately"] = float(np.average(a=(fall - float(str(child["war"])) * recent["fought"])[lately], weights=recent.loc[lately, "pop"]))
    # How far a century may stray from halfway between the two: as far as the same rule, known in each year from 1970 to ten years before the start, missed the pace that came by then.
    every = rows[rows["year"] < start].copy()
    every["next_child"] = every.groupby("iso3")["child"].shift(periods=-1)
    every = every.dropna(subset=["next_child", "pop"])
    every["fall"] = falling(table=every) - float(str(child["war"])) * (every["next_civil"] == 2) * borne(people=every["pop"])
    paces = (every["fall"] * every["pop"]).groupby(every["year"]).sum() / every["pop"].groupby(every["year"]).sum()
    misses = [paces.loc[known:].mean() - (paces.loc[known - SPAN : known - 1].mean() + paces.loc[known - 10 : known - 1].mean()) / 2 for known in range(1970, last - 9)]
    child["strays"] = float(np.sqrt(np.mean(np.square(misses))))
    many = recent[recent["fertility"] > SETTLED]
    fewer, inputs = np.log(many["next_fertility"]) - np.log(many["fertility"]), [np.log(many["fertility"]) - 1, many["income"], np.log(many["child"].clip(lower=2)) - 3]
    births = rule(frame=many, change=fewer, parts=inputs, names=["level", "income", "child"], weights=yearly(change=fewer, parts=inputs))
    # Where births settle is read off the record as well: the point that lands the countries where they stood, with the rule above two children held. Read again on the windows that end five to twenty years
    # earlier, the point moves up and down: no window has the last word, so their average stands, and their spread says how little they know of a century. What the countries under two children miss it by, less their yearly luck, is how far apart they settle.
    falls = [float(str(births[name])) for name in ("base", "level", "income", "child")]
    points: list[float] = []
    apart: list[float] = []
    for end in range(max(last - SPAN, int(rows["year"].min()) + SPAN), last + 1, 5):
        births_stood, incomes, infants = (by_year(rows=rows, name=name, first=end - SPAN, last=end) for name in ("fertility", "income", "child"))

        def settling(at: Floats, *, stood: Floats = births_stood, incomes: Floats = incomes, infants: Floats = infants) -> Floats:
            now = stood[0]
            settle = at[0] + KEPT * (np.minimum(now, SETTLED) - 1.6)
            for income, lost in zip(incomes[:-1], infants[:-1], strict=True):
                many_yet = now * np.exp(falls[0] + falls[1] * (np.log(now) - 1) + falls[2] * income + falls[3] * (np.log(lost.clip(min=2)) - 3))
                now = np.where(now > SETTLED, many_yet, now + NEARING * (settle - now))
            return np.asarray(a=now, dtype=np.float64)

        found = landing(path=settling, stood=births_stood[-1], guess=[1.6], size=[0.2])
        points.append(float(found[0]))
        apart.extend((births_stood[-1] - settling(found))[births_stood[0] <= SETTLED].tolist())
    way = 1 - (1 - NEARING) ** SPAN
    luck = LUCK * float(np.sqrt(sum((1 - NEARING) ** (2 * year) for year in range(SPAN)))) / way
    typical = 1.2533 * float(np.nanmean(np.abs(np.array(object=apart) - np.nanmedian(apart)))) / way
    births["settle"] = {"middle": float(np.mean(a=points)), "century": float(np.std(a=points, ddof=1)), "country": max(0.0, typical**2 - luck**2) ** 0.5}
    ill, well = EPIDEMIC
    for table in (recent, before):
        during = table["year"].between(ill, well - 1)
        table.loc[during, "next_life"] = table["life"] + (table["iso3"].map(rows[rows["year"] == well].set_index("iso3")["life"]) - table["iso3"].map(rows[rows["year"] == ill].set_index("iso3")["life"])) / (well - ill)
    # Within five years of the end of a war, part of what it took comes back. Above 80 the gains of the record no longer shrink with the level: a straight line would stop everyone near 86.
    gain, parts = (recent["next_life"] - recent["life"]).clip(lower=-3, upper=2), [(recent["life"] - 80).clip(upper=0), recent["fought"], recent["after"]]
    single = yearly(change=gain, parts=parts)
    # A country's own pace strays far where lives are short, and hardly where they are long. Its slow part is told for a country at 65 years.
    lives = by_year(rows=rows, name="life", first=first, last=last)
    long = rows[rows["year"].between(first - 5, last)].pivot(index="year", columns="iso3", values="civil").to_numpy(dtype=np.float64) == 2
    lately = [long[max(0, at - 5) : at].any(axis=0) & ~long[at] for at in range(len(long) - SPAN, len(long))]
    weigh = borne(people=rows[rows["year"] == last].set_index("iso3")["pop"].sort_index()).to_numpy(dtype=float)

    def lengthening(at: Floats) -> Floats:
        now = lives[0]
        for at_war, after in zip(long[-SPAN:], lately, strict=True):
            now = now + at[0] + at[1] * np.minimum(0, now - 80) + (single[2] * at_war + single[3] * after) * weigh
        return np.asarray(a=now, dtype=np.float64)

    pace = landing(path=lengthening, stood=lives[-1], guess=[single[0], single[1]], size=[0.05, 0.005])
    # Which countries gain faster is told by countries, each counted once. How fast the world gains is told by people: the middle country left China and India out, a third of them.
    # Read on single years, whose jumps are cut: China climbed out of a famine in the first of the twenty years before 1980.
    longer = np.array(object=[pace[0], pace[1], single[2], single[3]])
    longer[0] += float(np.average(a=gain - sum((weight * part for weight, part in zip(longer[1:], parts, strict=True)), start=longer[0] + 0 * gain), weights=recent["pop"]))
    # The simple rule says which countries gain faster. Its line holds what wars took in those years, and the engine adds wars on top, so its level is told the same way: by people, wars apart.
    if simple["life"]["rule"] != "still":
        simple["life"]["base"] = float(np.average(a=gain - simple["life"]["slope"] * recent["life"] - longer[2] * recent["fought"] - longer[3] * recent["after"], weights=recent["pop"]))
    fade = swings(gain=gain, parts=parts, weights=longer)

    def swing(life: pd.Series) -> pd.Series:
        return np.exp(fade * (life.clip(lower=50, upper=85) - 65))

    life = {**rule(frame=recent, change=gain, parts=parts, names=["below", "war", "after"], weights=longer, swing=swing), "fade": fade}
    burn = known[(known["co2"] > 0) & (known["next_co2"] > 0) & known["next_change"].notna()].copy()
    burn["next_pop"] = burn.groupby("iso3")["pop"].shift(periods=-1)
    burn = burn.dropna(subset=["next_pop"])
    change = (np.log(burn["next_co2"] / burn["next_pop"]) - np.log(burn["co2"] / burn["pop"])).clip(lower=-0.25, upper=0.25)
    growth = burn["next_change"].clip(lower=-0.15, upper=0.15)
    level = np.log(burn["co2"] * 1e6 / burn["pop"]).clip(lower=-4, upper=4)
    # What a year of growth adds is told by single years, the pace that goes with a level by twenty of them. Income itself is left out: rich and poor countries at the same carbon differ in how it moves,
    # but no country's carbon has grown faster because it had grown rich, and read that way the rule sent carbon too high from every start since 1985.
    answer = yearly(change=change, parts=[level, growth])
    each = rows.assign(each=np.log((rows["co2"] * 1e6 / rows["pop"]).where(rows["co2"] > 0)))
    carbon_stood, earned = by_year(rows=each, name="each", first=start - SPAN, last=start), by_year(rows=each, name="income", first=start - SPAN, last=start)

    def burning(at: Floats) -> Floats:
        now = carbon_stood[0]
        for grown in np.diff(a=earned, axis=0):
            now = now + at[0] + at[1] * np.clip(now, -4, 4) + answer[2] * np.clip(grown, -0.15, 0.15)
        return np.asarray(a=now, dtype=np.float64)

    pace = landing(path=burning, stood=carbon_stood[-1], guess=[answer[0], answer[1]], size=[0.01, 0.005])
    weights = np.array(object=[pace[0], pace[1], answer[2]])
    carbon = rule(frame=burn, change=change, parts=[level, growth], names=["level", "growth"], weights=weights)
    puffs = before.assign(co2=before["co2"].where(before["co2"] > 0))
    puffs["next_each"] = np.log(puffs["co2"] * 1e6 / puffs["pop"]).groupby(puffs["iso3"]).shift(periods=-1)
    puffs["each"] = np.log(puffs["co2"] * 1e6 / puffs["pop"])
    own = {
        "child": falling(table=before),
        "births": (np.log(before["next_fertility"]) - np.log(before["fertility"])).where(before["fertility"] > SETTLED),
        "life": ((before["next_life"] - before["life"]).clip(lower=-3, upper=2) - float(str(life["below"])) * (before["life"] - 80).clip(upper=0)) / swing(before["life"]),
        "carbon": (puffs["next_each"] - puffs["each"]).clip(lower=-0.25, upper=0.25) - pace[1] * puffs["each"].clip(lower=-4, upper=4) - answer[2] * before["next_change"].clip(lower=-0.15, upper=0.15),
    }
    for name, part in (("child", child), ("births", births), ("life", life), ("carbon", carbon)):
        slow = part["slow"]
        assert isinstance(slow, dict)
        keep(slow=slow, own=before[["iso3", "year"]].assign(own=own[name]), start=start)
        # Births fall faster or slower with their level, with income and with child deaths. That is the rule, not a pace of its own.
        ruled = falls[1] * (np.log(before["fertility"]) - 1) + falls[2] * before["income"] + falls[3] * (np.log(before["child"].clip(lower=2)) - 3) if name == "births" else 0.0
        slow.update(shared(own=before[["iso3", "year"]].assign(own=own[name] - ruled), start=start))
    return {"child": child, "births": births, "life": life, "carbon": carbon, "tie": fit_tie(rows=rows, start=start)}


def own_size(*, decades: Floats) -> Floats:
    """How large the numbers of each row usually are against the average row, as a logarithm. The fewer decades a row has, the more its difference is taken for luck."""
    count = (~np.isnan(decades)).sum(axis=1)
    many = np.maximum(count, 1)
    # The logarithm of the size of n normal draws lies this much under the true one on average, and spreads by this much.
    raw = 0.5 * np.log((np.nansum(a=decades**2, axis=1) / many).clip(min=1e-10)) - 0.5 * (special.digamma(many / 2) - np.log(many / 2))
    luck = 0.25 * special.polygamma(1, many / 2)
    seen = count > 0
    between = max(1e-6, float(raw[seen].var() - luck[seen].mean()))
    share = np.where(seen, between / (between + luck), 0.0)
    return np.asarray(a=share * (raw - (share * raw).sum() / share.sum()), dtype=np.float64)


def peers(*, table: pd.DataFrame, at: int) -> tuple[pd.Series, dict[str, tuple[float, float]]] | None:
    """What the years up to one year say of the pace of each country: how fast it moved over the last twenty, or ten where the record is shorter, and three rules for all of them, each a yearly change as a line on
    the level. Nothing changes, every country moves as the middle one did, or as the countries that stood where it stands did: the lines of replay.ts."""
    far = table.loc[at - SPAN] if at - SPAN in table.index else table.loc[at] * np.nan
    near = table.loc[at - 10] if at - 10 in table.index else table.loc[at] * np.nan
    pace = (table.loc[at] - far.fillna(value=near)) / far.notna().map({True: SPAN, False: 10})
    known = pace.notna()
    if known.sum() < 50:
        return None
    slope, base = np.polyfit(x=far.fillna(value=near)[known], y=pace[known], deg=1)
    return pace, {"still": (0.0, 0.0), "pace": (float(pace[known].median()), 0.0), "peers": (float(base), float(slope))}


def fit_simple(*, rows: pd.DataFrame, start: int) -> dict[str, Simple]:
    """For each quantity, the simple rule that came closest on the years before the start: on every span of 10, 15 and 20 years that ended by then, each rule read off the years before that span. Its line is read off
    the twenty years before the start. `weight` is the share it has in the engine: half, as is usual where two forecasts are put together, or none."""
    last = min(start, COUNTED)
    each = rows.assign(child=np.log(rows["child"].clip(lower=1e-6)), co2=np.log((rows["co2"] * 1e6 / rows["pop"]).where(rows["co2"] > 0)))
    found: dict[str, Simple] = {}
    for name, column in (("life", "life"), ("births", "fertility"), ("child", "child"), ("carbon", "co2"), ("democracy", "libdem")):
        table = each.pivot(index="year", columns="iso3", values=column)
        table = table[table.notna().sum(axis=1) > 50].loc[:last]
        spans: dict[str, dict[str, float]] = {}
        whole: list[dict[str, float]] = []
        for span in (10, 15, 20):
            cases: list[dict[str, float]] = []
            for first in range(int(table.index.min()) + 10, int(table.index.max()) - span + 1):
                told = peers(table=table, at=first)
                if told is None:
                    continue
                pace, lines = told
                now, came = table.loc[first], table.loc[first + span]
                missed = {"trend": float((now + pace * span - came).abs().mean())}
                for rule, (base, slope) in lines.items():
                    guess = now
                    for _ in range(span):
                        guess = guess + base + slope * guess
                    missed[rule] = float((guess - came).abs().mean())
                cases.append(missed)
            whole += cases
            spans[str(span)] = {rule: float(np.mean(a=[case[rule] for case in cases])) for rule in ("still", "trend", "pace", "peers")} | {"spans": len(cases)}
        miss = {rule: float(np.mean(a=[case[rule] for case in whole])) for rule in ("still", "trend", "pace", "peers")}
        best = min(miss, key=lambda rule: miss[rule])
        now_told = peers(table=table, at=int(table.index.max()))
        assert now_told is not None
        weight = EVENLY if name in COMBINED else 0.0
        if weight > 0 and best not in now_told[1]:
            raise SystemExit(f"{start}: {best} came closest on {name}, and the engine has no line for it.")
        base, slope = now_told[1].get(best, (0.0, 0.0))
        found[name] = {"rule": best, "line": [round(base, 6), round(slope, 6)], "base": base, "slope": slope, "weight": weight, "miss": miss, "spans": spans}
    return found


def leaders(*, rows: pd.DataFrame) -> pd.Series:
    """The mean income of the richest fifth of the people in each year, all people of a country counted at its average."""
    kept = rows.dropna(subset=["gdp"]).sort_values(by=["year", "gdp"], ascending=[True, False])
    people = kept.groupby("year")["pop"]
    counted = np.minimum(kept["pop"], (0.2 * people.transform("sum") - (people.cumsum() - kept["pop"])).clip(lower=0))
    return (counted * kept["gdp"]).groupby(kept["year"]).sum() / counted.groupby(kept["year"]).sum()


def fit_moves(*, rows: pd.DataFrame, start: int) -> dict[str, object]:
    """People who move in and out, per person: the pace that a country's income and size go with, and how fast a country's own pace returns to it.

    Income is set beside that of the richest fifth of the world's people. Set beside the 13th richest country, the rule drew fewer to the large rich hosts as small countries passed them. Large countries move
    less for each person: more of their moves stay inside. Years of civil war are left out, as the engine adds those who flee, and so is the Gulf, whose workers come and go. Each country counts by its people:
    counted alike, the rule gave the rich hosts too few from every start.
    Countries of one size and income still differ: a decade of China has never strayed far, one of the Emirates often has. `own` is how far each strays against the average country. It is read from how far its decades so
    far lay from that pace, less the luck that few decades hold, times `lasts`: how much of such a difference the decade after has kept. A lasting level of its own beside the rule, as in Azose, Ševčíková and
    Raftery (2016), was looked for, and so was the income of the countries next door: little of what sets a country apart in one decade is left four decades later, and neither foretells the decades after a start better."""
    counted = rows[rows["year"] <= start].copy()
    counted["gap"] = np.log(counted["gdp"] / counted["year"].map(leaders(rows=counted))).clip(lower=-0.9)
    known = counted[counted["civil"] < 2].dropna(subset=["migration", "gdp"]).copy()
    known["scale"] = ((known["pop"] / 1e7) ** -0.1).clip(lower=0.35, upper=1.6)
    known["pace"] = known["migration"].clip(lower=-20, upper=25) / 1000
    recent = known[(known["year"] > start - 20) & ~known["iso3"].isin(GULF)]
    x = np.column_stack(tup=[recent["scale"], recent["scale"] * recent["gap"]]).astype(np.float64)
    people = np.sqrt(recent["pop"].to_numpy(dtype=float))
    weights, *_ = np.linalg.lstsq(a=x * people[:, None], b=recent["pace"].to_numpy(dtype=float) * people, rcond=None)
    known["own"] = known["pace"] / known["scale"] - weights[0] - weights[1] * known["gap"]
    decades = known.assign(decade=(start - known["year"]) // 10).groupby(["iso3", "decade"])[["own", "year"]].agg({"own": "mean", "year": "size"})
    decades = decades[decades["year"] >= 8]
    table = decades["own"].unstack()
    away = table.to_numpy(dtype=np.float64)
    now, past = away[:, :-1].ravel(), away[:, 1:].ravel()
    both = ~(np.isnan(now) | np.isnan(past))
    kept = float((past[both] * now[both]).sum() / (past[both] ** 2).sum())
    told, came = [], []
    for at in range(away.shape[1] - 1):
        seen = ~np.isnan(away[:, at]) & ~np.isnan(away[:, at + 1 :]).all(axis=1)
        size = np.log(np.abs(away[seen, at]).clip(min=1e-5))
        told.append(own_size(decades=away[:, at + 1 :])[seen])
        came.append(size - size.mean())
    before, after = np.concatenate(told), np.concatenate(came)
    lasts = min(1.0, max(0.0, float((before * after).sum() / (before**2).sum())))
    own = np.exp(lasts * own_size(decades=away))
    return {
        "base": float(weights[0]), "gap": float(weights[1]), "carry": max(0.05, min(0.95, kept)), "spread": float(np.sqrt(np.nanmean((away / own[:, None]) ** 2))), "lasts": lasts,
        "own": {str(iso3): round(float(size), 3) for iso3, size in zip(table.index, own, strict=True)},
    }


def tidy(value: object) -> object:
    if isinstance(value, dict):
        return {key: tidy(entry) for key, entry in value.items()}
    return round(value, 6) if isinstance(value, float) else value


def famine_rows(*, rows: pd.DataFrame) -> pd.DataFrame:
    """Country-years from 1965 on in which no famine was going on, with a mark where one began."""
    kept = rows[rows["year"].between(1965, FAMINE_LAST)].copy()
    kept["war"], kept["people"] = (kept["civil"] == 2).astype(float), np.log(kept["pop"]) - 16
    began = {(iso3, first) for iso3, first, _, _ in FAMINES}
    going = {(iso3, year) for iso3, first, last, _ in FAMINES for year in range(first + 1, last + 1)}
    at = list(zip(kept["iso3"], kept["year"], strict=True))
    kept["famine"] = [float(entry in began) for entry in at]
    return kept[[entry not in going for entry in at]]


def fit_famine(*, rows: pd.DataFrame, start: int) -> dict[str, object]:
    """The yearly chance that a famine of 100,000 deaths or more begins, and the size and length of those on record."""
    known = famine_rows(rows=rows[rows["year"] < start])
    model = LogisticRegression(C=1, max_iter=5000, solver="newton-cholesky", tol=1e-10).fit(X=known[FAMINE_INPUTS].to_numpy(dtype=float), y=known["famine"])
    before = [entry for entry in FAMINES if entry[1] < start]
    deaths = np.log([dead for _, _, _, dead in before])
    return {"base": float(model.intercept_[0]), "weights": dict(zip(FAMINE_INPUTS, model.coef_[0].tolist(), strict=True)), "size": float(deaths.mean()), "spread": float(deaths.std(ddof=1)), "years": sorted(min(last, start - 1) - first + 1 for _, first, last, _ in before)}


def score_famine(*, before: pd.DataFrame, after: pd.DataFrame, start: int, until: int) -> str:
    known, later = famine_rows(rows=before[before["year"] < start]), famine_rows(rows=after[after["year"].between(start, until)])
    model = LogisticRegression(C=1, max_iter=5000, solver="newton-cholesky", tol=1e-10).fit(X=known[FAMINE_INPUTS].to_numpy(dtype=float), y=known["famine"])
    said = model.predict_proba(X=later[FAMINE_INPUTS].to_numpy(dtype=float))[:, 1]
    return f"| a famine begins (100,000 deaths) | {start} | {start}–{min(until, FAMINE_LAST)} | {later['famine'].sum():.0f} | {said.sum():.1f} | {roc_auc_score(y_true=later['famine'], y_score=said):.3f} | | {log_loss(y_true=later['famine'], y_pred=said):.4f} | | {log_loss(y_true=later['famine'], y_pred=np.full(shape=len(later), fill_value=known['famine'].mean())):.4f} |"


def widening(*, rows: pd.DataFrame, firsts: range) -> list[str]:
    """Does the slope of `solve` help on years the fit never saw? Each five years after a fit are scored once, plain, with one lasting slope and with a slope that follows time."""
    target = next(target for target in TARGETS if target.widens)
    lines = ["", "## The slope of the rate of new conflicts", "", "Fitted up to each start and scored on the five years after it, so that every year counts once. The sum of the log loss: lower is better. The slope that would have suited those years best is known only afterwards.", "",
             "| Fitted up to | Happened | Plain | One lasting slope | A slope that follows time | Its value | Would have suited best |", "|---|---|---|---|---|---|---|"]
    totals = np.zeros(shape=3)
    for start in firsts:
        part = rows[(rows["state"] == 1) & (rows["year"] < start + 5)].query(expr=target.rows).dropna(subset=["next_civil", "next_coups"])
        old, new = part[part["year"] < start], part[part["year"] >= start]
        y, came = (frame.eval(expr=target.yes).to_numpy(dtype=bool) for frame in (old, new))
        x, later = (matrix(rows=frame, target=target, start=start) for frame in (old, new))
        model = LogisticRegression(C=target.penalty, max_iter=5000, solver="newton-cholesky", tol=1e-9).fit(X=x, y=y)
        odds, ahead, recent = model.decision_function(X=x), model.decision_function(X=later), x[:, -1] >= -1
        lasting = float(LogisticRegression(C=1000, max_iter=5000).fit(X=np.column_stack(tup=[odds, x[:, -1]]), y=y).coef_[0][0])
        weights = solve(x=x, y=y, target=target)
        moving = float(weights[1] / model.coef_[0][0])
        kept = float(logistic(x=odds[recent]).sum())
        level = float(optimize.brentq(f=lambda level: float(logistic(x=level + lasting * odds[recent]).sum()) - kept, a=-15, b=15))
        losses = np.array(object=[log_loss(y_true=came, y_pred=chance, normalize=False) for chance in (logistic(x=ahead), logistic(x=level + lasting * ahead), logistic(x=weights[0] + later @ weights[1:]))])
        totals += losses
        best = float(LogisticRegression(C=1000, max_iter=5000).fit(X=ahead[:, None], y=came).coef_[0][0])
        lines.append(f"| {start} | {came.sum()} | {losses[0]:.1f} | {losses[1]:.1f} | {losses[2]:.1f} | {moving:.2f} | {best:.2f} |")
    return [*lines, f"| All | | {totals[0]:.1f} | {totals[1]:.1f} | {totals[2]:.1f} | | |"]


def by_country(*, panel: pd.DataFrame, whole: pd.DataFrame) -> list[str]:
    """Does what a country did against what the rule expected of it tell what it does later? And which countries that fight for years become wars less or more often than the rule says since 2006?"""
    firsts, tried = range(1980, 2015, 5), [target for target in TARGETS if target.name in ("onset", "rise", "fade", "coup")]
    states = {start: features(panel=panel, until=start).query(expr="state == 1") for start in firsts}

    def parted(*, target: Target, start: int) -> tuple[pd.DataFrame, pd.DataFrame, Floats, Floats, pd.Series]:
        old, new = (rows.query(expr=target.rows).dropna(subset=["next_civil", "next_coups"]) for rows in (states[start][states[start]["year"] < start], whole[(whole["state"] == 1) & (whole["year"] >= start)]))
        x, came = matrix(rows=old, target=target, start=start), old.eval(expr=target.yes).to_numpy(dtype=bool)
        weights = solve(x=x, y=came, target=target)
        return old, new, weights, weights[0] + matrix(rows=new, target=target, start=start) @ weights[1:], own_ways(known=old, x=x, yes=came, weights=weights)

    lines = ["", "## A country’s own way", "", f"Fitted up to each start and scored on every year after it. The sum of the log loss: lower is better. A country’s own way is its cases against those the rule expected of it before the start, both with {UNSEEN:.0f} more. Only the coups use it.", "",
             "| Rate | | " + " | ".join(str(start) for start in firsts) + " |", "|---|---|" + "---|" * len(firsts)]
    for target in tried:
        plain, owned = [], []
        for start in firsts:
            _, new, _, odds, own = parted(target=target, start=start)
            came = new.eval(expr=target.yes).to_numpy(dtype=bool)
            for kept, more in ((plain, 0.0), (owned, new["iso3"].map(own).fillna(value=0.0).to_numpy(dtype=float))):
                kept.append(log_loss(y_true=came, y_pred=logistic(x=odds + more), normalize=False))
        lines += [f"| {target.said} | the rule | {' | '.join(f'{value:.1f}' for value in plain)} |", f"| | with the country’s own way | {' | '.join(f'{value:.1f}' for value in owned)} |"]
    rise = next(target for target in tried if target.name == "rise")
    _, new, _, odds, _ = parted(target=rise, start=2005)
    past = whole[(whole["state"] == 1) & (whole["year"] < STARTS[-1])].query(expr=rise.rows).dropna(subset=["next_civil", "next_coups"])
    x = matrix(rows=past, target=rise, start=STARTS[-1])
    weights = solve(x=x, y=past.eval(expr=rise.yes).to_numpy(dtype=bool), target=rise)
    today = pd.Series(data=logistic(x=weights[0] + x @ weights[1:]), index=past.index)
    table = pd.DataFrame(data={"iso3": new["iso3"], "then": logistic(x=odds), "chance": today.reindex(index=new.index), "came": new.eval(expr=rise.yes).astype(float)})
    table["none"] = np.log1p(-table["chance"])
    each = table.groupby("iso3").agg(years=("chance", "size"), then=("then", "sum"), expected=("chance", "sum"), came=("came", "sum"), none=("none", "sum"))
    long = each[each["years"] >= 8].assign(gap=lambda rows: rows["expected"] - rows["came"]).sort_values(by="gap", ascending=False)
    lines += ["", "## Conflicts that become wars, by country", "", "The years from 2006 on, for countries with eight years or more in which a small conflict was going on. The rule fitted up to 2005 never saw these years; today’s has seen them all.", "",
              "| Country | Years of small conflict | Became a war | Expected by the rule of 2005 | By today’s | Chance of none by today’s |", "|---|---|---|---|---|---|"]
    lines += [f"| {iso3} | {int(row['years'])} | {int(row['came'])} | {row['then']:.1f} | {row['expected']:.1f} | {np.exp(row['none']):.0%} |" for iso3, row in long.iterrows()]
    return [*lines, f"| All countries, those with fewer years too | {len(table)} | {int(each['came'].sum())} | {each['then'].sum():.1f} | {each['expected'].sum():.1f} | |"]


def development(*, known: dict[int, pd.DataFrame], rates: dict[str, dict[str, dict[str, object]]]) -> list[str]:
    """Between countries against within a country: a plain fit of new conflicts on income, population and five-year periods, then the shares that `shares` leaves for each start."""
    target, last = TARGETS[0], STARTS[-1]
    states = known[last][known[last]["state"] == 1]
    part = states.query(expr=target.rows).dropna(subset=["next_civil", "next_coups"]).copy()
    part["between"] = part["iso3"].map(states.groupby("iso3")["income"].mean())
    part["within"] = part["income"] - part["between"]
    y, periods = part.eval(expr=target.yes).to_numpy(dtype=bool), pd.get_dummies(data=5 * (part["year"] // 5), dtype=float).to_numpy()
    lines = ["", "## What development brings to one country", "", "The slope of new conflicts on the logarithm of income, with population and one level for every five years. Standard errors allow for years of one country that go together.", "",
             "| Income taken as | Slope | Standard error |", "|---|---|---|"]
    for said, names in (("it is", ["income"]), ("the country’s mean over all years", ["between", "within"]), ("the distance from that mean", ["within", "between"])):
        x = np.column_stack(tup=[part[[*names, "size"]].to_numpy(dtype=float), periods])
        weights = LogisticRegression(C=1e6, max_iter=5000, solver="newton-cholesky", tol=1e-10, fit_intercept=False).fit(X=x, y=y).coef_[0]
        chance = logistic(x=x @ weights)
        inverse = np.linalg.pinv(a=(x * (chance * (1 - chance))[:, None]).T @ x)
        pulls = pd.DataFrame(data=x * (y - chance)[:, None]).groupby(part["iso3"].to_numpy()).sum().to_numpy()
        lines.append(f"| {said} | {weights[0]:.2f} | {float(np.sqrt((inverse @ pulls.T @ pulls @ inverse)[0, 0])):.2f} |")
    lines += ["", "How likely each share of the difference between rich and poor countries is to come to one country that develops, with all inputs of the rate. Every share is as likely before the record speaks.", "",
              f"| Rate | Fitted up to | {' | '.join(f'{tenth / 10:.1f}' for tenth in range(11))} |", f"|---|---|{'---|' * 11}"]
    for target in (target for target in TARGETS if target.drawn):
        for start in known:
            found = rates[str(start)][target.name]["shares"]
            assert isinstance(found, list)
            lines.append(f"| {target.said} | {start} | {' | '.join(f'{100 * float(value):.0f}%' for value in found)} |")
    return lines


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--panel", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--report", type=Path, required=True)
    parser.add_argument("--starts", type=lambda text: years_of(text=text), help="fit these years only, for example 2000")
    options = parser.parse_args()
    starts: tuple[int, ...] = options.starts or STARTS
    panel = pd.read_csv(options.panel)
    known = {start: features(panel=panel, until=start) for start in starts}
    simples = {start: fit_simple(rows=rows, start=start) for start, rows in known.items()}
    sets = {
        str(start): {
            "rates": {target.name: fit_rate(rows=rows, target=target, start=start) for target in TARGETS},
            "democracy": fit_democracy(rows=rows, start=start),
            "growth": fit_growth(rows=rows, start=start),
            "health": fit_health(rows=rows, start=start, simple=simples[start]),
            "simple": simples[start],
            "moves": fit_moves(rows=rows, start=start),
            "air": fit_air(rows=rows, start=start),
            "famine": fit_famine(rows=rows, start=start),
            "areas": AREAS,
        }
        for start, rows in known.items()
    }
    kept: dict[str, object] = json.loads(options.out.read_text()) if options.starts else {}
    options.out.write_text(data=json.dumps(obj=dict(sorted((kept | {start: tidy(value) for start, value in sets.items()}).items())), separators=(",", ":")) + "\n")
    if options.starts:
        return
    lines = ["# Fitted rates, scored on years they never saw", "", "Written by `scripts/century/fit.py`. One year ahead. AUC: 0.5 is a coin, 1 is perfect. Log loss: lower is better.", ""]
    lines += ["| Rate | Fitted up to | Scored on | Happened | Expected | AUC logistic | AUC trees | Log loss logistic | Log loss trees | Log loss, one rate for all |", "|---|---|---|---|---|---|---|---|---|---|"]
    for target in TARGETS:
        for start, until in ((1980, 2000), (1990, 2010), (2000, 2025)):
            got = score(before=known[start], after=known[STARTS[-1]], target=target, start=start, until=until)
            if "aucLogit" in got:
                lines.append(f"| {target.said} | {start} | {start}–{until} | {got['yes']} | {got['expected']} | {got['aucLogit']} | {got['aucTrees']} | {got['logLogit']} | {got['logTrees']} | {got['logFlat']} |")
    lines += [score_famine(before=known[start], after=known[STARTS[-1]], start=start, until=until) for start, until in ((1980, 2000), (1990, 2010), (2000, 2025))]
    lines += widening(rows=known[STARTS[-1]], firsts=range(1980, 2025, 5))
    lines += by_country(panel=panel, whole=known[STARTS[-1]])
    lines += development(known=known, rates={start: value["rates"] for start, value in sets.items()})
    options.report.write_text(data="\n".join(lines) + "\n")
    print("\n".join(lines))
    for start in ("2000", "2025"):
        print(start, json.dumps(obj=tidy({"democracy": sets[start]["democracy"]})))


if __name__ == "__main__":
    main()
