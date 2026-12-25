# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5", "country-converter==1.3.1", "scikit-learn==1.7.2", "scipy==1.16.3", "openpyxl==3.1.5"]
# ///
"""Fits how often two states start to fight, how it grows and how it ends, on every pair that could since 1950.

uv run scripts/century/pairs.py --raw <raw> --panel <panel.csv> --out src/data/century/pairs.json --report research/century/pairs.md

--starts 2000 fits those years only, keeps the other sets of the file and writes no report.

Every pair of the 177 countries counts from the year both are states (Correlates of War). `allied` marks two bound by a defence pact
(COW Formal Alliances 4.1, carried on from 2012 with the pacts listed in LATER). `border` marks two that share a land border or quarrel over islands, waters or land that one holds inside the other (claims.json). Borders are those of the year (`GONE` in panel.py). `across` marks a pair that does neither but holds one of the five
states that fight worldwide. `record` is the logarithm of one plus the fights the two began, each worth less by a factor e after every `decay` years. A fight that grows into a war counts once more.
Past a `ceiling` more fights change nothing. The fit chooses the decay and the ceiling, and gives India and Pakistan a term of their own where the record demands one. Conflicts are UCDP's state-based conflicts between states
(25 battle deaths a year; 1,000 for a war), and those that UCDP files inside one of them though the two armies fought (between.json).
"""

import argparse
import io
import json
import logging
import re
import sys
import unicodedata
from collections.abc import Callable
from itertools import combinations
from pathlib import Path
from typing import NamedTuple

import country_converter as coco
import numpy as np
import pandas as pd
from scipy.special import gammaln
from scipy.stats import norm
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import log_loss, roc_auc_score

sys.path.insert(0, str(Path(__file__).resolve().parent))
from fit import TARGETS, chances, features, years_of  # noqa: E402
from panel import GONE, between_armies, iso_of, members, placed, touching, zipped  # noqa: E402

STARTS = (1980, 1990, 2000, 2025)
REACH = ("USA", "RUS", "CHN", "GBR", "FRA")
INPUTS = ["border", "record", "democracy", "unrest", "across", "allied"]
# Years after which a fight counts for 1/e of itself: the fit takes the one that explains the starts best.
DECAYS = tuple(range(5, 41))
# How high the record of a pair may count.
CEILINGS = (0.5, 0.75, 1.0, 1.25, 1.5, 2.0)
# The one pair that fights far more often than its record explains. Its own term is kept where it gains more log-likelihood than chance gives one time in twenty.
OWN, DEMANDED = "IND-PAK", 1.92
NATO = ("ALB", "BEL", "BGR", "CAN", "CZE", "DEU", "DNK", "ESP", "EST", "FRA", "GBR", "GRC", "HRV", "HUN", "ISL", "ITA", "LTU", "LUX", "LVA", "NLD", "NOR", "POL", "PRT", "ROU", "SVK", "SVN", "TUR", "USA")
# Defence pacts since the alliance table ends in 2012: the years countries joined NATO, Russia with North Korea (2024), Pakistan with Saudi Arabia (2025).
LATER = [(iso3, other, year) for iso3, year in (("MNE", 2017), ("MKD", 2020), ("FIN", 2023), ("SWE", 2024)) for other in NATO] + [("PRK", "RUS", 2024), ("PAK", "SAU", 2025), ("FIN", "SWE", 2024), ("FIN", "MNE", 2023), ("FIN", "MKD", 2023), ("SWE", "MNE", 2024), ("SWE", "MKD", 2024), ("MKD", "MNE", 2020)]
OLD = {"Russia (Soviet Union)": "RUS", "Yemen (North Yemen)": "YEM", "Serbia (Yugoslavia)": "SRB", "South Yemen": "YEM", "South Vietnam": "VNM", "Vietnam (North Vietnam)": "VNM", "Cambodia (Kampuchea)": "KHM", "DR Congo (Zaire)": "COD", "Myanmar (Burma)": "MMR", "Madagascar (Malagasy)": "MDG", "Hyderabad": "IND"}


# How strong rebels were where the Non-State Actor data do not say under the same name, and what UCDP counts as rebels but was a coup or a crowd.
REBELS = Path("src/data/century/rebels.json")
OUTCOMES = {1: "agreement", 2: "ceasefire", 3: "government victory", 4: "rebel victory", 5: "low activity", 6: "low activity"}
# Names in Wikipedia's "List of military alliances" that promise to defend a member.
DEFENCE = (
    "North Atlantic Treaty", "Inter-American Treaty", "Australia, New Zealand, United States", "Collective Security Treaty", "U.S.–Japan", "Mutual Defense Treaty", "Mutual Aid and Cooperation", "Treaty on Comprehensive Strategic",
    "Strategic Mutual Defence", "Mecca Defence", "Pukpuk", "Ocean of Peace", "Alliance of Sahel", "Unified Military Command", "Franco-Greek", "Agreement on Strategic Partnership", "Regional Security System", "Compact of Free",
)
# The same kinds of pact at the starts in the past, by member and the years it was bound (the last one is the first without it), under today's codes. States that are not among the 177 countries under any code, such as East Germany, are left out.
# NATO https://www.nato.int/cps/en/natohq/topics_52044.htm · Warsaw Pact https://avalon.law.yale.edu/20th_century/warsaw.asp · Rio Treaty https://en.wikipedia.org/wiki/Inter-American_Treaty_of_Reciprocal_Assistance · ANZUS https://history.state.gov/milestones/1945-1952/anzus
# CSTO https://en.wikipedia.org/wiki/Collective_Security_Treaty_Organization · United States with Japan, South Korea, the Philippines and Taiwan https://en.wikipedia.org/wiki/List_of_military_alliances · China and the Soviet Union with North Korea https://en.wikipedia.org/wiki/1961_Sino-North_Korean_Mutual_Aid_and_Cooperation_Friendship_Treaty
FOREVER = 9999
# A war of the five on a far state that UCDP files under the conflict inside it, by the first of the five that came and its year. https://en.wikipedia.org/wiki/2011_military_intervention_in_Libya
ELSEWHERE = {("USA", "LBY"): 2011}
# What stood behind the fights far from home where neither a conflict, a coup, another war nor an earlier fight did.
QUARRELS = {
    ("FRA", "TUN", 1961): ("a quarrel over the French base at Bizerte", "https://en.wikipedia.org/wiki/Bizerte_crisis"),
    ("USA", "VNM", 1965): ("the war of North Vietnam in the South", "https://en.wikipedia.org/wiki/Vietnam_War"),
}
# From this many times the strength of the other on, a war counts as one with a giant. Ukraine, which nuclear powers arm, counts with the others.
GIANT, ARMED = 20, ("RUS-UKR",)
# How many years back a conflict, a coup or a war of the target counts as a reason.
LATELY = 5
BLOCS: dict[str, dict[str, tuple[int, int]]] = {
    "NATO": {
        **dict.fromkeys(("BEL", "CAN", "DNK", "FRA", "GBR", "ISL", "ITA", "LUX", "NLD", "NOR", "PRT", "USA"), (1949, FOREVER)), **dict.fromkeys(("GRC", "TUR"), (1952, FOREVER)), "DEU": (1955, FOREVER), "ESP": (1982, FOREVER),
        **dict.fromkeys(("CZE", "HUN", "POL"), (1999, FOREVER)), **dict.fromkeys(("BGR", "EST", "LTU", "LVA", "ROU", "SVK", "SVN"), (2004, FOREVER)), **dict.fromkeys(("ALB", "HRV"), (2009, FOREVER)),
    },
    "Warsaw Pact": {**dict.fromkeys(("BGR", "CZE", "HUN", "POL", "ROU", "RUS"), (1955, 1991)), "ALB": (1955, 1968)},
    "Rio Treaty": {
        **dict.fromkeys(("ARG", "BOL", "BRA", "CHL", "COL", "CRI", "DOM", "ECU", "GTM", "HND", "HTI", "NIC", "PAN", "PER", "PRY", "SLV", "URY", "USA", "VEN"), (1950, FOREVER)),
        "MEX": (1948, 2004), "TTO": (1967, FOREVER), "BHS": (1982, FOREVER),
    },
    "ANZUS": {"AUS": (1952, FOREVER), "USA": (1952, FOREVER)}, "Australia and New Zealand": {"AUS": (1952, FOREVER), "NZL": (1952, FOREVER)}, "New Zealand and the United States": {"NZL": (1952, 1986), "USA": (1952, FOREVER)},
    "CSTO": {**dict.fromkeys(("ARM", "KAZ", "KGZ", "RUS", "TJK", "BLR"), (1994, FOREVER)), **dict.fromkeys(("AZE", "GEO"), (1994, 1999)), "UZB": (1994, 1999)},
    **{f"the United States and {iso3}": {iso3: years, "USA": years} for iso3, years in (("JPN", (1952, FOREVER)), ("KOR", (1954, FOREVER)), ("PHL", (1952, FOREVER)), ("TWN", (1955, 1980)))},
    "China and North Korea": {"CHN": (1961, FOREVER), "PRK": (1961, FOREVER)}, "the Soviet Union and North Korea": {"PRK": (1961, 1996), "RUS": (1961, 1996)},
}


