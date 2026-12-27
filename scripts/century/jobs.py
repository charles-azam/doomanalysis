# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5"]
# ///
"""Writes the share of office jobs in each country, and what graduates out of work went with on the record.

uv run scripts/century/jobs.py --raw <raw> --panel <panel.csv> --out src/data/century/jobs.json

The raw folder holds occupation/o.csv.gz and modelled/m.csv.gz (ILOSTAT, EMP_TEMP_SEX_OCU_NB_A and EMP_2EMP_SEX_OCU_NB_A), and graduates/w.zip (World Bank, SL.UEM.ADVN.ZS).
Office jobs are groups 1 to 4 of ISCO-08: managers, professionals, technicians and clerks. The rules are in research/century/ai-work.md.
"""

import argparse
import io
import json
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd
from numpy.typing import NDArray

OFFICE = [f"OCU_ISCO08_{group}" for group in (1, 2, 3, 4)]
ALL = "OCU_ISCO08_TOTAL"
OLDEST = 2015
OUTCOMES = {"coup": "a coup is tried", "fighting": "fighting begins in a country at peace", "fall": "liberal democracy falls by over 0.1", "rise": "liberal democracy rises by over 0.1"}
BESIDE = ["income", "size", "libdem", "youth", "growth"]


def office_shares(*, raw: Path) -> pd.DataFrame:
    table = pd.read_csv(raw / "occupation" / "o.csv.gz", low_memory=False, usecols=["ref_area", "sex", "classif1", "time", "obs_value"])
    table = table[(table["sex"] == "SEX_T") & table["classif1"].isin([*OFFICE, ALL])]
    wide = table.pivot_table(index=["ref_area", "time"], columns="classif1", values="obs_value", aggfunc="mean").dropna()
    shares = pd.DataFrame(data={"office": wide[OFFICE].sum(axis=1) / wide[ALL]}).reset_index()
    shares = shares[shares["time"] >= OLDEST].sort_values(by="time")
    return shares.groupby("ref_area").last()


def office_modelled(*, raw: Path) -> pd.DataFrame:
    """The ILO's own estimates, to 2025 at most: what comes after is a projection."""
    table = pd.read_csv(raw / "modelled" / "m.csv.gz", low_memory=False, usecols=["ref_area", "sex", "classif1", "time", "obs_value"])
    table = table[(table["sex"] == "SEX_T") & table["classif1"].isin([*OFFICE, ALL]) & table["time"].between(OLDEST, 2025)]
    wide = table.pivot_table(index=["ref_area", "time"], columns="classif1", values="obs_value", aggfunc="mean").dropna()
    return pd.DataFrame(data={"office": wide[OFFICE].sum(axis=1) / wide[ALL], "workers": 1000 * wide[ALL]}).reset_index().sort_values(by="time").groupby("ref_area").last()


def bank(*, raw: Path, folder: str) -> pd.Series:
    """One indicator of the World Bank, by country and year."""
    with zipfile.ZipFile(raw / folder / "w.zip") as archive:
        name = next(name for name in archive.namelist() if name.startswith("API_"))
        table = pd.read_csv(io.BytesIO(archive.read(name)), skiprows=4).set_index("Country Code")
    years = table[[column for column in table.columns if column.isdigit()]].stack()
    years.index = pd.MultiIndex.from_tuples(tuples=[(iso3, int(year)) for iso3, year in years.index], names=["iso3", "year"])
    return years.astype(float)


def outcomes(*, panel: pd.DataFrame) -> pd.DataFrame:
    """What came in the five years after each country-year."""
    by_country = panel.groupby(level="iso3")
    ahead = {name: pd.concat(objs=[column.groupby(level="iso3").shift(-years) for years in range(1, 6)], axis=1) for name, column in {"coups": panel["coups"].fillna(value=0), "fighting": (panel["civil"] > 0).astype(float)}.items()}
    moved = by_country["libdem"].shift(-5) - panel["libdem"]
    return pd.DataFrame(data={
        "coup": (ahead["coups"].sum(axis=1) > 0).astype(float),
        "fighting": (ahead["fighting"].max(axis=1) > 0).astype(float).where(panel["civil"] == 0),
        "fall": (moved < -0.1).astype(float).where(moved.notna()),
        "rise": (moved > 0.1).astype(float).where(moved.notna()),
    })


