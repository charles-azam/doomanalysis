# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5", "scipy==1.16.3"]
# ///
"""How health goes with income, as each start knew it: the healthiest countries at each income, and how child deaths slow where they are few.

uv run scripts/century/income_health.py --panel <panel.csv> --out src/data/century/edges.json

The edge is a quantile regression: the line, by income and by time, that 99 country-years in 100 stay behind, with a bend at $3,000. Each start draws it on the years from 1960 up to its own.
How long it goes on rising is tried on the years after the seven past starts, by income: under $3,000 its rise fades within some decades, over $8,000 it does not.
Child deaths also follow growth: over twenty years they fell faster in countries that outgrew the others, whatever their level and their wars. Each start fits by how much on the spans that end by it.
The slowing is read from falls of child deaths over five years, told as pace / (1 + s / deaths) with a pace for each five years, in the 35 years before the start.
The typical pace is that of the middle country over the 20 years before a start: the engine draws how much of it a century takes.
fit.py takes its slowing from here, the engine both. Printed as well, and used by nothing: how fast a country comes back towards the health that goes with its income.
"""

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
from numpy.typing import NDArray
from scipy.optimize import linprog
from scipy.sparse import csr_matrix, hstack, identity

Table = NDArray[np.float64]
STARTS = (1980, 1985, 1990, 1995, 2000, 2005, 2010, 2025)
# The last year whose life tables rest on counts of the dead, and the first year of the edge.
COUNTED, FIRST = 2023, 1960
# Dollars a person: under the first the edge bends and stops rising, over the second it rises as before. The rise that fades halves in as many years. As in the engine.
NONE, FULL, HALF = 3_000, 8_000, 20
# The other half-lives tried, in years. The last is a rise that never fades.
HALVES = (5, 10, 20, 40, np.inf)
# Over how many years child deaths are set against growth.
SPAN = 20


def distance_of(*, income: Table, health: Table) -> Table:
    """How far each country lies from the curve of its year."""
    away = np.full_like(health, fill_value=np.nan)
    for k in range(health.shape[1]):
        known = ~np.isnan(income[:, k]) & ~np.isnan(health[:, k])
        if known.sum() < 60:
            continue
        curve = np.column_stack(tup=[np.ones(shape=known.sum()), income[known, k], income[known, k] ** 2])
        away[known, k] = health[known, k] - curve @ np.linalg.lstsq(a=curve, b=health[known, k], rcond=None)[0]
    return away


def pull_of(*, income: Table, health: Table, civil: Table, first: int, last: int, start: int) -> tuple[float, float]:
    """The share of the distance that goes each year, and its standard error."""
    away = distance_of(income=income, health=health)
    rows: list[Table] = []
    for k in range(first - start, last - start):
        change = (health[:, k + 5] - health[:, k]) / 5
        kept = ~np.isnan(change) & ~np.isnan(away[:, k]) & (civil[:, k : k + 6].max(axis=1) < 2)
        rows.append(np.column_stack(tup=[np.full(shape=kept.sum(), fill_value=k), health[kept, k], health[kept, k] ** 2 / 100, away[kept, k], change[kept], np.where(kept)[0]]))
    data = np.vstack(tup=rows)
    years = np.column_stack(tup=[(data[:, 0] == k).astype(np.float64) for k in np.unique(ar=data[:, 0])])
    x = np.column_stack(tup=[years, data[:, 1:4]])
    weights = np.linalg.lstsq(a=x, b=data[:, 4], rcond=None)[0]
    left = data[:, 4] - x @ weights
    inverse = np.linalg.pinv(a=x.T @ x)
    scores = np.vstack(tup=[x[data[:, 5] == country].T @ left[data[:, 5] == country] for country in np.unique(ar=data[:, 5])])
    return float(weights[-1]), float(np.sqrt((inverse @ scores.T @ scores @ inverse)[-1, -1]))


def edge_shape(*, income: Table, decades: Table) -> Table:
    """The terms of the edge: income as ln(dollars) − 9, decades since 2000, the two together, and how far income lies under the bend."""
    return np.column_stack(tup=[np.ones(shape=income.shape), income, decades, income * decades, np.minimum(0, income + 9 - np.log(NONE))])


def risen(*, income: Table, ahead: Table, half: float, everywhere: bool = False) -> Table:
    """How many years of its rise the edge has made so many years after a start: all of them where income is high, and fewer and fewer where it is low, or `everywhere`."""
    rising = np.clip((income + 9 - np.log(NONE)) / np.log(FULL / NONE), 0, 1) * float(not everywhere)
    fading = ahead if np.isinf(half) else half / np.log(2) * (1 - 0.5 ** (ahead / half))
    return rising * ahead + (1 - rising) * fading


