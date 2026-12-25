# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy==2.3.5", "scipy==1.16.3"]
# ///
"""Do people from one country of origin show the same crime figures in every country they move to?

uv run scripts/century/origins_crime.py --figures src/data/century/origins-crime.json --report research/century/origins-crime.md

The figures are ratios: the rate of the group over the rate of the people of the host country. Everything is worked out on the logarithm
of the ratio, so that twice as many and half as many weigh the same. Ranges hold 95 in 100 and come from drawing the origins again.
"""

import argparse
import json
from collections.abc import Callable
from itertools import combinations
from pathlib import Path
from typing import NamedTuple, TypedDict, cast

import numpy as np
from numpy.typing import NDArray
from scipy.optimize import minimize
from scipy.stats import rankdata

Numbers = NDArray[np.float64]
Table = dict[str, dict[str, float]]


class Figure(TypedDict, total=False):
    origin: str
    region: str
    group: str
    offence: str
    adjustment: str
    year: int
    rate: float
    ratio: float
    low: float
    high: float
    people: float
    of: float
    percent: float
    percentOfResidents: float
    referenceRate: float


class Series(TypedDict, total=False):
    id: str
    host: str
    referenceRate: float
    figures: list[Figure]


class Origin(TypedDict, total=False):
    name: str
    muslims2020: float
    schoolYears2020: float
    incomePerPerson2010to2019: float
    homicidesPer100000in2010to2019: float
    battleDeathsPer100000Peopleof1990to2020: float
    refugeesPercentInDenmarkNorwaySweden2024: float
    stayedOver15YearsPercentInFourNordicCountries2024: float
    lowerSchoolOnlyPercent2024: dict[str, float]
    muslimsWantingSharia: float
    muslimsForDeathOfThoseWhoLeaveIslam: float


class Refused(TypedDict):
    what: str
    why: str


class File(TypedDict):
    refused: list[Refused]
    origins: dict[str, Origin]
    series: list[Series]


class Parts(NamedTuple):
    """How the spread of the logarithm of the ratio divides."""

    origin: float
    host: float
    rest: float
    noise: float


class Fitted(NamedTuple):
    names: list[str]
    slopes: Numbers
    low: Numbers
    high: Numbers
    explained: float
    lost: Numbers
    inflation: Numbers
    sizes: Numbers
    origins: list[str]


# One series for each host: the widest list of origins, with age and sex taken off where that could be done.
MAIN: dict[str, str] = {"CHE": "che-even", "NOR": "nor-2020-charges-all-first", "FIN": "fin-even", "NLD": "nld-even-first", "ITA": "ita-prison", "DEU": "deu-2024", "USA": "usa-natives"}
MANY = ("CHE", "NOR", "FIN", "NLD", "ITA")  # Hosts with figures for many origins. Germany gives the ten with the most suspects.
EVEN: dict[str, str] = {"CHE": "che-even", "NOR": "nor-2010-m2", "FIN": "fin-even", "NLD": "nld-even-first"}
VIOLENT: dict[str, str] = {"NOR": "nor-2020-charges-violence-first", "FIN": "fin-violence", "DEU": "deu-2025-violence"}
HOSTS: dict[str, str] = {"CHE": "Switzerland", "NOR": "Norway", "FIN": "Finland", "NLD": "Netherlands", "ITA": "Italy", "DEU": "Germany", "USA": "United States"}
WHAT: dict[str, str] = {
    "CHE": "convicted, 2020-2021, age and sex taken off", "NOR": "charges, 2020-2023, nothing taken off", "FIN": "suspected, 2019-2023, age and sex taken off", "NLD": "men born abroad, suspected, 2018-2020, age taken off",
    "ITA": "men in prison, 2026, nothing else taken off", "DEU": "men, suspected, 2024, immigration offences left out, nothing else taken off", "USA": "men who arrived by age 15, in prison, 2006-2024, age taken off",
}
NAMED = ["MAR", "IND", "PAK", "VNM", "IRN", "SOM", "AFG", "SYR", "IRQ", "LBN", "TUR", "POL", "ROU", "UKR", "CHN", "PHL", "YUG", "BIH", "XKX", "SRB", "MKD", "HRV"]
FLOOR = 0.04  # Stands for a ratio of 0, which has no logarithm: the lowest ratio above 0 in the file.
DRAWS = 400
LOTS = 2000


def table_of(*, series: dict[str, Series], chosen: dict[str, str]) -> Table:
    return {host: {figure["origin"]: max(FLOOR, figure["ratio"]) for figure in series[name]["figures"] if "origin" in figure} for host, name in chosen.items()}


def spearman(*, one: Numbers, other: Numbers) -> float:
    if len(set(one.tolist())) < 2 or len(set(other.tolist())) < 2:
        return float("nan")
    return float(np.corrcoef(x=rankdata(a=one), y=rankdata(a=other))[0, 1])


def ranged(*, count: int, measure: Callable[[NDArray[np.int64]], float], draws: int, seed: int) -> tuple[float, float]:
    """The range that holds 95 in 100 of a measure when the rows are drawn again."""
    chance = np.random.default_rng(seed=seed)
    held = [measure(chance.integers(low=0, high=count, size=count)) for _ in range(draws)]
    low, high = np.nanpercentile(a=np.array(object=held), q=[2.5, 97.5])
    return float(low), float(high)


def agreement(*, one: dict[str, float], other: dict[str, float]) -> tuple[int, float, float, float]:
    both = sorted(set(one) & set(other))
    first, second = np.array(object=[one[origin] for origin in both]), np.array(object=[other[origin] for origin in both])
    middle = spearman(one=first, other=second)
    low, high = ranged(count=len(both), measure=lambda drawn: spearman(one=first[drawn], other=second[drawn]), draws=LOTS, seed=1)
    return len(both), middle, low, high


def deviance(*, logs: Numbers, group: NDArray[np.int64], host: NDArray[np.int64], noise: Numbers, parts: Numbers) -> float:
    """Twice the restricted log-likelihood, with the sign turned, of: ratio = middle + origin + host + rest."""
    origin_part, host_part, rest = (float(part) for part in np.exp(parts))
    weight = 1 / (rest + noise)
    hosts = int(host.max()) + 1
    design = np.column_stack(tup=[np.ones_like(a=logs), logs, np.eye(N=hosts)[host]])
    sums = np.zeros(shape=(int(group.max()) + 1, hosts + 2))
    np.add.at(sums, group, design * weight[:, None])
    totals = np.bincount(group, weights=weight)
    pulled = origin_part / (1 + origin_part * totals)
    inner = design.T @ (design * weight[:, None]) - (sums * pulled[:, None]).T @ sums
    core = np.eye(N=hosts) / host_part + inner[2:, 2:]
    outer = inner[:2, :2] - inner[:2, 2:] @ np.linalg.solve(a=core, b=inner[2:, :2])
    size = -np.log(weight).sum() + np.log1p(origin_part * totals).sum() + float(np.linalg.slogdet(a=core)[1]) + hosts * np.log(host_part)
    return float(size + np.log(outer[0, 0]) + outer[1, 1] - outer[0, 1] ** 2 / outer[0, 0])


def divided(*, logs: Numbers, group: NDArray[np.int64], host: NDArray[np.int64], noise: Numbers) -> Parts:
    best = minimize(fun=lambda parts: deviance(logs=logs, group=group, host=host, noise=noise, parts=np.clip(a=parts, a_min=-12, a_max=5)), x0=np.log([0.4, 0.2, 0.2]), method="Nelder-Mead", options={"xatol": 0.01, "fatol": 0.01, "maxiter": 600})
    origin_part, host_part, rest = (float(part) for part in np.exp(np.clip(a=best.x, a_min=-12, a_max=5)))
    return Parts(origin=origin_part, host=host_part, rest=rest, noise=float(noise.mean()))


