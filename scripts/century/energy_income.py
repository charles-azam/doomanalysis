# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5"]
# ///
"""What each start knew of the world's energy: how the energy a person uses answers income, how much goes through power stations, how much of the power is clean and at what pace that moved.

uv run scripts/century/energy_income.py --raw <raw> --panel <panel.csv> --out src/data/century/energy.json

Income. Each country is taken over spans of ten years that end with the start and go back to 1965. The yearly change of its energy per person is set against the yearly growth of
its income per person, its level of income, and the two together. A country counts by the square root of the energy it used, so that neither China and the United States nor the many
small countries decide alone. The trend is then set so that the rule gives the world of these spans back. The same is done for a rule in which energy answers income alike at every
level: the fit cannot tell the two apart, and the engine draws where between them a century lies. Under a million people, or without both years, a country is left out.
Countries at one income use much the same energy: each year has a line, every country counting alike. One that is poorer than POOR and stands under the line of the first year of a span
comes up to it, and both rules hold that pace. Richer ones do not: over that income the pace is nothing within its error from 2025. The line falls as it did over the forty years before the start.

Power. Energy is counted as the Energy Institute counts it, a clean kilowatt-hour as the fuel that would have made it. A start before 2025 takes the shares of its own year.
Its clean share of power goes on at half the pace, in log-odds, of the ten years before: a share between nothing and all cannot keep any pace. How far it may stray is what the same rule
missed from the earlier starts, up to that year, and never less than the pace itself. From 2025 the pace lies between the two scenarios of the International Energy Agency, by judgment.
Its spread is what the rule missed from the seven starts. `record` holds what came, for the replay, how fast the rich countries came to need less energy for their output,
and what the rule of each past start makes of the incomes that came after it (`fed`): whether it saves too fast is then a matter of energy alone.
"""

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
from numpy.typing import NDArray

Table = NDArray[np.float64]
Rule = dict[str, float | list[float]]
STARTS = (1980, 1985, 1990, 1995, 2000, 2005, 2010, 2025)
SPAN, FIRST = 10, 1965
# Dollars a person. Split at 5,000, 12,000 and 25,000, countries under the line came up to it by 4.1, 4.3 and 4.3% of the distance a year to 2024 (errors 0.5, 1.0 and 0.9), and by 0.4% (0.9) over 25,000.
POOR = 25_000
# Power made in the world before the file counts it (from 1985 on), in terawatt-hours, and the parts of it from coal, oil, gas and clean sources.
# 1973: International Energy Agency, Key World Energy Statistics 2009, page 24. 1980: Energy Information Administration, Annual Energy Review 2003, table 11.16, whose count leaves out
# what power stations use themselves, 5% in 1990 (11,340 against 11,961 terawatt-hours); its fossil power is split as in 1973.
EARLY = {1973: (6116.0, 0.383, 0.247, 0.121, 0.249), 1980: (8040.5 * 11961 / 11340, 0.695 * 0.510, 0.695 * 0.329, 0.695 * 0.161, 0.305)}
# Tonnes of carbon dioxide for each megawatt-hour of heat from coal, oil and gas (IPCC 2006 guidelines, table 1.4).
CARBON = (0.341, 0.264, 0.202)
# World Energy Outlook 2026, tables A.1a, A.3a and A.4a: the world of 2025. The yearly pace of clean power lies between its two scenarios, by judgment.
TODAY: Rule = {"wired": 0.41, "cleanTrend": 0.053, "fuels": 0.594, "burned": 0.282, "steady": 0.124, "added": 0.247, "plants": 0.41}


def odds(*, share: float) -> float:
    return float(np.log(share / (1 - share)))