def missed(*, line: Table, income: Table, years: Table, health: Table, start: int, half: float, everywhere: bool) -> Table:
    """How far each later country-year misses the edge, counted as a line for 99 in 100 counts it."""
    beyond = health - edge_shape(income=income, decades=(start - 2000 + risen(income=income, ahead=years - start, half=half, everywhere=everywhere)) / 10) @ line
    return np.where(beyond > 0, 0.99 * beyond, -0.01 * beyond)


def under(*, terms: Table, health: Table) -> Table:
    """The weights of the line that 99 points in 100 stay under. `health` is turned so that more is better."""
    share, (rows, size) = 0.99, terms.shape
    cost = np.concatenate([np.zeros(shape=2 * size), np.full(shape=rows, fill_value=share), np.full(shape=rows, fill_value=1 - share)])
    held = hstack(blocks=[csr_matrix(terms), csr_matrix(-terms), identity(n=rows), -identity(n=rows)]).tocsc()
    found: Table = linprog(c=cost, A_eq=held, b_eq=health, bounds=(0, None), method="highs").x
    return found[:size] - found[size : 2 * size]


def edge_of(*, income: Table, decades: Table, health: Table) -> Table:
    """The edge of all countries as one line, then its bend on the poor alone, so that they do not turn the line of the rich."""
    terms = edge_shape(income=income, decades=decades)
    line = under(terms=terms[:, :4], health=health)
    poor = terms[:, 4] < 0
    return np.append(arr=line, values=under(terms=terms[poor, 4:], health=health[poor] - terms[poor, :4] @ line))


def edge_at(*, name: str, income: Table, health: Table, years: Table, start: int, tried: list[Table]) -> list[float]:
    """The edge on the years up to a start, and how many of the country-years after it pass it."""
    at, k = np.where(~np.isnan(income) & ~np.isnan(health) & (years >= FIRST))
    x, decades, y, seen = income[at, k], (years[k] - 2000) / 10, health[at, k], years[k] <= min(start, COUNTED)
    line = edge_of(income=x[seen], decades=decades[seen], health=y[seen])
    after = 10 * decades[~seen] + 2000
    later = y[~seen] > edge_shape(income=x[~seen], decades=(start - 2000 + risen(income=x[~seen], ahead=after - start, half=HALF)) / 10) @ line
    if start < STARTS[-1]:
        tried.append(np.array(object=[[missed(line=line, income=x[~seen][part], years=after[part], health=y[~seen][part], start=start, half=half, everywhere=rich).mean() for half in HALVES] for rich, part in ((False, x[~seen] + 9 < np.log(5_000)), (True, x[~seen] + 9 >= np.log(FULL)))]))
    passed = f", {100 * later.mean():.1f}% of the {later.size} later ones pass it" if later.size else ""
    print(f"{start} {name}, the edge: {line[0]:.3f} {line[1]:+.3f} s {line[2]:+.3f} t {line[3]:+.3f} s t {line[4]:+.3f} b, from {int(seen.sum())} country-years{passed}")
    return [round(float(value), 4) for value in line]


def slowing_of(*, child: Table, civil: Table, years: Table, start: int) -> float:
    """Falls over five years as pace / (1 + s / deaths), with a pace for each period: the s that fits best. Prints those that fit nearly as well."""
    last = min(start, COUNTED)
    rows: list[Table] = []
    for end in range(last, start - 35, -5):
        k = int(np.flatnonzero(years == end - 5)[0]) if end - 5 >= years[0] else -1
        if k < 0:
            break
        kept = ~np.isnan(child[:, k]) & ~np.isnan(child[:, k + 5]) & (np.nan_to_num(x=civil[:, k : k + 6]).max(axis=1) < 2)
        rows.append(np.column_stack(tup=[np.full(shape=kept.sum(), fill_value=k), child[kept, k], np.log(child[kept, k + 5] / child[kept, k]) / 5]))
    data = np.vstack(tup=rows)
    tried = np.arange(start=0, stop=10, step=0.1)
    misses: list[float] = []
    for slow in tried:
        x = np.column_stack(tup=[(data[:, 0] == k) / (1 + slow / data[:, 1]) for k in np.unique(ar=data[:, 0])])
        misses.append(float(np.sum((data[:, 2] - x @ np.linalg.lstsq(a=x, b=data[:, 2], rcond=None)[0]) ** 2)))
    missed = np.array(misses)
    near = tried[missed < missed.min() * (1 + 4 / data.shape[0])]
    print(f"{start} child deaths: a fall is divided by 1 + {tried[missed.argmin()]:.1f} / deaths, 95% range {near.min():.1f} to {near.max():.1f}, from {data.shape[0]} spans of five years")
    return round(float(tried[missed.argmin()]), 1)


