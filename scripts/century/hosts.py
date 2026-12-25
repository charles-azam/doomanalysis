# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5", "scipy==1.16.3", "statsmodels==0.14.5"]
# ///
"""What people who arrive change in the country that takes them in: output a person, and homicides. Read by the engine from hosts.json.

uv run scripts/century/hosts.py --panel <panel.csv> --work src/data/century/origins-work.json --crime src/data/century/origins-crime.json --migrants src/data/atlas/society/migration.json.gz --out src/data/century/hosts.json

Output. The sum of origins_work.py, section 6: employment times pay, against residents, as if those who arrive had the ages of residents. The engine adds their ages itself. The range goes from the lowest host to the highest.
Homicides. The ratio of people suspected, charged or convicted of violence to that of residents, with age and sex taken off, less 1. Two hosts publish violence for many origins, Norway and Finland. Their excess is cut by the part that age and sex take off all offences there. The highest value is for killings: people born abroad in Sweden, age and sex taken off. The lowest is no effect, because across rich countries it cannot be told from none (`across`).
Public finances. What refugees and their family cost Denmark in a year, 5 to 14 years after they came (Ministry of Finance, 2019). The engine does not use it.
Check. The people who arrived in Sweden and Germany, what the rule makes of them, and what homicides did there and in the middle rich country.
"""

import argparse
import gzip
import json
from collections.abc import Iterable
from pathlib import Path
from typing import TypedDict

import numpy as np
import pandas as pd
from origins_work import NATIVE, NORDIC, POPULATION, RICH, SEXES, at_war, frame, one, pay, pay_by_region, pick, weighted

GROUPS = ["war", "poor", "rich"]
# Violence by origin in each host, and the two tables of all offences that show what age and sex take off.
VIOLENCE: dict[str, tuple[str, tuple[str, str]]] = {"NOR": ("nor-2020-charges-violence-first", ("nor-2010-m1", "nor-2010-m2")), "FIN": ("fin-violence", ("fin-raw", "fin-even"))}
# A year's net cost of a refugee or a member of the family in Denmark, in thousand kroner: origins_work.py, section 6.
NET_COST = 100
GULF = ["ARE", "BHR", "KWT", "OMN", "QAT", "SAU"]
DRAWS = 4000
STAYS = {"soon": ("4-7", ["4-6"], ["0-9"]), "late": ("over 15", ["15-19", "20 and over"], ["10-19", "20 and over"])}


class Figure(TypedDict, total=False):
    origin: str
    group: str
    offence: str
    adjustment: str
    ratio: float


class Series(TypedDict):
    id: str
    figures: list[Figure]


class Place(TypedDict):
    population: list[float]


class Migrants(TypedDict):
    years: list[int]
    places: dict[str, Place]
    origins: dict[str, dict[str, list[float]]]


def outputs(*, data: pd.DataFrame, war: dict[str, set[str]], known: set[str], rich: set[str]) -> dict[str, dict[str, list[float]]]:
    """The change of output a person, in per cent, when 1% more people arrive: lowest host, all hosts, highest host."""
    permits = pick(data=data, host="NOR", source="nordic-migr07")
    permits = permits[permits["reason"].notna()]
    plain = {host: float(np.mean(a=[one(data=data, host=host, measure="employment", generation=NATIVE, ages="20-64", year=2024, sex=sex, stay=None, reason=None) for sex in SEXES])) for host in NORDIC}
    found: dict[str, dict[str, list[float]]] = {group: {} for group in GROUPS}
    for when, (band, stays, regions) in STAYS.items():
        origins = {"poor": known - rich - war[band], "rich": rich}
        for group in GROUPS:
            if group == "war":
                rate = {host: one(data=data, host=host, source="nordic-work32", year=2024, sex="all", stay=band, reason="refugees and their family") for host in ["DNK", "NOR", "SWE"]}
                mix = permits[permits["reason"].isin(values=["refugees", "family of refugees"])].groupby(by="reason")["figure"].sum()
            else:
                rate = {host: weighted(data=data, host=host, origins=origins[group], band=band) for host in NORDIC}
                mix = permits[permits["origin"].isin(values=origins[group])].groupby(by="reason")["figure"].sum()
            money = pay_by_region(data=data, band=band, stays=regions) if group == "rich" else pay(data=data, mix=mix, stays=stays)
            worth = [rate[host] / plain[host] * money for host in rate]
            found[group][when] = [round(100 * ((1 + 0.01 * part) / 1.01 - 1), 2) for part in (min(worth), float(np.mean(a=worth)), max(worth))]
    return found