# COW holds these states bound to defend each other from 1992 to 2012, Ukraine with Russia among them. Ukraine never signed the Collective Security Treaty, and Azerbaijan, Georgia and Uzbekistan left it in 1999: for pairs of them `BLOCS` speaks.
SOVIET = ("ARM", "AZE", "BLR", "EST", "GEO", "KAZ", "KGZ", "LTU", "LVA", "MDA", "RUS", "TJK", "TKM", "UKR", "UZB")


def bound_at(*, year: int) -> set[tuple[str, str]]:
    """The pairs bound by a pact of `BLOCS` in a year."""
    return {pair for members_ in BLOCS.values() for pair in combinations(sorted(iso3 for iso3, (first, after) in members_.items() if first <= year < after), r=2)}


def codes(*, names: list[str]) -> dict[str, str]:
    plain = [name for name in names if name not in OLD]
    found = coco.convert(names=plain, to="ISO3", not_found=None)
    return OLD | dict(zip(plain, found if isinstance(found, list) else [found], strict=True))


def names_in(*, side: str) -> list[str]:
    return [part.strip().removeprefix("Government of ") for part in side.split(",")]


def filed(*, raw: Path) -> pd.DataFrame:
    """The fights that UCDP itself files between two states, by pair and year, with 2 for a war."""
    rows = zipped(path=raw / "acd" / "a.zip")
    rows = rows[rows["type_of_conflict"] == 2]
    sides = [[part.strip().removeprefix("Government of ") for part in str(side).split(",")] for column in ("side_a", "side_b") for side in rows[column]]
    named = codes(names=sorted({name for side in sides for name in side}))
    result: list[tuple[str, str, int, int]] = []
    for row in rows.itertuples():
        left = [named[part.strip().removeprefix("Government of ")] for part in str(row.side_a).split(",")]
        right = [named[part.strip().removeprefix("Government of ")] for part in str(row.side_b).split(",")]
        # A coalition counts once, through its member with the widest reach.
        a, b = (min(side, key=lambda iso3: REACH.index(iso3) if iso3 in REACH else len(REACH)) for side in (left, right))
        if isinstance(a, str) and isinstance(b, str) and a != b:
            result.append((min(a, b), max(a, b), int(row.year), int(row.intensity_level)))
    return pd.DataFrame(data=result, columns=["a", "b", "year", "level"]).groupby(["a", "b", "year"], as_index=False)["level"].max()


def fights(*, raw: Path) -> pd.DataFrame:
    """One row per pair and year of open fighting between two states, with 2 for a war: those UCDP files so, and those that `between.json` moves out of a country."""
    rows = zipped(path=raw / "acd" / "a.zip")
    levels = {(int(conflict), int(year)): int(level) for conflict, year, level in rows[["conflict_id", "year", "intensity_level"]].itertuples(index=False)}
    moved = pd.DataFrame(data=[(min(pair), max(pair), at[1], levels[at]) for at, pair in between_armies().items()], columns=["a", "b", "year", "level"])
    return pd.concat(objs=[filed(raw=raw), moved], ignore_index=True).groupby(["a", "b", "year"], as_index=False)["level"].max()


def met(*, raw: Path, kept: set[str]) -> dict[str, list[tuple[int, str]] | dict[str, list[int]] | list[str]]:
    """When the armies of two states began to fight each other in a fight between states, at an ally's side too: Iran and the United States in 2020, at Israel's. The same for any two great powers and for Russia with any member NATO had."""
    rows = zipped(path=raw / "acd" / "a.zip")
    rows = rows[rows["type_of_conflict"] == 2]
    columns = ("side_a", "side_a_2nd", "side_b", "side_b_2nd")
    sides = {column: [names_in(side=side) if isinstance(side, str) and side.strip() else [] for side in rows[column]] for column in columns}
    named = codes(names=sorted({name for each in sides.values() for side in each for name in side}))
    faced = {(min(a, b), max(a, b), int(year)) for year, a1, a2, b1, b2 in zip(rows["year"], *(sides[column] for column in columns), strict=True) for a in {named[name] for name in a1 + a2} for b in {named[name] for name in b1 + b2} if a != b}
    faced |= {(min(pair), max(pair), at[1]) for at, pair in between_armies().items()}
    joined = {iso3: first for iso3, (first, _) in BLOCS["NATO"].items()} | {iso3: first for iso3, other, first in LATER if other == "USA"}
    groups = {
        "greats": {year for a, b, year in faced if a in REACH and b in REACH},
        "nato": {year for a, b, year in faced if "RUS" in (a, b) and joined.get(a if b == "RUS" else b, FOREVER) <= year},
    }
    return {
        "pairs": sorted((year, f"{a}-{b}") for a, b, year in faced if year >= 1949 and (a, b, year - 1) not in faced and {a, b} <= kept),
        "groups": {name: sorted(year for year in years if year >= 1949 and year - 1 not in years) for name, years in groups.items()},
        "nato": sorted(joined),
    }


def claims(*, table: Path = Path("src/data/century/claims.json")) -> list[tuple[str, int, int | None]]:
    """Pairs without a land border that claim the same islands, waters or land, with the year both did and the year it was settled."""
    return [(str(row["pair"]), int(row["since"]), None if row["until"] is None else int(row["until"])) for row in json.loads(table.read_text())["rows"]]


def record_of(*, begun: tuple[int, ...], year: int, decay: float) -> float:
    """The fights a pair has begun by a year, each worth less the longer ago it began."""
    return float(sum(np.exp((first - year) / decay) for first in begun if first <= year))


def openness(*, pair: tuple[str, str], border: bool, scores: tuple[float, float]) -> float:
    """The lower democracy score of the two. Where one of the five stands against a state far away, the score of that state alone."""
    far = [score for iso3, score in zip(pair, scores, strict=True) if iso3 not in REACH]
    return min(scores) if border or len(far) != 1 else far[0]


class Far(NamedTuple):
    """A fight of one of the five against the government of a state it neither borders nor quarrels with over land or waters."""

    year: int
    power: str
    target: str
    reasons: tuple[str, ...]


def far_from_home(*, raw: Path, border: Callable[[str, str, int], bool], inside: dict[tuple[str, int], float], coups: dict[tuple[str, int], float]) -> list[Far]:
    """Every such fight on record: between the two states, at an ally's side, or beside rebels. A coalition counts once, through its member with the widest reach."""
    rows = zipped(path=raw / "acd" / "a.zip").sort_values(by="year")
    columns = ("side_a", "side_a_2nd", "side_b", "side_b_2nd")
    states = {column: [[name for name in names_in(side=str(side)) if name and str(side) != "nan"] if "Government of" in str(side) else [] for side in rows[column]] for column in columns}
    named = codes(names=sorted({name for sides in states.values() for side in sides for name in side}))
    seen: dict[tuple[int, str, str], list[int]] = {}
    wars: set[tuple[str, int]] = set()
    for row, *sides in zip(rows.itertuples(), *(states[column] for column in columns), strict=True):
        a, a2, b, b2 = ([str(named[name]) for name in side] for side in sides)
        faced = [(a + a2, b), (b + b2, a)] if row.type_of_conflict == 2 else [(b2, a)] if row.type_of_conflict > 2 else []
        wars |= {(iso3, int(row.year)) for iso3 in (*a, *b) if row.type_of_conflict == 2}
        for came, met in faced:
            power = next((iso3 for iso3 in REACH if iso3 in came), None)
            for target in met:
                if power and target not in REACH and not border(power, target, int(row.year)):
                    seen.setdefault((int(row.conflict_id), power, target), []).append(int(row.year))
    first = {(year, power, target) for (_, power, target), years in seen.items() for year in years if year - 1 not in years and year > 1950}
    result: list[Far] = []
    for year, power, target in sorted(first | {(year, power, target) for (power, target), year in ELSEWHERE.items()}):
        if (target, year) not in inside:
            logging.warning(f"{power} against {target} in {year} is on record, but {target} is not among the countries.")
            continue
        within = range(year - LATELY, year + 1)
        before = [last for _, other, state, last in ((0, one.power, one.target, one.year) for one in result) if other == power and state == target and last < year]
        why = {
            "a conflict inside": any(inside.get((target, at), 0) > 0 for at in within), "a coup or an attempt": any(coups.get((target, at), 0) > 0 for at in within),
            "a war with another state": any((target, at) in wars for at in within if at < year), "an earlier fight of the two": len(before) > 0,
        }
        result.append(Far(year=year, power=power, target=target, reasons=tuple(name for name, there in why.items() if there)))
    return result