def typical_of(*, child: Table, years: Table, start: int) -> float:
    """The yearly change of the logarithm of child deaths in the middle country, over the 20 years that end by the start."""
    last = int(np.flatnonzero(years == min(start, COUNTED))[0])
    pace = round(float(np.nanmedian(np.log(child[:, last] / child[:, last - SPAN]) / SPAN)), 4)
    print(f"{start} child deaths: {100 * pace:+.2f}% a year in the middle country, over {SPAN} years")
    return pace


def follow_of(*, name: str, income: Table, health: Table, civil: Table, years: Table, start: int) -> float:
    """How the yearly change of health follows a country's growth beyond that of the others, over the spans of twenty years that end by the start, with its level and its years at war told apart. Countries drawn together give the standard error."""
    last, rows = int(np.flatnonzero(years == min(start, COUNTED))[0]), []
    for end in range(last, int(np.flatnonzero(years == FIRST)[0]) + SPAN - 1, -5):
        table = np.column_stack(tup=[(health[:, end] - health[:, end - SPAN]) / SPAN, (income[:, end] - income[:, end - SPAN]) / SPAN, health[:, end - SPAN], (np.nan_to_num(x=civil[:, end - SPAN + 1 : end + 1]) == 2).mean(axis=1)])
        kept = ~np.isnan(table).any(axis=1)
        rows.append(np.column_stack(tup=[table[kept] - table[kept].mean(axis=0), np.flatnonzero(kept)]))
    data = np.vstack(tup=rows)
    x, places = data[:, 1:4], data[:, 4]
    weights = np.linalg.lstsq(a=x, b=data[:, 0], rcond=None)[0]
    left, inverse = data[:, 0] - x @ weights, np.linalg.inv(a=x.T @ x)
    scores = np.vstack(tup=[x[places == place].T @ left[places == place] for place in np.unique(ar=places)])
    print(f"{start} {name}: {weights[0]:+.3f} for each point of growth beyond the others, standard error {np.sqrt((inverse @ scores.T @ scores @ inverse)[0, 0]):.3f}, from {len(rows)} spans of {SPAN} years")
    return round(float(weights[0]), 4)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("--panel", "--out"):
        parser.add_argument(name, type=Path, required=True)
    options = parser.parse_args()
    panel = pd.read_csv(options.panel)
    income, life, child, civil = (panel.pivot(index="iso3", columns="year", values=name) for name in ("gdp", "life", "child", "civil"))
    years = income.columns.to_numpy(dtype=float)
    richer, lives, deaths, fought = (table.to_numpy(dtype=float) for table in (np.log(income) - 9, life, child, civil))
    for name, health in (("life expectancy", lives), ("child deaths", np.log(deaths))):
        for first, last in ((1960, 2018), (1960, 1980), (1980, 2000), (2000, 2018)):
            pull, error = pull_of(income=richer, health=health, civil=fought, first=first, last=last, start=int(years[0]))
            print(f"{name}, {first} to {last}: {100 * pull:+.2f}% of the distance a year, standard error {100 * error:.2f}")
    tried: dict[str, list[Table]] = {"life expectancy": [], "child deaths": []}
    found: dict[str, dict[str, float | list[float]]] = {}
    for start in STARTS:
        follow_of(name="life expectancy", income=richer, health=lives, civil=fought, years=years, start=start)
        found[str(start)] = {
            "life": edge_at(name="life expectancy", income=richer, health=lives, years=years, start=start, tried=tried["life expectancy"]),
            "child": [round(-value, 4) for value in edge_at(name="child deaths", income=richer, health=-np.log(deaths), years=years, start=start, tried=tried["child deaths"])],
            "slowing": slowing_of(child=deaths, civil=fought, years=years, start=start),
            "follow": follow_of(name="child deaths", income=richer, health=np.log(deaths), civil=fought, years=years, start=start),
            "typical": typical_of(child=deaths, years=years, start=start),
            "until": start,
        }
    for name, losses in tried.items():
        for at, said in enumerate(("under $5,000", f"over ${FULL:,}")):
            print(f"{name} {said}, how badly the edge misses later years if its rise halves every {', '.join(f'{half:g}' for half in HALVES)} years: {', '.join(f'{100 * loss:.2f}' for loss in np.sum(a=losses, axis=0)[at])}")
    options.out.write_text(data=json.dumps(obj=found, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
