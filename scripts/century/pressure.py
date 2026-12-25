# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5", "country-converter==1.3.1", "scikit-learn==1.7.2", "scipy==1.16.3"]
# ///
"""Do growing populations, scarce land and water, or hunger come before a conflict or a famine, beyond what the fitted rules already count?

uv run scripts/century/pressure.py --raw <raw folder> --panel <panel.csv> --report research/century/pressure.md

The raw folder holds `land/<indicator>.json`, `harvest/data/WLD.AG.PRD.CREL.MT.json` and `harvest/data/owid_cereal_production.csv`, at the addresses the
report gives. Each measure is added to the fitted rate of new conflicts (`fit.py`), one at a time and then together inside sub-Saharan Africa. Famines
are tested on the rule `fit.py` fits for them. The people of 2050 are the middle of the engine's futures for each country (`spread.json`).
"""

import argparse
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

import numpy as np
import pandas as pd
from numpy.typing import NDArray
from scipy import stats
from sklearn.linear_model import LogisticRegression

from fit import FAMINE_INPUTS, FAMINES, TARGETS, areas_of, famine_rows, features, matrix

Floats = NDArray[np.float64]
START, REGION = 2025, "Sub-Saharan Africa"
# How many times each test is run again on countries drawn with replacement, and the range told.
AGAIN, RANGE = 400, (2.5, 97.5)
# The ridge of the fitted rules would pull a small measure towards no effect. A measure told in tenths of its spread escapes it.
LOOSE = 10.0
# Fitted before this year and scored on the years after it.
CUT = 2000
FIRST, NOW, AHEAD = 1990, 2023, 2050
SPREAD = Path("src/data/century/spread.json")
BANK = "https://data.worldbank.org/indicator/"
ONSET = next(target for target in TARGETS if target.name == "onset")


class Inputs(Protocol):
    """The inputs a measure is added to."""

    def __call__(self, *, rows: pd.DataFrame) -> Floats: ...


class Refit(Protocol):
    """The weights of a fit on some of its rows."""

    def __call__(self, *, at: NDArray[np.int64]) -> Floats: ...


@dataclass(frozen=True)
class Measure:
    name: str
    said: str


MEASURES = [
    Measure(name="crowding", said="Growth of the population over ten years"),
    Measure(name="land", said="Little arable land for each person"),
    Measure(name="landLoss", said="Arable land for each person lost over ten years"),
    Measure(name="water", said="Little fresh water for each person"),
    Measure(name="hungry", said="Share of people undernourished"),
    Measure(name="shut", said="Share of people shut out of central power (against the rule without it)"),
    Measure(name="poorTen", said="Low income ten years earlier"),
    Measure(name="poorTwenty", said="Low income twenty years earlier"),
]
TOGETHER = ["crowding", "land", "landLoss", "water"]


@dataclass(frozen=True)
class Effect:
    """What one more unit of a measure multiplies the odds by, as a logarithm, with every refit."""

    middle: float
    again: Floats

    def bounds(self) -> tuple[float, float]:
        low, high = np.percentile(a=self.again, q=RANGE)
        return float(low), float(high)

    def clear(self) -> bool:
        """Whether the range leaves no effect out."""
        low, high = self.bounds()
        return low > 0 or high < 0

    def times(self, *, by: float = 1.0) -> str:
        low, high = np.percentile(a=self.again * by, q=RANGE)
        return f"×{np.exp(self.middle * by):.2f} | {np.exp(low):.2f} to {np.exp(high):.2f}"


def bank(*, path: Path, name: str) -> pd.DataFrame:
    """One indicator of the World Bank, as its address returns it."""
    entries: list[dict[str, str | float | None]] = json.loads(path.read_text())[1]
    known = [entry for entry in entries if entry["value"] is not None]
    return pd.DataFrame(data={"iso3": [str(entry["countryiso3code"]) for entry in known], "year": [int(str(entry["date"])) for entry in known], name: [float(str(entry["value"])) for entry in known]})


def off_trend(*, values: pd.Series) -> pd.Series:
    """How far each year lies from the average of the nine years around it, in per cent."""
    logs = np.log(values.clip(lower=1))
    return 100 * (logs - logs.rolling(window=9, center=True, min_periods=5).mean())