def ruled(*, table: Path = Path("src/data/century/empires.json")) -> dict[str, frozenset[str]]:
    """The states that France and the United Kingdom held since 1900."""
    return {power: frozenset(states) for power, states in json.loads(table.read_text())["ruled"].items()}


def stranger(*, faced: list[Far], distant: pd.DataFrame, likely: pd.Series) -> tuple[float, list[int], pd.Series]:
    """How much less often France and the United Kingdom fight far from home against a state they never ruled than against one they did, beside what the fit expects of both.

    Half a fight is added on each side, for so few speak. Also given: the two counts, and which rows are pairs of the two with a state they never ruled."""
    held = ruled()
    theirs = [(one.target in held[one.power]) for one in faced if one.power in held]
    of = pd.Series(data=[next(((other in held[power]) for power, other in ((a, b), (b, a)) if power in held and other not in REACH), None) for a, b in distant[["a", "b"]].itertuples(index=False)], index=distant.index, dtype=object)
    counts = [sum(theirs), len(theirs) - sum(theirs)]
    rates = [(count + 0.5) / float(likely[of == kind].sum()) for count, kind in zip(counts, (True, False), strict=True)]
    return min(1.0, round(rates[1] / rates[0], 3)), counts, of == False  # noqa: E712


def sent_of(*, fought: dict[str, int], likely: dict[str, float]) -> tuple[dict[str, float], float]:
    """How much more often than the fit each of the five fights far from home. `likely` is what the fit expects of each: only its shares count, for the fits' own weight says how often the five do together.

    Each multiplier is drawn toward one as if by `drawn` more fights expected and met, and `drawn` is the number under which these five counts are likeliest. Counts no further apart than chance give a large one."""
    scale = sum(fought.values()) / sum(likely.values())

    def chance(drawn: float) -> float:
        return float(sum(gammaln(fought[power] + drawn) - gammaln(drawn) + drawn * np.log(drawn / (drawn + scale * likely[power])) + fought[power] * np.log(scale * likely[power] / (drawn + scale * likely[power])) for power in REACH))

    drawn = max((float(value) for value in np.geomspace(start=0.25, stop=100, num=200)), key=chance)
    return {power: round((fought[power] + drawn) / (scale * likely[power] + drawn), 3) for power in sorted(REACH)}, round(drawn, 2)


class Fit(NamedTuple):
    model: LogisticRegression
    decay: int
    ceiling: float
    own: bool
    likely: float


def fitted(*, rows: pd.DataFrame) -> tuple[Fit, dict[str, float]]:
    """The fit at the decay and the ceiling that explain the starts best, with a term for `OWN` where it is demanded, and the log-likelihood of every version tried."""
    # Pairs that never fought differ only by their other inputs: those of a kind are one row that counts for all of them.
    rest = [name for name in INPUTS if name != "record"]
    calm = rows["begun"].map(len) == 0
    never = rows[calm].assign(happened=rows["next"] > 0).groupby(by=rest, as_index=False)["happened"].agg(func=["size", "sum"])
    fought = rows[~calm]
    small = pd.concat(objs=[never.assign(next=1, weight=never["sum"]), never.assign(next=0, weight=never["size"] - never["sum"]), fought.assign(weight=1)], ignore_index=True)
    small = small[small["weight"] > 0].reset_index(drop=True)
    small["begun"] = [begun if isinstance(begun, tuple) else () for begun in small["begun"]]
    happened, weight = (small["next"] > 0).to_numpy(), small["weight"].to_numpy(dtype=np.float64)
    # No pair but `OWN` is counted higher than any had stood.
    best: dict[tuple[float | None, bool], Fit] = {}
    for decay in DECAYS:
        stood = small.loc[small["a"] + "-" + small["b"] != OWN, ["begun", "year"]]
        top = max(record_of(begun=begun, year=int(year), decay=decay) for begun, year in stood.itertuples(index=False) if begun)
        for ceiling in (None, *CEILINGS):
            for own in (False, True):
                bounded = top if ceiling is None else min(top, ceiling)
                x = at_decay(rows=small, decay=decay, ceiling=bounded, own=own)
                model = LogisticRegression(C=20, max_iter=5000, solver="newton-cholesky", tol=1e-10).fit(X=x, y=happened, sample_weight=weight)
                chance = model.predict_proba(X=x)[:, 1]
                likely = float((weight * np.log(np.where(happened, chance, 1 - chance))).sum())
                if (ceiling, own) not in best or likely > best[(ceiling, own)].likely:
                    best[(ceiling, own)] = Fit(model=model, decay=decay, ceiling=round(bounded, 3), own=own, likely=likely)
    tried = {f"the record counts up to {ceiling or 'the highest seen'}{', India and Pakistan apart' if own else ''}": round(fit.likely, 1) for (ceiling, own), fit in best.items()}
    alone, apart = (max((fit for (_, own), fit in best.items() if own == kept), key=lambda fit: fit.likely) for kept in (False, True))
    return apart if apart.likely - alone.likely > DEMANDED else alone, tried


def at_decay(*, rows: pd.DataFrame, decay: float, ceiling: float, own: bool) -> np.ndarray:
    """The inputs of each pair and year, with the record of its fights at this decay, up to this ceiling."""
    record = [np.log1p(min(ceiling, record_of(begun=begun, year=year, decay=decay))) if begun else 0.0 for begun, year in zip(rows["begun"], rows["year"], strict=True)]
    apart = {"own": (rows["a"] + "-" + rows["b"] == OWN).astype(float)} if own else {}
    return rows.assign(record=record, **apart)[[*INPUTS, *apart]].to_numpy(dtype=np.float64)


def compared(*, rows: pd.DataFrame, water: set[tuple[str, str]]) -> dict[str, float]:
    """The log-likelihood of the same starts under each way of counting past fights and contact that was tried."""
    happened = (rows["next"] > 0).to_numpy()
    rest = ["democracy", "unrest", "across", "allied"]
    ages = [[year - first for first in begun] for begun, year in zip(rows["begun"], rows["year"], strict=True)]
    close = np.array([(a, b) in water for a, b in zip(rows["a"], rows["b"], strict=True)])
    five = (rows["a"].isin(REACH) | rows["b"].isin(REACH)).to_numpy()
    fifteen = np.array([sum(np.exp(-age / 15) for age in each) for each in ages])
    beside = rows.assign(
        beside=np.maximum(rows["land"], close), claim=rows["border"] - rows["land"], close=np.where(rows["border"] == 1, 0.0, close), ever=[float(len(each) > 0) for each in ages], sum=fifteen,
        logged=np.log1p(fifteen), lately=np.log1p(np.array([sum(age < 30 for age in each) for each in ages], dtype=np.float64)),
    )
    ways = {
        "a neighbour within 240 km; fought before or not, and how much lately": ["beside", "fought", "fresh"],
        "a border or a claim; fought before or not, and how much lately": ["border", "fought", "fresh"],
        "a border or a claim; log(1 + fights begun in the last 30 years)": ["border", "lately"],
        "a border or a claim; fights begun, fading over 15 years": ["border", "sum"],
        "a border or a claim; log(1 + fights begun, fading over 15 years)": ["border", "logged"],
        "the same, and whether the two ever fought": ["border", "logged", "ever"],
        "the same, and whether they fought in the last five years": ["border", "logged", "just"],
        "the same, with the border and the claim apart": ["land", "claim", "logged"],
        "the same, with a third input for 240 km without either": ["border", "close", "logged"],
    }
    result: dict[str, float] = {}
    for name, inputs in ways.items():
        far = five & (beside["beside" if "beside" in inputs else "border"] == 0).to_numpy()
        x = beside.assign(across=far)[[*inputs, *rest]].to_numpy(dtype=np.float64)
        chance = LogisticRegression(C=20, max_iter=5000, solver="newton-cholesky", tol=1e-10).fit(X=x, y=happened).predict_proba(X=x)[:, 1]
        result[name] = round(float(np.log(np.where(happened, chance, 1 - chance)).sum()), 1)
    return result