def even(*, series: dict[str, Series], tables: tuple[str, str]) -> float:
    """The part of the excess of the middle origin that is left once age and sex are taken off."""
    before, after = ({figure["origin"]: figure["ratio"] for figure in series[name]["figures"]} for name in tables)
    return float(np.median(a=[(after[origin] - 1) / (ratio - 1) for origin, ratio in before.items() if ratio >= 1.5 and origin in after]))


def violence(*, series: dict[str, Series], people: pd.DataFrame, group_of: dict[str, str]) -> dict[str, dict[str, float]]:
    """The ratio for violence in each host by group of origins, weighed by the people from each, with age and sex taken off."""
    found: dict[str, dict[str, float]] = {}
    for host, (name, tables) in VIOLENCE.items():
        size = people[people["host"] == host].groupby(by="origin")["figure"].sum()
        left = even(series=series, tables=tables)
        rows = pd.DataFrame(data=[(group_of[figure["origin"]], figure["ratio"], float(size.get(key=figure["origin"], default=0))) for figure in series[name]["figures"] if figure["origin"] in group_of], columns=["group", "ratio", "people"])
        found[host] = {group: round(1 + left * (float((part["ratio"] * part["people"]).sum() / part["people"].sum()) - 1), 2) for group, part in rows.groupby(by="group")}
    return found


def around(*, homicide: pd.DataFrame, year: int) -> pd.Series:
    """Homicides per 100,000 people, the average of five years."""
    return homicide[(homicide["year"] >= year - 2) & (homicide["year"] <= year + 2)].groupby(by="iso3")["homicide"].mean()