def fit(*, rows: Table, levels: bool) -> tuple[Table, Table]:
    """Trend, trend by income, share of growth, share by income, pace towards the line; and their standard errors. Without `levels` income changes neither of the first two, and both stay at zero."""
    level, grown, change, size = rows[:, 1] * float(levels), rows[:, 2], rows[:, 3], np.sqrt(rows[:, 4])
    x = np.column_stack(tup=[np.ones(shape=len(rows)), level, grown, level * grown, rows[:, 5]])
    weights = np.linalg.lstsq(a=x * np.sqrt(size)[:, None], b=change * np.sqrt(size), rcond=None)[0]
    left = (change - x @ weights) * size
    inverse = np.linalg.pinv(a=x.T @ (x * size[:, None]))
    scores = np.vstack(tup=[x[rows[:, 0] == country].T @ left[rows[:, 0] == country] for country in np.unique(ar=rows[:, 0])])
    return weights, np.sqrt(np.diag(v=inverse @ scores.T @ scores @ inverse))


def lineOf(*, wide: dict[str, pd.DataFrame], year: int, only: pd.Index | None = None) -> tuple[float, float, pd.Index]:
    """The energy a country uses at each income, in logarithms: the level at ln(income) = 9, in kilowatt-hours a person, and the slope. Every country of a million people counts alike."""
    table = pd.DataFrame(data={name: frame[year] for name, frame in wide.items()}).dropna()
    table = table[(table["pop"] >= 1e6) & (table["energy"] > 0)]
    table = table if only is None else table[table.index.isin(values=only)]
    slope, level = np.polyfit(x=np.log(table["gdp"]) - 9, y=np.log(table["energy"] * 1e9), deg=1)
    return float(level), float(slope), table.index


def answers(*, panel: pd.DataFrame, start: int) -> Rule:
    """The two rules of energy and income, from the spans that end with the start."""
    last = min(start, int(panel.dropna(subset=["energy"])["year"].max()))
    ends = [year for year in range(last, FIRST + SPAN - 1, -SPAN)]
    wide = {name: panel.pivot(index="iso3", columns="year", values=name) for name in ("pop", "gdp", "energy")}
    spans: list[pd.DataFrame] = []
    for end in ends:
        table = pd.DataFrame(data={f"{name}{at}": frame[year] for name, frame in wide.items() for at, year in ((0, end - SPAN), (1, end))}).dropna()
        level, slope, _ = lineOf(wide=wide, year=end - SPAN)
        spans.append(table[(table["energy0"] > 0) & (table["energy1"] > 0)].assign(
            grown=lambda rows: np.log(rows["gdp1"] / rows["gdp0"]), level=lambda rows: np.log(rows["gdp0"] * rows["gdp1"]) / 2 - 9,
            short=lambda rows, level=level, slope=slope: np.minimum(0, np.log(rows["energy0"] * 1e9) - level - slope * (np.log(rows["gdp0"]) - 9)) * (rows["level"] + 9 < np.log(POOR)),
        ))
    known = pd.concat(objs=spans).reset_index()
    kept = known[(known["pop0"] >= 1e6) & (known["grown"].abs() < 0.12 * SPAN)]
    rows = np.column_stack(tup=[pd.factorize(values=kept["iso3"])[0], kept["level"], kept["grown"] / SPAN, np.log(kept["energy1"] / kept["energy0"]) / SPAN, kept["pop1"] * kept["energy1"], kept["short"]]).astype(np.float64)
    found: Rule = {"spans": len(rows), "since": ends[-1] - SPAN}
    for name, levels in (("less", True), ("alike", False)):
        weights, errors = fit(rows=rows, levels=levels)
        missed = 0.0
        for table in spans:
            said = float((table["pop1"] * table["energy0"] * np.exp(SPAN * (weights[0] + weights[1] * table["level"] + weights[4] * table["short"]) + (weights[2] + weights[3] * table["level"]) * table["grown"])).sum())
            missed += float(np.log(float((table["pop1"] * table["energy1"]).sum()) / said))
        trend = float(weights[0]) + missed / (SPAN * len(spans))
        print(
            f"{start} {name}: {len(rows)} spans since {ends[-1] - SPAN}. Trend {100 * weights[0]:+.2f}% a year ({100 * errors[0]:.2f}), {100 * trend:+.2f}% to give the world back, {100 * weights[1]:+.2f} ({100 * errors[1]:.2f}) by income;",
            f"1% of growth brings {weights[2]:.3f}% ({errors[2]:.3f}) {weights[3]:+.3f} ({errors[3]:.3f}) by income. A poor country under the line comes up by {-100 * weights[4]:.2f}% ({100 * errors[4]:.2f}) of the distance a year",
        )
        found[name] = [round(value, 4) for value in (trend, float(weights[1]), float(weights[2]), float(weights[3]), -float(weights[4]))] if levels else [round(trend, 4), round(float(weights[2]), 3), round(-float(weights[4]), 4)]
    # The line at the start, and its yearly fall over the forty years before, at the income of the middle of the world: the same countries in both years.
    first = max(FIRST + 5, last - 40)
    both = lineOf(wide=wide, year=first)[2].intersection(other=lineOf(wide=wide, year=last)[2])
    (then, steep, _), (now, flat, _) = (lineOf(wide=wide, year=year, only=both) for year in (first, last))
    level, slope, _ = lineOf(wide=wide, year=last)
    found["line"] = [round(value, 4) for value in (level, slope, max(0.0, (then - now + steep - flat) / (last - first)))]
    print(f"{start} line: {np.exp(level):,.0f} kilowatt-hours at $8,100, to the power {slope:.2f} of income, falling {100 * (then - now + steep - flat) / (last - first):.2f}% a year since {first} ({len(both)} countries)")
    return found