def two_way(*, table: Table, known: dict[str, dict[str, float]] | None, seed: int) -> tuple[Parts, list[tuple[float, float]], int, int]:
    """The three parts, and ranges for: the share of the origin, of the host, of neither, and the agreement expected between two hosts."""
    cells = [(origin, host) for host in table for origin in table[host] if sum(origin in table[one] for one in table) >= 2]
    origins, hosts = sorted({origin for origin, _ in cells}), list(table)
    logs = np.log([table[host][origin] for origin, host in cells])
    group, place = np.array(object=[origins.index(origin) for origin, _ in cells]), np.array(object=[hosts.index(host) for _, host in cells])
    noise = np.array(object=[1 / known[host][origin] if known is not None and known.get(host, {}).get(origin) else 0.0 for origin, host in cells])
    middle = divided(logs=logs, group=group, host=place, noise=noise)
    chance = np.random.default_rng(seed=seed)
    rows = [np.flatnonzero(a=group == origin) for origin in range(len(origins))]
    held: list[list[float]] = []
    for _ in range(DRAWS):
        drawn = chance.integers(low=0, high=len(origins), size=len(origins))
        taken = np.concatenate([rows[origin] for origin in drawn])
        again = np.concatenate([np.full(shape=len(rows[origin]), fill_value=turn) for turn, origin in enumerate(drawn)])
        held.append(shares(parts=divided(logs=logs[taken], group=again, host=place[taken], noise=noise[taken])))
    ranges = np.percentile(a=np.array(object=held), q=[2.5, 97.5], axis=0)
    return middle, [(float(low), float(high)) for low, high in ranges.T], len(origins), len(cells)


def shares(*, parts: Parts) -> list[float]:
    whole = parts.origin + parts.host + parts.rest + parts.noise
    return [parts.origin / whole, parts.host / whole, (parts.rest + parts.noise) / whole, parts.origin / (parts.origin + parts.rest + parts.noise)]


def effects(*, table: Table, least: int) -> tuple[dict[str, float], dict[str, float], dict[tuple[str, str], float]]:
    """Least squares on the logarithm: one number for each origin, one for each host, and what is left in each cell."""
    cells = [(origin, host) for host in table for origin in table[host] if sum(origin in table[one] for one in table) >= least]
    origins, hosts = sorted({origin for origin, _ in cells}), list(table)
    design = np.zeros(shape=(len(cells) + 1, len(origins) + len(hosts)))
    logs = np.zeros(shape=len(cells) + 1)
    for row, (origin, host) in enumerate(cells):
        design[row, origins.index(origin)] = design[row, len(origins) + hosts.index(host)] = 1
        logs[row] = np.log(table[host][origin])
    design[-1, len(origins):] = 1
    found = np.linalg.lstsq(a=design, b=logs, rcond=None)[0]
    by_origin = {origin: float(found[place]) for place, origin in enumerate(origins)}
    by_host = {host: float(found[len(origins) + place]) for place, host in enumerate(hosts)}
    return by_origin, by_host, {(origin, host): float(np.log(table[host][origin]) - by_origin[origin] - by_host[host]) for origin, host in cells}


def squares(*, x: Numbers, y: Numbers) -> tuple[Numbers, float]:
    design = np.column_stack(tup=[np.ones(shape=len(y)), x])
    found = np.linalg.lstsq(a=design, b=y, rcond=None)[0]
    left = y - design @ found
    return found[1:], 1 - float((left**2).sum() / ((y - y.mean()) ** 2).sum())


def together(*, target: dict[str, float], measures: dict[str, dict[str, float]], keep: Callable[[str], bool], seed: int) -> Fitted:
    """All measures at once. Each is set to a spread of 1, so a slope is what one standard step of that measure goes with."""
    names = list(measures)
    origins = [origin for origin in sorted(target) if keep(origin) and all(origin in measures[name] for name in names)]
    x = np.array(object=[[measures[name][origin] for name in names] for origin in origins])
    sizes = x.std(axis=0)
    x = (x - x.mean(axis=0)) / sizes
    y = np.array(object=[target[origin] for origin in origins])
    slopes, explained = squares(x=x, y=y)
    chance = np.random.default_rng(seed=seed)
    held = []
    for _ in range(LOTS):
        drawn = chance.integers(low=0, high=len(y), size=len(y))
        held.append(squares(x=x[drawn], y=y[drawn])[0])
    low, high = np.percentile(a=np.array(object=held), q=[2.5, 97.5], axis=0)
    others = [np.delete(arr=x, obj=place, axis=1) for place in range(len(names))]
    lost = np.array(object=[explained - (squares(x=rest, y=y)[1] if rest.shape[1] else 0.0) for rest in others])
    inflation = np.array(object=[1 / (1 - squares(x=rest, y=x[:, place])[1]) if rest.shape[1] else 1.0 for place, rest in enumerate(others)])
    return Fitted(names=names, slopes=slopes, low=low, high=high, explained=explained, lost=lost, inflation=inflation, sizes=sizes, origins=origins)


def linked(*, one: dict[str, float], other: dict[str, float], keep: Callable[[str], bool] = lambda _: True) -> str:
    both = [origin for origin in sorted(set(one) & set(other)) if keep(origin)]
    if len(both) < 5:
        return f"– ({len(both)})"
    first, second = np.array(object=[one[origin] for origin in both]), np.array(object=[other[origin] for origin in both])
    low, high = ranged(count=len(both), measure=lambda drawn: spearman(one=first[drawn], other=second[drawn]), draws=LOTS, seed=2)
    return f"{spearman(one=first, other=second):.2f} ({low:.2f} to {high:.2f}; {len(both)})"


def percent(*, value: float) -> str:
    return f"{100 * value:.0f}%"


