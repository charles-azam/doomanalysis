# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5", "country-converter==1.3.1", "scikit-learn==1.7.2", "scipy==1.16.3", "openpyxl==3.1.5"]
# ///
"""Writes the state of the world at each start year, the tables of mortality and births by age, and what then happened.

uv run scripts/century/start.py --raw <raw> --panel <panel.csv> --out src/data/century

starts/<year>.json   every country as known at the end of that year; for a past year also the deaths and births by age and the temperatures of the time
people.json          log death rates by age as a function of life expectancy, and the ages at which children are born
united-nations.json  the United Nations' medium projection of each country for 2100: people in millions, births per woman, life expectancy. The engine does not read it
history.json         yearly series from 1960 to 2025 that a replay is compared with, and the fights between states that began

Each start file ends with `filled`: every quantity the engine reads that nobody measured for a place at that start, how the value was come by, and where.

--starts 1990,2000 writes those start files only.
"""

import argparse
import json
import logging
import sys
from pathlib import Path

import country_converter as coco
import numpy as np
import pandas as pd
from scipy.stats import norm

sys.path.insert(0, str(Path(__file__).resolve().parent))
from fit import breathing, features, years_of  # noqa: E402
from pairs import fights  # noqa: E402
from panel import touching  # noqa: E402

STARTS = (1980, 1990, 2000, 2025)
NUCLEAR = {"USA": 1945, "RUS": 1949, "GBR": 1952, "FRA": 1960, "CHN": 1964, "IND": 1974, "ISR": 1967, "PAK": 1998, "PRK": 2006}
# Countries of today that became states after 1980. They run in every replay, but a forecast made before that year could not have named them.
BORN = {
    "BLZ": 1981, "BRN": 1984, "NAM": 1990, "ARM": 1991, "AZE": 1991, "BLR": 1991, "EST": 1991, "GEO": 1991, "HRV": 1991, "KAZ": 1991, "KGZ": 1991, "LTU": 1991, "LVA": 1991,
    "MDA": 1991, "MKD": 1991, "SVN": 1991, "TJK": 1991, "TKM": 1991, "UKR": 1991, "UZB": 1991, "BIH": 1992, "ERI": 1993, "SVK": 1993, "TLS": 2002, "MNE": 2006, "XKX": 2008, "SSD": 2011, "PSE": 2012,
}


def clean(*, value: object, digits: int = 4) -> float | None:
    number = float(value) if isinstance(value, (int, float, np.integer, np.floating)) else float("nan")
    return None if not np.isfinite(number) else float(f"{number:.{digits}g}")


def feel_safe(*, raw: Path) -> pd.Series:
    """The share of adults who feel safe walking alone at night where they live (UN indicator 16.1.4), latest survey."""
    answer = json.loads((raw / "safe2" / "s.json").read_text())
    rows = [
        (row["geoAreaCode"], int(float(row["timePeriodStart"])), float(row["value"]))
        for row in answer["data"]
        if row["dimensions"].get("Sex", "BOTHSEX") == "BOTHSEX" and str(row["value"]).replace(".", "", 1).isdigit()
    ]
    table = pd.DataFrame(data=rows, columns=["code", "year", "value"]).sort_values(by="year")
    codes = [int(code) for code in table["code"].unique()]
    names = coco.convert(names=codes, src="ISOnumeric", to="ISO3", not_found=None)
    table["iso3"] = table["code"].astype(int).map(dict(zip(codes, names, strict=True)))
    return table.groupby(["iso3", "year"])["value"].mean().groupby(level="iso3").last() / 100