def between(*, points: dict[int, float], year: int) -> float:
    """A share in a year between two that are known, on the line that joins their log-odds."""
    if year in points:
        return points[year]
    before, after = max(at for at in points if at < year), min(at for at in points if at > year)
    first, last = odds(share=points[before]), odds(share=points[after])
    return float(1 / (1 + np.exp(-(first + (last - first) * (year - before) / (after - before)))))


def shares(*, world: pd.DataFrame, year: int) -> Rule:
    """How the world's energy divided in a year: the share through power stations, the parts of the supply and the share of carbon from power stations.
    A clean unit counts as 1.4 where the supply is told, as the agency counts it. Coal, oil and gas are taken to make power equally well, and plants that sell heat are not seen."""
    row = world.loc[year]
    rate = float(row["nuclear_consumption"] / row["nuclear_electricity"])
    made, coal, oil, gas = (EARLY[year][0], *(EARLY[year][0] * part for part in EARLY[year][1:4])) if year in EARLY else (float(row[name]) for name in ("electricity_generation", "coal_electricity", "oil_electricity", "gas_electricity"))
    burnt = [float(row[f"{name}_consumption"]) for name in ("coal", "oil", "gas")]
    heat, clean = [rate * part for part in (coal, oil, gas)], made - coal - oil - gas
    supply = sum(burnt) + 1.4 * clean
    return {
        "wired": rate * made / float(row["primary_energy_consumption"]), "fuels": (sum(burnt) - sum(heat)) / supply, "burned": sum(heat) / supply, "steady": 1.4 * clean / supply, "added": 1.4 * made / supply,
        "plants": sum(part * each for part, each in zip(heat, CARBON, strict=True)) / sum(part * each for part, each in zip(burnt, CARBON, strict=True)),
    }


