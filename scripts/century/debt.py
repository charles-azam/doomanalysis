# /// script
# requires-python = ">=3.13"
# ///
"""Does a state that owes much fall more often? Counted on the debt of the International Monetary Fund and the incomes of src/data/century/history.json. Writes research/century/debt.md.

python3 -I scripts/century/debt.py --debt <debt.json> --history src/data/century/history.json --out research/century/debt.md

The debt: https://www.imf.org/external/datamapper/api/v1/GGXWDG_NGDP, general government gross debt as a share of output, 24 December 2026.
A fall is a year in which income per person drops by more than 5%. A year counts when none over 7% came in the three years before it, so that the debt a slump leaves behind is not taken for its cause.
"""

import argparse
import json
import math
from pathlib import Path
from statistics import mean

BANDS: list[tuple[int, int]] = [(0, 40), (40, 60), (60, 90), (90, 120), (120, 999)]
RICH = 25_000


def falls_after(debt: dict[str, dict[str, float]], history: dict[str, dict[str, list[float | None]]]) -> tuple[int, list[tuple[float, bool, float, bool, int]]]:
    """For every country and year from 1983 to 2019: the debt, whether a fall follows within three years, growth over the five years after, beside the average of all, whether its people earn over $25,000, and the year."""
    incomes = {iso3: [value for value in entry["gdp"] if value] for iso3, entry in history.items() if iso3 in debt}
    logs = {iso3: [math.log(value) for value in values] for iso3, values in incomes.items() if len(values) == 66}
    growth = {iso3: [0.0, *(after - before for before, after in zip(row, row[1:]))] for iso3, row in logs.items()}
    usual = [mean(row[at] for row in growth.values()) for at in range(66)]
    rows: list[tuple[float, bool, float, bool, int]] = []
    for iso3, row in growth.items():
        for year in range(1983, 2020):
            owed, at = debt[iso3].get(str(year)), year - 1960
            if owed is None or str(year - 3) not in debt[iso3] or any(value < -0.07 for value in row[at - 2 : at + 1]):
                continue
            rows.append((owed, any(row[at + k] < -0.05 for k in (1, 2, 3)), sum(row[at + k] - usual[at + k] for k in range(1, 6)), math.exp(logs[iso3][at]) > RICH, year))
    return len(growth), rows


def added(rows: list[tuple[float, bool, float, bool, int]]) -> float:
    """Points by which falls are more frequent over 90% of output than under it."""
    return 100 * (mean(row[1] for row in rows if row[0] >= 90) - mean(row[1] for row in rows if row[0] < 90))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--debt", type=Path, required=True)
    parser.add_argument("--history", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    options = parser.parse_args()
    debt: dict[str, dict[str, float]] = json.loads(options.debt.read_text())["values"]["GGXWDG_NGDP"]
    history: dict[str, dict[str, list[float | None]]] = json.loads(options.history.read_text())["countries"]
    countries, rows = falls_after(debt=debt, history=history)
    table: list[str] = []
    for low, high in BANDS:
        band = [row for row in rows if low <= row[0] < high]
        name = f"over {low}%" if high == 999 else f"under {high}%" if low == 0 else f"{low} to {high}%"
        table.append(f"| {name} | {len(band):,} | {100 * mean(row[1] for row in band):.0f}% | {100 * mean(row[2] for row in band):+.1f} |".replace("-", "−"))
    groups: list[str] = []
    for name, some in (("over $25,000", [row for row in rows if row[3]]), ("under $25,000", [row for row in rows if not row[3]])):
        before = [row for row in some if row[4] <= 2016]
        groups.append(f"| {name} | {sum(row[0] >= 90 for row in some)} | {added(rows=some):+.1f} | {added(rows=before):+.1f} |".replace("-", "−"))
    text = f"""# Debt: does a state that owes much fall more often?

Written by `scripts/century/debt.py`. {countries} countries, {len(rows):,} country-years from 1983 to 2019, International Monetary Fund.

| Owed, in share of output | Country-years | A fall of income over 5% within three years | Growth over the next five years, beside the others, points |
|---|---|---|---|
{chr(10).join(table)}

Under 90% of output, debt says nothing. Above it, falls are more frequent. Few states ever owed that much, the same ones for years, and many of them were poor or at war: the table says what goes together, not what causes what.

Rich and poorer countries apart, by how many points falls are more frequent over 90% of output than under it:

| Income per person | Country-years over 90% | All years | Without the starts whose three years reach 2020 |
|---|---|---|---|
{chr(10).join(groups)}

In rich countries debt adds about three tenths of what it adds in the others, and nothing once the pandemic is left out. The rich ones are few, and the same for years: Japan, Italy, Belgium, Greece, Singapore.

What the engine makes of it (`debtYear` in `engine.ts`): a state can fail from 75% of output on, and at 135% the chance reaches 4% a year. Over three years that is about 12 points more, which takes the rate of the first rows to that of the last. Where people earn over $25,000 the chance is 0.3 of that. A failure costs 6 to 12% of output and writes off a quarter of the debt; both are judged.

What is judged: that a failure makes the next one likelier elsewhere. It does nothing where societies adapt, and most where crises set each other off. The debt of a country moves with its growth, its age and its wars, and no government decides to save or to spend.
"""
    options.out.write_text(text)


if __name__ == "__main__":
    main()