def pacts(*, raw: Path) -> dict[int, set[tuple[str, str]]]:
    """The pairs bound by a defence pact in each year from 1950 to 2025."""
    rows = zipped(path=raw / "alliance" / "a.zip", starts="alliance_v4.1_by_dyad_yearly")
    rows = rows[(rows["defense"] == 1) & (rows["year"] >= 1950)]
    left, right = iso_of(codes=rows["ccode1"]), iso_of(codes=rows["ccode2"])
    found: dict[int, set[tuple[str, str]]] = {year: set() for year in range(1950, 2026)}
    for a, b, year in zip(left, right, rows["year"], strict=True):
        if isinstance(a, str) and isinstance(b, str) and a != b:
            found[int(year)].add((min(a, b), max(a, b)))
    for year in range(2013, 2026):
        found[year] = set(found[year - 1]) | {(min(a, b), max(a, b)) for a, b, since in LATER if since == year}
    of_old = set(combinations(SOVIET, r=2))
    return {year: (pairs - of_old) | (bound_at(year=year) & of_old) for year, pairs in found.items()}


def dead_between(*, raw: Path, year: int) -> dict[tuple[str, str], int]:
    """Battle deaths of each war between two states in one year (UCDP)."""
    every = zipped(path=raw / "brd" / "a.zip")
    rows = every[(every["type_of_conflict"] == 2) & (every["year"] == year)]
    result: dict[tuple[str, str], int] = {}
    for (conflict, when), sides in between_armies().items():
        if when == year:
            pair = (min(sides), max(sides))
            result[pair] = result.get(pair, 0) + int(every.loc[(every["conflict_id"] == conflict) & (every["year"] == year), "bd_best"].sum())
    for row in rows.itertuples():
        sides = [[part.strip().removeprefix("Government of ") for part in str(side).split(",")] for side in (row.side_a, row.side_b)]
        named = codes(names=sorted({name for side in sides for name in side}))
        a, b = (min((named[name] for name in side), key=lambda iso3: REACH.index(iso3) if iso3 in REACH else len(REACH)) for side in sides)
        if isinstance(a, str) and isinstance(b, str) and a != b:
            result[(min(a, b), max(a, b))] = result.get((min(a, b), max(a, b)), 0) + int(row.bd_best)
    return result


def borne(*, raw: Path, panel: pd.DataFrame, near: set[tuple[str, str]], start: int) -> dict[str, float | int]:
    """How the battle deaths of a war fall on its two sides, over the wars since 1950 that began before the start (Correlates of War, Inter-State War Data 4).

    `spread` is the size of the logarithm of one side's dead over the other's where both fight near home. `far` is its mean where the United States, the United Kingdom or France fights
    a state that is not near it and not a great power: their own dead over all those of the other side. `slope` is what a log point of output adds near home: nothing, so the engine leaves it out."""
    rows = pd.read_csv(io.StringIO((raw / "cowwar" / "w.csv").read_text(encoding="latin-1").replace("\r\n", "\n").replace("\r", "\n")))
    rows = rows[(rows["StartYear1"] >= 1950) & (rows["StartYear1"] < start) & (rows["BatDeath"] >= 0)].copy()
    rows["iso3"] = iso_of(codes=rows["ccode"])
    output = (panel.set_index(["iso3", "year"])["gdp"] * panel.set_index(["iso3", "year"])["pop"]).dropna().to_dict()
    ratios: list[tuple[float, float]] = []
    away: list[float] = []
    for _, war in rows.groupby(by="WarNum"):
        first, second = (war[war["Side"] == side] for side in (1, 2))
        distant = [(own, other) for own, other in ((first, second), (second, first)) for far in [own[own["iso3"].isin(("USA", "GBR", "FRA"))]] if len(far) and not set(other["iso3"]) & {"USA", "GBR", "FRA", "RUS", "CHN"} and not any((min(a, b), max(a, b)) in near for a in far["iso3"] for b in other["iso3"].dropna())]
        for own, other in distant:
            away.append(float(np.log((own.loc[own["iso3"].isin(("USA", "GBR", "FRA")), "BatDeath"].sum() + 1) / (other["BatDeath"].sum() + 1))))
        if distant:
            continue
        sizes = [sum(output.get((iso3, max(year, 1950)), 0.0) for iso3, year in side[["iso3", "StartYear1"]].itertuples(index=False)) for side in (first, second)]
        ratios.append((float(np.log((first["BatDeath"].sum() + 1) / (second["BatDeath"].sum() + 1))), float(np.log(sizes[0] / sizes[1])) if min(sizes) > 0 else 0.0))
    dead, larger = np.array(ratios).T
    return {"spread": round(float(np.sqrt((dead**2).mean())), 3), "far": round(float(np.mean(away)), 3), "slope": round(float((dead * larger).sum() / (larger**2).sum()), 3), "error": round(float(np.sqrt((dead**2).mean() / (larger**2).sum())), 3), "wars": len(ratios), "distant": len(away)}


def fallen(*, raw: Path, panel: pd.DataFrame, start: int) -> dict[str, object]:
    """Battle deaths of a year of conflict inside a country (UCDP, 1989 on): the record from its smallest to its largest, and how the place of a country's year in it goes with its other years.

    `lasting` is the part of the spread that is a country's own and stays: how far years eight to twelve apart still go together. `carry` is how far the rest goes from one year to the next. `own` is what the years of a country
    say of its level, as if with eight middling years more (0, 2, 4, 8 were tried: eight forecasts best, one to ten years ahead), and how unsure that leaves it."""
    rows = zipped(path=raw / "brd" / "a.zip")
    rows["iso3"] = placed(rows=rows)
    rows = rows[rows["type_of_conflict"].isin([3, 4])].dropna(subset=["iso3"]).groupby(["iso3", "year"], as_index=False)["bd_best"].sum()
    rows = rows.merge(right=panel[["iso3", "year", "civil"]], on=["iso3", "year"])
    # The count begins in 1989. A start before 2000 borrows the first ten years, a later one only what came before it.
    rows = rows[rows["year"] < (start if start >= 1999 else 1999)]
    result: dict[str, object] = {}
    for name, level in (("war", 2), ("small", 1)):
        known = rows[rows["civil"] == level].copy()
        known["z"] = norm.ppf((known["bd_best"].rank() - 0.5) / len(known))
        apart = {lag: known.merge(right=known.assign(year=known["year"] + lag), on=["iso3", "year"], suffixes=("", "Before"))[["z", "zBefore"]] for lag in range(1, 13)}
        # Too few years lie that far apart before 2005: there one year goes with the next and nothing lasts.
        late = pd.concat(objs=[apart[lag] for lag in range(8, 13)])
        lasting = max(0.0, float(late["z"].corr(late["zBefore"]))) if len(late) >= 200 else 0.0
        alike = [(lag, len(apart[lag]), float(apart[lag]["z"].corr(apart[lag]["zBefore"]))) for lag in range(1, 6 if lasting > 0 else 2)]
        carry = min(np.arange(start=0, stop=1, step=0.001), key=lambda value: sum(count * (together - lasting - (1 - lasting) * value**lag) ** 2 for lag, count, together in alike))
        own = known.groupby("iso3")["z"].agg(func=["sum", "size"])
        result[name] = {
            "sizes": [int(value) for value in np.quantile(known["bd_best"], np.linspace(start=0, stop=1, num=101))], "carry": round(float(carry), 3), "lasting": round(lasting, 3), "years": len(known),
            "own": {iso3: [round(float(row["sum"] / (row["size"] + 8)), 3), round(float(np.sqrt(lasting * 8 / (row["size"] + 8))), 3)] for iso3, row in own.iterrows()} if lasting > 0 else {},
        }
    return result


def lately_of(*, rows: pd.DataFrame, start: int) -> float:
    """The share that is a war a year later: the 25 years before the start, drawn toward the whole record as if by five more cases."""
    all_years = (float((rows["next"] == 2).sum()) + 0.5) / (len(rows) + 1)
    recent = rows[rows["year"] >= start - 25]
    return round((float((recent["next"] == 2).sum()) + 5 * all_years) / (len(recent) + 5), 4)