def savings(*, panel: pd.DataFrame) -> list[dict[str, float]]:
    """Countries of a million people and over POOR dollars a person at the start of 25 years, taken together: the yearly fall of their energy for each unit of output and the yearly growth of their income, in per cent."""
    wide = {name: panel.pivot(index="iso3", columns="year", values=name) for name in ("pop", "gdp", "energy")}
    found: list[dict[str, float]] = []
    for since in range(1970, int(panel.dropna(subset=["energy"])["year"].max()) - 24):
        rows = pd.DataFrame(data={f"{name}{at}": frame[year] for name, frame in wide.items() for at, year in ((0, since), (1, since + 25))}).dropna()
        rich = rows[(rows["pop0"] >= 1e6) & (rows["gdp0"] > POOR)]
        output, energy, people = ([float((rich[f"{name}{at}"] * rich[f"pop{at}"]).sum()) if name != "pop" else float(rich[f"pop{at}"].sum()) for at in (0, 1)] for name in ("gdp", "energy", "pop"))
        found.append({"from": since, "countries": len(rich), "fall": round(4 * float(np.log(output[1] / output[0] / (energy[1] / energy[0]))), 2), "growth": round(4 * float(np.log(output[1] / output[0] / (people[1] / people[0]))), 2)})
    return found


def inside(*, panel: pd.DataFrame, since: int = 1990) -> dict[str, float]:
    """The yearly fall of energy for each unit of output since a year, in per cent: of the world as a whole, and inside countries, each weighed by the energy it uses. What is left is output that moved between countries."""
    wide = {name: panel.pivot(index="iso3", columns="year", values=name) for name in ("pop", "gdp", "energy")}
    output, energy = wide["pop"] * wide["gdp"], wide["pop"] * wide["energy"]
    last = int(energy.dropna(axis="columns", how="all").columns.max())
    whole, own = 0.0, 0.0
    for year in range(since, last):
        steps = pd.DataFrame(data={"made0": output[year], "made1": output[year + 1], "used0": energy[year], "used1": energy[year + 1]}).dropna()
        steps = steps[(steps["used0"] > 0) & (steps["used1"] > 0)]
        total = steps.sum()
        part = (steps["used0"] / total["used0"] + steps["used1"] / total["used1"]) / 2
        whole += float(np.log(total["made1"] / total["made0"] / (total["used1"] / total["used0"])))
        own += float((part * np.log(steps["made1"] / steps["made0"] / (steps["used1"] / steps["used0"]))).sum())
    return {"since": since, "until": last, "whole": round(100 * whole / (last - since), 2), "inside": round(100 * own / (last - since), 2)}


