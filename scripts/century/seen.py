# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "country-converter==1.3.1"]
# ///
"""The deaths UCDP has counted in 2026 so far, by the country a conflict is fought in, and by pair for wars between two states.

uv run scripts/century/seen.py --raw <folder of the candidate files> --out src/data/century/seen-2026.json

The folder holds the monthly files of https://ucdp.uu.se/downloads/ (GEDEvent_v26_*.csv). They are provisional: the final count of 2026 comes in June 2027.
`inside` holds the fighting between a government and an armed group, placed as in the record (`placed` in panel.py). `worst` is the deadliest
single conflict, because UCDP judges each conflict by its own deaths: 25 in a year make a conflict, 1,000 a war. `conflicts` counts those that reach 25.
`between` holds the fighting between two states. A coalition stands under the member that reaches farthest, as in pairs.py. `borne` is the share of the dead of the first state of the pair, for wars:
its soldiers, and the civilians and unnamed dead on its soil. `BORNE` speaks where the count by side is known to be one-sided.
"""

import argparse
import json
from pathlib import Path

import country_converter as coco
import pandas as pd

GOVERNMENT = "Government of "
# UCDP files two of Israel's conflicts under Israel.
ELSEWHERE = {234: "PSE", 426: "LBN"}
REACH = ("USA", "RUS", "CHN", "GBR", "FRA")
# The share of the first state. Russia and Ukraine from February 2022 to December 2025: up to 325,000 and 100,000 to 140,000 killed (CSIS, https://www.pravda.com.ua/eng/news/2026/01/28/8018210); UCDP names twelve dead Russian soldiers for one Ukrainian.
# Iran and Israel in June 2025: 1,190 and 33 killed (https://en.wikipedia.org/wiki/Twelve-Day_War). In 2026 UCDP files their fighting under the coalition with the United States.
BORNE = {"RUS-UKR": 325 / (325 + 120), "IRN-ISR": 1190 / (1190 + 33)}
# UCDP files the war of Saudi Arabia and the Houthis under Yemen's government. The dead in Yemen are in `inside`, those on Saudi soil are not.
ABROAD = {("SAU-YEM", 230, "Saudi Arabia")}


def events(*, raw: Path) -> pd.DataFrame:
    """Every event of 2026, once."""
    files = [pd.read_csv(path, low_memory=False) for path in sorted(raw.glob("GEDEvent_v26_*.csv"))]
    rows = pd.concat(objs=files).drop_duplicates(subset="id")
    return rows[rows["date_start"].astype(str).str.startswith("2026") & (rows["type_of_violence"] == 1)]


def inside(*, rows: pd.DataFrame) -> pd.DataFrame:
    """Deaths by country and conflict, where a government fights an armed group."""
    ours = rows[rows["side_a"].str.startswith(GOVERNMENT) & ~rows["side_b"].str.startswith(GOVERNMENT) & ~rows["side_a"].str.contains(",")].copy()
    names = ours["side_a"].str.removeprefix(GOVERNMENT).str.replace(pat=r"\s*\(.*\)", repl="", regex=True)
    codes = dict(zip(names.unique(), coco.convert(names=list(names.unique()), to="ISO3"), strict=True))
    ours["iso3"] = ours["conflict_new_id"].map(arg=ELSEWHERE).fillna(value=names.map(arg=codes))
    return ours.groupby(by=["iso3", "conflict_new_id"], as_index=False)["best"].sum()


def between(*, rows: pd.DataFrame) -> dict[str, dict[str, float]]:
    """Deaths by pair of states, and the share of the first."""
    ours = rows[rows["side_a"].str.startswith(GOVERNMENT) & rows["side_b"].str.startswith(GOVERNMENT)].copy()
    sides = ours[["side_a", "side_b"]].map(lambda side: [name.strip().removeprefix(GOVERNMENT).split(" (")[0] for name in str(side).split(", Government of ")])
    names = sorted({name for column in sides for side in sides[column] for name in side} | set(ours["country"].str.replace(pat=r"\s*\(.*\)", repl="", regex=True)))
    codes = dict(zip(names, coco.convert(names=names, to="ISO3"), strict=True))
    soil = ours["country"].str.replace(pat=r"\s*\(.*\)", repl="", regex=True).map(arg=codes)
    found: dict[str, list[float]] = {}
    for side_a, side_b, place, best, dead_a, dead_b in zip(sides["side_a"], sides["side_b"], soil, ours["best"], ours["deaths_a"], ours["deaths_b"], strict=True):
        first, second = ([codes[name] for name in side] for side in (side_a, side_b))
        a, b = (min(side, key=lambda iso3: REACH.index(iso3) if iso3 in REACH else len(REACH)) for side in (first, second))
        # Civilians killed on the soil of a member of a coalition count for its own pair with the enemy, those killed in a third country for neither side.
        met = place if place in (*first, *second) else None
        for one, two, own, other in ((a, b, dead_a, dead_b), (met if met in first else a, met if met in second else b, best - dead_a - dead_b if met in first else 0, best - dead_a - dead_b if met in second else 0)):
            entry = found.setdefault("-".join(sorted((one, two))), [0.0, 0.0, 0.0])
            entry[1 if one < two else 2] += own
            entry[2 if one < two else 1] += other
        entry[0] += best - dead_a - dead_b
        found["-".join(sorted((a, b)))][0] += dead_a + dead_b
    for pair, conflict, place in ABROAD:
        found[pair] = [float(rows.loc[(rows["conflict_new_id"] == conflict) & (rows["country"].str.startswith(place)), "best"].sum()), 0.0, 0.0]
    return {pair: {"dead": int(dead), **({"borne": round(BORNE.get(pair, own / max(1.0, own + other)), 4)} if pair in BORNE or dead >= 1000 else {})} for pair, (dead, own, other) in sorted(found.items()) if dead > 0}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--raw", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    options = parser.parse_args()
    rows = events(raw=options.raw)
    months = rows["date_start"].astype(str).str[:7]
    # `conflicts` counts those that reach 25 deaths in a year at the pace of the months counted.
    yearly = 12 / int(months.max()[5:])
    ours = inside(rows=rows)
    counted = ours.groupby(by="iso3")["best"].agg(func=["sum", "max"]).join(other=(ours["best"] * yearly >= 25).groupby(by=ours["iso3"]).sum().rename("conflicts"))
    found = {
        "from": months.min(),
        "to": months.max(),
        "source": {"title": "UCDP Candidate Events Dataset, versions 26.01.26.09, 26.0.10 and 26.0.11", "publisher": "Uppsala Conflict Data Program", "url": "https://ucdp.uu.se/downloads/", "date": "2026-12"},
        "inside": {str(iso3): {"dead": int(row["sum"]), "worst": int(row["max"]), "conflicts": int(row["conflicts"])} for iso3, row in counted.iterrows() if row["sum"] > 0},
        "between": between(rows=rows),
    }
    options.out.write_text(json.dumps(obj=found, indent=1) + "\n")
    print(f"{len(found['inside'])} countries, {sum(1 for entry in found['inside'].values() if entry['worst'] >= 25)} with a conflict")


main()