def measured(*, rows: pd.DataFrame, raw: Path) -> pd.DataFrame:
    """Adds the measures to the country-years. More of each is worse."""
    for name, code in (("hectares", "AG.LND.ARBL.HA"), ("cubic", "ER.H2O.INTR.PC"), ("hungry", "SN.ITK.DEFC.ZS")):
        rows = rows.merge(right=bank(path=raw / "land" / f"{code}.json", name=name), on=["iso3", "year"], how="left")
    by = rows.groupby("iso3")
    rows["poorTen"], rows["poorTwenty"] = -by["income"].shift(periods=10), -by["income"].shift(periods=20)
    rows["crowding"] = by["pop"].transform(lambda values: np.log(values).diff(periods=10))
    # Under fifty square metres of arable land, or ten cubic metres of water, a person: a city or a desert that buys its food.
    rows["land"] = -np.log((rows["hectares"] / rows["pop"]).clip(lower=0.005))
    rows["water"] = -np.log(rows["cubic"].clip(lower=10))
    rows["landLoss"] = rows.groupby("iso3")["land"].diff(periods=10)
    return rows


def fitted(*, x: Floats, y: NDArray[np.bool_], penalty: float) -> LogisticRegression:
    return LogisticRegression(C=penalty, max_iter=5000, solver="newton-cholesky", tol=1e-9).fit(X=x, y=y)


def likelihood(*, model: LogisticRegression, x: Floats, y: NDArray[np.bool_]) -> float:
    chance = model.predict_proba(X=x)[:, 1]
    return float(np.log(np.where(y, chance, 1 - chance)).sum())


def redrawn(*, places: pd.Series, weights_of: Refit) -> Floats:
    """The weights fitted again on countries drawn with replacement: years of one country stay together."""
    held = places.to_numpy()
    at = {iso3: np.flatnonzero(held == iso3) for iso3 in sorted(places.unique())}
    draws = [np.random.default_rng(seed=seed).choice(a=list(at), size=len(at)) for seed in range(AGAIN)]
    return np.array(object=[weights_of(at=np.concatenate([at[iso3] for iso3 in chosen])) for chosen in draws])


def spread_of(*, rows: pd.DataFrame, names: list[str]) -> Floats:
    values = rows[names].to_numpy(dtype=float)
    return (values - values.mean(axis=0)) / values.std(axis=0)


@dataclass(frozen=True)
class Onsets:
    """Effects of some measures on new conflicts, each for one standard deviation, on top of other inputs."""

    years: int
    began: int
    spreads: list[float]
    effects: list[Effect]


def onsets(*, rows: pd.DataFrame, names: list[str], base: Inputs) -> Onsets:
    known = rows.dropna(subset=names)
    y = (known["next_civil"] > 0).to_numpy(dtype=bool)
    x = np.column_stack(tup=[base(rows=known), spread_of(rows=known, names=names) * LOOSE])

    def weights_of(*, at: NDArray[np.int64]) -> Floats:
        return fitted(x=x[at], y=y[at], penalty=ONSET.penalty).coef_[0][-len(names) :] * LOOSE

    middles, again = weights_of(at=np.arange(len(known))), redrawn(places=known["iso3"], weights_of=weights_of)
    return Onsets(
        years=len(known), began=int(y.sum()), spreads=[float(known[name].std(ddof=0)) for name in names],
        effects=[Effect(middle=float(middle), again=again[:, k]) for k, middle in enumerate(middles)],
    )


def rule(*, rows: pd.DataFrame) -> Floats:
    return matrix(rows=rows, target=ONSET, start=START)


def without(*, name: str, start: int = START) -> Inputs:
    """The inputs of the fitted rule, less the measure itself where it is one of them."""
    kept = [k for k, held in enumerate([*ONSET.inputs, "era"]) if held != name]

    def base(*, rows: pd.DataFrame) -> Floats:
        return matrix(rows=rows, target=ONSET, start=start)[:, kept]

    return base


def history_only(*, rows: pd.DataFrame) -> Floats:
    """The size of a country, its own past fighting and the era: nothing on income, youth, child deaths or rule."""
    return np.column_stack(tup=[rows[["size", "quiet", "past", "just"]].to_numpy(dtype=float), rule(rows=rows)[:, -1]])