def fed(*, panel: pd.DataFrame, start: int, rules: Rule) -> dict[str, float | list[float]]:
    """Both rules of a past start, given the incomes and the people that came: the yearly fall of the world's energy for each unit of output they make up to the last year, alike at every income and with the whole of the fit, beside the one that came."""
    wide = {name: panel.pivot(index="iso3", columns="year", values=name) for name in ("pop", "gdp", "energy")}
    last = int(panel.dropna(subset=["energy"])["year"].max())
    whole = wide["gdp"].loc[:, start:last].notna().all(axis="columns") & wide["pop"].loc[:, start:last].notna().all(axis="columns") & wide["energy"][last].notna() & (wide["energy"][start] > 0)
    incomes, people, first = np.log(wide["gdp"].loc[whole]) - 9, wide["pop"].loc[whole], wide["energy"].loc[whole, start]
    (trend, byIncome, share, shareByIncome, rise), (flat, part, up), (level, slope, fall) = (np.asarray(a=rules[name], dtype=np.float64) for name in ("less", "alike", "line"))
    output = [float((np.exp(incomes[year] + 9) * people[year]).sum()) for year in (start, last)]

    def saved(*, used: pd.Series) -> float:
        return round(100 * float(np.log(output[1] / output[0] / (float((used * people[last]).sum()) / float((first * people[start]).sum())))) / (last - start), 2)

    made: list[float] = []
    for levels in (False, True):
        energy = np.log(first * 1e9)
        for year in range(start + 1, last + 1):
            income, grown = incomes[year], incomes[year] - incomes[year - 1]
            # As in energy.ts: over the income of the United States today the answer stays as it is there.
            known = np.minimum(income, 2.25)
            short = np.maximum(0, level + slope * income - fall * (year - start) - energy) * (income < np.log(POOR) - 9)
            energy = energy + (np.maximum(0, share + shareByIncome * known) * grown + trend + byIncome * known + rise * short if levels else part * grown + flat + up * short)
        made.append(saved(used=np.exp(energy) / 1e9))
    found: dict[str, float | list[float]] = {"from": start, "until": last, "countries": int(whole.sum()), "came": saved(used=wide["energy"].loc[whole, last]), "made": made}
    print("given the incomes that came", found)
    return found


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("--raw", "--panel", "--out"):
        parser.add_argument(name, type=Path, required=True)
    options = parser.parse_args()
    panel = pd.read_csv(options.panel)
    panel["energy"] = panel["primary_energy_consumption"] / panel["pop"]
    table = pd.read_csv(options.raw / "energy" / "e.csv", low_memory=False)
    world = table[table["country"] == "World"].set_index("year")
    clean = {**{year: part[4] for year, part in EARLY.items()}, **{int(year): float(value) / 100 for year, value in world["low_carbon_share_elec"].dropna().items()}}
    made = {**{year: part[0] for year, part in EARLY.items()}, **{int(year): float(value) for year, value in world["electricity_generation"].dropna().items()}}

    def pace(*, share: dict[int, float], since: int, until: int) -> float:
        first = max(since, min(share))
        return (odds(share=between(points=share, year=until)) - odds(share=between(points=share, year=first))) / (until - first)

    said = {start: pace(share=clean, since=start - SPAN, until=start) / 2 for start in STARTS}
    latest = int(world["primary_energy_consumption"].dropna().index.max())
    # The agency sees the heat that power stations sell and the poor efficiency of coal: its share of carbon is higher by as much in every year.
    more = float(TODAY["plants"]) / float(shares(world=world, year=latest)["plants"])
    print(f"the agency's share of carbon from power stations is {more:.3f} times the one counted here")
    found: dict[str, object] = {}
    rules: dict[int, Rule] = {}
    for start in STARTS:
        misses = [pace(share=clean, since=earlier, until=start) - said[earlier] for earlier in STARTS if earlier <= start - SPAN]
        learned = float(np.sqrt(np.mean(np.square(misses)))) if misses else 0.0
        ahead = start == STARTS[-1]
        # The rate at which a kilowatt-hour counts moves with the efficiency of power stations. The pace is told at the rate of the start.
        now = latest if ahead else start
        rate = float(world.loc[now, "nuclear_consumption"] / world.loc[now, "nuclear_electricity"])
        through = {year: rate * value / float(world.loc[year, "primary_energy_consumption"]) for year, value in made.items() if year <= now}
        then = shares(world=world, year=now)
        power: Rule = TODAY if ahead else {**then, "plants": more * float(then["plants"]), "cleanTrend": said[start]}
        power = {**power, "wiredTrend": pace(share=through, since=2000 if ahead else start - SPAN, until=now), "cleanSpread": learned if ahead else max(abs(said[start]), learned)}
        print(start, {name: round(value, 4) for name, value in power.items() if isinstance(value, float)}, f"half of the pace of ten years {said[start]:+.4f}, misses of {len(misses)} earlier starts {learned:.4f}")
        rules[start] = answers(panel=panel, start=start)
        found[str(start)] = {"income": rules[start], "power": {name: round(value, 4) for name, value in power.items() if isinstance(value, float)}}
    record = {
        "energy": [round(float(value) * 0.0036, 1) if pd.notna(value) else None for value in world["primary_energy_consumption"].reindex(index=range(FIRST, 2026))],
        "oil": [round(float(value) * 0.0036, 1) if pd.notna(value) else None for value in world["oil_consumption"].reindex(index=range(FIRST, 2026))],
        "clean": [round(clean[year], 4) if year in clean else None for year in range(FIRST, 2026)],
        "rich": savings(panel=panel), "inside": inside(panel=panel),
        "fed": [fed(panel=panel, start=start, rules=rules[start]) for start in STARTS[:-1]],
    }
    options.out.write_text(data=json.dumps(obj={"starts": found, "record": {"from": FIRST, **record}}, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
