# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5", "scipy==1.16.3", "statsmodels==0.14.5"]
# ///
"""How do people from one country of origin fare in work and public finances in each country they move to, and how much of it is who moved?

uv run scripts/century/origins_work.py --panel <panel.csv> --data src/data/century/origins-work.json --report research/century/origins-work.md

The data file holds official figures by country of origin and host. The panel gives income a person and wars at origin.
A gap is the employment rate of people from one origin less the rate of people without a migrant background, same host and same sex, in points.
"""

import argparse
import json
from itertools import combinations
from pathlib import Path
from typing import TypedDict

import numpy as np
import pandas as pd
import statsmodels.api as sm
from scipy.stats import spearmanr

DRAWS = 2000
SEED = 7
RICH = 30_000
SEXES = ["men", "women"]
ABROAD, HERE, NATIVE = "born abroad", "born here", "no migrant background"
HOSTS = {"DNK": "Denmark", "FIN": "Finland", "NOR": "Norway", "SWE": "Sweden", "NLD": "Netherlands", "GBR": "England and Wales", "USA": "United States"}
NORDIC = ["DNK", "FIN", "NOR", "SWE"]
# The rate compared in each host: ages and year.
RATE = {**{host: ("20-64", 2024) for host in NORDIC}, "NLD": ("25-64", 2024), "GBR": ("16-64", 2021), "USA": ("16 and over", 2000)}
SCHOOL = {**{host: "25-64" for host in ["DNK", "NOR", "SWE"]}, "NLD": "15-75", "GBR": "16 and over", "USA": "25 and over"}
BANDS = ["0-3", "4-7", "8-15", "over 15"]
NAMES = {
    "MAR": "Morocco", "DZA": "Algeria", "TUN": "Tunisia", "EGY": "Egypt", "NGA": "Nigeria", "GHA": "Ghana", "SOM": "Somalia", "ERI": "Eritrea", "ETH": "Ethiopia", "SDN": "Sudan",
    "COD": "DR Congo", "CMR": "Cameroon", "SEN": "Senegal", "KEN": "Kenya", "ZAF": "South Africa", "TUR": "Turkey", "LBN": "Lebanon", "SYR": "Syria", "IRQ": "Iraq", "IRN": "Iran",
    "AFG": "Afghanistan", "PAK": "Pakistan", "IND": "India", "BGD": "Bangladesh", "LKA": "Sri Lanka", "VNM": "Vietnam", "THA": "Thailand", "PHL": "Philippines", "CHN": "China",
    "IDN": "Indonesia", "NPL": "Nepal", "MMR": "Myanmar", "JOR": "Jordan", "BIH": "Bosnia and Herzegovina", "SRB": "Serbia", "XKX": "Kosovo", "MKD": "North Macedonia", "ALB": "Albania",
    "UKR": "Ukraine", "RUS": "Russia", "POL": "Poland", "ROU": "Romania", "CHL": "Chile", "COL": "Colombia", "PER": "Peru", "BRA": "Brazil", "MEX": "Mexico", "VEN": "Venezuela", "CUB": "Cuba", "DOM": "Dominican Republic",
    "KOR": "South Korea", "JPN": "Japan", "LTU": "Lithuania", "LVA": "Latvia", "BGR": "Bulgaria", "HUN": "Hungary", "HRV": "Croatia", "DEU": "Germany", "GBR": "United Kingdom", "FRA": "France",
    "ITA": "Italy", "ESP": "Spain", "PRT": "Portugal", "GRC": "Greece", "USA": "United States", "SWE": "Sweden", "DNK": "Denmark", "NOR": "Norway", "NLD": "Netherlands", "FIN": "Finland", "ISL": "Iceland",
}
# Origins in the Middle East and North Africa, to set beside the share of Muslims.
MENA = ["MAR", "DZA", "TUN", "EGY", "TUR", "LBN", "SYR", "IRQ", "IRN", "JOR"]
# Statistics Norway's groups for pay, and the rich origins in each.
PAY_GROUPS = {
    "Nordic countries except Norway": ["SWE", "DNK", "FIN"], "EU/EFTA until 2004 except the Nordic countries": ["DEU", "GBR", "FRA", "ITA", "ESP", "PRT", "GRC", "NLD"],
    "New EU countries after 2004": ["POL", "ROU", "LTU", "HRV", "HUN"], "Northern America and Oceania": ["USA"],
}
WHY = {
    "income": "Income a person at origin (log)", "war": "Years of war at origin since 1985 (log)", "womenAtWork": "Women at work at origin", "refugees": "Share who came as refugees or their family",
    "recent": "Share who came less than 8 years ago", "school": "Higher education among those who moved", "muslim": "Share of Muslims at origin",
}
POPULATION = 5_817
LIMITS = [
    "## What is missing", "",
    "- The OECD (its database of immigrants and its Migration Outlook of 2021), the Migration Policy Institute and the Italian Ministry of Labour refused our requests. A trade union's summary of the Italian reports was used at first and has been taken out, since the ministry publishes the figures. The United States Census Bureau now asks for a key, so its figures here are the census of 2000, the newest table by exact country of birth that we found open.",
    "- Statistics Denmark did not answer. The Danish rates come from the Nordic Statistics database, which it supplies.",
    "- Germany publishes these rates by citizenship and for groups of countries. Spain and Belgium: no open table by exact country of birth within our limit. Sweden's own open tables give regions of birth only.",
    "- France gives Morocco together with Tunisia, and no employment rate by sex and origin in the tables read.",
    "- A figure for one origin in one host is rounded to a point in the Nordic tables, and small groups are left out there.",
    "- A second reader read again in the downloaded files every rate of 2024 of the four Nordic countries by origin and sex and by years of stay, every rate of the Netherlands by age, every rate of England and Wales for the 60 countries of birth, table B2 of the Danish accounts, and the figures of this file among 60 drawn at random. None was copied wrongly. The rates by sex in England and Wales that are worked out from the longer list of countries came out the same again; tried on the countries whose exact rate is published, the method is off by 0.7 points in the middle and 2.6 at most. The share with higher education at home now comes from the file of its authors (Barro and Lee, version 3) and differs from the copy used before by up to 16 points.", "",
]


class Home(TypedDict, total=False):
    womenAtWork: float
    menAtWork: float
    muslim: float
    higherEducation: float
    higherEducationCompleted: dict[str, float]


class Table(TypedDict):
    host: str
    measure: str
    generation: str
    ages: str
    year: int | str
    source: str
    rows: list[tuple[str, str, str | None, str | None, float]]


class Countries(TypedDict):
    countries: dict[str, Home]


class Output(TypedDict):
    countries: dict[str, float]


class Stored(TypedDict):
    sources: list[dict[str, str]]
    home: Countries
    gdp: Output
    tables: list[Table]


def frame(*, tables: list[Table]) -> pd.DataFrame:
    """One row for each figure."""
    keys = ["host", "measure", "generation", "ages", "year", "source"]
    rows = [[table["host"], table["measure"], table["generation"], table["ages"], table["year"], table["source"], *row] for table in tables for row in table["rows"]]
    data = pd.DataFrame(data=rows, columns=[*keys, "origin", "sex", "stay", "reason", "figure"])
    return data[data["origin"] != data["host"]]


def pick(*, data: pd.DataFrame, **fields: str | int | None) -> pd.DataFrame:
    """The figures that match every field. A field set to None keeps the rows for everyone."""
    kept = data
    for name, value in fields.items():
        kept = kept[kept[name].isna()] if value is None else kept[kept[name] == value]
    return kept


def one(*, data: pd.DataFrame, **fields: str | int | None) -> float:
    """The single figure that matches."""
    found = pick(data=data, **fields)["figure"]
    if len(found) != 1:
        raise ValueError(f"{len(found)} figures for {fields}")
    return float(found.iloc[0])


def rates(*, data: pd.DataFrame, sex: str) -> pd.DataFrame:
    """Employment rate by origin and host."""
    columns = {}
    for host, (ages, year) in RATE.items():
        kept = pick(data=data, host=host, measure="employment", generation=ABROAD, ages=ages, year=year, sex=sex, stay=None, reason=None)
        kept = kept[kept["origin"].str.fullmatch(pat="[A-Z]{3}")]
        columns[host] = kept.set_index(keys="origin")["figure"]
    return pd.DataFrame(data=columns)