def forecast(*, rows: pd.DataFrame, name: str) -> str:
    """Log loss on the years from the cut on, without and with a measure, fitted on the years before it."""
    known = rows.dropna(subset=[name])
    old = (known["year"] < CUT).to_numpy(dtype=bool)
    y = (known["next_civil"] > 0).to_numpy(dtype=bool)
    if y[old].sum() < 30:
        return "– | –"
    plain = without(name=name, start=CUT)(rows=known)
    values = known[name].to_numpy(dtype=float)
    added = np.column_stack(tup=[plain, (values - values[old].mean()) / values[old].std() * LOOSE])
    losses = [-likelihood(model=fitted(x=x[old], y=y[old], penalty=ONSET.penalty), x=x[~old], y=y[~old]) / int((~old).sum()) for x in (plain, added)]
    return f"{losses[0]:.4f} | {losses[1]:.4f}"


def inside(*, rows: pd.DataFrame) -> tuple[list[str], list[str]]:
    """All measures together inside the region, on top of the log-odds that the rule of all countries gives."""
    model = fitted(x=rule(rows=rows), y=(rows["next_civil"] > 0).to_numpy(dtype=bool), penalty=ONSET.penalty)
    here = rows[rows["iso3"].isin(countries_here(places=rows["iso3"]))].copy()
    here["said"] = model.decision_function(X=rule(rows=here))

    def said(*, rows: pd.DataFrame) -> Floats:
        return rows[["said"]].to_numpy(dtype=float) * LOOSE

    notes: list[str] = []
    cells: dict[str, list[str]] = {name: [] for name in [*TOGETHER, "hungry"]}
    for names in (TOGETHER, [*TOGETHER, "hungry"]):
        got = onsets(rows=here, names=names, base=said)
        weights = np.array(object=[effect.middle for effect in got.effects])
        cover = np.cov(m=np.array(object=[effect.again for effect in got.effects]))
        chance = float(stats.chi2.sf(x=weights @ np.linalg.solve(a=cover, b=weights), df=len(names)))
        for name, cell in cells.items():
            cell.append(got.effects[names.index(name)].times() if name in names else "– | –")
        notes.append(f"{'Without' if 'hungry' not in names else 'With'} hunger: {got.years:,} peaceful country-years, {got.began} new conflicts. If none of the measures mattered, a result at least this strong would come {100 * chance:.0f} times in 100.")
    return [f"| {measure.said} | {' | '.join(cells[measure.name])} |" for measure in MEASURES if measure.name in cells], notes


def countries_here(*, places: pd.Series) -> list[str]:
    unique = pd.Index(data=sorted(places.unique()))
    return [str(iso3) for iso3, area in zip(unique, areas_of(places=unique), strict=True) if area == REGION]