def strengths(*, raw: Path, rows: pd.DataFrame) -> pd.Series:
    """The strongest rebel side of each fight: -1 much weaker than the army, 0 weaker, 1 its equal, 2 stronger. Matched by name, within two years of the fight, else by `rebels.json`."""
    table = pd.read_csv(raw / "nsa" / "nsa_v3.4_21November2013.asc", sep="\t", encoding="latin-1")
    table["key"], table["first"], table["last"] = table["side_b"].map(plain), table["startdate"].str[:4].astype(int), table["enddate"].str[:4].astype(int)
    levels = {"much weaker": -1, "weaker": 0, "parity": 1, "stronger": 2, "much stronger": 2}
    table["strength"] = table["rebstrength"].map(levels)
    table = table.dropna(subset=["strength"])
    found = [table.loc[table["key"].isin([plain(name) for name in str(side).split(",")]) & (table["first"] - 2 <= year) & (table["last"] + 3 >= year), "strength"].max() for side, year in rows[["side_b", "year"]].itertuples(index=False)]
    typed = json.loads(REBELS.read_text())
    by_hand: dict[tuple[int, int], float] = {(int(row["conflict"]), int(row["year"])): float(levels[row["strength"]]) for row in typed["read"]}
    for row in typed["named"]:
        # The same group under the name it has in that table, in the years nearest to the ending.
        same = table[table["side_b"].str.strip() == row["group"]]
        gap = np.maximum(np.maximum(same["first"] - row["year"], row["year"] - same["last"]), 0)
        by_hand[(int(row["conflict"]), int(row["year"]))] = float(same.loc[gap.idxmin(), "strength"])
    typed_in = [by_hand.get((int(conflict), int(year)), np.nan) for conflict, year in rows[["conflict_id", "year"]].itertuples(index=False)]
    return pd.Series(data=found, index=rows.index, dtype=float).fillna(value=pd.Series(data=typed_in, index=rows.index, dtype=float))


def plain(name: object) -> str:
    """A group's name without accents, spaces and signs."""
    return re.sub(pattern=r"[^a-z0-9]", repl="", string=unicodedata.normalize("NFKD", str(name)).encode(encoding="ascii", errors="ignore").decode().lower())


def closed(*, raw: Path, table: Path = Path("src/data/century/endings.json")) -> pd.DataFrame:
    """How each conflict on record ended: UCDP Conflict Termination 3, whose last ending is of 2019, then `endings.json`, which speaks for the file where both hold the same conflict and year."""
    rows = pd.read_excel(io=raw / "term" / "a.zip", engine="openpyxl")
    rows["war"] = rows.groupby("conflictep_id")["intensity_level"].transform("max") == 2
    rows = rows[rows["outcome"].notna()].copy()
    rows["iso3"] = placed(rows=rows)
    typed = json.loads(table.read_text())
    added = pd.DataFrame(data=[
        {"conflict_id": row["conflict"], "year": row["year"], "iso3": row.get("iso3"), "side_a": row["between"][0] if "between" in row else row["iso3"], "side_b": row["between"][1] if "between" in row else row["side"],
         "type_of_conflict": 2 if "between" in row else 3, "incompatibility": 2 if row.get("aim") == "state" else 1, "intensity_level": 1 + int(row["war"]), "war": row["war"], "outcome": row["outcome"], "taken": kind == "taken"}
        for kind in ("ended", "taken", "corrected") for row in typed[kind]["rows"]
    ])
    spoken = pd.MultiIndex.from_frame(df=rows[["conflict_id", "year"]].astype(int)).isin(pd.MultiIndex.from_frame(df=added[["conflict_id", "year"]]))
    every = pd.concat(objs=[rows[~spoken].assign(taken=False), added], ignore_index=True)
    # What `between.json` moves out of a country ends between the two states, and has not ended where they fought on the year after, as Russia and Ukraine did.
    going = set(fights(raw=raw)[["a", "b", "year"]].itertuples(index=False, name=None))
    for (conflict, year), (inside, army) in between_armies().items():
        here = (every["conflict_id"] == conflict) & (every["year"] == year)
        every.loc[here, ["type_of_conflict", "side_a", "side_b", "side_a_2nd", "side_b_2nd"]] = [2, inside, army, None, None]
        if (min(inside, army), max(inside, army), year + 1) in going:
            every = every[~here]
    return every


def closed_inside(*, raw: Path) -> pd.DataFrame:
    """The endings of conflicts inside countries. An army's own faction taking the capital is a coup and a crowd without an army an uprising, which the engine draws apart, so those are left out. An armed group that ceased to exist counts as gone quiet."""
    rows = closed(raw=raw)
    apart = {(int(row["conflict"]), int(row["year"])) for row in json.loads(REBELS.read_text())["apart"]}
    rows = rows[[(int(conflict), int(year)) not in apart for conflict, year in rows[["conflict_id", "year"]].itertuples(index=False)]]
    rows = rows[rows["type_of_conflict"].isin([3, 4]) & ~rows["side_b"].str.contains(pat="Military faction|Military Junta|Presidential guard", regex=True)].copy()
    rows["war"], rows["how"] = rows["war"].astype(bool), rows["outcome"].astype(int).map(OUTCOMES)
    return rows


def drawn_in(*, happened: int, among: int, usual: float) -> float:
    """A share of the last years, drawn toward the whole record as if by five more cases."""
    return (happened + 5 * usual) / (among + 5)


def endings(*, raw: Path, panel: pd.DataFrame, start: int) -> dict[str, object]:
    """How conflicts inside countries ended before the start, by what they were fought for and whether they ever reached 1,000 deaths in a year.

    The engine ends all the fighting of a country at once. So an ending counts where the country was at peace the year after, or where the rebels took power.
    `rebels` is the chance that the rebels win, a light logistic fit: the other endings share what it leaves."""
    rows = closed_inside(raw=raw)
    rows = rows[rows["year"] < start]
    after = panel.assign(year=panel["year"] - 1).set_index(["iso3", "year"])["civil"]
    rows = rows[(rows["how"] == "rebel victory") | (after.reindex(pd.MultiIndex.from_frame(df=rows[["iso3", "year"]])) == 0).to_numpy()].copy()
    rows["aim"] = np.where(rows["incompatibility"] == 1, "region", "state")
    # The panel begins in 1950: an ending of the four years before takes its first year.
    levels = panel.set_index(["iso3", "year"])[["gdp", "pop"]]
    rows[["gdp", "pop"]] = levels.reindex(pd.MultiIndex.from_arrays(arrays=[rows["iso3"], rows["year"].clip(lower=int(panel["year"].min()))])).to_numpy()
    income = (np.log(rows["gdp"]) - 9).fillna(value=float((np.log(rows["gdp"]) - 9).median()))
    won = (rows["how"] == "rebel victory").to_numpy()
    # How strong the rebels were (Non-State Actor data 3.4, Cunningham, Gleditsch and Salehyan 2013, and rebels.json for the rest), and how many fights and victories each level had.
    strength = strengths(raw=raw, rows=rows)
    assert strength.notna().all(), rows.loc[strength.isna(), ["conflict_id", "year", "side_b"]].to_string()
    met, met_won = ([int((counted & (strength == level)).sum()) for level in (-1, 0, 1, 2)] for counted in (strength.notna(), pd.Series(data=won, index=rows.index)))
    x = np.column_stack(tup=[rows["aim"] == "state", rows["war"], income, strength]).astype(np.float64)
    model = LogisticRegression(C=1, max_iter=5000, solver="newton-cholesky", tol=1e-10).fit(X=x, y=won)
    chance = pd.Series(data=model.predict_proba(X=x)[:, 1], index=rows.index)
    # The richest country that rebels have taken, by its income the year before the fighting began: a war makes poor.
    taken = rows[won & (rows["aim"] == "state").to_numpy() & rows["iso3"].notna().to_numpy()]
    before = levels["gdp"].reindex(pd.MultiIndex.from_arrays(arrays=[taken["iso3"], (pd.to_datetime(taken["start_date2"]).dt.year - 1).clip(lower=int(panel["year"].min()))])).to_numpy()
    top = int(np.nanargmax(before))
    richest = {"iso3": str(taken["iso3"].iloc[top]), "year": int(pd.to_datetime(taken["start_date2"]).dt.year.iloc[top]) - 1, "gdp": round(float(before[top]))}
    # Fights for the whole country among more than 50 million people: how many the rebels won, and how many this fit expects.
    large = ((rows["pop"] > 5e7) & (rows["aim"] == "state")).to_numpy()
    big = {"endings": int(large.sum()), "won": [f"{iso3} {year}" for iso3, year in rows.loc[large & won, ["iso3", "year"]].itertuples(index=False)], "expected": round(float(chance[large].sum()), 1)}
    others = ["agreement", "ceasefire", "government victory", "low activity"]
    # Governments win far less often than before 1990, so these shares come from the last 35 years. Rebels win too seldom for that: every year counts.
    left = rows[~won & (rows["year"] >= start - 35).to_numpy()]
    shares = {
        aim: {
            size: {how: round(float(((part["how"] == how).sum() + 0.5) / (len(part) + 2)), 3) for how in others}
            for size, war in (("small", False), ("war", True))
            for part in [left[(left["aim"] == aim) & (left["war"] == war)]]
        }
        for aim in ("region", "state")
    }
    # What a fight is for where no country file says it: the share of these endings, over the same 35 years, that were of a fight for a region.
    region = round(float((rows.loc[rows["year"] >= start - 35, "aim"] == "region").mean()), 3)
    return {"region": region, "richest": richest, "large": big, "counted": len(rows), "won": int(won.sum()), "met": met, "metWon": met_won, "rebels": {"base": round(float(model.intercept_[0]), 3), **{name: round(float(weight), 3) for name, weight in zip(("state", "war", "income", "strength"), model.coef_[0], strict=True)}}, "shares": shares}