def middle(*, values: Iterable[float]) -> float:
    return float(np.median(a=list(values)))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("panel", "work", "crime", "migrants", "out"):
        parser.add_argument(f"--{name}", type=Path, required=True)
    options = parser.parse_args()
    stored = json.loads(options.work.read_text())
    data = frame(tables=stored["tables"])
    panel = pd.read_csv(filepath_or_buffer=options.panel, usecols=["iso3", "year", "gdp", "soil", "homicide"])
    income = panel[panel["year"] == 2019].set_index(keys="iso3")["gdp"].dropna()
    known = set(stored["home"]["countries"])
    rich = set(income[income >= RICH].index)
    war = {"4-7": at_war(panel=panel, first=2010, last=2019), "over 15": at_war(panel=panel, first=1985, last=2009)}
    ever = at_war(panel=panel, first=1985, last=2019)
    group_of = {str(iso3): "rich" if iso3 in rich else "war" if iso3 in ever else "poor" for iso3 in income.index}

    series: dict[str, Series] = {entry["id"]: entry for entry in json.loads(options.crime.read_text())["series"]}
    ratios = violence(series=series, people=pick(data=data, source="nordic-migr06"), group_of=group_of)
    killings = next(figure["ratio"] for figure in series["swe-offences"]["figures"] if figure["group"] == "born abroad" and figure["offence"] == "killing or attempted killing" and figure["adjustment"] == "age and sex")
    homicides = {group: [0.0, round(float(np.mean(a=[ratios[host][group] for host in VIOLENCE])) - 1, 1), round(killings - 1, 1)] for group in ("war", "poor")}

    with gzip.open(filename=options.migrants, mode="rt") as file:
        migrants: Migrants = json.load(fp=file)
    counts = panel[["iso3", "year", "homicide"]].dropna()

    def share(*, host: str, year: int, groups: list[str]) -> float:
        """People born in countries of these groups, in per cent of all."""
        at = migrants["years"].index(year)
        return 100 * sum(people[at] for origin, people in migrants["origins"][host].items() if group_of.get(origin) in groups) / migrants["places"][host]["population"][at]

    check: dict[str, dict[str, float | list[float]]] = {}
    for host, first in (("SWE", 1995), ("DEU", 2015)):
        came = {group: share(host=host, year=2024, groups=[group]) - share(host=host, year=first, groups=[group]) for group in ("war", "poor")}
        before, after = around(homicide=counts, year=first), around(homicide=counts, year=2022)
        others = [float(after[iso3] / before[iso3]) for iso3 in rich if iso3 in before.index and iso3 in after.index]
        check[host] = {
            "from": first, "came": round(sum(came.values()), 1), "rule": [round(sum(homicides[group][k] * came[group] for group in came), 0) for k in range(3)],
            "before": round(float(before[host]), 2), "after": round(float(after[host]), 2), "changed": round(100 * (float(after[host] / before[host]) - 1), 0), "others": round(100 * (middle(values=others) - 1), 0), "hosts": len(others),
        }
    def killed(*, host: str) -> tuple[float, float] | None:
        """Arrivals from war and poor countries from 1995 to 2024, in per cent of the people, and the change of homicides, in logarithms times 100."""
        if host in GULF or host not in migrants["places"] or migrants["places"][host]["population"][-1] < 1e6 or host not in then.index or host not in now.index:
            return None
        came = share(host=host, year=2024, groups=["war", "poor"]) - share(host=host, year=1995, groups=["war", "poor"])
        return (came, 100 * float(np.log(now[host] / then[host]))) if came > 0 else None

    then, now = around(homicide=counts, year=1995), around(homicide=counts, year=2022)
    rng = np.random.default_rng(seed=7)

    def across(*, hosts: set[str]) -> dict[str, float]:
        pairs = np.array(object=[pair for host in sorted(hosts & set(migrants["origins"])) if (pair := killed(host=host)) is not None])
        slopes = [float(np.polyfit(x=drawn[:, 0], y=drawn[:, 1], deg=1)[0]) for drawn in (pairs[rng.integers(low=0, high=len(pairs), size=len(pairs))] for _ in range(DRAWS))]
        return {"hosts": len(pairs), "slope": round(float(np.polyfit(x=pairs[:, 0], y=pairs[:, 1], deg=1)[0]), 1), "low": round(float(np.quantile(a=slopes, q=0.025)), 1), "high": round(float(np.quantile(a=slopes, q=0.975)), 1)}

    earlier = panel[panel["year"] == 1995].set_index(keys="iso3")["gdp"]
    options.out.write_text(data=json.dumps(obj={
        "readMe": "What 1% more people who arrive change, by where they come from: war is refugees and their family, poor the other countries under $30,000 a person in 2019, rich the rest. output: per cent of output a person after 5 years (soon) and after 20 (late), as if they had the ages of residents: lowest host, all, highest. homicides: per cent more of them: none, middle, highest. violence: ratios behind it. finances: per cent of GDP a year for 1% more people from countries at war, 5 to 14 years after they came, Denmark 2019. check: two hosts on record. across: per cent more homicides for each 1% who arrived from 1995 to 2024, over the rich hosts of more than a million people that took some in, the Gulf left out (all), and over those that were rich in 1995 already (before), and the range that holds 95 in 100 draws of hosts.",
        "output": outputs(data=data, war=war, known=known, rich=rich & known), "homicides": homicides, "violence": ratios, "finances": round(-100 * NET_COST * 1000 * POPULATION * 1000 / 100 / stored["gdp"]["countries"]["DNK"], 2), "check": check, "across": {"all": across(hosts=rich), "before": across(hosts=rich & set(earlier[earlier >= RICH].index))},
    }, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