def famines(*, rows: pd.DataFrame, raw: Path) -> tuple[list[str], list[str]]:
    """The fitted rule of famines with its ranges, and the same with a harvest added."""
    known = famine_rows(rows=rows)
    world = bank(path=raw / "harvest" / "data" / "WLD.AG.PRD.CREL.MT.json", name="tonnes").sort_values(by="year").set_index("year")["tonnes"]
    missed = off_trend(values=world)
    known["world"] = [-float(missed.get(key=year - 1, default=0.0)) for year in known["year"]]
    crops = pd.read_csv(filepath_or_buffer=raw / "harvest" / "data" / "owid_cereal_production.csv").dropna(subset=["code"]).sort_values(by=["code", "year"])
    crops["off"] = crops.groupby("code")[str(crops.columns[3])].transform(lambda values: off_trend(values=values))
    own = {(str(iso3), int(year)): float(off) for iso3, year, off in zip(crops["code"], crops["year"], crops["off"], strict=True) if np.isfinite(off)}
    known["own"] = -np.clip(np.array(object=[own.get((iso3, year - 1), np.nan) for iso3, year in zip(known["iso3"], known["year"], strict=True)]), -60, 60)

    def effects(*, added: list[str]) -> list[Effect]:
        held = known.dropna(subset=added)
        x, y = held[[*FAMINE_INPUTS, *added]].to_numpy(dtype=float), held["famine"].to_numpy(dtype=bool)

        def weights_of(*, at: NDArray[np.int64]) -> Floats:
            return fitted(x=x[at], y=y[at], penalty=1.0).coef_[0]

        again = redrawn(places=held["iso3"], weights_of=weights_of)
        return [Effect(middle=float(middle), again=again[:, k]) for k, middle in enumerate(weights_of(at=np.arange(len(x))))]

    plain = dict(zip(FAMINE_INPUTS, effects(added=[]), strict=True))
    harvest, local = effects(added=["world"])[-1], effects(added=["own"])[-1]
    lines = [
        f"| A war in the country that year (1,000 battle deaths) | {plain['war'].times()} |",
        f"| Income half as high | {plain['income'].times(by=-float(np.log(2)))} |",
        f"| Liberal democracy lower by 0.1 of 1 | {plain['open'].times(by=-0.1)} |",
        f"| Twice as many people | {plain['people'].times(by=float(np.log(2)))} |",
        f"| World harvest of the year before 1% under its trend | {harvest.times()} |",
        f"| The country’s own harvest of the year before 10% under its trend | {local.times(by=10)} |",
    ]
    began = known[known["famine"] == 1]
    levels = [int((began["civil"] == level).sum()) for level in (2, 1, 0)]
    during = sum(any(place == iso3 and start < first <= last for place, start, last, _ in FAMINES) for iso3, first, _, _ in FAMINES)
    named = {"war": plain["war"].clear(), "harvest": harvest.clear() or local.clear()}
    notes = [
        f"{len(known):,} country-years from 1965 to {int(known['year'].max())}, {len(began)} in which a famine began that killed 100,000 or more. Left out for beginning while another was going on: {during}.",
        f"Of these, {levels[0]} began in a year of war, {levels[1]} in a year of smaller fighting and {levels[2]} in a country at peace. The highest income was ${began['gdp'].max():,.0f} a person.",
        f"The country’s own harvest is known for {int(began['own'].notna().sum())} of the {len(began)}: the series of Ethiopia and Sudan begin after their borders changed.",
        f"The world’s harvest was {began['world'].mean():.1f}% under its trend in the year before them, on average. "
        + ("A poor harvest shows in the record of famines." if named["harvest"] else "So few famines cannot tell the effect of a harvest from none. They can tell that of war." if named["war"] else "So few famines tell little."),
    ]
    return lines, notes


def middle_people(*, year: int) -> dict[str, float]:
    """The middle of the engine's futures for each country's people."""
    held = json.loads(SPREAD.read_text())
    at: int = held["decades"].index(year)
    return {iso3: float(entry["pop"][at][1]) for iso3, entry in held["countries"].items()}


def land_table(*, rows: pd.DataFrame) -> pd.DataFrame:
    """Each country's arable land and people in the first year, now and in 2050. Land of the first year is the first known by 1993, when the last new states appear."""
    early = rows[rows["year"].between(FIRST, 1993)].dropna(subset=["hectares"]).groupby("iso3")["hectares"].first()
    now = rows[rows["year"] == NOW].set_index("iso3")
    then = rows[rows["year"] == FIRST].set_index("iso3")
    table = pd.DataFrame(data={"landThen": early, "land": now["hectares"], "peopleThen": then["pop"], "people": now["pop"], "peopleAhead": pd.Series(data=middle_people(year=AHEAD))}).dropna()
    # Islands and cities with next to no arable land say nothing about it.
    return table[(table["landThen"] / table["peopleThen"] >= 0.005) & (table["land"] / table["people"] >= 0.005)].assign(area=lambda part: areas_of(places=part.index))


def per_decade(*, before: float, after: float, years: int) -> str:
    return f"{100 * (np.exp(10 * np.log(after / before) / years) - 1):+.0f}%"


def regions(*, table: pd.DataFrame) -> list[str]:
    lines = []
    for name, part in [*table.groupby("area"), ("World", table)]:
        total = part[["landThen", "land", "peopleThen", "people", "peopleAhead"]].sum()
        then, now, ahead = (float(total[land] / total[people]) for land, people in (("landThen", "peopleThen"), ("land", "people"), ("land", "peopleAhead")))
        lines.append(
            f"| {name} | {then:.2f} | {now:.2f} | {ahead:.2f} | {per_decade(before=then, after=now, years=NOW - FIRST)} | {per_decade(before=now, after=ahead, years=AHEAD - NOW)} "
            f"| {per_decade(before=total['peopleThen'], after=total['people'], years=NOW - FIRST)} | {per_decade(before=total['people'], after=total['peopleAhead'], years=AHEAD - NOW)} | {per_decade(before=total['landThen'], after=total['land'], years=NOW - FIRST)} |"
        )
    return lines