def takeovers(*, raw: Path, codes_kept: list[str]) -> dict[str, object]:
    """The years in which rebels took power in a country, and the last year of the record: what a replay is compared with. An army's own faction is a coup, and rebels who won a region are left out."""
    rows = closed_inside(raw=raw)
    won = rows[(rows["how"] == "rebel victory") & (rows["incompatibility"] == 2) & rows["iso3"].isin(codes_kept)]
    return {"last": int(rows["year"].max()), "won": [[year, iso3] for year, iso3 in sorted({(int(year), str(iso3)) for year, iso3 in won[["year", "iso3"]].itertuples(index=False)})]}


def fighting_by_year(*, panel: pd.DataFrame) -> list[list[int]]:
    """For each year the states with a conflict inside, and all states."""
    rows = panel[panel["state"] == 1]
    return [[int(str(year)), int((part["civil"] > 0).sum()), len(part)] for year, part in rows.groupby(by="year")]


def broken(*, panel: pd.DataFrame) -> dict[str, list[list[int]]]:
    """How often a new conflict followed a year of peace, since 1990 and since 2010: the starts and the years, for the first, second and third year of peace, the fourth and fifth, the sixth to tenth, any later one, and where there never was a conflict."""
    rows = panel[panel["state"] == 1].sort_values(by=["iso3", "year"])
    found: dict[str, list[list[int]]] = {"1990": [[0, 0] for _ in range(7)], "2010": [[0, 0] for _ in range(7)]}
    for _, part in rows.groupby(by="iso3"):
        calm: int | None = None
        for year, now, then in zip(part["year"], part["civil"] > 0, part["civil"].shift(periods=-1), strict=True):
            calm = 0 if now else None if calm is None else calm + 1
            if now or np.isnan(then):
                continue
            band = 6 if calm is None else calm - 1 if calm <= 3 else 3 if calm <= 5 else 4 if calm <= 10 else 5
            for since, counts in found.items():
                if year >= int(since):
                    counts[band] = [counts[band][0] + int(then > 0), counts[band][1] + 1]
    return found


def victories(*, raw: Path, panel: pd.DataFrame, start: int) -> dict[str, float | int]:
    """How often a fight between two states ended with a winner before the start (`closed`), by whether it was a war in its last year, and how much the stronger side wins it. Strength is output times income per person (Beckley 2018).

    The share comes from the last 35 years, like the endings inside countries, drawn toward the whole record as if by five more cases. Two sides that are one country today are left out."""
    rows = closed(raw=raw)
    rows = rows[(rows["type_of_conflict"] == 2) & (rows["year"] < start)]
    columns = ["side_a", "side_b", "side_a_2nd", "side_b_2nd"]
    power = (panel.set_index(["iso3", "year"])["gdp"] ** 2 * panel.set_index(["iso3", "year"])["pop"]).to_dict()
    named = codes(names=sorted({name for column in columns for side in rows[column].dropna() for name in names_in(side=str(side))}))
    ended: dict[str, list[tuple[int, bool]]] = {"war": [], "clash": []}
    ratios: list[float] = []
    for side_a, side_b, second_a, second_b, year, level, outcome in rows[[*columns, "year", "intensity_level", "outcome"]].itertuples(index=False):
        first = [[named[name] for name in names_in(side=str(side))] for side in (side_a, side_b)]
        if first[0][0] == first[1][0]:
            continue
        ended["war" if level == 2 else "clash"].append((int(year), outcome in (3, 4)))
        # Every state that sent troops counts with its side.
        sides = [own + [named[name] for name in names_in(side=second)] if isinstance(second, str) else own for own, second in zip(first, (second_a, second_b), strict=True)]
        sizes = [sum(power.get((iso3, year), 0.0) for iso3 in side) for side in sides]
        if outcome in (3, 4) and min(sizes) > 0:
            ratios.append(float(np.log(sizes[0] / sizes[1])) * (1 if outcome == 3 else -1))
    # The winner's strength over the loser's, once each way round so that neither side is favoured.
    model = LogisticRegression(C=1, fit_intercept=False, max_iter=5000, solver="newton-cholesky", tol=1e-10).fit(X=np.array([[ratio] for ratio in ratios] + [[-ratio] for ratio in ratios]), y=[True] * len(ratios) + [False] * len(ratios))
    result: dict[str, float | int] = {}
    for name, cases in ended.items():
        lately = [won for year, won in cases if year >= start - 35]
        usual = (sum(won for _, won in cases) + 0.5) / (len(cases) + 1)
        result |= {f"{name}Ended": len(cases), f"{name}Won": sum(won for _, won in cases), f"{name}LatelyEnded": len(lately), f"{name}LatelyWon": sum(lately), name: round(drawn_in(happened=sum(lately), among=len(lately), usual=usual), 4)}
    return {**result, "weighed": len(ratios), "larger": sum(ratio > 0 for ratio in ratios), "power": round(float(model.coef_[0][0]), 3)}


def comebacks(*, raw: Path, panel: pd.DataFrame, start: int) -> dict[str, dict[str, dict[str, float | int]] | dict[str, list[int | str]]]:
    """How much likelier a new conflict was in the ten years after each kind of ending than the fitted chance says, in the years before the start.

    Counted by country: a conflict ends when the country is at peace again. Both sides of the ratio get five imagined cases, so that a small record says little.
    What all endings together saw over what the fit expected comes off first: the fit already says how much a young peace weighs, and the factors only set the kinds of ending apart.
    Where rebels took the capital and others fought on the year after, a conflict is back at once: the engine ends the fighting with their victory.
    `last` is how the last conflict ended in each country at peace again for less than ten years at the start."""
    ended = closed_inside(raw=raw)
    # Where several ended in one year, the one that was settled most stands for them.
    order = ["agreement", "ceasefire", "government victory", "rebel victory", "low activity"]
    how = {(str(iso3), int(year)): min(part["how"], key=order.index) for (iso3, year), part in ended.groupby(by=["iso3", "year"])}
    rows = features(panel=panel, until=start).sort_values(by=["iso3", "year"])
    chance = chances(rows=rows, target=next(target for target in TARGETS if target.name == "onset"), start=start).to_dict()
    level = {(str(iso3), int(year)): float(civil) for iso3, year, civil in rows.loc[rows["state"] == 1, ["iso3", "year", "civil"]].itertuples(index=False)}
    counts = {name: [0, 0, 0.0] for name in order}
    fought_on = sum(level.get((str(iso3), int(year) + 1), 0) > 0 and year < start for iso3, year in ended.loc[ended["taken"], ["iso3", "year"]].itertuples(index=False))
    last: dict[str, list[int | str]] = {}
    for (iso3, year), civil in level.items():
        kind = how.get((iso3, year - 1)) or how.get((iso3, year))
        if civil > 0 or level.get((iso3, year - 1), 0) == 0 or year > start or kind is None:
            continue
        counts[kind][0] += 1
        if year > start - 10 and not any(level.get((iso3, at), 0) > 0 for at in range(year, start + 1)):
            last[iso3] = [year, kind]
        for at in range(year, min(year + 10, start)):
            if (iso3, at) not in chance:
                break
            counts[kind][2] += chance[(iso3, at)]
            if level.get((iso3, at + 1), 0) > 0:
                counts[kind][1] += 1
                break
    # What the fit expects in one year of a country at peace again for less than ten.
    usual = float(np.mean([value for (iso3, at), value in chance.items() if any(level.get((iso3, before), 0) > 0 for before in range(at - 10, at))]))
    counts["rebel victory"] = [count + fought_on * more for count, more in zip(counts["rebel victory"], (1, 1, usual), strict=True)]
    together = sum(back for _, back, _ in counts.values()) / sum(expected for _, _, expected in counts.values())
    return {"returns": {name: {"ended": ended_, "back": back, "expected": round(together * expected, 2), "times": round((back + 5) / (together * expected + 5), 3)} for name, (ended_, back, expected) in counts.items()}, "last": last}