def natives(*, data: pd.DataFrame, sex: str) -> pd.Series:
    """Employment rate of people without a migrant background in each host."""
    return pd.Series(data={host: one(data=data, host=host, measure="employment", generation=NATIVE, ages=ages, year=year, sex=sex, stay=None, reason=None) for host, (ages, year) in RATE.items()})


def schooling(*, data: pd.DataFrame) -> pd.DataFrame:
    """Share with higher education among those who moved, by origin and host, among those whose education is known."""
    columns = {}
    for host, ages in SCHOOL.items():
        kept = pick(data=data, host=host, generation=ABROAD, ages=ages, sex="all", stay=None, reason=None)
        kept = kept[kept["origin"].str.fullmatch(pat="[A-Z]{3}")]
        high = kept[kept["measure"] == "higher education"].set_index(keys="origin")["figure"]
        unknown = kept[kept["measure"] == "education unknown"].set_index(keys="origin")["figure"]
        columns[host] = 100 * high / (100 - unknown.reindex(index=high.index).fillna(value=0))
    return pd.DataFrame(data=columns)


def shares(*, data: pd.DataFrame, field: str, kept: list[str], hosts: list[str]) -> pd.DataFrame:
    """Share of the people of each origin whose stay or reason is in the list, by host, in per cent of those with a stated one."""
    people = data[(data["measure"] == "people") & (data["generation"] == ABROAD) & data["host"].isin(values=hosts) & data["source"].isin(values=["nordic-migr06", "nordic-migr07"]) & data[field].notna()]
    table = people.pivot_table(index=["host", "origin"], columns=field, values="figure", aggfunc="sum").fillna(value=0)
    share = 100 * table[kept].sum(axis=1) / table.sum(axis=1)
    return share.unstack(level="host")


def ranks(*, gaps: pd.DataFrame, first: str, second: str, rng: np.random.Generator) -> tuple[int, float, float, float]:
    """Rank correlation of the gaps of the same origins in two hosts, with the range that holds 95 in 100 draws of origins."""
    both = gaps[[first, second]].dropna().to_numpy()
    middle = float(spearmanr(a=both[:, 0], b=both[:, 1]).statistic)
    drawn = [float(spearmanr(a=part[:, 0], b=part[:, 1]).statistic) for part in (both[rng.integers(low=0, high=len(both), size=len(both))] for _ in range(DRAWS))]
    low, high = np.nanpercentile(a=drawn, q=[2.5, 97.5])
    return len(both), middle, float(low), float(high)


def split(*, table: np.ndarray) -> np.ndarray:
    """Share of the spread that belongs to the origin (row), to the host (column) and to neither, in per cent."""
    centre = table.mean()
    rows, columns = table.mean(axis=1), table.mean(axis=0)
    left = table - rows[:, None] - columns[None, :] + centre
    parts = np.array([table.shape[1] * ((rows - centre) ** 2).sum(), table.shape[0] * ((columns - centre) ** 2).sum(), (left**2).sum()])
    return 100 * parts / parts.sum()


def split_range(*, table: pd.DataFrame, rng: np.random.Generator) -> list[tuple[float, float, float]]:
    """The three shares, each with the range that holds 95 in 100 draws of origins."""
    values = table.to_numpy()
    middle = split(table=values)
    drawn = np.array([split(table=values[rng.integers(low=0, high=len(values), size=len(values))]) for _ in range(DRAWS)])
    low, high = np.percentile(a=drawn, q=[2.5, 97.5], axis=0)
    return [(float(middle[at]), float(low[at]), float(high[at])) for at in range(3)]


def origin_effects(*, gaps: pd.DataFrame) -> pd.Series:
    """The part of the gap that goes with the origin wherever its people live: from a model with one term for each origin and one for each host."""
    long = gaps.stack().rename(index="gap").reset_index()
    long.columns = ["origin", "host", "gap"]
    seen = long.groupby(by="origin")["host"].transform(func="count") >= 3
    long = long[seen]
    placed = pd.get_dummies(data="in " + long["host"], dtype=float).iloc[:, 1:]
    design = pd.concat(objs=[pd.get_dummies(data=long["origin"], dtype=float), placed], axis=1)
    fitted = sm.OLS(endog=long["gap"], exog=design).fit()
    hosts = list(placed.columns)
    shift = sum(float(fitted.params[name]) for name in hosts) / (len(hosts) + 1)
    return fitted.params[[name for name in design.columns if name not in hosts]] + shift