def ahead_here(*, table: pd.DataFrame, effect: Effect, spread: float) -> tuple[list[str], str]:
    """What the effect of lost land would do to the region's chance of a new conflict: the years ahead against the years since 1990."""
    here = table[table["area"] == REGION]
    before, after = 10 / (NOW - FIRST), 10 / (AHEAD - NOW)
    crowd_then, crowd_ahead = np.log(here["people"] / here["peopleThen"]) * before, np.log(here["peopleAhead"] / here["people"]) * after
    cleared = np.log(here["land"] / here["landThen"]) * before
    past = float((crowd_then - cleared).mean())
    cases = [("Arable land stays as it is", float(crowd_ahead.mean())), ("Arable land goes on growing in each country as since 1990", float((crowd_ahead - cleared).mean()))]
    lines = [f"| 1990 to 2023, as it was | {100 * (1 - np.exp(-past)):.0f}% | {effect.times(by=past / spread)} | – | – |"]
    lines += [f"| {said} | {100 * (1 - np.exp(-loss)):.0f}% | {effect.times(by=loss / spread)} | {effect.times(by=(loss - past) / spread)} |" for said, loss in cases]
    words = ["faster" if loss > past else "more slowly" for _, loss in cases]
    odds = [np.exp(effect.middle * (loss - past) / spread) for _, loss in cases]
    return lines, (
        f"Since {FIRST} the region’s people grew by {100 * (np.exp(float(crowd_then.mean())) - 1):.0f}% in ten years and its arable land by {100 * (np.exp(float(cleared.mean())) - 1):.0f}%, in the average country. The engine’s people grow by {100 * (np.exp(float(crowd_ahead.mean())) - 1):.0f}%. "
        f"On today’s land, each person’s share is then lost {words[0]} than in the past: the odds of a new conflict would be ×{odds[0]:.2f} those of 1990 to 2023. If clearing goes on at its old pace, it is lost {words[1]}: ×{odds[1]:.2f}."
    )


def verdict(*, got: dict[str, Onsets], alone: dict[str, Onsets]) -> list[str]:
    """What the table of measures shows, in the words its numbers allow."""
    said = {measure.name: measure.said[0].lower() + measure.said[1:] for measure in MEASURES}
    clear = [said[name] for name, value in got.items() if value.effects[0].clear()]
    absorbed = [said[name] for name, value in alone.items() if value.effects[0].clear() and not got[name].effects[0].clear()]
    luck = 100 * (1 - ((RANGE[1] - RANGE[0]) / 100) ** len(MEASURES))
    first = f"Beyond the rule, {len(clear)} of the {len(MEASURES)} measures stand{'s' if len(clear) == 1 else ''} apart from no effect: {'; '.join(clear)}." if clear else f"Beyond the rule, none of the {len(MEASURES)} measures stands apart from no effect."
    low, high = (float(np.exp(value)) for value in got["crowding"].effects[0].bounds())
    return [
        f"{first} In {len(MEASURES)} tests, chance alone gives at least one about {luck:.0f} times in 100.",
        *([f"Against size and past fighting only, these do: {'; '.join(absorbed)}. The rule already holds what goes with them: income, child deaths, the share of young people, democracy and who is shut out of power."] if absorbed else []),
        f"This does not prove that they have no effect. For the growth of the population the record allows anything from ×{low:.2f} to ×{high:.2f}.",
    ]