def main() -> None:
    logging.getLogger(name="country_converter").setLevel(level=logging.CRITICAL)
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("--raw", "--panel", "--out", "--report"):
        parser.add_argument(name, type=Path, required=True)
    parser.add_argument("--alliances", type=Path, default=Path("src/data/world/alliances.json"))
    parser.add_argument("--table", type=Path)
    parser.add_argument("--starts", type=lambda text: years_of(text=text), help="fit these years only, for example 2000")
    options = parser.parse_args()
    starts: tuple[int, ...] = options.starts or STARTS
    panel = pd.read_csv(options.panel)
    rows = features(panel=panel).set_index(["iso3", "year"])
    # The same scores as they stood at each start: gaps are never filled from later years.
    libdem_at = {start: features(panel=panel, until=start).set_index(["iso3", "year"])["libdem"].to_dict() for start in starts}
    codes_kept = sorted({str(iso3) for iso3, _ in rows.index})
    fought = fights(raw=options.raw)
    lost = fought[~(fought["a"].isin(codes_kept) & fought["b"].isin(codes_kept))]
    near = {(min(a, b), max(a, b)) for a, b in pd.read_csv(options.panel.with_name("borders.csv"))[["a", "b"]].itertuples(index=False)}
    water = {(min(a, b), max(a, b)) for a, b in pd.read_csv(options.panel.with_name("near.csv"))[["a", "b"]].itertuples(index=False)}
    pairs = sorted(combinations(codes_kept, r=2))
    libdem, civil = rows["libdem"].to_dict(), rows["civil"].to_dict()
    strong = (rows["gdp"] ** 2 * rows["pop"]).to_dict()
    level = {(a, b, year): value for a, b, year, value in fought.itertuples(index=False)}
    state, bound = members(raw=options.raw), pacts(raw=options.raw)
    claimed = {pair: (since, until or 9999) for pair, since, until in claims()}
    touch = touching(today=near)

    def joined(x: str, y: str, year: int) -> bool:
        first, last = claimed.get(f"{min(x, y)}-{max(x, y)}", (9999, 0))
        return touch(x, y, year) or first <= year <= last

    # New fights since 2001 as UCDP files them, before `between.json` moves any: what the level would be set to without it.
    own = {(a, b, year) for a, b, year, _ in filed(raw=options.raw).itertuples(index=False) if a in codes_kept and b in codes_kept}
    begun_as_filed = sum((a, b, year - 1) not in own for a, b, year in own if year > 2000)
    begun_by = {(a, b): tuple(year for year in range(1946, 2026) if level.get((a, b, year), 0) > level.get((a, b, year - 1), 0)) for a, b in sorted({(a, b) for a, b, _ in level})}
    data = []
    for a, b in pairs:
        memory, age, last = 0.0, 0, 0
        for year in range(1950, 2026):
            now = level.get((a, b, year), 0)
            memory = memory * 0.95 + (0.25 if now else 0.0)
            # The years in a row at the level it stands at, and the last year of fighting.
            age = age + 1 if now and now == level.get((a, b, year - 1), 0) else int(now > 0)
            last = year if now else last
            border = float(joined(a, b, year))
            if not all(any(first <= year <= last for first, last in state.get(iso3, [])) for iso3 in (a, b)):
                continue
            data.append((a, b, year, age, now, level.get((a, b, year + 1), 0), tuple(first for first in begun_by.get((a, b), ()) if first <= year), float(touch(a, b, year)), float(memory > 0.02), min(1.0, memory), float(year - last <= 5), border, openness(pair=(a, b), border=border > 0, scores=(libdem[(a, year)], libdem[(b, year)])), float(civil[(a, year)] > 0 or civil[(b, year)] > 0), float(not border and (a in REACH or b in REACH)), float((a, b) in bound[year])))
    table = pd.DataFrame(data=data, columns=["a", "b", "year", "age", "level", "next", "begun", "land", "fought", "fresh", "just", *(name for name in INPUTS if name != "record")])
    table = table[table["year"] < 2025]
    if options.table:
        table.drop(columns=["begun"]).to_csv(options.table, index=False)
    distant_fights = far_from_home(raw=options.raw, inside=civil, coups=rows["coups"].to_dict(), border=joined)
    sets: dict[str, object] = {}
    decays: dict[int, int] = {}
    tried: dict[int, dict[str, float]] = {}
    lines = ["# How often two states start to fight", "", f"Written by `scripts/century/pairs.py`. {len(pairs)} pairs, 1950–2025. {len(fought)} pair-years of fighting since 1946.", "", "| Fitted up to | Scored on | Started | Expected | AUC | Log loss | Log loss, one rate for all |", "|---|---|---|---|---|---|---|"]
    for start in starts:
        known = table[table["year"] < start].copy()
        known["democracy"] = [openness(pair=(a, b), border=border > 0, scores=(libdem_at[start][(a, year)], libdem_at[start][(b, year)])) for a, b, year, border in known[["a", "b", "year", "border"]].itertuples(index=False)]
        calm = known[known["level"] == 0]
        fit, versions = fitted(rows=calm)
        model, decay = fit.model, fit.decay
        decays[start] = decay
        if not options.starts:
            tried[start] = {**compared(rows=calm, water=water), **versions, "chosen": round(fit.likely, 1)}

        def expected(*, rows: pd.DataFrame, fit: Fit = fit) -> np.ndarray:
            return fit.model.predict_proba(X=at_decay(rows=rows, decay=fit.decay, ceiling=fit.ceiling, own=fit.own))[:, 1]

        # Wars between states have become rarer. The level follows the last 25 years before the start, the pattern follows them all.
        recent = calm[calm["year"] >= start - 25]
        lately = float((recent["next"] > 0).sum() / expected(rows=recent).sum())
        going, every = known[known["level"] == 1], known[known["level"] == 2]
        # Wars against a giant are counted apart: how many of their years were the last. Strength is output times income per person, as in `victories`.
        times = [abs(np.log(strong[(a, year)] / strong[(b, year)])) if f"{a}-{b}" not in ARMED else 0.0 for a, b, year in every[["a", "b", "year"]].itertuples(index=False)]
        hot, giants = every[np.array(times) < np.log(GIANT)], every[np.array(times) >= np.log(GIANT)]
        begun = calm[calm["next"] > 0]
        # A fight that outlives its first year usually lasts: the chance that it ends, in its first year and in any later one.
        (small, smaller), (young, long) = (tuple(part[age] for age in (part["age"] == 1, part["age"] > 1)) for part in (going, hot))
        # Shares with one imagined case of each kind, so that a small record never gives a zero.
        # Who fights far from home: every such fight before the start, against states and beside their rebels.
        distant, faced = calm[calm["across"] == 1], [one for one in distant_fights if one.year < start]
        likely = pd.Series(data=expected(rows=distant), index=distant.index)
        # France and the United Kingdom go where they once ruled. What each expects is counted after that, so each keeps its own record.
        less, (once, never), strange = stranger(faced=faced, distant=distant, likely=likely)
        likely = likely.where(cond=~strange, other=likely * less)
        sent, drawn = sent_of(fought={power: sum(one.power == power for one in faced) for power in REACH}, likely={power: float(likely[(distant["a"] == power) | (distant["b"] == power)].sum()) for power in REACH})
        # The share of the states fought far from home that had no reason to show. The files of today name quarrels, and with those every fight on record has one. For a start in the past nobody has written them down.
        bare = [one for one in faced if not one.reasons and not (start == STARTS[-1] and (one.power, one.target, one.year) in QUARRELS)]
        sets[str(start)] = {
            "sent": sent,
            "drawn": drawn,
            "strangers": {"less": less, "ruled": once, "never": never},
            "quiet": round(len(bare) / len(faced), 4),
            "base": round(float(model.intercept_[0] + np.log(lately)), 5),
            "decay": decay,
            "ceiling": fit.ceiling,
            "own": {OWN: round(float(model.coef_[0][len(INPUTS)]), 5)} if fit.own else {},
            "weights": {name: round(float(weight), 5) for name, weight in zip(INPUTS, model.coef_[0][: len(INPUTS)], strict=True)},
            # Fights grow into wars less often than they did. The last 25 years count in full, and the whole record as five more cases.
            "warAtOnce": lately_of(rows=begun, start=start),
            "rise": lately_of(rows=going, start=start),
            "fade": [round(float(((part["next"] == 0).sum() + 0.5) / (len(part) + 1)), 4) for part in (small, smaller)],
            "cool": round(float(((hot["next"] == 1).sum() + 0.5) / (len(hot) + 1)), 4),
            "stop": round(float(((hot["next"] == 0).sum() + 0.5) / (len(hot) + 1)), 4),
            "giant": {"years": len(giants), "last": int((giants["next"] < 2).sum()), "over": round(float(((giants["next"] < 2).sum() + 0.5) / (len(giants) + 1)), 4)},
            "over": [round(float(((part["next"] < 2).sum() + 0.5) / (len(part) + 1)), 4) for part in (young, long)],
            "borne": borne(raw=options.raw, panel=panel, near=near | water, start=start),
            "started": int(len(begun)), "years": int(start - 1950),
        }
        new = table[(table["year"] >= start) & (table["level"] == 0)]
        if len(new) and not options.starts:
            guess = (expected(rows=new) * lately).clip(max=0.9)
            happened = (new["next"] > 0).to_numpy()
            flat = np.full(shape=len(new), fill_value=float((calm["next"] > 0).mean()))
            lines.append(f"| {start} | {start}–2025 | {happened.sum()} | {guess.sum():.1f} | {roc_auc_score(y_true=happened, y_score=guess):.3f} | {log_loss(y_true=happened, y_pred=guess):.5f} | {log_loss(y_true=happened, y_pred=flat):.5f} |")
    lines += ["", f"Left out because one side is not among the 177 countries: {len(lost)} pair-years ({', '.join(sorted(set(lost['a'] + '-' + lost['b'])))})." if len(lost) else "", ""]
    # What each pair has behind it at a start: its fights, each worth less the longer ago it began.
    behind = {
        str(start): {f"{a}-{b}": round(value, 4) for a, b in pairs for value in [record_of(begun=begun_by.get((a, b), ()), year=start, decay=float(decays[start]))] if value > 0.005}
        for start in starts
    }
    if not options.starts:
        for name, part in (("a land border or a claim", table[table["border"] == 1]), ("one of the five and neither", table[table["across"] == 1]), ("neither", table[(table["border"] == 0) & (table["across"] == 0)]), ("a defence pact between them", table[table["allied"] == 1])):
            quiet = part[part["level"] == 0]
            lines.append(f"- Pairs with {name}: {len(quiet)} pair-years, {int((quiet['next'] > 0).sum())} starts, {float(expected(rows=quiet).sum()):.1f} by the model fitted up to 2025.")
        lines += ["", "Every way of counting past fights and contact that was tried, by the log-likelihood of the starts it was fitted on (closer to zero is better):", "", f"| | {' | '.join(f'to {start}' for start in tried)} |", f"|---|{'---|' * len(tried)}"]
        ways = list(dict.fromkeys(name for each in tried.values() for name in each if not name.startswith("chosen")))
        lines += [f"| {name} | {' | '.join(f'{each[name]:.1f}' for each in tried.values())} |" for name in ways]
        lines += [f"| chosen: log(1 + fights begun), fading over {', '.join(str(decays[start]) for start in tried)} years | {' | '.join(f'{each["chosen"]:.1f}' for each in tried.values())} |", ""]
        # Whether the fit makes a pair that has fought often fight again as often as it did.
        table["count"] = [sum(1 for at in begun if at <= year and level.get((a, b, at - 1), 0) == 0) for a, b, begun, year in table[["a", "b", "begun", "year"]].itertuples(index=False)]
        quiet = table[(table["level"] == 0) & (table["count"] > 0)]
        quiet = quiet.assign(likely=expected(rows=quiet), apart=quiet["a"] + "-" + quiet["b"] == OWN)
        lines += ["How often a pair at peace began another fight, and how often the fit up to 2025 says:", "", "| After | Pair-years | Fights | By the fit |", "|---|---|---|---|"]
        for name, part in (("a first fight", quiet[quiet["count"] == 1]), ("a second", quiet[quiet["count"] == 2]), ("a third or a later one", quiet[(quiet["count"] >= 3) & ~quiet["apart"]]), ("a third or a later one, India and Pakistan", quiet[(quiet["count"] >= 3) & quiet["apart"]])):
            lines.append(f"| {name} | {len(part)} | {int((part['next'] > 0).sum())} | {float(part['likely'].sum()):.1f} |")
        lines.append("")
        scores = rows["libdem"].to_dict()
        lines += [f"The {len(distant_fights)} fights of the five since 1951 against a state that they neither border nor quarrel with over land or waters:", "", "| Year | Power | State | Its democracy the year before | What stood behind it |", "|---|---|---|---|---|"]
        lines += [f"| {one.year} | {one.power} | {one.target} | {scores[(one.target, one.year - 1)]:.2f} | {', '.join(one.reasons) or '[{}]({})'.format(*QUARRELS[(one.power, one.target, one.year)])} |" for one in distant_fights]
        lines.append("")
    fighting = {str(start): {f"{a}-{b}": int(level[(a, b, start)]) for a, b in pairs if (a, b, start) in level} for start in starts}
    # The year in which a fight under way at a start reached the level it stood at.
    since = {str(start): {name: next(year for year in range(start, 1944, -1) if level.get((*name.split("-"), year - 1), 0) < now) for name, now in fighting[str(start)].items()} for start in starts}
    kept: dict[str, dict[str, object]] = json.loads(options.out.read_text()) if options.starts else {"since": {}, "sets": {}, "past": {}, "fighting": {}, "pacts": {}, "toll": {}, "spent": {}, "fallen": {}, "ends": {}}
    alliances: list[dict[str, list[str]]] = json.loads(options.alliances.read_text())["alliances"]
    named = {f"{a}-{b}" for alliance in alliances if str(alliance["name"]).startswith(DEFENCE) for a, b in combinations(sorted(alliance["members"]), r=2)}
    # Correlates of War asks that its tables are not passed on, so only the fitted weight is kept from them. Today's pacts come from Wikipedia's list, those of the starts in the past are typed (`BLOCS`).
    bound_now = {str(start): sorted(named) if start == STARTS[-1] else [f"{a}-{b}" for a, b in sorted(bound_at(year=start) & set(pairs))] for start in starts}
    toll = {str(start): {f"{a}-{b}": deaths for (a, b), deaths in dead_between(raw=options.raw, year=start).items() if (a, b) in set(pairs)} for start in starts if start >= 1989}
    # All its dead since it reached that level: what a war under way has cost when the run begins.
    spent = {str(start): {name: total for name, first in since[str(start)].items() for total in [sum(dead_between(raw=options.raw, year=year).get((name[:3], name[4:]), 0) for year in range(max(1989, first), start + 1))] if total > 0} for start in starts if start >= 1989}
    merged = {name: dict(sorted((kept.get(name, {}) | new).items())) for name, new in (("sets", sets), ("past", behind), ("fighting", fighting), ("since", since), ("pacts", bound_now), ("toll", toll), ("spent", spent), ("fallen", {str(start): fallen(raw=options.raw, panel=panel, start=start) for start in starts}), ("ends", {str(start): endings(raw=options.raw, panel=panel, start=start) | comebacks(raw=options.raw, panel=panel, start=start) | {"between": victories(raw=options.raw, panel=panel, start=start)} for start in starts}))}
    options.out.write_text(data=json.dumps(obj={**merged, "met": met(raw=options.raw, kept=set(codes_kept)), "filed": begun_as_filed, "takeovers": takeovers(raw=options.raw, codes_kept=codes_kept), "broken": broken(panel=panel), "shares": fighting_by_year(panel=panel), "near": [f"{a}-{b}" for a, b in pairs if (a, b) in near or (a, b) in water], "land": [f"{a}-{b}" for a, b in pairs if (a, b) in near], "gone": [[f"{a}-{b}", last] for (a, b), last in sorted(GONE.items())], "claims": claims(), "ruled": [f"{min(power, state)}-{max(power, state)}" for power, states in ruled().items() for state in sorted(states)]}, separators=(",", ":")) + "\n")
    if options.starts:
        return
    options.report.write_text(data="\n".join(lines))
    print("\n".join(lines))
    print(json.dumps(obj=sets, indent=0)[:1800])
    print(fighting)


if __name__ == "__main__":
    main()