def within(*, outcome: pd.DataFrame, causes: dict[str, pd.DataFrame], rng: np.random.Generator) -> tuple[int, int, dict[str, tuple[float, float, float]], float]:
    """What the causes explain between hosts for the same origin: slopes with 95 in 100 ranges (origins drawn again) and the share of what is left that they explain."""
    parts = {"y": outcome, **causes}
    long = pd.concat(objs={name: part.stack() for name, part in parts.items()}, axis=1).dropna()
    long.index.names = ["origin", "host"]
    long = long[long.groupby(level="origin")["y"].transform(func="count") >= 2]

    def fit(*, rows: pd.DataFrame, mark: np.ndarray) -> tuple[np.ndarray, float]:
        fixed = pd.concat(objs=[pd.get_dummies(data=pd.Series(data=mark), dtype=float), pd.get_dummies(data=pd.Series(data=rows.index.get_level_values(level="host")), dtype=float).iloc[:, 1:]], axis=1).to_numpy()
        inverse = np.linalg.pinv(a=fixed)
        clear = {name: rows[name].to_numpy() - fixed @ (inverse @ rows[name].to_numpy()) for name in rows.columns}
        x = np.column_stack(tup=[clear[name] for name in causes])
        slope = np.linalg.lstsq(a=x, b=clear["y"], rcond=None)[0]
        return slope, float(1 - ((clear["y"] - x @ slope) ** 2).sum() / (clear["y"] ** 2).sum())

    slopes, explained = fit(rows=long, mark=long.index.get_level_values(level="origin").to_numpy())
    origins = long.index.get_level_values(level="origin").unique()
    groups = {origin: long.xs(key=origin, level="origin", drop_level=False) for origin in origins}
    drawn = []
    for _ in range(DRAWS // 4):
        chosen = [groups[origins[at]] for at in rng.integers(low=0, high=len(origins), size=len(origins))]
        drawn.append(fit(rows=pd.concat(objs=chosen), mark=np.repeat(a=np.arange(len(chosen)), repeats=[len(part) for part in chosen]))[0])
    low, high = np.percentile(a=np.array(drawn), q=[2.5, 97.5], axis=0)
    return len(long), len(origins), {name: (float(slopes[at]), float(low[at]), float(high[at])) for at, name in enumerate(causes)}, 100 * explained


def explained(*, y: np.ndarray, x: np.ndarray) -> float:
    """Share of the spread a straight-line model explains."""
    design = np.column_stack(tup=[np.ones(shape=len(y)), x])
    left = y - design @ np.linalg.lstsq(a=design, b=y, rcond=None)[0]
    return float(1 - (left**2).sum() / ((y - y.mean()) ** 2).sum())


def foretold(*, y: np.ndarray, x: np.ndarray) -> float:
    """Share of the spread explained when each origin is left out in turn and forecast from the others."""
    design = np.column_stack(tup=[np.ones(shape=len(y)), x])
    hat = design @ np.linalg.pinv(a=design)
    left = (y - hat @ y) / (1 - np.diag(v=hat))
    return float(1 - (left**2).sum() / ((y - y.mean()) ** 2).sum())


def fair(*, y: np.ndarray, x: pd.DataFrame) -> dict[str, float]:
    """The part of the explained spread given to each cause, averaged over every order in which the causes can enter."""
    names = list(x.columns)
    count = len(names)
    known = {(): 0.0}
    for size in range(1, count + 1):
        for chosen in combinations(iterable=names, r=size):
            known[chosen] = explained(y=y, x=x[list(chosen)].to_numpy())
    shared = dict.fromkeys(names, 0.0)
    for name in names:
        others = [other for other in names if other != name]
        for size in range(count):
            weight = 1 / (count * len(list(combinations(iterable=others, r=size))))
            for chosen in combinations(iterable=others, r=size):
                joined = tuple(other for other in names if other in (*chosen, name))
                shared[name] += weight * (known[joined] - known[chosen])
    return shared


def standard(*, table: pd.DataFrame) -> pd.DataFrame:
    return (table - table.mean()) / table.std()


def together(*, y: pd.Series, x: pd.DataFrame, rng: np.random.Generator) -> pd.DataFrame:
    """Each cause alone and with the others: points of employment for one standard step, range, and how far the others already tell it."""
    z = standard(table=x)
    full = sm.OLS(endog=y, exog=sm.add_constant(data=z)).fit(cov_type="HC3")
    drawn = []
    for _ in range(DRAWS):
        at = rng.integers(low=0, high=len(y), size=len(y))
        design = np.column_stack(tup=[np.ones(shape=len(y)), z.to_numpy()[at]])
        drawn.append(np.linalg.lstsq(a=design, b=y.to_numpy()[at], rcond=None)[0][1:])
    low, high = np.percentile(a=np.array(drawn), q=[2.5, 97.5], axis=0)
    parts = fair(y=y.to_numpy(), x=x)
    rows = []
    for at, name in enumerate(x.columns):
        others = z.drop(columns=name).to_numpy()
        rows.append({
            "cause": name, "alone": float(np.polyfit(x=z[name], y=y, deg=1)[0]), "aloneShare": 100 * explained(y=y.to_numpy(), x=z[[name]].to_numpy()), "with": float(full.params[name]), "low": float(low[at]), "high": float(high[at]),
            "error": float(full.bse[name]), "told": 100 * explained(y=z[name].to_numpy(), x=others), "part": 100 * parts[name],
            "adds": 100 * (explained(y=y.to_numpy(), x=z.to_numpy()) - explained(y=y.to_numpy(), x=others)),
        })
    return pd.DataFrame(data=rows).set_index(keys="cause")


def one_step(*, y: pd.Series, x: pd.DataFrame, name: str) -> str:
    """Points of employment for one step of one cause, the others held still, with a 95 in 100 range."""
    fitted = sm.OLS(endog=y, exog=sm.add_constant(data=x)).fit(cov_type="HC3")
    middle, error = float(fitted.params[name]), float(fitted.bse[name])
    return ranged(value=(middle, middle - 1.96 * error, middle + 1.96 * error), digits=1, plus=True)


def grid(*, head: list[str], rows: list[list[str]]) -> list[str]:
    """A table in Markdown."""
    return ["| " + " | ".join(head) + " |", "|" + "---|" * len(head), *["| " + " | ".join(row) + " |" for row in rows], ""]


def said(*, value: float, digits: int = 0) -> str:
    """A number, with a dash where there is none."""
    return "–" if value != value else f"{value:.{digits}f}"


def signed(*, value: float, digits: int = 0) -> str:
    return "–" if value != value else f"{value:+.{digits}f}"


def ranged(*, value: tuple[float, float, float], digits: int = 0, plus: bool = False) -> str:
    form = signed if plus else said
    return f"{form(value=value[0], digits=digits)} ({form(value=value[1], digits=digits)} to {form(value=value[2], digits=digits)})"


def at_war(*, panel: pd.DataFrame, first: int, last: int) -> set[str]:
    """Countries with 1,000 battle deaths a year in at least two years of the span."""
    span = panel[(panel["year"] >= first) & (panel["year"] <= last) & (panel["soil"] == 2)]
    counts = span.groupby(by="iso3").size()
    return set(counts[counts >= 2].index)


def section_agreement(*, gaps: dict[str, pd.DataFrame], poor: list[str], rng: np.random.Generator) -> list[str]:
    lines = ["## 1. Do the same origins do well or badly everywhere?", "", "Rank correlation of the employment gaps of the same origins in two hosts. 1: the same order. 0: no link. In brackets, the range that holds 95 in 100 draws of origins.", ""]
    rows: list[list[str]] = []
    middles: dict[str, list[float]] = {sex: [] for sex in SEXES}
    recent: dict[str, list[float]] = {sex: [] for sex in SEXES}
    for first, second in combinations(iterable=HOSTS, r=2):
        found = {sex: ranks(gaps=gaps[sex], first=first, second=second, rng=rng) for sex in SEXES}
        for sex in SEXES:
            middles[sex].append(found[sex][1])
            if "USA" not in (first, second):
                recent[sex].append(found[sex][1])
        rows.append([f"{HOSTS[first]} and {HOSTS[second]}", f"{found['men'][0]}, {found['women'][0]}", *[ranged(value=found[sex][1:], digits=2) for sex in SEXES]])
    lines += grid(head=["Hosts", "Origins, men and women", "Men", "Women"], rows=rows)
    inside = {sex: [ranks(gaps=gaps[sex].loc[gaps[sex].index.isin(values=poor)], first=first, second=second, rng=rng)[1] for first, second in combinations(iterable=[host for host in HOSTS if host != "USA"], r=2)] for sex in SEXES}
    lines += [
        f"Middle of the 15 pairs without the United States: {np.median(a=recent['men']):.2f} for men, {np.median(a=recent['women']):.2f} for women. With it, 21 pairs: {np.median(a=middles['men']):.2f} and {np.median(a=middles['women']):.2f}.",
        f"Only origins with an income under ${RICH:,}, without the United States: {np.median(a=inside['men']):.2f} for men, {np.median(a=inside['women']):.2f} for women. So the order is not only rich against poor.",
        "The United States figures are of 2000 and cover everyone aged 16 and over, retired people included. The people born there are older than most who moved, so nearly every origin looks better there (Morocco, men, +9). Its gaps are not comparable with the others and are not on the site.", "",
    ]
    return lines


def section_split(*, levels: dict[str, pd.DataFrame], gaps: dict[str, pd.DataFrame], rng: np.random.Generator) -> list[str]:
    lines = ["## 2. Origin, host or neither?", "", "Share of the spread in employment that goes with the origin wherever its people live, with the host whatever the origin, and with neither (one origin in one host). Only origins with a figure in every host of the row.", ""]
    rows = []
    for title, hosts in {"Six hosts, 2021 to 2024": [host for host in HOSTS if host != "USA"], "Seven hosts, with the United States in 2000": list(HOSTS)}.items():
        for measure, tables in {"rate": levels, "gap": gaps}.items():
            for sex in SEXES:
                table = tables[sex][hosts].dropna()
                parts = split_range(table=table, rng=rng)
                rows.append([title, f"{sex}, {measure}", str(len(table)), *[ranged(value=part) for part in parts], f"{table.to_numpy().std():.1f}"])
    lines += grid(head=["Hosts", "What", "Origins", "Origin, %", "Host, %", "Neither, %", "Spread, points"], rows=rows)
    lines += ["Rate: the employment rate itself. Gap: the rate less that of people without a migrant background in that host. “Neither” also holds chance in small groups and the different ages counted in each host.", ""]
    return lines


def section_selection(*, data: pd.DataFrame, gaps: dict[str, pd.DataFrame], levels: dict[str, pd.DataFrame], school: pd.DataFrame, refugees: pd.DataFrame, recent: pd.DataFrame, home: pd.DataFrame, rng: np.random.Generator) -> list[str]:
    lines = [
        "## 3. How much is who moved?", "",
        "For the same origin in different hosts: points of employment that go with 10 points more higher education among those who moved, once each origin and each host has its own level. Share: how much of what is left between hosts it explains.", "",
    ]
    rows = []
    for title, hosts, poor_only in [("Six hosts", list(SCHOOL), False), ("Six hosts, origins under $30,000", list(SCHOOL), True), ("Without the United States", [host for host in SCHOOL if host != "USA"], False), ("Denmark, Norway and Sweden: one definition, one year", ["DNK", "NOR", "SWE"], False)]:
        for sex in SEXES:
            table = gaps[sex][hosts]
            table = table[table.index.isin(values=home[home["income"] < np.log(RICH)].index)] if poor_only else table
            count, origins, slopes, part = within(outcome=table, causes={"school": school[hosts] / 10}, rng=rng)
            rows.append([title, sex, f"{origins}, {count}", ranged(value=slopes["school"], digits=1, plus=True), said(value=part)])
    lines += grid(head=["Hosts", "Sex", "Origins, figures", "Points for 10 more in 100 with higher education", "Share explained, %"], rows=rows)
    lines += ["No link between the schooling of those who moved and their work can be seen here. That is not proof of none: the share is of everyone from an origin, men and women, whatever their age; hosts define it differently; and a diploma from elsewhere is not always recognised or recorded.", ""]
    three = ["DNK", "NOR", "SWE"]
    rows = []
    for sex in SEXES:
        count, origins, slopes, part = within(outcome=gaps[sex][three], causes={"school": school[three] / 10, "refugees": refugees[three] / 10, "recent": recent[three] / 10}, rng=rng)
        rows.append([sex, f"{origins}, {count}", *[ranged(value=slopes[name], digits=1, plus=True) for name in ("school", "refugees", "recent")], said(value=part)])
    lines += ["Denmark, Norway and Sweden, with two more things that differ between hosts for the same origin. Points of employment for 10 more in 100.", ""]
    lines += grid(head=["Sex", "Origins, figures", "Higher education", "Came as refugees or their family", "Came less than 8 years ago", "Share explained, %"], rows=rows)

    cases = {
        "MAR": [("France, with Tunisia", "FRA", "Morocco and Tunisia"), ("Belgium, North African origin, both generations", "BEL", "North Africa")], "IND": [], "PAK": [],
        "VNM": [("France, South-East Asia", "FRA", "South-East Asia")],
    }
    lines += ["### Four origins, host by host", "", "Employment in %, gap in points against people without a migrant background, same sex. Higher education among those who moved in % of those with known education, and as a multiple of the share at home (Barro-Lee, 2015, some or completed).", ""]
    for origin, more in cases.items():
        rows = []
        for host in HOSTS:
            if origin not in levels["men"].index or levels["men"].loc[origin, host] != levels["men"].loc[origin, host]:
                continue
            taught = float(school.loc[origin, host]) if host in school.columns and origin in school.index else float("nan")
            fled = float(refugees.loc[origin, host]) if host in refugees.columns else float("nan")
            rows.append([
                f"{HOSTS[host]}, {RATE[host][0]}, {RATE[host][1]}", *[f"{levels[sex].loc[origin, host]:.0f} ({gaps[sex].loc[origin, host]:+.0f})" for sex in SEXES], said(value=taught),
                "–" if taught != taught else f"×{taught / float(home.loc[origin, 'higherEducation']):.1f}", said(value=fled),
            ])
        for title, host, name in more:
            found = pick(data=data, host=host, measure="employment", origin=name, sex="all")
            found = found[found["generation"] != HERE].sort_values(by="year").iloc[-1]
            plain = pick(data=data, host=host, measure="employment", generation=NATIVE, sex="all", year=int(found["year"]))
            gap = "" if plain.empty else f" ({float(found['figure']) - float(plain['figure'].iloc[0]):+.0f})"
            high = pick(data=data, host=host, measure="higher education", origin=name, sex="all", generation=ABROAD)
            rows.append([f"{title}, {found['ages']}, {found['year']}", f"both sexes {found['figure']:.0f}{gap}", "", "–" if high.empty else said(value=float(high["figure"].iloc[0])), "–" if high.empty or len(name) != 3 else f"×{float(high['figure'].iloc[0]) / float(home.loc[origin, 'higherEducation']):.1f}", "–"])
        lines += [f"**{NAMES[origin]}** (at home: {home.loc[origin, 'higherEducation']:.0f}% with some higher education)", ""]
        lines += grid(head=["Host", "Men", "Women", "Higher education, %", "Against home", "Refugees and family, % of recorded permits"], rows=rows)
    lines += ["Higher education means a bachelor's degree at 25 and over in the United States, level 4 or above at 16 and over in England and Wales, ISCED 5 to 8 at 25 to 64 in the Nordic countries, HBO or university at 15 to 75 in the Netherlands, a diploma above two years after the baccalauréat in France. Compare origins inside a host first, then hosts.", f"Refugees and family: of the people whose first permit is on record. The records leave out many older arrivals: in Denmark they hold {one(data=data, host='DNK', source='nordic-migr07', origin='VNM', reason=None):,.0f} of the {one(data=data, host='DNK', source='nordic-migr06', origin='VNM', stay=None):,.0f} people born in Vietnam. So refugees who came early are undercounted.", ""]
    others = [origin for origin in ["IRN", "SOM", "TUR", "DZA", "LBN", "SYR", "AFG", "EGY", "NGA"] if origin in school.index]
    lines += ["### Higher education among those who moved, %, other origins", ""]
    lines += ["At home: some or completed, ages 25 to 64, 2015 (Barro-Lee), then completed, 25 and over, newest year (World Bank).", ""]
    lines += grid(head=["Origin", "At home, some or completed", "At home, completed", *[HOSTS[host] for host in school.columns]], rows=[[NAMES[origin], said(value=float(home.loc[origin, "higherEducation"])), said(value=float(home.loc[origin, "completed"])), *[said(value=float(school.loc[origin, host])) for host in school.columns]] for origin in others])
    return lines


def section_time(*, data: pd.DataFrame, gaps: dict[str, pd.DataFrame]) -> list[str]:
    lines = ["## 4. Years of stay and the second generation", "", "Gap in points against people without a migrant background, ages 20 to 64, 2024, middle of the hosts among Denmark, Finland, Norway and Sweden. This compares people who came at different times; it does not follow the same people.", ""]
    bands: dict[str, pd.DataFrame] = {}
    for sex in SEXES:
        parts = {}
        for band in BANDS:
            table = pick(data=data, measure="employment", source="nordic-work31", sex=sex, stay=band)
            plain = pd.Series(data={host: one(data=data, host=host, measure="employment", generation=NATIVE, ages="20-64", year=2024, sex=sex, stay=None, reason=None) for host in NORDIC})
            wide = table.pivot(index="origin", columns="host", values="figure")
            parts[band] = (wide - plain).median(axis=1)
        bands[sex] = pd.DataFrame(data=parts)
    chosen = ["all", "SYR", "AFG", "SOM", "ERI", "IRQ", "IRN", "LBN", "TUR", "PAK", "MAR", "IND", "VNM", "LKA", "BIH", "THA", "PHL", "CHN", "NGA", "POL"]
    lines += grid(head=["Origin", *[f"Men, {band} years" for band in BANDS], *[f"Women, {band} years" for band in BANDS]], rows=[["All origins" if origin == "all" else NAMES[origin], *[signed(value=float(bands[sex].loc[origin, band])) for sex in SEXES for band in BANDS]] for origin in chosen])
    for sex in SEXES:
        wide = bands[sex].drop(index="all").dropna()
        far = wide[wide["over 15"] <= -15]["over 15"].sort_values()
        lines += [f"{sex.capitalize()}, over 15 years: {len(far)} of {len(wide)} origins are still 15 points or more behind: " + ", ".join(f"{NAMES.get(origin, origin)} {gap:+.0f}" for origin, gap in far.items()) + ".", ""]
    lines += ["By reason, people born outside the EU, 2024, employment in %.", ""]
    reasons = ["refugees and their family", "other family", "work, study and other"]
    rows = []
    for host in ["DNK", "NOR", "SWE"]:
        for reason in reasons:
            rows.append([HOSTS[host], reason, *[" / ".join(said(value=float(found.iloc[0])) if len(found) else "–" for found in [pick(data=data, host=host, source="nordic-work32", year=2024, sex=sex, stay=band, reason=reason)["figure"] for sex in SEXES]) for band in BANDS]])
    lines += grid(head=["Host", "Reason", *[f"{band} years, men / women" for band in BANDS]], rows=rows)
    lines += ["Norway, ages 20 to 66, 2025, both sexes, employment in %. People without a migrant background: " + said(value=one(data=data, source="ssb-09837", sex="all"), digits=1) + ".", ""]
    long = pick(data=data, source="ssb-11609")
    steps = ["1-2", "3-4", "5-6", "7-10", "10-15", "over 15"]
    lines += grid(head=["Origin", *[f"{step} years" for step in steps]], rows=[[NAMES[origin], *[said(value=float(found.iloc[0])) if len(found) else "–" for found in [pick(data=long, origin=origin, stay=step)["figure"] for step in steps]]] for origin in ["SYR", "AFG", "SOM", "ERI", "IRQ", "IRN", "PAK", "TUR", "MAR", "IND", "VNM", "PHL", "POL"]])

    lines += ["### People born in the host country to two parents of that origin", "", "Gap in points against people without a migrant background of the same sex and ages. Middle of the hosts with both figures among Denmark, Finland, Norway and Sweden, ages 30 to 34, 2024. The people born abroad are of the same ages, so they are not the parents.", ""]
    found_here: dict[tuple[str, str], pd.DataFrame] = {}
    for sex in SEXES:
        kept = pick(data=data, measure="employment", source="nordic-work30", ages="30-34", year=2024, sex=sex)
        wide = kept.pivot(index=["origin", "host"], columns="generation", values="figure")
        plain = pick(data=kept, generation=NATIVE).set_index(keys="host")["figure"]
        both = wide[[ABROAD, HERE]].dropna()
        both = both.sub(other=both.index.get_level_values(level="host").map(mapper=plain).to_numpy(), axis=0)
        found_here[(sex, "all")] = both
    taught = pick(data=data, source="nordic-educ32", ages="30-34", year=2024)
    known = taught.pivot_table(index=["generation", "origin", "host", "sex"], columns="measure", values="figure")
    known["share"] = 100 * known["higher education"] / (100 - known["education unknown"].fillna(value=0))
    origins = sorted(set(found_here[("men", "all")].index.get_level_values(level="origin")) & set(found_here[("women", "all")].index.get_level_values(level="origin")))
    rows = []
    for origin in origins:
        row = [NAMES.get(origin, origin)]
        for sex in SEXES:
            both = found_here[(sex, "all")]
            part = both.xs(key=origin, level="origin")
            row += [signed(value=float(part[ABROAD].median())), signed(value=float(part[HERE].median()))]
        for sex in SEXES:
            for generation in (ABROAD, HERE):
                share = known["share"].get(key=generation)
                part = share[(share.index.get_level_values(level="origin") == origin) & (share.index.get_level_values(level="sex") == sex)] if share is not None else pd.Series(dtype=float)
                row.append(said(value=float(part.median())) if len(part) else "–")
        rows.append([row[0], str(len(found_here[("women", "all")].xs(key=origin, level="origin"))), *row[1:]])
    lines += grid(head=["Origin", "Hosts", "Men born abroad", "Men born here", "Women born abroad", "Women born here", "Higher education, men born abroad, %", "Men born here, %", "Women born abroad, %", "Women born here, %"], rows=rows)
    natives_taught = {sex: float(known["share"].loc[(NATIVE, "none", slice(None), sex)].median()) for sex in SEXES}
    moved = {sex: found_here[(sex, "all")][HERE].groupby(level="origin").median() - found_here[(sex, "all")][ABROAD].groupby(level="origin").median() for sex in SEXES}
    left = {sex: found_here[(sex, "all")][HERE].groupby(level="origin").median() for sex in SEXES}
    lines += [
        f"People without a migrant background with higher education at these ages: {natives_taught['men']:.0f}% of men, {natives_taught['women']:.0f}% of women.",
        f"Women born here are {moved['women'].median():+.0f} points from women of the same origin born abroad (middle of {len(moved['women'])} origins); men {moved['men'].median():+.0f} points.",
        f"Women born here are {left['women'].median():+.0f} points from women without a migrant background; men {left['men'].median():+.0f} points.",
        *[f"{sex.capitalize()} born here, still 10 points or more behind: " + ", ".join(f"{NAMES.get(origin, origin)} {gap:+.0f}" for origin, gap in left[sex][left[sex] <= -10].sort_values().items()) + "." for sex in SEXES], "",
        "Other hosts. Employment in %.", "",
    ]
    rows = []
    for origin, name in {"MAR": "Morocco", "TUR": "Turkey", "PAK": "Pakistan", "VNM": "Vietnam", "SOM": "Somalia", "none": "No migrant background"}.items():
        for sex in SEXES:
            row = [f"Netherlands, 25-35, 2024, {sex}", name]
            for generation in ((NATIVE,) if origin == "none" else (ABROAD, HERE)):
                found = pick(data=data, host="NLD", measure="employment", ages="25-35", origin=origin, sex=sex, generation=generation)["figure"]
                row.append(said(value=float(found.iloc[0])) if len(found) else "–")
            rows.append([*row, "–"] if origin == "none" else row)
    for origin, name in {"BGD": "Bangladeshi", "PAK": "Pakistani", "IND": "Indian", "CHN": "Chinese", "African": "African", "none": "White British"}.items():
        for sex in SEXES:
            row = [f"England and Wales, 25-49, 2021, {sex}, ethnic group", name]
            for generation in ((NATIVE,) if origin == "none" else (ABROAD, HERE)):
                row.append(said(value=one(data=data, source="ons-ethnic", measure="employment", origin=origin, sex=sex, generation=generation)))
            rows.append([*row, "–"] if origin == "none" else row)
    for origin, name in {"DZA": "Algeria", "Morocco and Tunisia": "Morocco and Tunisia", "TUR": "Turkey", "South-East Asia": "South-East Asia", "PRT": "Portugal", "none": "No migrant background"}.items():
        row = ["France, 15-64, 2025, both sexes, one immigrant parent is enough", name]
        for generation in ((NATIVE,) if origin == "none" else (ABROAD, HERE)):
            row.append(said(value=one(data=data, source="insee-4195420", origin=origin, generation=generation)))
        rows.append([*row, "–"] if origin == "none" else row)
    lines += grid(head=["Host", "Origin", "Born abroad, or no migrant background", "Born here"], rows=rows)
    lines += ["In France the children of immigrants are younger and many are still at school, so the two columns do not compare like with like.", ""]
    return lines


def section_causes(*, data: pd.DataFrame, effects: dict[str, pd.Series], home: pd.DataFrame, rng: np.random.Generator) -> list[str]:
    names = list(WHY)
    lines = ["## 5. What is alike among origins with low employment?", "", "The figure explained is the part of the gap that goes with the origin wherever its people live (one term for each origin and each host, origins with three hosts or more). Seven causes enter together. One step is one standard deviation between origins. In brackets, the range that holds 95 in 100 draws of origins.", ""]
    facts = home[names].dropna()
    spread = facts.std()
    lines += [
        "Origins in the EU and the Nordic countries drop out, since their citizens need no permit and no reason is on record. "
        f"One step is {spread['muslim']:.0f} points in the share of Muslims, {spread['womenAtWork']:.0f} in women at work, {spread['refugees']:.0f} in refugees, {spread['recent']:.0f} in recent arrivals, {spread['school']:.0f} in higher education, and an income ×{np.exp(spread['income']):.1f}.", "",
    ]
    sets = {"All origins": facts, f"Origins with an income under ${RICH:,}": facts[facts["income"] < np.log(RICH)]}
    for title, table in sets.items():
        for sex in SEXES:
            y = effects[sex].reindex(index=table.index).dropna()
            x = table.loc[y.index]
            found = together(y=y, x=x, rng=rng)
            z = standard(table=x)
            rest = z.drop(columns="muslim").to_numpy()
            lines += [f"**{title}, {sex}: {len(y)} origins**", ""]
            lines += grid(
                head=["Cause", "Alone: points for one step", "Alone: share explained, %", "With the others: points for one step", "Its part of the explained spread, %", "Lost without it, %", "Already told by the other six, %"],
                rows=[[WHY[name], signed(value=float(row["alone"]), digits=1), said(value=float(row["aloneShare"])), ranged(value=(float(row["with"]), float(row["low"]), float(row["high"])), digits=1, plus=True), said(value=float(row["part"])), said(value=float(row["adds"]), digits=1), said(value=float(row["told"]))] for name, row in found.iterrows()],
            )
            least = 2.8 * float(found.loc["muslim", "error"])
            lines += [
                f"All seven explain {100 * explained(y=y.to_numpy(), x=z.to_numpy()):.0f}% of the spread, {100 * foretold(y=y.to_numpy(), x=z.to_numpy()):.0f}% when each origin is forecast from the others. Without the share of Muslims: {100 * explained(y=y.to_numpy(), x=rest):.0f}% and {100 * foretold(y=y.to_numpy(), x=rest):.0f}%. "
                f"With this many origins, an effect of the share of Muslims under {least:.1f} points for one step would be missed one time in five or more.", "",
            ]
    common = facts.index.intersection(other=effects["women"].dropna().index)
    links = facts.loc[common].corr(method="pearson")
    lines += [
        f"How the causes go together, {len(common)} origins (correlation with the share of Muslims): " + ", ".join(f"{WHY[name][0].lower() + WHY[name][1:]} {links.loc[name, 'muslim']:+.2f}" for name in names if name != "muslim") + ".", "",
    ]
    for sex in SEXES:
        y = effects[sex].loc[common]
        z = standard(table=facts.loc[common])
        region = pd.Series(data=common.isin(values=MENA).astype(dtype=float), index=common, name="mena")

        joined = pd.concat(objs=[z, region], axis=1)
        lines += [
            f"{sex.capitalize()}, all origins, with the other causes held still. Women at work at origin: {one_step(y=y, x=z.drop(columns='muslim'), name='womenAtWork')} points for one step when the share of Muslims is left out, {one_step(y=y, x=z, name='womenAtWork')} when it is in. "
            f"Share of Muslims: {one_step(y=y, x=z.drop(columns='womenAtWork'), name='muslim')} when women at work is left out, {one_step(y=y, x=z, name='muslim')} when it is in, and {one_step(y=y, x=joined, name='muslim')} beside a mark for the {len(MENA)} origins in the Middle East and North Africa, whose own mark is {one_step(y=y, x=joined, name='mena')} points.", "",
        ]
    mostly = facts.loc[common]
    rows = []
    for title, part in {"Muslims are over half of the people at origin": mostly[mostly["muslim"] > 50], "– in the Middle East and North Africa": mostly[(mostly["muslim"] > 50) & mostly.index.isin(values=MENA)], "– elsewhere": mostly[(mostly["muslim"] > 50) & ~mostly.index.isin(values=MENA)], "Under half, income under $30,000": mostly[(mostly["muslim"] <= 50) & (mostly["income"] < np.log(RICH))], "Under half, richer": mostly[(mostly["muslim"] <= 50) & (mostly["income"] >= np.log(RICH))]}.items():
        rows.append([title, str(len(part)), *[f"{effects[sex].loc[part.index].median():+.0f} ({effects[sex].loc[part.index].min():+.0f}, {NAMES.get(effects[sex].loc[part.index].idxmin(), effects[sex].loc[part.index].idxmin())}, to {effects[sex].loc[part.index].max():+.0f}, {NAMES.get(effects[sex].loc[part.index].idxmax(), effects[sex].loc[part.index].idxmax())})" for sex in SEXES]])
    lines += grid(head=["Origins", "Number", "Men: middle gap (lowest to highest)", "Women: middle gap (lowest to highest)"], rows=rows)
    kept = pick(data=data, measure="employment", source="nordic-work30", ages="30-34", year=2024)
    plain = kept[kept["generation"] == NATIVE].set_index(keys=["host", "sex"])["figure"]
    for sex in SEXES:
        wide = {}
        for generation in (ABROAD, HERE):
            part = pick(data=kept, generation=generation, sex=sex)
            wide[generation] = (part["figure"] - part["host"].map(arg=plain.xs(key=sex, level="sex"))).groupby(by=part["origin"]).median()
        both = pd.concat(objs={**wide, "muslim": home["muslim"]}, axis=1).dropna()
        slopes = {generation: float(np.polyfit(x=both["muslim"], y=both[generation], deg=1)[0]) for generation in (ABROAD, HERE)}
        lines += [f"{sex.capitalize()} aged 30 to 34 in the Nordic countries, {len(both)} origins: from an origin with no Muslims to one with only Muslims the gap changes by {100 * slopes[ABROAD]:+.0f} points among those born abroad and {100 * slopes[HERE]:+.0f} among those born here to two parents of that origin (nothing else held still).", ""]
    lines += [
        "What this can show: which facts about an origin go with its employment gap once the others are held still.",
        "What it cannot show: a cause. These are facts about countries, not about the people who moved. A country's share of Muslims is not the religion of its emigrants, and nobody here was asked. The seven causes are tied to each other, so a part given to one can belong to another.", "",
    ]
    return lines


def weighted(*, data: pd.DataFrame, host: str, origins: set[str], band: str) -> float:
    """Employment of people from a set of origins after a number of years, men and women alike, weighted by how many live there."""
    rate = pick(data=data, host=host, source="nordic-work31", stay=band).groupby(by="origin")["figure"].agg(func=["mean", "count"])
    people = pick(data=data, host=host, source="nordic-migr06", stay=band).set_index(keys="origin")["figure"]
    kept = rate[(rate["count"] == 2) & rate.index.isin(values=origins)]["mean"]
    size = people.reindex(index=kept.index).fillna(value=0)
    return float((kept * size).sum() / size.sum())


def pay(*, data: pd.DataFrame, mix: pd.Series, stays: list[str]) -> float:
    """Yearly pay of those at work against residents who are not immigrants, Norway 2025: full-time pay times hours, by reason for coming."""
    total = 0.0
    for reason, size in mix.items():
        parts = [one(data=data, source="ssb-13977", measure="monthly earnings", sex="all", stay=stay, reason=str(reason)) * one(data=data, source="ssb-13977", measure="hours a week", sex="all", stay=stay, reason=str(reason)) for stay in stays]
        total += float(size) * float(np.mean(a=parts))
    return total / float(mix.sum()) / resident_pay(data=data)


def resident_pay(*, data: pd.DataFrame) -> float:
    return one(data=data, source="ssb-12524", measure="monthly earnings", sex="all") * one(data=data, source="ssb-12524", measure="hours a week", sex="all")


def pay_by_region(*, data: pd.DataFrame, band: str, stays: list[str]) -> float:
    """The same for rich origins, whose citizens mostly need no permit: by Statistics Norway's regions, weighted by the people from each."""
    people = pick(data=data, host="NOR", source="nordic-migr06", stay=band).set_index(keys="origin")["figure"]
    total, size = 0.0, 0.0
    for region, origins in PAY_GROUPS.items():
        here = float(people.reindex(index=origins).fillna(value=0).sum())
        parts = [one(data=data, source="ssb-13976", measure="monthly earnings", sex="all", stay=stay, origin=region) * one(data=data, source="ssb-13976", measure="hours a week", sex="all", stay=stay, origin=region) for stay in stays]
        total, size = total + here * float(np.mean(a=parts)), size + here
    return total / size / resident_pay(data=data)


def section_country(*, data: pd.DataFrame, panel: pd.DataFrame, home: pd.DataFrame, gdp: float) -> list[str]:
    known = set(home.index)
    rich = {origin for origin in known if home.loc[origin, "income"] >= np.log(RICH)}
    fled = {"4-7": at_war(panel=panel, first=2010, last=2019) & known - rich, "over 15": at_war(panel=panel, first=1985, last=2009) & known - rich}
    groups = {
        "Everyone from countries at war": fled,
        "(b) Poor countries at peace": {band: known - rich - fled[band] for band in fled},
        "(c) Rich countries": {band: rich for band in fled},
    }
    after = {"4-7": ("5", ["4-6"]), "over 15": ("20", ["15-19", "20 and over"])}
    regions = {"4-7": ["0-9"], "over 15": ["10-19", "20 and over"]}
    permits = pick(data=data, host="NOR", source="nordic-migr07")
    permits = permits[permits["reason"].notna()]
    plain = {host: float(np.mean(a=[one(data=data, host=host, measure="employment", generation=NATIVE, ages="20-64", year=2024, sex=sex, stay=None, reason=None) for sex in SEXES])) for host in NORDIC}
    # Share aged 25 to 64: Denmark 2019. Half of the people in their twenties and half of those in their sixties are counted.
    ages = pick(data=data, source="dk-b3", measure="people")
    half = {"20-29": 0.5, "30-39": 1.0, "40-49": 1.0, "50-59": 1.0, "60-69": 0.5}
    adults = {generation: float((part["figure"] * part["ages"].map(arg=half).fillna(value=0)).sum() / part["figure"].sum()) for generation, part in ages.groupby(by="generation")}
    everyone = float((ages["figure"] * ages["ages"].map(arg=half).fillna(value=0)).sum() / ages["figure"].sum())
    fled_adults = {stay: one(data=data, source="dk-41", ages="25-64", stay=stay) / one(data=data, source="dk-41", ages="all", stay=stay) for stay in ["0-4", "5-14", "15-23"]}
    fled_share = {"4-7": (fled_adults["0-4"] + fled_adults["5-14"]) / 2, "over 15": fled_adults["15-23"]}
    lines = [
        "## 6. For a simulated country: 1% more people", "",
        "(a) Countries at war: refugees and the family who joined them, whom registers count apart. The next line takes everyone from an origin at war instead: two years or more with 1,000 battle deaths a year, in 2010 to 2019 for those who came 4 to 7 years ago and in 1985 to 2009 for those who came over 15 years ago. "
        f"(c) Rich countries: ${RICH:,} a person or more in 2019. (b) Poor countries at peace: the rest.", "",
        "**Output.** People of working age from the group work at rate *e* and those at work earn *w* times the pay of residents without a migrant background. Each arrival then adds *r* = (*e* / *e* of residents) × *w* × (their share of working age / everyone's share) of what a resident adds. Output a person changes by (1 + 0.01 *r*) / 1.01 − 1. Pay stands for output; capital is taken to keep pace.", "",
    ]
    rows = []
    for title in ["(a) Refugees and their family", *groups]:
        for band, (years, stays) in after.items():
            if title.startswith("(a)"):
                rate = {host: one(data=data, host=host, source="nordic-work32", year=2024, sex="all", stay=band, reason="refugees and their family") for host in ["DNK", "NOR", "SWE"]}
                mix = permits[permits["reason"].isin(values=["refugees", "family of refugees"])].groupby(by="reason")["figure"].sum()
            else:
                rate = {host: weighted(data=data, host=host, origins=groups[title][band], band=band) for host in NORDIC}
                mix = permits[permits["origin"].isin(values=groups[title][band])].groupby(by="reason")["figure"].sum()
            money = pay_by_region(data=data, band=band, stays=regions[band]) if title.startswith("(c)") else pay(data=data, mix=mix, stays=stays)
            ratio = pd.Series(data={host: rate[host] / plain[host] for host in rate})
            old = (fled_share[band] if title.startswith("(a)") else adults[ABROAD]) / everyone
            middle, low, high = float(ratio.mean()) * money, float(ratio.min()) * money, float(ratio.max()) * money
            change = [100 * ((1 + 0.01 * part) / 1.01 - 1) for part in (middle * old, min(low, low * old), max(high, high * old), middle)]
            rows.append([title, years, f"{np.mean(a=list(rate.values())):.0f} ({min(rate.values()):.0f} to {max(rate.values()):.0f})", f"{np.mean(a=[plain[host] for host in rate]):.0f}", f"{money:.2f}", f"{old:.2f}", f"{middle * old:.2f}", f"{change[3]:+.2f}", f"{change[0]:+.2f} ({change[1]:+.2f} to {change[2]:+.2f})"])
    shown = rows[0]
    example = f"{shown[2].split(' ')[0]} / {shown[3]} × {shown[4]} × {shown[5]} = {shown[6]}, and (1 + 0.01 × {shown[6]}) / 1.01 − 1 = {shown[8].split(' ')[0]}%, before rounding"
    lines += grid(head=["Arrivals", "Years after", "Employed, % of 20 to 64 (lowest and highest host)", "Residents, %", "Pay of those at work, *w*", "Working-age share against everyone", "*r*", "Output a person, %, if as old as residents", "Output a person, %, at their own ages (range)"], rows=rows)
    lines += [
        "Employment: Denmark, Finland, Norway and Sweden, 2024, men and women alike, origins weighted by their people, 4 to 7 years after the move and over 15; Finland does not count refugees apart. Pay: Norway, 2025, monthly pay of a full-time equivalent times contracted hours, by reason for coming (by region for rich countries), after 4 to 6 years (rich: up to 9) and after 15 or more (rich: 10 or more).",
        "Worked example, first line: " + example + ".",
        f"Working age: Denmark, 2019, ages 25 to 64. Refugees and their family {100 * fled_adults['0-4']:.0f}% in years 0 to 4, {100 * fled_adults['5-14']:.0f}% in years 5 to 14, {100 * fled_adults['15-23']:.0f}% in years 15 to 23 (the first two are averaged for year 5). All immigrants {100 * adults[ABROAD]:.0f}%, used for the others. Everyone {100 * everyone:.0f}%.",
        "The range runs from the lowest host to the highest, with and without the difference in ages. Children born after the move are not counted.", "",
    ]
    # Public finances, from the Danish accounts.
    net = pick(data=data, source="dk-b2", measure="net contribution").set_index(keys="origin")["figure"]
    work = pick(data=data, source="nordic-work30", host="DNK", generation=ABROAD, ages="20-64", year=2019, sex="all").set_index(keys="origin")["figure"]
    both = pd.concat(objs={"net": net, "work": work}, axis=1).dropna()
    line = sm.OLS(endog=both["net"], exog=sm.add_constant(data=both["work"])).fit(cov_type="HC3")
    slope, error = float(line.params["work"]), float(line.bse["work"])
    one_in_hundred = POPULATION * 1000 / 100

    def apiece(thousand: float) -> float:
        """What a figure in thousand kroner a person makes in % of GDP for 1% more people."""
        return 100 * thousand * 1000 * one_in_hundred / gdp

    lines += [
        f"**Public finances.** Denmark, 2019, Ministry of Finance. 1% of the people is {one_in_hundred:,.0f}. Output was {gdp / 1e9:,.0f} billion kroner. So 1,000 kroner a person is {apiece(thousand=1):.4f}% of GDP for 1% more people.", "",
        f"Across {len(both)} countries of origin, one point more employment goes with {slope:+.1f} thousand kroner a person ({slope - 1.96 * error:+.1f} to {slope + 1.96 * error:+.1f}); employment explains {100 * float(line.rsquared):.0f}% of the spread. The accounts give years of stay only for refugees, so (b) and (c) are moved from their average by the employment of each band of stay times this slope.", "",
    ]
    rows = [
        ["(a) Countries at war", "5", "−100: refugees and family, years 5 to 14", "−145: years 0 to 4", "−85: personal items only", *[f"{apiece(thousand=part):+.2f}" for part in (-100, -145, -85)]],
        ["(a) Countries at war", "20", "−84: years 15 to 23", "−103: all refugees and family", "−58: collective spending does not grow", *[f"{apiece(thousand=part):+.2f}" for part in (-84, -103, -84 + 26)]],
    ]
    menapt = ["TUR", "SYR", "IRQ", "LBN", "PAK", "IRN", "SOM", "AFG", "MAR"]
    people = pick(data=data, source="dk-b2", measure="people").set_index(keys="origin")["figure"].loc[menapt]
    behind = one(data=data, source="nordic-work30", host="DNK", generation=NATIVE, ages="20-64", year=2019, sex="all") - float((work.loc[menapt] * people).sum() / people.sum())
    lines += [f"A check: the ministry finds that MENAPT immigrants aged 25 to 64 would each add 110 thousand kroner at the Danish employment rate. Their nine largest origins were {behind:.0f} points behind at 20 to 64 in 2019, which makes {110 / behind:.1f} thousand a point.", ""]
    start = {"(b) Poor countries at peace": (one(data=data, source="dk-42", origin="non-western"), -47.0, 113.0, "non-western, not refugees", "other non-western at Danish ages", "came for work"), "(c) Rich countries": (52.0, 10.0, 129.0, "western immigrants", "at Danish ages", "came for work")}
    for title, (middle, low, high, first, second, third) in start.items():
        for band, origins in groups[title].items():
            size = pick(data=data, host="DNK", source="nordic-migr06").copy()
            each = {step: weighted(data=data, host="DNK", origins=origins, band=step) for step in BANDS}
            count = {step: float(size[(size["stay"] == step) & size["origin"].isin(values=origins)]["figure"].sum()) for step in BANDS}
            average = sum(each[step] * count[step] for step in BANDS) / sum(count.values())
            shift = slope * (each[band] - average)
            rows.append([title, after[band][0], f"{middle + shift:+.0f}: {first} {middle:+.0f}, moved {shift:+.0f}", f"{low + shift:+.0f}: {second} {low:+.0f}", f"{high + shift:+.0f}: {third} {high:+.0f}", *[f"{apiece(thousand=part + shift):+.2f}" for part in (middle, low, high)]])
    lines += grid(head=["Arrivals", "Years after", "Middle, 1,000 kroner a person", "Low", "High", "Middle, % of GDP", "Low", "High"], rows=rows)
    lines += [
        "The same sum elsewhere: Sweden, 74,000 kronor a year for an average refugee over a lifetime and 60,000 in 2015 (Ruist, for the expert group of the Ministry of Finance). Norway, 94,000 kroner of 2006 a year in 2020 for each extra immigrant of 2015 from outside the rich countries and the EU, 20,000 in 2050; a gain of 79,000 and 77,000 for the other two groups.",
        "One year is not a life. Immigrants are of working age more often than others; with the ages of people of Danish origin the western group would give 42,000 kroner less, MENAPT 37,000 less, the others 61,000 less.", "",
    ]
    return lines


def section_accounts(*, data: pd.DataFrame) -> list[str]:
    def row(*, title: str, origin: str, generation: str) -> list[str]:
        value, people, billions = [one(data=data, source="dk-21", measure=measure, origin=origin, generation=generation) for measure in ("net contribution", "people", "net contribution, billion kroner")]
        return [title, f"{value:+.0f}", f"{people / 1000:,.0f}", f"{billions:+.0f}"]

    lines = ["## The Danish accounts, as published", "", "Net contribution to public finances, 2019, 1,000 kroner a person. Ministry of Finance, revised September 2023, table 2.1. MENAPT: the Middle East and North Africa with Pakistan, Turkey, Afghanistan, Somalia, Sudan, Djibouti and Mauritania.", ""]
    lines += grid(head=["Group", "1,000 kroner a person", "1,000 people", "Billion kroner"], rows=[
        row(title="Everyone", origin="everyone", generation="everyone"), row(title="Danish origin", origin="none", generation=NATIVE), row(title="Immigrants and their children", origin="all", generation=f"{ABROAD} and {HERE}"), row(title="Immigrants", origin="all", generation=ABROAD), row(title="– western", origin="western", generation=ABROAD), row(title="– MENAPT", origin="MENAPT", generation=ABROAD),
        row(title="– other non-western", origin="other non-western", generation=ABROAD), row(title="Their children born in Denmark", origin="all", generation=HERE), row(title="– western", origin="western", generation=HERE), row(title="– MENAPT", origin="MENAPT", generation=HERE), row(title="– other non-western", origin="other non-western", generation=HERE),
    ])
    net = pick(data=data, source="dk-b2", measure="net contribution")
    net = net[net["origin"].str.fullmatch(pat="[A-Z]{3}") | (net["origin"] == "Yugoslavia")].sort_values(by="figure")
    lines += ["By country of origin, immigrants and their children together, table B2: " + ", ".join(f"{NAMES.get(origin, origin)} {figure:+.0f}" for origin, figure in zip(net["origin"], net["figure"], strict=True)) + ".", ""]
    grounds = pick(data=data, source="dk-b4")
    lines += grid(head=["Immigrants by reason, table B4", "Western", "MENAPT", "Other non-western"], rows=[[reason, *[signed(value=float(found.iloc[0])) if len(found) else "–" for found in [pick(data=grounds, reason=reason, origin=origin)["figure"] for origin in ("western", "MENAPT", "other non-western")]]] for reason in ("asylum", "work", "family", "study", "other")])
    ages = pick(data=data, source="dk-b3", measure="net contribution")
    lines += grid(head=["Age, table B3", "Men, Danish origin", "Men, immigrants", "Men, children of immigrants", "Women, Danish origin", "Women, immigrants", "Women, children of immigrants"], rows=[[age, *[signed(value=float(found.iloc[0])) if len(found) else "–" for found in [pick(data=ages, ages=age, sex=sex, generation=generation)["figure"] for sex in SEXES for generation in (NATIVE, ABROAD, HERE)]]] for age in ("under 10", "10-19", "20-29", "30-39", "40-49", "50-59", "60-69", "70-79", "80-89")])
    lines += [
        "Children cost more than they pay at any origin: a child of Danish origin under 10 is at −143 (boys) and −142 (girls). With the ages of people of Danish origin, the children of MENAPT immigrants would move from −109 to −53, of western immigrants from −72 to +21, of the others from −106 to −24 (table 2.3).",
        "MENAPT immigrants, each change alone (table 2.3): the Danish employment rate +110, Danish hourly pay +69, Danish ages −37. From 2014 to 2019 they went from −110 to −74 (table 3.2).",
        "Counted: taxes, transfers, public services, and an equal share for everyone of defence and other collective spending (26 of the 28 to 37). Left out: the rest of life, later generations, what a firm or a colleague gains. Children are counted as a group of their own. The year was a good one for jobs, and the figures are not corrected for it.", "",
        "**Other studies.** Netherlands: van de Beek, Hartog, Kreffer and Roodenburg (2021, 2023) put asylum at about −€400,000 a person over a lifetime, family at −€200,000, and work at more than +€100,000 for those who came at 20 to 50 (discussion paper 17569, page 40). It is contested. The finance minister said he could neither confirm nor deny it, and that it charges immigrants a full share of roads, defence and administration but credits them only with the taxes they pay themselves (answer to parliament, 14 September 2021, https://zoek.officielebekendmakingen.nl/ah-tk-20202021-4036.html).", "",
    ]
    return lines


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--panel", type=Path, required=True)
    parser.add_argument("--data", type=Path, required=True)
    parser.add_argument("--report", type=Path, required=True)
    options = parser.parse_args()
    stored: Stored = json.loads(options.data.read_text())
    data = frame(tables=stored["tables"])
    panel = pd.read_csv(filepath_or_buffer=options.panel, usecols=["iso3", "year", "gdp", "soil"])
    rng = np.random.default_rng(seed=SEED)
    levels = {sex: rates(data=data, sex=sex) for sex in SEXES}
    gaps = {sex: levels[sex] - natives(data=data, sex=sex) for sex in SEXES}
    school = schooling(data=data)
    refugees = shares(data=data, field="reason", kept=["refugees", "family of refugees"], hosts=["DNK", "NOR", "SWE"])
    recent = shares(data=data, field="stay", kept=["0-3", "4-7"], hosts=NORDIC)
    home = pd.DataFrame.from_dict(data={origin: {**facts, "completed": facts.get("higherEducationCompleted", {}).get("figure", np.nan)} for origin, facts in stored["home"]["countries"].items()}, orient="index").drop(columns="higherEducationCompleted")
    income = panel[panel["year"] == 2019].set_index(keys="iso3")["gdp"]
    war = panel[(panel["year"] >= 1985) & (panel["soil"] == 2)].groupby(by="iso3").size()
    home["income"] = np.log(income.reindex(index=home.index))
    home["war"] = np.log1p(war.reindex(index=home.index).fillna(value=0))
    home["refugees"], home["recent"] = refugees.mean(axis=1), recent.mean(axis=1)
    home["school"] = origin_effects(gaps=school)
    effects = {sex: origin_effects(gaps=gaps[sex]) for sex in SEXES}
    poor = list(home[home["income"] < np.log(RICH)].index)
    count = len(data)
    lines = [
        "# Work and public finances by country of origin", "", "Written by `scripts/century/origins_work.py` from `src/data/century/origins-work.json`.", "",
        f"{count:,} figures from {len(stored['sources'])} tables and pages; the data file names each one. Employment covers people born abroad to two parents born abroad where the source allows it: Denmark, Finland, Norway and Sweden (registers, 2024, ages 20 to 64), the Netherlands (survey, 2024, 25 to 64), England and Wales (census, 2021, 16 to 64), the United States (census, 2000, 16 and over).", "",
        *section_agreement(gaps=gaps, poor=poor, rng=rng), *section_split(levels=levels, gaps=gaps, rng=rng),
        *section_selection(data=data, gaps=gaps, levels=levels, school=school, refugees=refugees, recent=recent, home=home, rng=rng), *section_time(data=data, gaps=gaps), *section_causes(data=data, effects=effects, home=home, rng=rng),
        *section_accounts(data=data), *section_country(data=data, panel=panel, home=home, gdp=stored["gdp"]["countries"]["DNK"]),
        *LIMITS,
    ]
    options.report.write_text(data="\n".join(lines).rstrip() + "\n")


if __name__ == "__main__":
    main()