SOURCES = [
    f"World Bank, World Development Indicators, from FAO: [arable land]({BANK}AG.LND.ARBL.HA), [renewable fresh water inside the country, for each person]({BANK}ER.H2O.INTR.PC), [undernourishment]({BANK}SN.ITK.DEFC.ZS), [cereal production]({BANK}AG.PRD.CREL.MT). Each file is `https://api.worldbank.org/v2/country/all/indicator/<code>?format=json&per_page=20000` (`country/WLD` for cereals).",
    "Each country’s cereals: FAOSTAT, through [Our World in Data](https://ourworldindata.org/grapher/cereal-production).",
    "Famines: World Peace Foundation, through [Our World in Data](https://ourworldindata.org/famines). Conflicts: [UCDP](https://ucdp.uu.se/downloads/). People, income, democracy and power: see [the data](data.md).",
]
LIMITS = [
    "National averages. A valley without water in a country with enough of it does not show.",
    "Fighting between communities, with no state on either side, is not in these data. It is where quarrels over pasture, wells and fields would show first.",
    "Arable land is what is sown or left fallow. Pasture and orchards are not in it, nor is the quality of the soil. Water is what rises inside the country, without the rivers that enter it.",
    "Heat is not tested here. The engine takes its effect on new conflicts from published studies (`conflict-per-degree` in `parameters.json`).",
]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raw", type=Path, required=True)
    parser.add_argument("--panel", type=Path, required=True)
    parser.add_argument("--report", type=Path, required=True)
    options = parser.parse_args()
    every = measured(rows=features(panel=pd.read_csv(filepath_or_buffer=options.panel), until=START), raw=options.raw)
    rows = every[(every["year"] < START) & (every["state"] == 1) & (every["civil"] == 0)].dropna(subset=["next_civil", "next_coups"])
    got = {measure.name: onsets(rows=rows, names=[measure.name], base=without(name=measure.name)) for measure in MEASURES}
    alone = {measure.name: onsets(rows=rows, names=[measure.name], base=history_only) for measure in MEASURES}
    table = land_table(rows=every)
    region_lines, region_notes = inside(rows=rows)
    famine_lines, famine_notes = famines(rows=every, raw=options.raw)
    lost, held = got["landLoss"], int((table["area"] == REGION).sum())
    ahead_lines, ahead_note = ahead_here(table=table, effect=lost.effects[0], spread=lost.spreads[0])
    lines = [
        "# Land, water, hunger and numbers: do they come before conflict and famine?", "", "Written by `scripts/century/pressure.py`.", "",
        "## New conflicts", "",
        f"{len(rows):,} peaceful country-years from {int(rows['year'].min())} to {START - 1}, {int((rows['next_civil'] > 0).sum())} followed by a new conflict (25 battle deaths). Each measure is added alone. The effect is on the odds, for one standard deviation. ×1 means none.", "",
        "| Added | Country-years | New conflicts | On top of the fitted rule | 95 in 100 between | On top of size and past fighting only | 95 in 100 between | Log loss after 2000 without | With |",
        "|---|---|---|---|---|---|---|---|---|",
        *(f"| {measure.said} | {got[measure.name].years:,} | {got[measure.name].began} | {got[measure.name].effects[0].times()} | {alone[measure.name].effects[0].times()} | {forecast(rows=rows, name=measure.name)} |" for measure in MEASURES),
        "", *verdict(got=got, alone=alone), "",
        "## All together, inside sub-Saharan Africa", "",
        "The rule of all countries gives each year its odds, and the measures are added to them. One standard deviation is that of the region.", "",
        "| Added together | Effect on the odds | 95 in 100 between | With hunger, from 2001 | 95 in 100 between |", "|---|---|---|---|---|", *region_lines, "", *region_notes, "",
        "## Famine", "",
        "| What | Effect on the odds that a famine begins | 95 in 100 between |", "|---|---|---|", *famine_lines, "", *famine_notes, "",
        "## Arable land for each person", "",
        f"People of {AHEAD} are the middle of the engine’s futures for each country. Land of {AHEAD} is today’s. {held} of the {len(countries_here(places=every['iso3']))} countries of {REGION} have their land known at both dates.", "",
        f"| Region | Hectares, {FIRST} | {NOW} | {AHEAD} | Change in ten years, {FIRST}–{NOW} | {NOW}–{AHEAD} | People in ten years, {FIRST}–{NOW} | {NOW}–{AHEAD} | Land in ten years, {FIRST}–{NOW} |", "|---|---|---|---|---|---|---|---|---|", *regions(table=table), "",
        f"What the effect of lost land would mean for the odds of a new conflict in {REGION}, if it were real. The average country of the region:", "",
        "| Case | Land for each person lost in ten years | Odds against no loss | 95 in 100 between | Odds against 1990–2023 | 95 in 100 between |", "|---|---|---|---|---|---|", *ahead_lines, "", ahead_note, "",
        "## What these tests leave out", "", *(f"- {limit}" for limit in LIMITS), "",
        "## Sources", "", *(f"- {source}" for source in SOURCES),
    ]
    options.report.write_text(data="\n".join(lines) + "\n")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