def odds(*, rows: pd.DataFrame, outcome: str) -> dict[str, float]:
    """The logarithm of the odds that one more standard deviation of graduates out of work goes with, at equal income, size, democracy, age, growth and years. Errors by country."""
    kept = rows[["iso3", "year", outcome, "idle", *BESIDE]].dropna()
    inputs = kept[["idle", *BESIDE]]
    scaled = (inputs - inputs.mean()) / inputs.std()
    x: NDArray[np.float64] = np.column_stack(tup=[scaled.to_numpy(dtype=float), pd.get_dummies(data=kept["year"] // 5).to_numpy(dtype=float)])
    y: NDArray[np.float64] = kept[outcome].to_numpy(dtype=float)
    beta = np.zeros(x.shape[1])
    for _ in range(60):
        chance = 1 / (1 + np.exp(-np.clip(x @ beta, -30, 30)))
        bend = (x * (chance * (1 - chance))[:, None]).T @ x + 1e-6 * np.eye(x.shape[1])
        beta = beta + np.linalg.solve(bend, x.T @ (y - chance))
    chance = 1 / (1 + np.exp(-np.clip(x @ beta, -30, 30)))
    places, inverse = kept["iso3"].to_numpy(), np.linalg.inv(a=bend)
    sums = [x[places == place].T @ (y - chance)[places == place] for place in np.unique(places)]
    error = float(np.sqrt((inverse @ sum(np.outer(a=value, b=value) for value in sums) @ inverse)[0, 0]))
    return {"years": len(kept), "events": int(y.sum()), "odds": round(float(beta[0]), 4), "error": round(error, 4)}


def main() -> None:
    parser = argparse.ArgumentParser()
    for name in ("raw", "panel", "out"):
        parser.add_argument(f"--{name}", type=Path, required=True)
    options = parser.parse_args()
    start = json.loads((options.out.parent / "starts" / "2025.json").read_text())
    income = {str(entry["iso3"]): float(np.log(entry["gdp"])) for entry in start["countries"]}
    people = {str(entry["iso3"]): 1000 * sum(float(group) for group in entry["ages"]) for entry in start["countries"]}
    shares = office_shares(raw=options.raw)
    modelled = office_modelled(raw=options.raw)
    offices: dict[str, dict[str, object]] = {}
    for iso3 in income:
        for how, table in (("survey", shares), ("modelled", modelled)):
            if iso3 in table.index and iso3 not in offices:
                offices[iso3] = {"office": round(float(table.loc[iso3, "office"]), 3), "year": int(table.loc[iso3, "time"]), "how": how}
    known = list(offices)
    line = np.polyfit(x=[income[iso3] for iso3 in known], y=[float(str(offices[iso3]["office"])) for iso3 in known], deg=1)
    places: dict[str, dict[str, object]] = {iso3: offices.get(iso3, {"office": round(float(np.clip(np.polyval(p=line, x=level), 0.03, 0.7)), 3), "year": None, "how": "income"}) for iso3, level in income.items()}
    # People in work for each person alive: where nobody counts them, that of all the counted countries together.
    counted = [iso3 for iso3 in income if iso3 in modelled.index]
    usual = sum(float(modelled.loc[iso3, "workers"]) for iso3 in counted) / sum(people[iso3] for iso3 in counted)
    for iso3, place in places.items():
        place["workers"] = round(float(modelled.loc[iso3, "workers"]) / people[iso3] if iso3 in counted else usual, 3)

    panel = pd.read_csv(options.panel, low_memory=False).set_index(["iso3", "year"]).sort_index()
    measured = bank(raw=options.raw, folder="graduates")
    panel["idle"] = measured
    by_country = panel.groupby(level="iso3")
    panel["idle"] = by_country["idle"].transform(lambda values: values.interpolate(limit=3, limit_area="inside").ffill(limit=3))
    panel["income"], panel["size"] = np.log(panel["gdp"]), np.log(panel["pop"])
    panel["growth"] = panel["income"] - panel.groupby(level="iso3")["income"].shift(5)
    rows = panel.join(outcomes(panel=panel)).reset_index()
    rows = rows[rows["year"].between(1975, 2020)]
    seen = rows["idle"].dropna()
    latest = measured[measured.index.get_level_values("year") >= OLDEST].groupby(level="iso3").last()
    for iso3, place in places.items():
        place["idle"] = round(float(latest[iso3]) / 100, 3) if iso3 in latest.index else None
    result = {
        "sources": [
            {"title": "Employment by sex and occupation (EMP_TEMP_SEX_OCU_NB_A)", "publisher": "ILOSTAT, International Labour Organization", "url": "https://rplumber.ilo.org/data/indicator/?id=EMP_TEMP_SEX_OCU_NB_A", "licence": "CC BY 4.0", "read": "2026-12-27"},
            {"title": "Employment by sex and occupation, ILO modelled estimates (EMP_2EMP_SEX_OCU_NB_A)", "publisher": "ILOSTAT, International Labour Organization", "url": "https://rplumber.ilo.org/data/indicator/?id=EMP_2EMP_SEX_OCU_NB_A", "licence": "CC BY 4.0", "read": "2026-12-27"},
            {"title": "Unemployment with advanced education (SL.UEM.ADVN.ZS)", "publisher": "World Bank", "url": "https://data.worldbank.org/indicator/SL.UEM.ADVN.ZS", "licence": "CC BY 4.0", "read": "2026-12-27"},
        ],
        "line": {"slope": round(float(line[0]), 4), "base": round(float(line[1]), 4), "surveyed": sum(place["how"] == "survey" for place in places.values()), "modelled": sum(place["how"] == "modelled" for place in places.values())},
        "graduates": {"spread": round(float(seen.std()) / 100, 4), "middle": round(float(seen.median()) / 100, 4), "most": round(float(seen.quantile(q=0.99)) / 100, 4), "odds": {name: {"said": said, **odds(rows=rows, outcome=name)} for name, said in OUTCOMES.items()}},
        "places": places,
    }
    options.out.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(result["line"], result["graduates"], {iso3: places[iso3] for iso3 in ("USA", "FRA", "IND", "CHN", "MAR", "NGA", "JPN", "DZA")}, sep="\n")


if __name__ == "__main__":
    main()