class Study:
    """The file, read once, and the sections of the report."""

    def __init__(self, *, file: File) -> None:
        self.origins = file["origins"]
        self.series = {one["id"]: one for one in file["series"]}
        self.table = table_of(series=self.series, chosen=MAIN)
        self.europe: Table = {host: held for host, held in self.table.items() if host != "USA"}
        self.lines: list[str] = []
        self.kept: dict[str, str] = {}
        self.measures = self.known_of_origins()

    def say(self, *lines: str) -> None:
        self.lines.extend(lines)

    def name(self, *, origin: str) -> str:
        return self.origins[origin].get("name", origin)

    def names(self, *, origins: list[str]) -> str:
        return ", ".join(self.name(origin=origin) for origin in origins) if origins else "none"

    def figures(self, *, name: str) -> dict[str, Figure]:
        return {figure["origin"]: figure for figure in self.series[name]["figures"] if "origin" in figure}

    def known_of_origins(self) -> dict[str, dict[str, float]]:
        held: dict[str, dict[str, float]] = {name: {} for name in ("income", "homicide", "war", "refugees", "stay", "muslims", "school", "movers", "sharia", "leave")}
        for origin, about in self.origins.items():
            if "incomePerPerson2010to2019" in about:
                held["income"][origin] = float(np.log(about["incomePerPerson2010to2019"]))
            if "homicidesPer100000in2010to2019" in about:
                held["homicide"][origin] = float(np.log(about["homicidesPer100000in2010to2019"]))
            if "battleDeathsPer100000Peopleof1990to2020" in about:
                held["war"][origin] = float(np.log1p(about["battleDeathsPer100000Peopleof1990to2020"]))
            if "refugeesPercentInDenmarkNorwaySweden2024" in about:
                held["refugees"][origin] = about["refugeesPercentInDenmarkNorwaySweden2024"]
            if "stayedOver15YearsPercentInFourNordicCountries2024" in about:
                held["stay"][origin] = about["stayedOver15YearsPercentInFourNordicCountries2024"]
            if "muslims2020" in about:
                held["muslims"][origin] = about["muslims2020"]
            if "schoolYears2020" in about:
                held["school"][origin] = about["schoolYears2020"]
            if "lowerSchoolOnlyPercent2024" in about:
                held["movers"][origin] = float(np.mean(list(about["lowerSchoolOnlyPercent2024"].values())))
            if "muslimsWantingSharia" in about:
                held["sharia"][origin] = about["muslimsWantingSharia"]
            if "muslimsForDeathOfThoseWhoLeaveIslam" in about:
                held["leave"][origin] = about["muslimsForDeathOfThoseWhoLeaveIslam"]
        held["region"] = {origin: float(origin in AROUND) for origin in self.origins}
        return held

    def opening(self) -> list[str]:
        said = self.kept
        morocco, somalia, india, pakistan = (f"{min(held[origin] for held in self.europe.values() if origin in held):.1f} to {max(held[origin] for held in self.europe.values() if origin in held):.1f}" for origin in ("MAR", "SOM", "IND", "PAK"))
        return [
            "# Crime by country of origin, in seven host countries", "", OPENING, "", "## In short", "",
            f"- **In Europe the same origins stand high and low almost everywhere.** Rank correlation between two hosts with figures for many origins: {said['official']}. Inside one kind of figure, suspects and people charged, it is as close: {said['kind']}. {said['high names']} are in the highest third of every host that publishes them, {said['low names']} in the lowest third ({said['third rule']}).",
            f"- **The United States ranks them differently.** Correlation with Europe: {said['america']}. Its figures are of men who came as children, against men born there, who are often in prison.",
            f"- **Among these origins, a half to two thirds of the spread goes with the origin.** Six European hosts: {said['Six European hosts']}. In the three that count suspects or charges it is more: {said['Norway, Finland and the Netherlands: suspects and charges']}. The origin stands here for everything that travels with it, who moved and why included.",
            f"- **The size depends on the host.** In Europe Morocco goes from {morocco}, Somalia from {somalia}, Pakistan from {pakistan}, India from {india}. The highest are Italian, where prisoners without residence are counted over residents only.",
            f"- **Age and sex take off a quarter to two thirds of the excess**: {said['Switzerland, age and sex']} in Switzerland, {said['Norway, age and sex']} in Norway, {said['Finland, age and sex']} in Finland for the middle origin. In Norway, with place and work taken off as well, more than half of the excess of Kosovo, Iraq and Somalia stays.",
            f"- **North Africa and the Middle East stand above what income, homicide and war predict**: {said['left region all']} over all offences, {said['left region violence']} for violence. The other origins with a Muslim majority do not: {said['left elsewhere all']} and {said['left elsewhere violence']}. So the share of Muslims at the origin goes with violence ({said['muslims violence']} for a standard step) and, more weakly, with all offences ({said['muslims all']}), and these figures cannot tell religion from region: beside a mark for the region it is {said['region violence']} and {said['region all']}.",
            f"- **Strict religious views at the origin do not go with the level over all offences**: {said['sharia tied']} for sharia, {said['leave tied']} for death for leaving Islam. For violence the link leans that way, {said['sharia violence tied']} and {said['leave violence tied']}, and cannot be told from chance.", "",
            "The figures used, one series for each host:", "", "| Host | Kind of figure | Origins |", "| --- | --- | ---: |", *[f"| {HOSTS[host]} | {WHAT[host]} | {len(held)} |" for host, held in self.table.items()], "",
        ]

    def pairs(self) -> None:
        self.say("## 1. Do two hosts rank the same origins alike?", "", "1 is the same order, 0 is no link. The range holds 95 in 100, from drawing the origins again.", "", "| Hosts | Origins in both | Rank correlation | 95 in 100 between |", "| --- | ---: | ---: | --- |")
        found = [(one, other, *agreement(one=self.table[one], other=self.table[other])) for one, other in combinations(self.table, 2)]
        for one, other, count, middle, low, high in sorted(found, key=lambda row: -row[3]):
            self.say(f"| {HOSTS[one]} and {HOSTS[other]} | {count} | {middle:.2f} | {low:.2f} to {high:.2f} |")
        official = [row for row in found if {row[0], row[1]} <= set(MANY)]
        american = [row for row in found if "USA" in (row[0], row[1])]
        german = [row for row in found if "DEU" in (row[0], row[1]) and "USA" not in (row[0], row[1])]
        alike = [agreement(one=self.table[one], other=self.table[other])[1] for one, other in combinations(("NOR", "FIN", "NLD"), 2)]
        self.kept["kind"] = f"{min(alike):.2f} to {max(alike):.2f}"
        self.kept["official"] = f"{min(row[3] for row in official):.2f} to {max(row[3] for row in official):.2f}, middle {np.median([row[3] for row in official]):.2f}"
        self.say(
            "", f"- Switzerland, Norway, Finland, the Netherlands and Italy: {len(official)} pairs, from {min(row[3] for row in official):.2f} to {max(row[3] for row in official):.2f}, middle {np.median([row[3] for row in official]):.2f}. All {sum(row[4] > 0 for row in official)} ranges stay above 0.",
            f"- Norway, Finland and the Netherlands, which count suspects or charges: {self.kept['kind']}. The order is as alike inside one kind of figure as across kinds.",
            f"- Germany, ten origins picked for their number of suspects, with the other European hosts: {min(row[3] for row in german):.2f} to {max(row[3] for row in german):.2f}. Ten origins say little: {sum(row[4] > 0 for row in german)} of {len(german)} ranges stay above 0.",
            f"- The United States with each European host: from {min(row[3] for row in american):.2f} to {max(row[3] for row in american):.2f}, middle {np.median([row[3] for row in american]):.2f}. {sum(row[4] > 0 for row in american)} of {len(american)} ranges stay above 0.",
        )
        by_europe = effects(table=self.europe, least=2)[0]
        count, middle, low, high = agreement(one=by_europe, other=self.table["USA"])
        self.kept["america"] = f"{middle:.2f} ({low:.2f} to {high:.2f}; {count} origins)"
        self.say(f"- The United States with the six European hosts taken together: {middle:.2f} ({low:.2f} to {high:.2f}), {count} origins.")
        slim = {origin: figure["ratio"] for origin, figure in self.figures(name="nor-2010-m2").items()}
        count, middle, low, high = agreement(one=slim, other=self.table["NOR"])
        self.say(f"- Two Norwegian tables, one of 2010-2013 with age and sex taken off and one of 2020-2023 with nothing taken off: {middle:.2f} ({low:.2f} to {high:.2f}), {count} origins. This is about as close as two tables of one country come.", "- Two Norwegian tables of 2020-2023, one of charges and one of persons charged, "
            f"30 origins: {agreement(one={origin: figure['ratio'] for origin, figure in self.figures(name='nor-2021-first').items()}, other=self.table['NOR'])[1]:.2f}. One person can have many charges, and the order is the same.", "")

    def spread(self) -> None:
        self.say(
            "## 2. How much belongs to the origin, how much to the host?", "",
            "The logarithm of each ratio is a middle, plus a part of the origin, plus a part of the host, plus what is left. The host's part mixes the country itself with the kind of figure it publishes and whom it compares with, so it is not a finding about the country.", "",
            "| Figures | Origins | Figures used | The origin | The host | Neither | Agreement expected between two hosts |", "| --- | ---: | ---: | --- | --- | --- | --- |",
        )
        even, violent = table_of(series=self.series, chosen=EVEN), table_of(series=self.series, chosen=VIOLENT)
        counted: dict[str, dict[str, float]] = {host: {origin: figure["people"] for origin, figure in self.figures(name=MAIN[host]).items() if "people" in figure} for host in ("CHE", "FIN", "NLD", "ITA")}
        counted["NOR"] = {origin: figure["people"] for origin, figure in self.figures(name="nor-share").items()}
        five = {host: self.table[host] for host in MANY}
        alike = {host: self.table[host] for host in ("NOR", "FIN", "NLD")}
        for label, table, known in [
            ("All seven hosts", self.table, None), ("Six European hosts", self.europe, None), ("Five of them, without Germany", five, None), ("Four, without Germany and Italy", {host: held for host, held in five.items() if host != "ITA"}, None), ("Norway, Finland and the Netherlands: suspects and charges", alike, None), ("Four hosts with age and sex taken off", even, None),
            ("Violence: Norway, Finland, Germany", violent, None), ("The five hosts, chance in the counts set apart", five, counted),
        ]:
            parts, ranges, origins, cells = two_way(table=table, known=known, seed=3)
            said = [f"{percent(value=middle)} ({percent(value=low)} to {percent(value=high)})" for middle, (low, high) in zip(shares(parts=parts), ranges)]
            self.say(f"| {label} | {origins} | {cells} | {' | '.join(said)} |")
            self.kept[label] = f"{said[0]} to the origin, {said[1]} to the host, {said[2]} to neither"
            if known is not None:
                whole = sum(parts)
                left = f"Chance in small counts is {percent(value=parts.noise / whole)} of the spread in the five hosts. The other {percent(value=parts.rest / whole)} that belongs to neither is a real difference of the same origin between hosts, or a difference in what the hosts count."
        self.say("", "The ranges come from drawing the origins again, not the hosts, of which there are few. The shares also depend on which origins are in: a set with rich and poor origins spreads more.", "", left, "", f"What is left has a usual size of a factor of {np.exp(np.sqrt(two_way(table=self.europe, known=None, seed=3)[0].rest)):.2f} in the European hosts: knowing the origin and the host, the ratio is still off by about that much, up or down.", "")

    def rows(self) -> None:
        by_origin, _, left = effects(table=self.table, least=2)
        europe = effects(table=self.europe, least=2)[0]
        rank = {host: {origin: (sorted(held.values()).index(ratio) + 0.5) / len(held) for origin, ratio in held.items()} for host, held in self.table.items()}
        self.say("## 3. The same origin in each host", "", "The ratio of each origin. 1 is the rate of the people it is compared with. – is not published.", "")
        self.say(f"| Origin | {' | '.join(HOSTS[host] for host in self.table)} | Usual change between hosts |", f"| --- | {' | '.join('---:' for _ in self.table)} | ---: |")
        moved = {origin: float(np.exp(np.sqrt(np.mean([left[(origin, host)] ** 2 for host in self.table if (origin, host) in left])))) for origin in by_origin}
        for origin in NAMED:
            shown = [f"{self.table[host][origin]:.2f}" if origin in self.table[host] else "–" for host in self.table]
            self.say(f"| {self.name(origin=origin)} | {' | '.join(shown)} | {f'×{moved[origin]:.2f}' if origin in moved else '–'} |")
        self.say("", "The last column takes off the level of each host first. ×1.20 means that the origin sits within about a fifth of its usual place. The table compares places in the order better than levels: a prison figure and a figure of suspects are not the same thing.", "")
        french = {figure.get("group", figure.get("origin", "")): figure for figure in self.series["fra-prison"]["figures"]}
        self.say(
            f"France publishes the largest groups only. People in prison for each 1,000 residents, 2026: French citizens {self.series['fra-prison']['referenceRate']:.1f}, Algerians {french['DZA']['rate']:.1f} (ratio {french['DZA']['ratio']:.1f}), Moroccans and Tunisians together {french['Morocco and Tunisia together']['rate']:.1f} ({french['Morocco and Tunisia together']['ratio']:.1f}), Portuguese {french['PRT']['rate']:.1f} ({french['PRT']['ratio']:.1f}). Prisoners without residence are counted, so these are too high. The order is that of the other European hosts.", "",
            f"Sweden publishes regions of birth. Suspects of 2018 with age and sex taken off: {', '.join(f'{figure['region']} {figure['ratio']:.1f}' for figure in sorted(self.series['swe-even-2018']['figures'], key=lambda one: -one['ratio']))}.", "",
        )
        self.born()
        hosts = {host: self.table[host] for host in MANY}
        seen = [origin for origin in by_origin if sum(origin in held for held in hosts.values()) >= 4]

        def always(*, test: Callable[[float], bool]) -> list[str]:
            return sorted([origin for origin in seen if all(test(rank[host][origin]) for host in hosts if origin in hosts[host])], key=lambda origin: -europe[origin])

        high, low = always(test=lambda place: place >= 2 / 3), always(test=lambda place: place <= 1 / 3)
        chance = sum((1 / 3) ** sum(origin in held for held in hosts.values()) for origin in seen)
        self.kept["high names"], self.kept["low names"] = self.names(origins=high), self.names(origins=low)
        self.kept["third rule"] = f"{len(seen)} origins in at least four of the five hosts with many origins; if the hosts had nothing in common, {chance:.1f} origins would be in each list"
        self.say(
            f"Of the {len(seen)} origins with figures in at least four of the five European hosts with many origins (Germany, with ten, is left out):", "",
            f"- In the highest third of every host that publishes them: {self.names(origins=high)}. Of these, in the United States: {', '.join(f'{self.name(origin=origin)} {self.table['USA'][origin]:.2f}' for origin in high if origin in self.table['USA'])}.",
            f"- In the higher half of every host: {self.names(origins=always(test=lambda place: place >= 0.5))}.",
            f"- In the lowest third of every host: {self.names(origins=low)}.",
            f"- In the lower half of every host: {self.names(origins=always(test=lambda place: place <= 0.5))}.",
            f"- If the hosts had nothing in common, each list of thirds would hold {chance:.1f} origins.",
            f"- Most change between hosts, the United States included: {', '.join(f'{self.name(origin=origin)} (×{moved[origin]:.2f})' for origin in sorted(seen, key=lambda one: -moved[one])[:8])}.",
            f"- Least change: {', '.join(f'{self.name(origin=origin)} (×{moved[origin]:.2f})' for origin in sorted(seen, key=lambda one: moved[one])[:8])}.", "",
        )
        both = [origin for origin in self.table["USA"] if origin in europe]
        ours = {origin: float(place) for origin, place in zip(both, rankdata(a=[europe[origin] for origin in both]))}
        theirs = {origin: float(place) for origin, place in zip(both, rankdata(a=[self.table["USA"][origin] for origin in both]))}
        lower, higher = sorted(both, key=lambda origin: theirs[origin] - ours[origin])[:8], sorted(both, key=lambda origin: ours[origin] - theirs[origin])[:8]
        self.say(
            f"Europe against the United States, {len(both)} origins, by place from the lowest (1) to the highest ({len(both)}):", "",
            f"- Much lower in the United States: {', '.join(f'{self.name(origin=origin)} ({ours[origin]:.0f} in Europe, {theirs[origin]:.0f} in the United States)' for origin in lower)}.",
            f"- Much higher in the United States: {', '.join(f'{self.name(origin=origin)} ({ours[origin]:.0f}, {theirs[origin]:.0f})' for origin in higher)}.",
            f"- {sum(ratio < 1 for ratio in self.table['USA'].values())} of the {len(self.table['USA'])} origins are in prison less often than men born in the United States. {sum(figure['ratio'] < 1 for figure in self.figures(name='usa-whites').values())} are below white men born there. The people of the United States are imprisoned far more often than those of Europe, which lowers every ratio.",
            "- Morocco, Algeria and Tunisia are not in the American table: fewer than 500 of their men were surveyed. So Moroccans in France against Moroccans in the United States cannot be tested here.", "",
        )

    def born(self) -> None:
        """People who moved beside those born there to people who moved."""
        first, second = self.figures(name="nld-even-first"), self.figures(name="nld-even-second")
        young, after = self.figures(name="nor-2021-young-first"), self.figures(name="nor-2021-young-second")
        both = [origin for origin in first if origin in second]
        count, middle, low, high = agreement(one={origin: first[origin]["ratio"] for origin in both}, other={origin: second[origin]["ratio"] for origin in both})
        self.say("People who moved, and people born there to parents who moved:", "", "| Origin | Netherlands, men, age taken off: born abroad | born there | Norway, men of 15 to 24: born abroad | born there |", "| --- | ---: | ---: | ---: | ---: |")
        for origin in ("MAR", "SOM", "IRQ", "IRN", "AFG", "TUR", "PAK", "LBN", "SUR", "VNM", "IND", "CHN", "POL", "DEU"):
            shown = [f"{held[origin]['ratio']:.2f}" if origin in held else "–" for held in (first, second, young, after)]
            self.say(f"| {self.name(origin=origin)} | {' | '.join(shown)} |")
        self.say("", f"In the Netherlands the order carries over from one generation to the next: {middle:.2f} ({low:.2f} to {high:.2f}), {count} origins. {sum(second[origin]['ratio'] > first[origin]['ratio'] for origin in both)} of the {count} are higher in the generation born there, which there needs only one parent born abroad.", "")

    def steps(self) -> None:
        self.say("## 4. What age, sex, income and place take off", "", "Part of the excess taken off: 100% would bring the ratio to 1. Origins whose ratio starts at 1.5 or more.", "", "| Host | What is taken off | Origins | Middle ratio before | Middle ratio after | Part of the excess taken off, middle origin |", "| --- | --- | ---: | ---: | ---: | ---: |")
        for host, label, before, after in [
            ("Switzerland", "age and sex", "che-raw", "che-even"), ("Finland", "age and sex", "fin-raw", "fin-even"), ("Netherlands, men born abroad", "age", "nld-raw-first", "nld-even-first"), ("Netherlands, men born there", "age", "nld-raw-second", "nld-even-second"),
            ("Norway", "age and sex", "nor-2010-m1", "nor-2010-m2"), ("Norway", "age, sex, place", "nor-2010-m1", "nor-2010-m3"), ("Norway", "age, sex, place, being in work", "nor-2010-m1", "nor-2010-m4"),
        ]:
            first, then = self.figures(name=before), self.figures(name=after)
            high = [origin for origin in first if first[origin]["ratio"] >= 1.5 and origin in then]
            gone = [1 - (then[origin]["ratio"] - 1) / (first[origin]["ratio"] - 1) for origin in high]
            self.kept[f"{host}, {label}"] = percent(value=float(np.median(gone)))
            self.say(f"| {host} | {label} | {len(high)} | {np.median([first[origin]['ratio'] for origin in high]):.2f} | {np.median([then[origin]['ratio'] for origin in high]):.2f} | {percent(value=float(np.median(gone)))} |")
        self.say("", "Norway, 2010-2013, step by step:", "", "| Origin | Nothing taken off | Age and sex | and place | and being in work |", "| --- | ---: | ---: | ---: | ---: |")
        held = [self.figures(name=f"nor-2010-m{step}") for step in (1, 2, 3, 4)]
        for origin in sorted(held[0], key=lambda one: -held[0][one]["ratio"]):
            self.say(f"| {self.name(origin=origin)} | {' | '.join(f'{step[origin]['ratio']:.2f}' for step in held)} |")
        swedish = {(figure["group"], figure["adjustment"]): figure["ratio"] for figure in self.series["swe-steps"]["figures"]}
        self.say(
            "", f"- Sweden, 2015-2018: born abroad {swedish[('born abroad', 'none')]} falls to {swedish[('born abroad', 'age, sex, income, schooling and kind of municipality')]} once age, sex, income, schooling and kind of municipality are taken off. Born in Sweden to two parents born abroad: {swedish[('born in Sweden to two parents born abroad', 'none')]} falls to {swedish[('born in Sweden to two parents born abroad', 'age, sex, income, schooling and kind of municipality')]}. Sweden publishes regions of birth, not countries.",
            "- Denmark, 2025, men: with age taken off, immigrants from the Middle East, North Africa, Pakistan and Turkey have 214 and those born in Denmark to parents from there 326 for the Penal Code (all men are 100). With age and social position taken off, over all laws, they have 177 and 285. The two lines count different offences, so the gap between them is not only social position.", "",
        )
        self.say("The Netherlands, men of 18 to 22, both generations, 2023:", "", "| Compared with men of a Dutch background | Morocco | Suriname | Turkey |", "| --- | ---: | ---: | ---: |")
        told = {(figure["origin"], figure["adjustment"]): figure["ratio"] for figure in self.series["nld-school-all"]["figures"]}
        for adjustment in dict.fromkeys(figure["adjustment"] for figure in self.series["nld-school-all"]["figures"]):
            self.say(f"| {adjustment} | {' | '.join(f'{told[(origin, adjustment)]:.2f}' if (origin, adjustment) in told else '–' for origin in ('MAR', 'SUR', 'TUR'))} |")
        self.say("")

    def level(self, *, kind: str) -> dict[str, float]:
        chosen: dict[str, dict[str, str]] = {
            "even": EVEN, "violence": VIOLENT, "without prisons": {host: MAIN[host] for host in ("CHE", "NOR", "FIN", "NLD")}, "theft": {"NOR": "nor-2020-charges-theft-first", "FIN": "fin-theft"}, "drugs": {"NOR": "nor-2020-charges-drugs-first", "FIN": "fin-drugs"},
        }
        return effects(table=self.table if kind == "all" else self.europe if kind == "europe" else table_of(series=self.series, chosen=chosen[kind]), least=2)[0]

    def fit(self, *, kind: str, names: list[str], keep: Callable[[str], bool] = lambda _: True) -> Fitted:
        return together(target=self.level(kind=kind), measures={name: self.measures[name] for name in names}, keep=keep, seed=5)

    def show(self, *, fitted: Fitted, label: str) -> None:
        for place, name in enumerate(fitted.names):
            self.say(f"| {label if place == 0 else ''} | {CALLED[name]} | ×{np.exp(fitted.slopes[place]):.2f} | {np.exp(fitted.low[place]):.2f} to {np.exp(fitted.high[place]):.2f} | {percent(value=float(fitted.lost[place]))} | {fitted.inflation[place]:.1f} |")

    def last(self, *, fitted: Fitted, back: int = 1) -> str:
        return f"×{np.exp(fitted.slopes[-back]):.2f} ({np.exp(fitted.low[-back]):.2f} to {np.exp(fitted.high[-back]):.2f})"

    def common(self) -> None:
        self.say(
            "## 5. What the origins that stand high have in common", "", "Each origin has one level over all hosts, with the level of each host taken off. First each measure alone, as a rank correlation (95 in 100 between; origins).", "",
            "| Measure at the origin | All offences, seven hosts | Violence, three hosts |", "| --- | --- | --- |",
        )
        every, violent = self.level(kind="all"), self.level(kind="violence")
        for name in ("income", "school", "movers", "homicide", "war", "refugees", "stay", "muslims"):
            self.say(f"| {CALLED[name]} | {linked(one=every, other=self.measures[name])} | {linked(one=violent, other=self.measures[name])} |")
        base = ["income", "homicide", "war", "muslims"]
        head = ["| Figures | Measure | A standard step multiplies the ratio by | 95 in 100 between | Explained by it alone among the others | How much it overlaps the others |", "| --- | --- | ---: | --- | ---: | ---: |"]
        self.say(
            "", "Then together. A standard step is one standard deviation between origins. The last column is 1 when a measure has nothing in common with the others and grows with the overlap.", "", *head,
        )
        for kind, label in [("all", "All offences, seven hosts"), ("europe", "All offences, Europe"), ("without prisons", "All offences, Switzerland, Norway, Finland and the Netherlands"), ("violence", "Violence, three hosts"), ("theft", "Theft, Norway and Finland"), ("drugs", "Drugs, Norway and Finland")]:
            fitted = self.fit(kind=kind, names=base)
            self.show(fitted=fitted, label=f"{label}: {len(fitted.origins)} origins, {percent(value=fitted.explained)} explained")
            self.kept[f"muslims {kind}"] = self.last(fitted=fitted)
            whole = float(np.exp(fitted.slopes[-1] * 100 / fitted.sizes[-1]))
            self.kept[f"whole {kind}"] = f"×{whole:.1f}"
        self.say("", "With who came, how long they have stayed, and the region (North Africa and the Middle East, with Turkey and Iran):", "", *head)
        for kind, label in [("all", "All offences"), ("violence", "Violence")]:
            for names in (["income", "homicide", "war", "refugees", "stay", "muslims"], [*base, "region"], ["homicide", "war", "movers", "muslims"], ["homicide", "war", "movers", "muslims", "region"]):
                fitted = self.fit(kind=kind, names=names)
                self.show(fitted=fitted, label=f"{label}: {len(fitted.origins)} origins, {percent(value=fitted.explained)} explained")
                if "region" in names and "income" in names:
                    self.kept[f"region {kind}"] = self.last(fitted=fitted, back=2)
        self.regions(base=base)
        self.say("", "The share of Muslims beside income, homicide and war, in other cuts:", "", "| Cut | Origins | A standard step multiplies the ratio by | 95 in 100 between |", "| --- | ---: | ---: | --- |")

        def away(origin: str) -> bool:
            return origin not in AROUND

        def poorer(origin: str) -> bool:
            return self.origins[origin].get("incomePerPerson2010to2019", 1e9) < 25000

        cuts: list[tuple[str, Callable[[str], bool]]] = [("Without North Africa and the Middle East", away), ("Origins under 25,000 dollars a person", poorer)]
        for label, keep in cuts:
            for kind, what in (("all", "all offences"), ("violence", "violence")):
                fitted = self.fit(kind=kind, names=base, keep=keep)
                self.kept[f"{label} {kind}"] = self.last(fitted=fitted)
                self.say(f"| {label}, {what} | {len(fitted.origins)} | ×{np.exp(fitted.slopes[-1]):.2f} | {np.exp(fitted.low[-1]):.2f} to {np.exp(fitted.high[-1]):.2f} |")
        for host in self.table:
            if host != "DEU":
                fitted = together(target={origin: float(np.log(ratio)) for origin, ratio in self.table[host].items()}, measures={name: self.measures[name] for name in base}, keep=lambda _: True, seed=5)
                self.kept[f"muslims {host}"] = self.last(fitted=fitted)
                self.say(f"| {HOSTS[host]} alone | {len(fitted.origins)} | ×{np.exp(fitted.slopes[-1]):.2f} | {np.exp(fitted.low[-1]):.2f} to {np.exp(fitted.high[-1]):.2f} |")
        fitted = self.fit(kind="all", names=["income", "homicide", "war", "refugees", "stay", "muslims"])
        x = np.array(object=[[self.measures[name][origin] for name in fitted.names] for origin in fitted.origins])
        self.say("", f"How the measures go together, {len(fitted.origins)} origins (1 is the same thing, 0 nothing in common):", "", f"| | {' | '.join(CALLED[name] for name in fitted.names)} |", f"| --- | {' | '.join('---:' for _ in fitted.names)} |")
        for name, line in zip(fitted.names, np.corrcoef(x=x, rowvar=False)):
            self.say(f"| {CALLED[name]} | {' | '.join(f'{one:.2f}' for one in line)} |")
        muslim = [origin for origin in sorted(every, key=lambda one: -every[one]) if self.measures["muslims"].get(origin, 0) >= 50]
        low = [origin for origin in sorted(every, key=lambda one: -every[one]) if self.measures["muslims"].get(origin, 100) < 15 and np.exp(every[origin]) >= 2]
        self.say(
            "", f"Origins where at least half of the people are Muslims, by level over the hosts: {', '.join(f'{self.name(origin=origin)} {np.exp(every[origin]):.1f}' for origin in muslim)}.", "",
            f"Origins at 2 or more where fewer than 15 in 100 are: {', '.join(f'{self.name(origin=origin)} {np.exp(every[origin]):.1f}' for origin in low)}.", "",
            "What this shows:", "",
            "- Poor, little schooled and war-torn origins stand higher, and these things come together. The closest single measure is not about the country of origin but about who moved: the share of those who moved with lower school only.",
            f"- Violence: a standard step in the share of Muslims goes with {self.kept['muslims violence']} beside income, homicide and war. This holds without Germany and without the homicide rate.",
            f"- All offences: {self.kept['muslims all']} over seven hosts, {self.kept['muslims europe']} in Europe. The range is at the edge of 1, and in the United States it is {self.kept['muslims USA']}. For theft {self.kept['muslims theft']}, for drugs {self.kept['muslims drugs']}.",
            f"- These steps cannot be read as the effect of a religion. In the file nearly every origin of North Africa and the Middle East has a Muslim majority, so a mark for the region is a part of the same measure and not an independent control. What can be said is where the excess sits: the region stands at {self.kept['left region all']} of what income, homicide and war predict, {self.kept['left region violence']} for violence; the other origins with a Muslim majority stand at {self.kept['left elsewhere all']} and {self.kept['left elsewhere violence']}; the rest at {self.kept['left rest all']} and {self.kept['left rest violence']}. With the homicide rate left out, which lets Somalia and Sudan in, the region stands at {self.kept['left region all wide']} and {self.kept['left region violence wide']}, the other origins with a Muslim majority at {self.kept['left elsewhere all wide']} and {self.kept['left elsewhere violence wide']}.",
            f"- Beside the mark, the share of Muslims keeps {self.kept['region violence']} for violence and {self.kept['region all']} for all offences. A separate part for violence is neither shown nor ruled out.",
            "- What it cannot show: a cause. These are averages of origins, not of persons. No source gives the religion of those convicted. Income, war, refuge, schooling, region and the share of Muslims overlap, and with 50 to 90 origins they can be told apart only in part.", "",
        )

    def regions(self, *, base: list[str]) -> None:
        """Where the excess sits once income, homicide and war are taken into account, and what other marks of a region do."""
        muslims = self.measures["muslims"]
        groups: dict[str, tuple[str, Callable[[str], bool]]] = {
            "region": ("North Africa and the Middle East", lambda origin: origin in AROUND), "elsewhere": ("Other origins with a Muslim majority", lambda origin: origin not in AROUND and muslims[origin] >= 50), "rest": ("All others", lambda origin: origin not in AROUND and muslims[origin] < 50),
        }
        self.say("", "What is left once income, homicide and war are taken into account, by group. 1 is what these three predict.", "", "| Group | Origins, all offences | Left, all offences | Origins, violence | Left, violence |", "| --- | ---: | ---: | ---: | ---: |")
        shown: dict[str, list[str]] = {name: [] for name in groups}
        # The homicide rate is unknown for seven of these origins, Somalia and Sudan among them: without it they come in.
        for kind, held, key in [(kind, held, key) for held, key in ((base[:3], ""), ([name for name in base[:3] if name != "homicide"], " wide")) for kind in ("all", "violence")]:
            level = self.level(kind=kind)
            origins = [origin for origin in sorted(level) if all(origin in self.measures[name] for name in [*held, "muslims"])]
            x, y = np.array(object=[[self.measures[name][origin] for name in held] for origin in origins]), np.array(object=[level[origin] for origin in origins])

            def left(drawn: NDArray[np.int64], inside: Numbers, x: Numbers = x, y: Numbers = y) -> float:
                """The mean of what is left inside a group, for a set of origins drawn."""
                slopes, _ = squares(x=x[drawn], y=y[drawn])
                rest = y[drawn] - y[drawn].mean() - (x[drawn] - x[drawn].mean(axis=0)) @ slopes
                return float((rest * inside[drawn]).sum() / inside[drawn].sum()) if inside[drawn].any() else float("nan")

            for name, (_, test) in groups.items():
                inside = np.array(object=[float(test(origin)) for origin in origins])
                low, high = ranged(count=len(origins), measure=lambda drawn, inside=inside, left=left: left(drawn, inside), draws=LOTS, seed=6)
                self.kept[f"left {name} {kind}{key}"] = f"×{np.exp(left(np.arange(len(origins)), inside)):.2f} ({np.exp(low):.2f} to {np.exp(high):.2f})"
                shown[name] += [str(int(inside.sum())), self.kept[f"left {name} {kind}{key}"]]
        for name, (label, _) in groups.items():
            self.say(f"| {label} | {' | '.join(shown[name][:4])} |")
        self.say(*[f"| {label}, the homicide rate left out | {' | '.join(shown[name][4:])} |" for name, (label, _) in groups.items()])
        self.say("", "The share of Muslims for a standard step, beside income, homicide and war and a mark for a region, by where the region is drawn:", "", "| Mark | All offences | Violence |", "| --- | --- | --- |")
        marks = {"none": set[str](), "North Africa and the Middle East, with Turkey and Iran": AROUND, "without Turkey, Iran and Sudan": AROUND - {"TUR", "IRN", "SDN"}, "with Pakistan and Afghanistan": AROUND | {"PAK", "AFG"}, "Morocco, Algeria and Tunisia": {"MAR", "DZA", "TUN"}}
        for label, inside_mark in marks.items():
            found = []
            for kind in ("all", "violence"):
                measures = {name: self.measures[name] for name in base} | ({"mark": {origin: float(origin in inside_mark) for origin in self.origins}} if inside_mark else {})
                found.append(self.last(fitted=together(target=self.level(kind=kind), measures=measures, keep=lambda _: True, seed=5), back=2 if inside_mark else 1))
            self.say(f"| {label} | {' | '.join(found)} |")
        found = [self.fit(kind=kind, names=["income", "war", "muslims"]) for kind in ("all", "violence")]
        self.say(f"| none, and the homicide rate left out, which lets Somalia, Sudan and Congo in ({len(found[0].origins)} and {len(found[1].origins)} origins) | {' | '.join(self.last(fitted=fitted) for fitted in found)} |")

    def attitudes(self) -> None:
        def most(origin: str) -> bool:
            return self.measures["muslims"].get(origin, 0) >= 50

        self.say(
            "## 6. A literal reading of scripture and little schooling", "",
            "The idea tested: a literal reading of scripture together with little schooling leads to violence. The share of Muslims cannot test it. Pew asked Muslims in 38 countries in 2008-2012 whether sharia should be the law of the land and whether those who leave Islam should be put to death. Both questions were put to every Muslim surveyed, so both shares are of all Muslims asked. Only origins where at least half of the people are Muslims are used. These are the views of those who live in the country of origin, not of those who left.", "",
            "Rank correlation with the level of each origin (95 in 100 between; origins):", "", "| Offences and hosts | For sharia as law | For death for leaving Islam | Years of school at the origin | Movers with lower school only |", "| --- | --- | --- | --- | --- |",
        )
        for kind, label in [("all", "All offences, seven hosts"), ("europe", "All offences, Europe"), ("even", "All offences, four hosts, age and sex taken off"), ("violence", "Violence, three hosts"), ("theft", "Theft, Norway and Finland"), ("drugs", "Drugs, Norway and Finland")]:
            level = self.level(kind=kind)
            self.say(f"| {label} | {' | '.join(linked(one=level, other=self.measures[name], keep=most) for name in ('sharia', 'leave', 'school', 'movers'))} |")
        for host in ("NOR", "CHE", "FIN", "NLD", "ITA", "USA"):
            level = {origin: float(np.log(ratio)) for origin, ratio in self.table[host].items()}
            self.say(f"| {HOSTS[host]} alone | {' | '.join(linked(one=level, other=self.measures[name], keep=most) for name in ('sharia', 'leave', 'school', 'movers'))} |")
        self.say("", "Together, with their product for the idea that the two work only in company:", "", "| Offences | Origins | Attitude: a standard step | Movers with lower school only: a standard step | Both at once, beyond each | Explained: attitude alone, schooling alone, both, with the product |", "| --- | ---: | --- | --- | --- | --- |")
        for attitude in ("leave", "sharia"):
            for kind, label in [("all", "All offences"), ("violence", "Violence")]:
                level = self.level(kind=kind)
                kept = [origin for origin in level if most(origin) and origin in self.measures[attitude] and origin in self.measures["movers"]]

                def within(origin: str, among: tuple[str, ...] = tuple(kept)) -> bool:
                    return origin in among

                middles = {name: (float(np.mean([self.measures[name][origin] for origin in kept])), float(np.std([self.measures[name][origin] for origin in kept]))) for name in (attitude, "movers")}
                product = {origin: float(np.prod([(self.measures[name][origin] - middle) / size for name, (middle, size) in middles.items()])) for origin in kept}
                held = {attitude: self.measures[attitude], "movers": self.measures["movers"], "product": product}
                alone = [together(target=level, measures={name: held[name]}, keep=within, seed=5).explained for name in (attitude, "movers")]
                pair = together(target=level, measures={name: held[name] for name in (attitude, "movers")}, keep=within, seed=5)
                whole = together(target=level, measures=held, keep=within, seed=5)
                said = [f"×{np.exp(one.slopes[place]):.2f} ({np.exp(one.low[place]):.2f} to {np.exp(one.high[place]):.2f})" for one, place in ((pair, 0), (pair, 1), (whole, 2))]
                self.say(f"| {label}, {'death for leaving Islam' if attitude == 'leave' else 'sharia as law'} | {len(kept)} | {' | '.join(said)} | {', '.join(percent(value=one) for one in (*alone, pair.explained, whole.explained))} |")
                self.kept[f"{attitude} {kind}"] = f"{percent(value=alone[0])} of the spread, schooling {percent(value=alone[1])}, {len(kept)} origins"
        every, violent = self.level(kind="all"), self.level(kind="violence")
        self.say("", "Origin by origin, from the highest level:", "", "| Origin | Level, all offences | Level, violence | For sharia as law | For death for leaving Islam | Years of school | Movers with lower school only |", "| --- | ---: | ---: | ---: | ---: | ---: | ---: |")
        for origin in sorted([one for one in every if most(one)], key=lambda one: -every[one]):
            shown = [f"{self.measures[name][origin]:.0f}%" if origin in self.measures[name] else "–" for name in ("sharia", "leave")]
            school = f"{self.measures['school'][origin]:.1f}" if origin in self.measures["school"] else "–"
            movers = f"{self.measures['movers'][origin]:.0f}%" if origin in self.measures["movers"] else "–"
            self.say(f"| {self.name(origin=origin)} | {np.exp(every[origin]):.2f} | {f'{np.exp(violent[origin]):.2f}' if origin in violent else '–'} | {' | '.join(shown)} | {school} | {movers} |")

        def at(origin: str) -> str:
            return f"{self.name(origin=origin)} {np.exp(every[origin]):.1f}"

        def tied(kind: str, measure: str) -> str:
            return linked(one=self.level(kind=kind), other=self.measures[measure], keep=most)

        self.kept["sharia tied"], self.kept["leave tied"] = tied("all", "sharia"), tied("all", "leave")
        self.kept["sharia violence tied"], self.kept["leave violence tied"] = tied("violence", "sharia"), tied("violence", "leave")
        self.say(
            "", "What this shows:", "",
            f"- All offences: the views explain almost nothing. For death for leaving Islam {self.kept['leave all']}; for sharia as law {self.kept['sharia all']}. Little schooling goes with a higher level, with a range that touches 0. The two together do no better than schooling alone, and their product adds nothing that can be told from chance.",
            f"- Violence: the link with the views is in the direction of the idea, {self.kept['sharia violence tied']} for sharia and {self.kept['leave violence tied']} for death for leaving Islam, and both ranges cross 0. Theft and drugs give {tied('theft', 'sharia')} and {tied('drugs', 'sharia')} for sharia. Violence cannot be told from theft or drugs.",
            f"- One host by one, sharia: {', '.join(f'{HOSTS[host]} {linked(one={origin: float(np.log(ratio)) for origin, ratio in self.table[host].items()}, other=self.measures['sharia'], keep=most)}' for host in ('NOR', 'CHE', 'FIN', 'NLD', 'ITA', 'USA'))}. Among so many tests one range in twenty is expected to miss 0 by chance.",
            f"- Origins that do not fit. Strict views and a low level: {at('PAK')}, {at('BGD')}, {at('IDN')}. Mild views and a level near 2: {at('BIH')}, {at('XKX')}, {at('ALB')}, {at('TUR')}. Views in the lower half and the highest level: {at('TUN')}. Egypt, with the strictest answers on leaving Islam, stands between the two at {np.exp(every['EGY']):.1f}. Malaysia is in the American table only, at {self.table['USA']['MYS']:.2f}, and Kazakhstan in one table only (Finland, {self.table['FIN']['KAZ']:.2f}).",
            f"- Origins that fit: {at('IRQ')} and {at('AFG')}, with strict views and a high level.",
            "- What so few origins can show: with 15 origins a rank correlation has to pass about 0.5 to be told from chance, with 12 about 0.6, with 9 about 0.7. Smaller links would be missed. Somalia, Algeria, Syria and Iran were not surveyed, and Morocco was not asked about leaving Islam. The idea is not confirmed here, and a weak form of it is not ruled out.", "",
        )

    def people(self) -> None:
        self.say("## 7. In people", "", "Out of 1,000 of the group in one year. Norway 2010-2013 counts four years.", "")
        columns = [("che-men", "Switzerland, men, convicted"), ("nld-raw-first", "Netherlands, men born abroad, suspected"), ("nld-raw-second", "Netherlands, men born there, suspected"), ("nor-2015-young-all-first", "Norway, men of 15 to 35, charged"), ("nor-2010-m1", "Norway, charged in four years"), ("fin-raw", "Finland, suspected"), ("ita-prison", "Italy, men, in prison on the day")]
        held = [self.figures(name=name) for name, _ in columns]
        self.say(f"| Origin | {' | '.join(label for _, label in columns)} |", f"| --- | {' | '.join('---:' for _ in columns)} |")
        self.say(f"| **The people compared with** | {' | '.join(f'**{self.series[name]['referenceRate']:.1f}**' for name, _ in columns)} |")
        for origin in [one for one in [*NAMED, "DZA", "TUN", "ALB", "SUR", "DEU"] if any(one in figures for figures in held)]:
            self.say(f"| {self.name(origin=origin)} | {' | '.join(f'{figures[origin]['rate']:.1f}' if origin in figures else '–' for figures in held)} |")
        cohort = {(figure["group"], figure["year"]): figure["percent"] for figure in self.series["dnk-cohort"]["figures"]}
        young = self.figures(name="nor-2015-young-all-first")
        most = max(young, key=lambda origin: young[origin]["rate"])
        self.say(
            "", f"- A high ratio still leaves most people out of the figure. The highest rate of a year among men of 15 to 35 in Norway is {self.name(origin=most)}: {young[most]['rate']:.0f} of 1,000 charged, {1000 - young[most]['rate']:.0f} not.",
            f"- Over a life the part is larger. Denmark, men born in 1987, sentenced at least once under the Penal Code by age 37: {cohort[('people of Danish origin', 1987)]:.0f} in 100 of Danish origin, {cohort[('immigrants from the Middle East, North Africa, Pakistan and Turkey', 1987)]:.0f} in 100 immigrants from the Middle East, North Africa, Pakistan and Turkey, {cohort[('born in Denmark to parents from there', 1987)]:.1f} in 100 born in Denmark to parents from there. Men born in 1997, by age 27: {cohort[('people of Danish origin', 1997)]:.0f}, {cohort[('immigrants from the Middle East, North Africa, Pakistan and Turkey', 1997)]:.0f} and {cohort[('born in Denmark to parents from there', 1997)]:.0f}.",
        )
        self.say("", "Part of all offences or offenders, beside the part of the residents:", "", "| Host | Group | Part of the figure | Part of the residents |", "| --- | --- | ---: | ---: |")
        self.say("| Norway, charges 2020-2023, people without residence counted | all immigrants | 20.1% | 12.9% |", "| Norway, same | born in Norway to two immigrants | 4.9% | – |")
        for name, label in [("nor-share", "Norway, same"), ("nld-share-both", "Netherlands, men suspected 2018-2020, both generations"), ("che-share", "Switzerland, residents convicted 2020-2021"), ("fin-share", "Finland, residents suspected 2019-2023"), ("swe-share", "Sweden, residents suspected 2018")]:
            whole = [figure for figure in self.series[name]["figures"] if "group" in figure]
            for figure in [*whole, *sorted([one for one in self.series[name]["figures"] if "origin" in one], key=lambda one: -one["percent"])[:5]]:
                self.say(f"| {label} | {figure['group'] if 'group' in figure else self.name(origin=figure['origin'])} | {figure['percent']:.1f}% | {figure['percentOfResidents']:.1f}% |")
        self.say("")

    def time(self) -> None:
        self.say("## 8. Over time", "", "The Netherlands, men of 18 to 24, ratio to men of a Dutch background (rate for 1,000 men in brackets):", "", "| Origin and generation | 2005 | 2010 | 2015 | 2022 |", "| --- | ---: | ---: | ---: | ---: |")
        for name, label in (("nld-time-first", "born abroad"), ("nld-time-second", "born there")):
            held = {(figure["origin"], figure["year"]): figure for figure in self.series[name]["figures"]}
            for origin in ("MAR", "TUR", "SUR", "ANT", "SOM", "IRQ", "AFG", "IRN", "VNM", "CHN", "POL"):
                if (origin, 2005) in held and (origin, 2022) in held:
                    self.say(f"| {self.name(origin=origin)}, {label} | {' | '.join(f'{held[(origin, year)]['ratio']:.1f} ({held[(origin, year)]['rate']:.0f})' if (origin, year) in held else '–' for year in (2005, 2010, 2015, 2022))} |")
        reference = {figure["year"]: figure["referenceRate"] for figure in self.series["nld-time-first"]["figures"]}
        self.say(f"| Men of a Dutch background, for 1,000 | {' | '.join(f'{reference[year]:.0f}' for year in (2005, 2010, 2015, 2022))} |", "")
        before, after = self.figures(name="nor-2015-charges-all-first"), self.figures(name="nor-2020-charges-all-first")
        both = [origin for origin in before if origin in after]
        change = [after[origin]["ratio"] / before[origin]["ratio"] for origin in both]
        count, middle, low, high = agreement(one={origin: before[origin]["ratio"] for origin in both}, other={origin: after[origin]["ratio"] for origin in both})
        self.say(f"- Norway, charges for each resident, 2015-2018 against 2020-2023, {count} origins born abroad: the order stays ({middle:.2f}, {low:.2f} to {high:.2f}). The middle origin's ratio moved by ×{np.median(change):.2f}; {sum(one > 1 for one in change)} rose, {sum(one < 1 for one in change)} fell.")
        danish = {(figure["group"], figure["offence"], figure["year"]): figure["ratio"] for figure in self.series["dnk-groups"]["figures"]}
        for group, said in (("immigrants from the Middle East, North Africa, Pakistan and Turkey", "immigrants from the Middle East, North Africa, Pakistan and Turkey"), ("born in Denmark to parents from there", "men born in Denmark to parents from there")):
            self.say(f"- Denmark, men of 15 to 79, age taken off, against men of Danish origin, 2016 to 2025: {said} went from {danish[(group, 'all in the Penal Code', 2016)]:.1f} to {danish[(group, 'all in the Penal Code', 2025)]:.1f} for the Penal Code and from {danish[(group, 'violence', 2016)]:.1f} to {danish[(group, 'violence', 2025)]:.1f} for violence.")
        swedish = {(figure["group"], figure["adjustment"], figure["year"]): figure["ratio"] for figure in self.series["swe-time"]["figures"]}
        for group in ("born abroad", "born in Sweden to two parents born abroad"):
            self.say(f"- Sweden, {group}, 2007 to 2018: {swedish[(group, 'none', 2007)]:.2f} to {swedish[(group, 'none', 2018)]:.2f}; with age and sex taken off {swedish[(group, 'age and sex', 2007)]:.2f} to {swedish[(group, 'age and sex', 2018)]:.2f}.")
        self.say("")