def people(*, raw: Path, kept: list[str]) -> tuple[dict[str, object], pd.Series]:
    life = pd.read_csv(raw / "wpplife" / "w.csv.gz", low_memory=False, encoding="utf-8-sig", usecols=["ISO3_code", "Time", "Sex", "AgeGrpStart", "mx", "lx", "ex"])
    life = life[(life["Sex"] == "Total") & life["ISO3_code"].isin(kept) & (life["Time"] % 4 == 0)]
    life["age"] = (life["AgeGrpStart"] // 5).clip(upper=20)
    at_birth = life[life["AgeGrpStart"] == 0].set_index(["ISO3_code", "Time"])["ex"]
    rates = life.groupby(["ISO3_code", "Time", "age"])["mx"].mean().unstack()
    x = at_birth.reindex(index=rates.index).to_numpy(dtype=float)
    shape = [[round(float(weight), 6) for weight in np.polyfit(x=(x - 70) / 10, y=np.log(rates[age].clip(lower=1e-6)), deg=2)] for age in rates.columns]
    # The share of newborns who would live to 70 at that year's death rates, against life expectancy.
    to70 = life[life["AgeGrpStart"] == 70].set_index(["ISO3_code", "Time"])["lx"] / 100_000
    y = to70.reindex(index=at_birth.index).clip(lower=0.02, upper=0.985)
    reach = [round(float(weight), 5) for weight in np.polyfit(x=(at_birth.to_numpy() - 70) / 10, y=np.log(y / (1 - y)), deg=2)]
    births = pd.read_csv(raw / "wppfert" / "w.csv.gz", low_memory=False, encoding="utf-8-sig", usecols=["ISO3_code", "Time", "Variant", "AgeGrpStart", "PASFR"])
    births = births[births["ISO3_code"].isin(kept) & (births["Variant"] == "Medium") & (births["Time"] == 2024)]
    pattern = births.groupby("AgeGrpStart")["PASFR"].mean()
    ages = {int(str(age)) // 5: round(float(share) / 100, 4) for age, share in pattern.items() if 10 <= int(str(age)) <= 50}
    now = to70.xs(key=2024, level="Time")
    return {"mortality": shape, "to70": reach, "births": ages}, now


def people_then(*, ages: pd.DataFrame, panel: pd.DataFrame, births: pd.DataFrame, start: int) -> dict[str, object]:
    """The same table from what the years up to `start` show. The United Nations life tables at hand cover 2024 to 2100 only, so the death
    rate of an age group is how much smaller the group is five years later, where few people moved."""
    known = panel[panel["year"] <= start].set_index(["iso3", "year"])
    middle = known.groupby(level="iso3")[["life", "migration"]].transform(lambda values: values.shift(periods=-2))
    rows = ages[ages.index.get_level_values("Time") <= start]
    later = rows.rename(index=lambda year: year - 5, level="Time").reindex(index=rows.index)
    lost = [-np.log(later[group + 5] / rows[group].clip(lower=1e-3)) / 5 for group in range(0, 90, 5)]
    frame = pd.concat(objs=lost, axis=1, keys=range(18)).join(other=middle.rename_axis(["ISO3_code", "Time"]))
    calm = frame[(frame["migration"].abs() < 2) & frame["life"].notna()]
    bins = (calm["life"] / 2.5).round()
    counts = bins.value_counts()
    # The median of many countries at the same life expectancy, so that what is left of migration cancels out.
    typical = calm.groupby(by=bins).median().loc[lambda table: counts.reindex(index=table.index) >= 15]
    x = ((typical["life"] - 70) / 10).to_numpy(dtype=float)
    first = known.dropna(subset=["child", "life"])
    shape = [np.polyfit(x=(first["life"].to_numpy(dtype=float) - 70) / 10, y=np.log(-np.log(1 - first["child"].to_numpy(dtype=float) / 1000) / 5), deg=2)]
    for group in range(1, 18):
        # From one group to the next, a cohort lives half of each.
        rate = typical[group] if group == 1 else np.sqrt(typical[group - 1].clip(lower=5e-5) * typical[group].clip(lower=5e-5))
        shape.append(np.polyfit(x=x, y=np.log(rate.clip(lower=5e-5).to_numpy(dtype=float)), deg=2))
    # Past 90 the counts are too small: the rise between 75 and 90 goes on.
    slope = (shape[17] - shape[15]) / 2
    shape += [shape[17] + slope * step for step in (1, 2, 3)]
    lives = np.arange(start=40.0, stop=81.0, step=2.0)
    reach = np.exp(-5 * sum(np.exp(np.polyval(p=weights, x=(lives - 70) / 10)) for weights in shape[:14])).clip(0.02, 0.985)
    pattern = births[births["Time"] == start].groupby("AgeGrpStart")["PASFR"].mean()
    return {
        "mortality": [[round(float(weight), 6) for weight in weights] for weights in shape],
        "to70": [round(float(weight), 5) for weight in np.polyfit(x=(lives - 70) / 10, y=np.log(reach / (1 - reach)), deg=2)],
        "births": {int(str(age)) // 5: round(float(share) / 100, 4) for age, share in pattern.items() if 10 <= int(str(age)) <= 50},
    }


# A year that takes more years of life expectancy than this is a disaster. In the slow epidemics and crises on record no first year took as many. Judged, as is how far back a start looks for one.
SUDDEN, LATELY = 2.5, 3


def before_shock(*, panel: pd.DataFrame, start: int) -> dict[str, int]:
    """The last year before a disaster for each country that one struck in the last three years and that has not come back from it.

    A disaster takes more than two and a half years of life expectancy in one year from a country whose lives had not been falling by more than a year in the three before. On record nearly all of it is back within a few years: a start takes the level of
    the year before as the one that lasts, and what is missing as a dip."""
    lives = panel[panel["year"].between(start - LATELY - 4, start)].pivot(index="year", columns="iso3", values="life")
    found: dict[str, int] = {}
    for iso3, life in lives.items():
        for year in range(start - LATELY + 1, start + 1):
            steady = life[year - 1] >= life.loc[year - 4 : year - 1].max() - 1
            if steady and life[year - 1] - life[year] > SUDDEN and life[start] < life[year - 1]:
                found[str(iso3)] = year - 1
                break
    return found


def warmth(*, raw: Path, kept: list[str], start: int) -> dict[str, float]:
    """Average yearly temperature over land in the ten years up to `start` (ERA5 through Our World in Data)."""
    table = pd.read_csv(raw / "avgtemp" / "t.csv")
    years = table["month"].str.slice(stop=4).astype(int)
    table = table[table["code"].isin(kept) & years.between(start - 9, start)]
    return {str(iso3): round(float(value), 1) for iso3, value in table.groupby("code")["temperature_2m"].mean().items()}


# A survey counts as recent for this many years. The world of 2025 is compared with the surveys made since 2018.
RECENT = 7
# How many countries of like income a country is compared with.
ALIKE = 25
# Air is measured in none of these: the average of the places named.
AIR = {"HKG": ("SGP", "KOR", "JPN"), "TWN": ("KOR", "JPN"), "XKX": ("SRB", "MKD", "ALB", "MNE")}


def households(*, now: pd.DataFrame, start: int) -> tuple[pd.DataFrame, dict[str, tuple[str, str]]]:
    """The middle income of a day, what it makes of output per person, and the places where it had to be bounded.

    Where 5 to 95 in 100 people live under $20 a day, the middle is the one that gives this share, on the curve that goes with the Gini index.
    Elsewhere so few live on the other side of the line that it says little, and the World Bank's own middle is taken. The average that goes with
    the middle is then set beside output per person. A place surveyed in the last seven years keeps its figure unless households would have more
    than all output. Without a recent survey, the share must lie between the lowest and the highest of the 25 surveyed countries nearest in income. If
    it does not, a figure from an old survey moves to the edge, and one from the World Bank's model, which knows nothing of the country's own incomes, to the middle."""
    table = now.copy()
    said: dict[str, tuple[str, str]] = {}
    shape = pd.Series(data=2 * norm.cdf(np.sqrt(np.log(table["average"] / table["median"]).clip(lower=0))) - 1, index=table.index)
    for iso3 in table.index[table["gini"].isna() & table["median"].notna()]:
        table.loc[iso3, "gini"] = 100 * float(shape[iso3])
        said[f"gini {iso3}"] = ("gini", "no survey published: from the distance between the average and the middle income in the World Bank's estimate")
    spread = np.sqrt(2) * norm.ppf((table["gini"].fillna(value=38).clip(lower=22, upper=65) / 100 + 1) / 2)
    table["spread"] = spread
    by_line = 20 * np.exp(-spread * norm.ppf(table["under20"].clip(lower=0.003, upper=0.997)))
    table["median"] = table["median"].where(~table["under20"].between(0.05, 0.95), other=by_line)
    table["part"] = 365 * table["median"] * np.exp(table["spread"] ** 2 / 2) / table["gdp"]
    recent = table["lastSurvey"] >= start - RECENT
    known = table[recent & (table["part"] <= 1)]
    print(f"{start}: households have {known['part'].min():.0%} to {known['part'].max():.0%} of output in {len(known)} countries surveyed lately, {known['part'].median():.0%} in the middle one")
    for iso3 in table.index[table["median"].notna()]:
        part, survey = float(table.loc[iso3, "part"]), table.loc[iso3, "lastSurvey"]
        alike = known.drop(index=iso3, errors="ignore")
        alike = alike.loc[(np.log(alike["gdp"]) - np.log(table.loc[iso3, "gdp"])).abs().nsmallest(n=ALIKE).index, "part"]
        low, usual, high = (float(alike.quantile(q=q)) for q in (0, 0.5, 1))
        if part <= 1 if recent[iso3] else low <= part <= high:
            continue
        modelled = str(table.loc[iso3, "estimation"]) == "CMD estimation"
        bound = usual if modelled else min(max(part, low), high)
        source = "the World Bank's model, with no recent survey behind it," if modelled else f"the survey of {int(survey)}, carried to {start}," if pd.notna(survey) else f"a survey of another time, carried to {start},"
        said[f"median {iso3}"] = ("median", f"{source} gives households {100 * part:.0f}% of output: set to {100 * bound:.0f}%, {'the middle of' if modelled else 'the highest of' if bound < part else 'the lowest of'} the 25 surveyed countries nearest in income")
        table.loc[iso3, "median"] = float(table.loc[iso3, "median"]) * bound / part
        for line, name in ((10, "under10"), (20, "under20"), (30, "under30")):
            table.loc[iso3, name] = float(norm.cdf(np.log(line / table.loc[iso3, "median"]) / table.loc[iso3, "spread"]))
    return table, said


def gaps(*, now: pd.DataFrame, rows: pd.DataFrame, regions: dict[str, str], safe: pd.Series, start: int) -> dict[str, tuple[str, str]]:
    """Fills in `now` what the engine reads and nobody measured, and says how. What stays empty is named with the figure the engine takes instead."""
    said: dict[str, tuple[str, str]] = {}
    place = pd.Series(data=regions)
    for iso3, row in rows.iterrows():
        for name, how in (("gdp", row["gdpHow"]), ("libdem", row["libdemHow"])):
            if isinstance(how, str) and how:
                said[f"{name} {iso3}"] = (name, how)
        if pd.isna(row["change"]):
            said[f"change {iso3}"] = ("change", "no growth measured for the last year: 2% is taken")
    # The World Bank's file gives Somalia a debt of 345,100% of output, a slip of units. Nothing above 400% is believed.
    now["debt"] = now["debt"].where(now["debt"] <= 400)
    # Debt of all government from the International Monetary Fund. The World Bank's series counts the central government only, and has 63 countries of 177 in the last ten years.
    for iso3 in now.index[now["debtAll"].isna() & now["debt"].notna()]:
        said[f"debt {iso3}"] = ("debt", "the central government only (World Bank), as the International Monetary Fund has no figure")
    now["debt"], now["debtYear"] = now["debtAll"].fillna(value=now["debt"]), now["debtAllYear"].fillna(value=now["debtYear"])
    murders = now["homicide"].groupby(place.reindex(index=now.index)).transform("median")
    for iso3 in now.index[now["homicide"].isna()]:
        if pd.notna(murders[iso3]) and pd.isna(safe.get(key=iso3)):
            now.loc[iso3, "homicide"] = murders[iso3]
            said[f"homicide {iso3}"] = ("homicide", "the middle of its region")
    for iso3, models in AIR.items():
        air = now.loc[list(models), "pm25"].mean()
        if pd.isna(now.loc[iso3, "pm25"]) and pd.notna(air):
            now.loc[iso3, "pm25"] = air
            said[f"pm25 {iso3}"] = ("pm25", f"the average of {', '.join(models)}")
    # Puerto Rico's carbon is counted with that of the United States: its energy at the carbon of the Dominican Republic's.
    model, energy = now.loc["DOM"], now.loc["PRI", "primary_energy_consumption"]
    if pd.isna(now.loc["PRI", "co2"]) and energy > 0:
        now.loc["PRI", "co2"] = energy * model["co2"] / model["primary_energy_consumption"]
        said["co2 PRI"] = ("co2", "its energy use, at the carbon of each unit in the Dominican Republic")
    empty = {
        "gini": "no survey yet: 38 is taken", "median": "no survey yet: 55% of output is taken as the average income of households", "debt": "no figure: 55% of output is taken",
        "co2": "no figure: one tonne a person is taken", "low_carbon_share_elec": "no figure: 30% clean power is taken",
    }
    for name, how in empty.items():
        for iso3 in now.index[now[name].isna()]:
            said[f"{name} {iso3}"] = ("cleanPower" if name == "low_carbon_share_elec" else name, how)
    for iso3 in now.index:
        if pd.isna(safe.get(key=iso3)):
            said[f"feelSafe {iso3}"] = ("feelSafe", "no survey: from its homicides" if pd.notna(now.loc[iso3, "homicide"]) else "no survey and no homicide count: as with 4 homicides for 100,000 people")
        if pd.isna(now.loc[iso3, "pm25"]):
            said[f"cleanAir {iso3}"] = ("cleanAir", "no measure of the air: as with 20 micrograms of fine particles")
        for name, label in (("gini", "gini"), ("pm25", "pm25"), ("homicide", "homicide"), ("co2", "co2"), ("low_carbon_share_elec", "cleanPower"), ("debt", "debt")):
            year = now.loc[iso3, f"{name}Year"]
            if pd.notna(year) and year < start - 10:
                said[f"{name} {iso3}"] = (label, "last measured more than ten years before, and carried")
    return said


def outlook(*, raw: Path, people: pd.DataFrame, known: dict[str, float]) -> pd.DataFrame:
    """Growth of output per person a year from 2026 to 2031: the International Monetary Fund's forecast of output, less the United Nations' growth of people.

    `outlook` is the average, which holds a year of closed ports with the years that make up for it. `pace` is the middle year: a new oil field or a way back is no pace that goes on after 2031.
    `first` is 2026 alone, the year that was ending when the start was written. Where the Fund has nothing, `known` may have its output (known-2026.json)."""
    values = json.loads((raw / "imf-NGDP_RPCH" / "i.json").read_text())["values"]["NGDP_RPCH"]
    ahead = range(2026, 2032)
    growth = np.log(1 + pd.DataFrame(data={iso3: [float(years[str(year)]) for year in ahead] for iso3, years in values.items() if all(str(year) in years for year in ahead)}) / 100)
    more = np.log(people[2031] / people[2025]) / 6
    ending = pd.Series(data={**known, **{iso3: float(years["2026"]) for iso3, years in values.items() if "2026" in years}})
    return pd.DataFrame(data={"outlook": growth.mean() - more, "pace": growth.median() - more, "first": np.log(1 + ending / 100) - more})


def recent(*, rows: pd.DataFrame) -> dict[str, object]:
    """The years just before a start, as the last rows of a country know them: its growth in each of the last three, and the last new conflict among them."""
    changes, civil = rows["change"].tail(n=3), rows["civil"]
    usual = changes.mean()
    entry: dict[str, object] = {"lately": [clean(value=value if np.isfinite(value) else usual) for value in changes]} if np.isfinite(usual) else {}
    began = [int(year) for year in civil.index[-3:] if civil[year] > 0 and civil[year - 1] == 0]
    return entry | ({"began": began[-1]} if began else {})


def main() -> None:
    logging.getLogger(name="country_converter").setLevel(level=logging.CRITICAL)
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("--raw", "--panel", "--out"):
        parser.add_argument(name, type=Path, required=True)
    parser.add_argument("--starts", type=lambda text: years_of(text=text), help="write these start files only, for example 2000")
    options = parser.parse_args()
    raw: Path = options.raw
    out: Path = options.out
    panel = pd.read_csv(options.panel)
    kept = [str(iso3) for iso3 in panel["iso3"].unique()]
    touch = touching(today={(min(a, b), max(a, b)) for a, b in pd.read_csv(options.panel.with_name("borders.csv"))[["a", "b"]].itertuples(index=False)})
    names = dict(zip(kept, coco.convert(names=kept, src="ISO3", to="name_short"), strict=True))
    regions = dict(zip(kept, coco.convert(names=kept, src="ISO3", to="UNregion", not_found="Southern Europe"), strict=True))
    ages = pd.read_csv(raw / "wppage" / "w.csv.gz", low_memory=False, encoding="utf-8-sig", usecols=["ISO3_code", "Time", "AgeGrpStart", "PopFemale", "PopTotal"])
    adults = ages[ages["ISO3_code"].isin(kept) & ages["AgeGrpStart"].between(15, 45)].groupby(["ISO3_code", "Time"])[["PopFemale", "PopTotal"]].sum()
    ages = ages[ages["ISO3_code"].isin(kept)].pivot_table(index=["ISO3_code", "Time"], columns="AgeGrpStart", values="PopTotal", aggfunc="sum")
    births = pd.read_csv(raw / "wppfert" / "w.csv.gz", low_memory=False, encoding="utf-8-sig", usecols=["ISO3_code", "Time", "Variant", "AgeGrpStart", "PASFR"])
    births = births[births["ISO3_code"].isin(kept) & (births["Variant"] == "Medium")]
    mothers = births[births["AgeGrpStart"].between(10, 50)].pivot_table(index=["ISO3_code", "Time"], columns="AgeGrpStart", values="PASFR") / 100
    moves = pd.read_csv(raw / "wppind" / "w.csv.gz", low_memory=False, encoding="utf-8-sig", usecols=["ISO3_code", "Variant", "Time", "CNMR", "TPopulation1July", "TFR", "LEx"])
    if not options.starts:
        then = moves[(moves["Variant"] == "Medium") & moves["ISO3_code"].isin(kept) & (moves["Time"] == 2100)].sort_values(by="ISO3_code")
        medium = {str(row["ISO3_code"]): [round(float(row["TPopulation1July"]) / 1e3, 2), round(float(row["TFR"]), 2), round(float(row["LEx"]), 1)] for _, row in then.iterrows()}
        (out / "united-nations.json").write_text(data=json.dumps(obj=medium, separators=(",", ":")) + "\n")
    ahead = outlook(raw=raw, people=moves[(moves["Variant"] == "Medium") & moves["ISO3_code"].isin(kept)].pivot_table(index="ISO3_code", columns="Time", values="TPopulation1July"), known={iso3: float(entry["output"]) for iso3, entry in json.loads((out / "known-2026.json").read_text())["growth"].items()})
    moves = moves[(moves["Variant"] == "Medium") & moves["ISO3_code"].isin(kept)].pivot_table(index="ISO3_code", columns="Time", values="CNMR")
    to70: pd.Series = pd.Series(dtype=float)
    if not options.starts or STARTS[-1] in options.starts:
        table, to70 = people(raw=raw, kept=kept)
        (out / "people.json").write_text(data=json.dumps(obj=table, separators=(",", ":")) + "\n")
    safe = feel_safe(raw=raw)
    filled = panel.sort_values(by=["iso3", "year"]).copy()
    filled["lastSurvey"] = filled["year"].where(filled["surveyed"] == 1)
    since = {name: filled["year"].where(filled[name].notna()).groupby(filled["iso3"]).ffill() for name in ("gini", "pm25", "homicide", "co2", "low_carbon_share_elec", "debt", "debtAll")}
    filled = filled.assign(**{f"{name}Year": years for name, years in since.items()})
    slow = ["lastSurvey", "debtAll", "gini", "pm25", "homicide", "water", "power", "debt", "invest", "school", "under10", "under20", "under30", "co2", "primary_energy_consumption", "electricity_generation", "solar_electricity", "wind_electricity", "low_carbon_share_elec", "excluded"]
    filled[slow] = filled.groupby("iso3")[slow].ffill()
    filled = filled.set_index(["iso3", "year"])
    (out / "starts").mkdir(parents=True, exist_ok=True)
    for start in options.starts or STARTS:
        rows = features(panel=panel, until=start).set_index(["iso3", "year"])
        now = filled.xs(key=start, level="year").copy()
        now, said = households(now=now, start=start)
        said |= gaps(now=now, rows=rows.xs(key=start, level="year"), regions=regions, safe=safe if start == STARTS[-1] else pd.Series(dtype=float), start=start)
        air = breathing(particles=now["pm25"].fillna(value=20.0))
        shocked = before_shock(panel=panel, start=start)
        said |= {f"life {iso3}": ("life", f"a disaster since {year} took more than two and a half years of life expectancy at once: lives and child deaths return to those of {year}") for iso3, year in shocked.items()}
        countries = []
        for iso3 in kept:
            row, more = rows.loc[(iso3, start)], now.loc[iso3]
            entry: dict[str, object] = {
                "iso3": iso3, "name": names[iso3], "region": regions[iso3],
                "ages": [clean(value=value, digits=6) for value in ages.loc[(iso3, start)].to_numpy()],
                "borders": [other for other in kept if other != iso3 and touch(iso3, other, start)],
                "nuclear": iso3 in NUCLEAR and NUCLEAR[iso3] <= start,
                "civil": int(row["civil"]), "interstate": int(more["interstate"]), "lastWar": max((year for year, level in rows.loc[iso3]["civil"].items() if level == 2), default=None), "fronts": int(row["fronts"]), "lasted": int(row["lasted"]), "warYears": int(row["warYears"]), "peak": int(row["peak"]),
            }
            for name in ("gdp", "libdem", "quiet", "past", "coupLately", "shut", "noEpr", "change", "fertility", "child", "infant", "life", "groups"):
                entry[name] = clean(value=row[name])
            entry |= recent(rows=rows.loc[iso3])
            if iso3 in shocked:
                calm = rows.loc[(iso3, shocked[iso3])]
                # Children may have fared better all the same: then their own figure stands.
                worse = calm["child"] < row["child"]
                entry["dip"] = {"life": clean(value=calm["life"] - row["life"]), "child": clean(value=np.log(row["child"] / calm["child"])) if worse else 0}
                entry |= {name: clean(value=calm[name]) for name in (("life", "child", "infant") if worse else ("life",))}
            for name in ("gini", "pm25", "homicide", "water", "power", "debt", "under10", "under20", "under30", "median"):
                entry[name] = clean(value=more[name])
            entry["cleanAir"] = clean(value=air[iso3])
            million = float(row["pop"]) / 1e6
            # One year of flight or return says little about the next fifty. From 2025 on the usual pace is the United Nations' own for 2030 to 2050; before, the last ten years.
            entry["migration"] = clean(value=moves.loc[iso3, [2030, 2035, 2040, 2045, 2050]].mean() if start == STARTS[-1] else moves.loc[iso3, list(range(start - 9, start + 1))].mean())
            # The share of women among people of 15 to 49, and how the births of a year fall on mothers of 10 to 14, 15 to 19 and so on up to 50 to 54.
            entry["women"] = clean(value=adults.loc[(iso3, start), "PopFemale"] / adults.loc[(iso3, start), "PopTotal"])
            entry["mothers"] = [round(float(share), 4) for share in mothers.loc[(iso3, start)]]
            entry["born"], entry["died"] = clean(value=row["births"]), clean(value=row["deaths"])
            entry["battle"] = int(more["battle"])
            entry["co2"] = clean(value=more["co2"] / million)
            entry["energy"] = clean(value=more["primary_energy_consumption"] / million * 1000)
            entry["electricity"] = clean(value=more["electricity_generation"] / million * 1000)
            entry["cleanPower"] = clean(value=more["low_carbon_share_elec"] / 100)
            entry["sunWind"] = clean(value=(more["solar_electricity"] + more["wind_electricity"]) / more["electricity_generation"] if more["electricity_generation"] > 0 else float("nan"))
            if BORN.get(iso3, 0) > start:
                entry["since"] = BORN[iso3]
            if start == STARTS[-1]:
                entry["outlook"], entry["pace"], entry["first"] = (clean(value=ahead[name].get(key=iso3, default=float("nan"))) for name in ("outlook", "pace", "first"))
                # The life table of a disaster year says nothing of the years after it.
                entry["to70"] = None if iso3 in shocked else clean(value=to70.get(key=iso3, default=float("nan")))
                entry["feelSafe"] = clean(value=safe.get(key=iso3, default=float("nan")))
            countries.append(entry)
        then = {} if start == STARTS[-1] else {"people": people_then(ages=ages, panel=panel, births=births, start=start), "temperature": warmth(raw=raw, kept=kept, start=start)}
        ways: dict[tuple[str, str], list[str]] = {}
        for key, reason in said.items():
            ways.setdefault(reason, []).append(key.split()[-1])
        listed = [{"what": what, "how": how, "places": places} for (what, how), places in sorted(ways.items())]
        (out / "starts" / f"{start}.json").write_text(data=json.dumps(obj={"year": start, **then, "countries": countries, "filled": listed}, separators=(",", ":")) + "\n")
        for entry in listed:
            print(f"  {start} filled {entry['what']}: {entry['how']}: {' '.join(entry['places']) if len(entry['places']) < 20 else len(entry['places'])}")
        print(start, len(countries), "countries; gaps:", {key: sum(entry.get(key) is None for entry in countries) for key in ("gdp", "gini", "under30", "cleanAir", "feelSafe", "homicide", "co2", "energy") if any(entry.get(key) is None for entry in countries)})
    if options.starts:
        return
    series = {}
    keep = {"pop": 5, "gdp": 5, "life": 4, "child": 4, "fertility": 3, "libdem": 3, "civil": 1, "coups": 1, "co2": 4, "interstate": 1}
    wide = panel[panel["year"] >= 1960].set_index(["iso3", "year"])
    for iso3 in kept:
        part = wide.loc[iso3]
        series[iso3] = {name: [clean(value=value, digits=digits) for value in part[name].to_numpy(dtype=float)] for name, digits in keep.items()}
    fought = {(a, b, year) for a, b, year, _ in fights(raw=raw).itertuples(index=False) if a in series and b in series}
    began = sorted((year, f"{a}-{b}") for a, b, year in fought if (a, b, year - 1) not in fought and year > 1960)
    level = {(a, b, year): value for a, b, year, value in fights(raw=raw).itertuples(index=False) if a in series and b in series}
    # A year with 1,000 battle deaths after one without: the engine counts a war that starts, and a fight that grows into one, the same way.
    wars = sorted((year, f"{a}-{b}") for (a, b, year), value in level.items() if value == 2 and level.get((a, b, year - 1), 0) < 2 and year > 1960)
    (out / "history.json").write_text(data=json.dumps(obj={"from": 1960, "countries": series, "began": began, "wars": wars}, separators=(",", ":")) + "\n")
    print({path.name: round(path.stat().st_size / 1000) for path in [*out.glob(pattern="*.json"), *(out / "starts").glob(pattern="*.json")]})


if __name__ == "__main__":
    main()