# North Africa and the Middle East, with Turkey and Iran.
AROUND = {"MAR", "DZA", "TUN", "EGY", "IRQ", "IRN", "SYR", "LBN", "JOR", "TUR", "PSE", "YEM", "KWT", "SAU", "SDN"}
CALLED = {
    "income": "Income a person", "homicide": "Homicide rate", "war": "Battle deaths 1990-2020", "refugees": "Share who came as refugees", "stay": "Share who stayed over 15 years", "muslims": "Share of Muslims", "school": "Years of school", "movers": "Movers with lower school only",
    "region": "North Africa and Middle East", "sharia": "For sharia as law", "leave": "For death for leaving Islam",
}


OPENING = "Written by `scripts/century/origins_crime.py` from `src/data/century/origins-crime.json`, which gives the source, page and definition of every figure. Everything here is a ratio: the rate of people of one origin over the rate of the people of the host country."

LIMITS = [
    "A suspect is not a convict, and a conviction follows what is reported and what the police look into. A group that is watched more shows more.",
    "The hosts count different things: convictions, charges, suspects, people in prison. The order of the origins can be compared, the size of the ratios cannot.",
    "Switzerland, Finland, Germany and Italy go by citizenship. Those who became citizens leave the group, and most hosts ask for a clean record first, so the group that is left has a higher rate. They join the citizens it is compared with, which pushes the other way. Finland can be counted both ways, though not over the same offences: foreign citizens have 1.7 times the rate of Finnish citizens (2021, table 13jg), people born abroad to parents born abroad 1.4 times that of people with a Finnish background (2021, table 14pd). So citizenship seems to give the higher ratio. Norway, the Netherlands and the United States go by birth.",
    "Norway, Finland, the Netherlands, Switzerland and Germany count residents only. The prisons of Italy and France hold people without residence who are missing from the residents, so their ratios are too high, most of all for origins with many people without a permit. This work cannot say by how much. No finding rests on them alone, and they are not on the site.",
    "Age and sex are not taken off for the wide Norwegian table. Germany and Italy are men only. The wide Norwegian table counts charges, and one person can have many; the table of persons has 30 origins and the same order.",
    "In the Netherlands the source leaves out the rate of a band of age with few suspects. The first version of this work counted such a band as zero, which made small groups look too low (Algeria 2.0 where the count over all ages gives 3.2). The figures now use the ages of each origin.",
    "The American figures are of men who arrived by age 15. Their ratio is with all men born there, of whom 2.6% are inside, many times the share in Europe. The survey is official, the calculation is a think tank's.",
    "Germany gives ten nationalities only, those with the most suspects, which are the large groups and not those with the highest rates. They are left out of the lists of thirds.",
    "Denmark is missing: its statistics office publishes an index by country of origin, and did not answer. The ministry's figures by group of countries are used.",
    "The homicide rate is missing for Somalia, Congo (Kinshasa), Sudan and others, which are left out wherever it is used. War deaths are counted at the state that fought, so Kosovo has none. The share of refugees is of the Nordic countries, and is set to 0 for origins in the European Union.",
    "Schooling of those who moved is that of three Nordic countries and stands in for all hosts.",
    "A small count can be chance. The ranges in the data file show it for each figure; the Swiss figures of under ten convicts and the American ones of a few hundred men say little alone.",
    "Many tests were made. About one range in twenty misses by chance.",
    "Read again in the sources by a second reader: every ratio of the main series of Switzerland, Norway, Finland, the Netherlands, Italy, Germany and the United States, and 60 figures drawn at random over this file and the one on work, at least five for each host. None was copied wrongly.",
]


def main() -> None:
    reader = argparse.ArgumentParser(description=__doc__)
    reader.add_argument("--figures", type=Path, required=True)
    reader.add_argument("--report", type=Path, required=True)
    options = reader.parse_args()
    figures: Path = options.figures
    report: Path = options.report
    file = cast(File, json.loads(s=figures.read_text()))
    study = Study(file=file)
    for section in (study.pairs, study.spread, study.rows, study.steps, study.common, study.attitudes, study.people, study.time):
        section()
    study.lines = [*study.opening(), *study.lines, "## Limits", "", *[f"- {limit}" for limit in LIMITS], "", "## What could not be had", "", *[f"- {one['what']}: {one['why']}." for one in file["refused"]]]
    report.write_text(data="\n".join(study.lines) + "\n")
    print("\n".join(study.lines))


if __name__ == "__main__":
    main()
