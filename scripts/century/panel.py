# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5", "country-converter==1.3.1", "openpyxl==3.1.5"]
# ///
"""Joins the public datasets into one row per country and year, 1950 to 2025.

uv run scripts/century/panel.py --raw <folder of raw downloads> --out <panel.csv>

Raw folders and addresses are listed in research/century/data.md. Nothing is estimated here except where a column says so:
`gdp` is the World Bank's GDP per person in 2021 international dollars, carried to the years it lacks by the growth of its
constant-dollar series and, where that is missing, of the Maddison Project, then of the International Monetary Fund.
Where that growth departs far from Maddison's and the other records side with Maddison, his growth is taken for the year (`mended`). `gdpMended` marks those years.
`gdpHow` and `libdemHow` say in words how a value was come by when it is not the country's own figure for that year. Empty means measured.
"""

import argparse
import io
import json
import logging
import zipfile
from collections.abc import Callable
from pathlib import Path

import country_converter as coco
import numpy as np
import pandas as pd
from numpy.typing import NDArray

FIRST, LAST = 1950, 2025
# The year whose prices incomes are given in.
LEVEL = 2021
Floats = NDArray[np.float64]
# States that no longer exist, given to the state that carries their seat or most of their land. None drops the row.
OLD_STATES: dict[int, str | None] = {
    260: "DEU", 265: None, 315: "CZE", 340: "SRB", 345: "SRB", 347: "XKX", 365: "RUS", 678: "YEM", 680: None,
    816: "VNM", 817: None, 626: "SSD", 625: "SDN", 511: None, 341: "MNE", 255: "DEU", 679: "YEM", 713: "TWN", 710: "CHN",
}


# Land borders that are gone, by the last year they stood: of the Soviet Union, Yugoslavia, Czechoslovakia, Sudan before 2011, Pakistan with Bengal, and of South Africa while it ruled Namibia.
# Read in Correlates of War's Direct Contiguity 3.2 and typed. South Africa's own are not in it. No first year is needed: each stood when the panel begins, or when the younger state was born.
GONE: dict[tuple[str, str], int] = {
    **dict.fromkeys((("AFG", "RUS"), ("HUN", "RUS"), ("IRN", "RUS"), ("ROU", "RUS"), ("RUS", "TUR"), ("CZE", "RUS")), 1991), ("ITA", "SRB"): 1991, ("AUT", "SRB"): 1991, ("GRC", "SRB"): 1991, ("ALB", "SRB"): 2007,
    ("CZE", "HUN"): 1992, **dict.fromkeys((("COD", "SDN"), ("KEN", "SDN"), ("SDN", "UGA")), 2010), ("MMR", "PAK"): 1971, ("AGO", "ZAF"): 1989, ("ZAF", "ZMB"): 1989,
}
# Fights that UCDP files inside one state though the army of another fought in them, each read and typed with its source.
BETWEEN = Path("src/data/century/between.json")


def touching(*, today: set[tuple[str, str]]) -> Callable[[str, str, int], bool]:
    """Whether two states shared a land border in a year: those of today, and `GONE`."""
    return lambda a, b, year: (pair := (min(a, b), max(a, b))) in today or year <= GONE.get(pair, 0)


def between_armies(*, table: Path = BETWEEN) -> dict[tuple[int, int], tuple[str, str]]:
    """The fights counted between two states and no longer inside one, by conflict and year of UCDP: the state in which it files them, and the state whose army fought there."""
    return {(int(conflict), int(year)): (str(row["inside"]), str(row["army"])) for row in json.loads(table.read_text())["rows"] if row["counted"] == "between" for conflict, years in row["filed"].items() for year in years}


def iso_of(*, codes: pd.Series) -> pd.Series:
    """ISO alpha-3 of Gleditsch and Ward (or Correlates of War) state numbers."""
    known = [int(code) for code in codes.dropna().unique()]
    converted = coco.convert(names=known, src="GWcode", to="ISO3", not_found=None)
    names = converted if isinstance(converted, list) else [converted]
    table = {code: name if isinstance(name, str) and len(name) == 3 else None for code, name in zip(known, names, strict=True)}
    table.update(OLD_STATES)
    return codes.map(lambda code: None if pd.isna(code) else table.get(int(code)))


def zipped(*, path: Path, starts: str = "") -> pd.DataFrame:
    with zipfile.ZipFile(file=path) as archive:
        name = next(entry for entry in archive.namelist() if entry.endswith(".csv") and entry.split("/")[-1].startswith(starts))
        return pd.read_csv(io.BytesIO(archive.read(name=name)), low_memory=False, skiprows=4 if starts == "API" else 0)


def world_bank(*, raw: Path, code: str) -> pd.Series:
    table = zipped(path=raw / f"wdi-{code}" / "w.zip", starts="API")
    years = [column for column in table.columns if column.isdigit() and FIRST <= int(column) <= LAST]
    long = table.melt(id_vars=["Country Code"], value_vars=years, var_name="year", value_name=code).dropna(subset=[code])
    long["year"] = long["year"].astype(int)
    return long.set_index(["Country Code", "year"])[code].rename_axis(["iso3", "year"])


# States the democracy files keep under an older name until they joined their other half, and Kosovo under a code of its own.
JOINED = {"OWID_GFR": "DEU", "OWID_YAR": "YEM", "OWID_DRV": "VNM", "OWID_KOS": "XKX"}
# The state that ruled a place before the place has figures of its own. Codes starting with OWID_ are states that no longer exist, in the Maddison file.
RULED: dict[str, tuple[str, str]] = {
    "SSD": ("SDN", "Sudan"), "ERI": ("ETH", "Ethiopia"), "TLS": ("IDN", "Indonesia"), "XKX": ("SRB", "Serbia"), "MNE": ("SRB", "Serbia"),
    "SVK": ("OWID_CZS", "Czechoslovakia"), "CZE": ("OWID_CZS", "Czechoslovakia"),
    **{iso3: ("OWID_USS", "the Soviet Union") for iso3 in ("ARM", "AZE", "BLR", "EST", "GEO", "KAZ", "KGZ", "LTU", "LVA", "MDA", "RUS", "TJK", "TKM", "UKR", "UZB")},
}
# Places V-Dem does not score, or not yet, each given the average of the places named beside it. Judged, not measured.
LIKE: dict[str, tuple[tuple[str, ...], str]] = {
    "BHS": (("JAM", "TTO", "BRB"), "Jamaica, Trinidad and Tobago and Barbados"), "BLZ": (("JAM", "TTO", "BRB"), "Jamaica, Trinidad and Tobago and Barbados"),
    "BRN": (("OMN", "QAT", "ARE"), "Oman, Qatar and the Emirates"), "BHR": (("OMN", "QAT", "ARE"), "Oman, Qatar and the Emirates"), "PRI": (("USA",), "the United States"),
}
# Two in five Palestinians live in Gaza (Palestinian Central Bureau of Statistics, 2023). V-Dem scores Gaza and the West Bank apart.
GAZA = 0.4


def grapher(*, raw: Path, folder: str, column: str, name: str) -> pd.Series:
    table = pd.read_csv(next((raw / folder).glob(pattern="*.csv")), low_memory=False).dropna(subset=["code"])
    table = table[table["year"].between(FIRST, LAST)]
    known = set(zip(table["code"], table["year"], strict=True))
    older = table["code"].isin(JOINED)
    table = table[~older | [(JOINED.get(code), year) not in known for code, year in zip(table["code"], table["year"], strict=True)]]
    table["code"] = table["code"].replace(to_replace=JOINED)
    return table.set_index(["code", "year"])[column].rename(name).rename_axis(["iso3", "year"])


def coded(*, path: Path) -> pd.DataFrame:
    """A large file of Our World in Data, countries only. It holds Kosovo without a code."""
    table = pd.read_csv(path, low_memory=False)
    table["iso_code"] = table["iso_code"].mask(cond=table["country"] == "Kosovo", other="XKX")
    return table.dropna(subset=["iso_code"])


def fund(*, raw: Path, code: str) -> pd.Series:
    """A yearly series of the International Monetary Fund's World Economic Outlook."""
    values: dict[str, dict[str, float]] = json.loads((raw / f"imf-{code}" / "i.json").read_text())["values"][code]
    names = {"UVK": "XKX", "WBG": "PSE"}
    rows = {(names.get(iso3, iso3), int(year)): float(value) for iso3, years in values.items() for year, value in years.items() if FIRST <= int(year) <= LAST}
    return pd.Series(data=rows, name=code).rename_axis(["iso3", "year"])


def chained(*, value: Floats, series: tuple[Floats, ...]) -> Floats:
    """Carries a level to the years beside it by the growth of the first series that has both years."""
    filled = value.copy()
    for step, order in ((1, range(len(value) - 2, -1, -1)), (-1, range(1, len(value)))):
        for at in order:
            if np.isnan(filled[at]) and not np.isnan(filled[at + step]):
                for other in series:
                    if other[at] > 0 and other[at + step] > 0:
                        filled[at] = filled[at + step] * other[at] / other[at + step]
                        break
    return filled


def tables(*, raw: Path, panel: pd.DataFrame) -> pd.Series:
    """Output per person at constant national prices, from the Penn World Table: a third record beside the World Bank's and Maddison's."""
    rows = pd.read_stata(raw / "pwt" / "p.dta", columns=["countrycode", "year", "rgdpna", "pop"]).dropna(subset=["rgdpna"])
    series = pd.Series(data=(rows["rgdpna"] / rows["pop"]).to_numpy(), index=pd.MultiIndex.from_arrays(arrays=[rows["countrycode"], rows["year"].astype(int)], names=["iso3", "year"]))
    return series.reindex(index=panel.index).rename("penn")


def grown_by(*, value: Floats, years: int) -> Floats:
    """Growth over a number of years, in logarithms, in the last of them."""
    return np.concatenate([np.full(years, np.nan), np.log(value[years:] / value[:-years])])


def mended(*, value: Floats, maddison: Floats, others: tuple[Floats, ...]) -> tuple[Floats, list[int], bool]:
    """Takes out the breaks of an income series: years in which its growth is an accident of the record.

    A country is looked at when its growth departs from Maddison's by more than 0.7 in logarithms over ten or twenty years, or by 0.25 in one.
    There, each year in which the two differ by more than 0.1 is settled by the other records: Maddison's growth is taken where they side with it.
    Where no other record holds the year, the smaller change is taken. Returns the series, the places of the years mended, and whether the country was looked at.
    """
    apart = {span: np.abs(grown_by(value=value, years=span) - grown_by(value=maddison, years=span)) for span in (1, 10, 20)}
    if not ((apart[1] > 0.25).any() or (apart[10] > 0.7).any() or (apart[20] > 0.7).any()):
        return value, [], False
    own, mad = grown_by(value=value, years=1), grown_by(value=maddison, years=1)
    growth, changed = own.copy(), list[int]()
    for at in np.flatnonzero(apart[1] > 0.1):
        said = [float(other[at]) for other in (grown_by(value=series, years=1) for series in others) if not np.isnan(other[at])]
        nearer = abs(np.mean(said) - mad[at]) < abs(np.mean(said) - own[at]) if said else abs(mad[at]) < abs(own[at])
        if nearer:
            growth[at] = mad[at]
            changed.append(int(at))
    fixed = value.copy()
    for at in range(len(value) - 1, 0, -1):
        if not np.isnan(value[at]) and not np.isnan(value[at - 1]):
            fixed[at - 1] = fixed[at] / np.exp(growth[at])
    return fixed, changed, True


def income(*, panel: pd.DataFrame, raw: Path) -> pd.DataFrame:
    """GDP per person in 2021 international dollars, for every year. `gdpHow` says how a value that is not the country's own was come by, `gdpMended` marks the years whose growth is Maddison's in place of a break."""
    level = world_bank(raw=raw, code="NY.GDP.PCAP.PP.KD").rename("ppp")
    local = world_bank(raw=raw, code="NY.GDP.PCAP.KD").rename("kd")
    maddison = grapher(raw=raw, folder="maddison2", column="gdp_per_capita", name="maddison")
    current, pace = fund(raw=raw, code="PPPPC"), fund(raw=raw, code="NGDP_RPCH")
    panel = panel.join(other=[level, local, maddison, pace.rename("pace")])
    # Output per person at constant prices, from the Fund's growth of output and the United Nations' count of people.
    grown = np.log1p(panel["pace"].fillna(value=0) / 100).groupby(level="iso3").cumsum()
    known = panel["pace"].notna() | panel["pace"].groupby(level="iso3").shift(periods=-1).notna()
    panel["fund"] = (np.exp(grown) / panel["pop"]).where(known)
    panel = panel.join(other=tables(raw=raw, panel=panel))
    shared = panel.dropna(subset=["ppp", "maddison"])
    ratio = (shared["ppp"] / shared["maddison"]).groupby(level="iso3").median()
    typical = float(ratio.median())
    # Prices in the United States, the yardstick of the international dollar: growth of output in dollars less real growth.
    dollars, real = fund(raw=raw, code="PPPGDP")["USA"], pace["USA"]

    def prices(*, year: int) -> float:
        return float(dollars[LEVEL] / dollars[year] / np.prod([1 + real[at] / 100 for at in range(year + 1, LEVEL + 1)]))

    found: dict[str, Floats] = {}
    how: dict[str, list[str]] = {}
    mends: dict[str, list[int]] = {}
    for iso3, rows in panel.groupby(level="iso3"):
        years = rows.index.get_level_values("year").to_numpy()
        ppp, kd, mad, imf, penn = (rows[name].to_numpy(dtype=float) for name in ("ppp", "kd", "maddison", "fund", "penn"))
        value, said = ppp.copy(), ""
        if np.isnan(value).all():
            # No level from the World Bank: the Fund's, at the prices of 2021, from the last year it has up to then. Failing that, Maddison's.
            last = max((year for code, year in current.index if code == iso3 and year <= LEVEL), default=None)
            if last is not None:
                value[years == last] = float(current[(iso3, last)]) * prices(year=last)
            else:
                value = mad * float(ratio.get(key=iso3, default=typical))
                said = f"Maddison Project, times {typical:.2f}, the usual distance to the World Bank's figures" if iso3 not in ratio.index else ""
        value, breaks, looked = mended(value=chained(value=value, series=(kd, mad, imf)), maddison=mad, others=(penn, imf))
        if looked:
            mends[str(iso3)] = [int(years[at]) for at in breaks]
        found[str(iso3)], how[str(iso3)] = value, [said if not np.isnan(entry) else "" for entry in value]
    years = np.arange(FIRST, LAST + 1)
    for iso3, value in found.items():
        if np.isnan(value).all():
            continue
        first, last = int(np.flatnonzero(~np.isnan(value))[0]), int(np.flatnonzero(~np.isnan(value))[-1])
        if first > 0 and iso3 in RULED:
            code, name = RULED[iso3]
            before = found[code] if code in found else maddison[code].reindex(index=years).to_numpy(dtype=float)
            filled = chained(value=value, series=(before,))
            for at in range(first):
                if not np.isnan(filled[at]):
                    how[iso3][at] = f"its level of {years[first]}, the first known, carried back by the growth of {name}, which ruled it"
            value = np.where(years < years[first], filled, value)
        start = int(np.flatnonzero(~np.isnan(value))[0])
        for at in range(len(years)):
            if at < start:
                value[at], how[iso3][at] = value[start], f"its level of {years[start]}, the first known"
            elif at > last:
                value[at], how[iso3][at] = value[last], f"its level of {years[last]}, the last known"
        found[iso3] = value
    panel["gdp"] = np.concatenate([found[str(iso3)] for iso3 in panel.index.get_level_values("iso3").unique()])
    panel["gdpHow"] = [said for iso3 in panel.index.get_level_values("iso3").unique() for said in how[str(iso3)]]
    panel["gdpMended"] = [int(year in mends.get(str(iso3), [])) for iso3, year in panel.index]
    for iso3, breaks in mends.items():
        print("income looked at:", iso3, "Maddison's growth in" if breaks else "kept", *breaks)
    return panel.drop(columns=["ppp", "kd", "maddison", "pace", "fund", "penn"])


def freedom(*, panel: pd.DataFrame, raw: Path) -> pd.DataFrame:
    """V-Dem's liberal democracy index for every year. `libdemHow` says where a score that is not the country's own comes from."""
    column = "libdem_vdem__estimate_best"
    table = pd.read_csv(next((raw / "libdem").glob(pattern="*.csv")), low_memory=False)
    west, gaza = (table[table["entity"] == f"Palestine/{name}"].set_index("year")[column] for name in ("West Bank", "Gaza"))
    panel = panel.join(other=grapher(raw=raw, folder="libdem", column=column, name="libdem"))
    scores = {str(iso3): rows.droplevel(level="iso3").copy() for iso3, rows in panel["libdem"].groupby(level="iso3")}
    how = {iso3: pd.Series(data="", index=rows.index) for iso3, rows in scores.items()}
    for year in scores["PSE"].index:
        both = [(score[year], weight) for score, weight in ((west, 1 - GAZA), (gaza, GAZA)) if year in score.index]
        if both:
            scores["PSE"][year] = sum(score * weight for score, weight in both) / sum(weight for _, weight in both)
            how["PSE"][year] = "V-Dem's scores of the West Bank and Gaza, weighted three to two" if len(both) == 2 else ""
    for iso3, (models, names) in LIKE.items():
        gaps = scores[iso3].isna()
        scores[iso3][gaps] = pd.concat(objs=[scores[model] for model in models], axis=1).mean(axis=1)[gaps]
        how[iso3][gaps] = f"judged: the average of {names}" if len(models) > 1 else f"judged: the score of {names}"
    for iso3, (code, name) in RULED.items():
        if code in scores:
            gaps = scores[iso3].isna()
            scores[iso3][gaps] = scores[code][gaps]
            how[iso3][gaps] = f"the score of {name}, which ruled it"
    for iso3, score in scores.items():
        known = list(score.dropna().index)
        for year in score.index[score.isna()] if known else []:
            near = max((other for other in known if other < year), default=known[0])
            how[iso3][year] = f"its score of {near}, the {'last' if near < year else 'first'} known"
        scores[iso3] = score.ffill().bfill()
    order = panel.index.get_level_values("iso3").unique()
    panel["libdem"] = np.concatenate([scores[str(iso3)].to_numpy(dtype=float) for iso3 in order])
    panel["libdemHow"] = np.concatenate([how[str(iso3)].to_numpy() for iso3 in order])
    return panel


def placed(*, rows: pd.DataFrame, armies: dict[tuple[int, int], tuple[str, str]] | None = None) -> pd.Series:
    """The country a conflict inside a state was fought in.

    UCDP files two of Israel's conflicts under Israel: with Palestinian groups, here counted in Palestine from 1994, when the Palestinian Authority took office, and with Hezbollah, counted in Lebanon.
    A fight that `between.json` counts between two states has no country, unless `armies` is given without it.
    """
    where = iso_of(codes=pd.to_numeric(rows["gwno_loc"], errors="coerce")).copy()
    where[(rows["conflict_id"] == 234) & (rows["year"] >= 1994)] = "PSE"
    where[rows["conflict_id"] == 426] = "LBN"
    moved = between_armies() if armies is None else armies
    where[[(int(conflict), int(year)) in moved for conflict, year in rows[["conflict_id", "year"]].itertuples(index=False)]] = None
    return where


def conflicts(*, panel: pd.DataFrame, raw: Path) -> pd.DataFrame:
    """The worst internal and interstate conflict of each country and year (0 none, 1 from 25 battle deaths, 2 from 1,000). `soil` is the worst that UCDP files under the country, whoever fought: what people flee. `fronts` counts the conflicts inside it that reached 25 battle deaths that year: UCDP's own numbers, one for power and one for each region fought over."""
    acd = zipped(path=raw / "acd" / "a.zip")
    inside = acd[acd["type_of_conflict"].isin([3, 4])].copy()
    # UCDP files the United States against al-Qaeda under the United States. It was planned and mostly fought in other countries.
    inside = inside[~((inside["location"].str.startswith("United States")) & (inside["year"] >= 2001))]
    soil = inside.assign(iso3=placed(rows=inside, armies={})).dropna(subset=["iso3"]).groupby(["iso3", "year"])["intensity_level"].max().rename("soil")
    inside["iso3"] = placed(rows=inside)
    own = inside.dropna(subset=["iso3"]).groupby(["iso3", "year"])
    civil, fronts = own["intensity_level"].max().rename("civil"), own["conflict_id"].nunique().rename("fronts")
    between = acd[acd["type_of_conflict"] == 2]
    sides: list[pd.DataFrame] = []
    for column in ("gwno_a", "gwno_b"):
        part = between.assign(code=between[column].astype(str).str.split(pat=",")).explode(column="code")
        part["iso3"] = iso_of(codes=pd.to_numeric(part["code"], errors="coerce"))
        sides.append(part[["iso3", "year", "intensity_level"]])
    armies = between_armies()
    sides += [pd.DataFrame(data=[{"iso3": iso3, "year": row.year, "intensity_level": row.intensity_level} for iso3 in armies.get((int(row.conflict_id), int(row.year)), ())]) for row in inside.itertuples()]
    state = pd.concat(objs=sides).dropna().groupby(["iso3", "year"])["intensity_level"].max().rename("interstate")
    deaths = zipped(path=raw / "brd" / "a.zip")
    deaths["iso3"] = placed(rows=deaths)
    battle = deaths.dropna(subset=["iso3"]).groupby(["iso3", "year"])["bd_best"].sum().rename("battle")
    panel = panel.join(other=[civil, fronts, state, soil, battle])
    return panel.fillna(value={"civil": 0, "fronts": 0, "interstate": 0, "soil": 0, "battle": 0})


def power(*, panel: pd.DataFrame, raw: Path) -> pd.DataFrame:
    """The share of the politically relevant population shut out of central power (Ethnic Power Relations)."""
    epr = pd.read_csv(raw / "epr" / "e.csv")
    epr["iso3"] = iso_of(codes=epr["gwid"])
    epr = epr.dropna(subset=["iso3"])
    epr["to"] = epr["to"].where(epr["to"] < 2021, LAST)
    rows = [
        (row.iso3, year, float(row.size_), row.status in {"POWERLESS", "DISCRIMINATED", "SELF-EXCLUSION"})
        for row in epr.rename(columns={"size": "size_", "from": "start"}).itertuples()
        for year in range(max(FIRST, int(row.start)), int(row.to) + 1)
        if row.status not in {"IRRELEVANT", "STATE COLLAPSE"}
    ]
    long = pd.DataFrame(data=rows, columns=["iso3", "year", "size", "out"])
    long["shut"] = long["size"] * long["out"]
    grouped = long.groupby(["iso3", "year"])
    excluded = (grouped["shut"].sum() / grouped["size"].sum().clip(lower=0.05)).clip(upper=1).rename("excluded")
    return panel.join(other=[excluded, grouped.size().rename("groups")])


def members(*, raw: Path) -> dict[str, list[tuple[int, int]]]:
    """The years in which each country was a state, by the Correlates of War list. Those still states in 2016, when the list ends, are taken to go on."""
    rows = pd.read_csv(raw / "states" / "s.csv", encoding="latin-1")
    rows["iso3"] = iso_of(codes=rows["ccode"])
    spans: dict[str, list[tuple[int, int]]] = {"XKX": [(2008, 9999)], "PSE": [(2012, 9999)]}
    for iso3, first, last in rows.dropna(subset=["iso3"])[["iso3", "styear", "endyear"]].itertuples(index=False):
        spans.setdefault(str(iso3), []).append((int(first), 9999 if int(last) >= 2016 else int(last)))
    return spans


def neighbours(*, panel: pd.DataFrame, pairs: pd.DataFrame) -> pd.DataFrame:
    """Whether a land neighbour had a civil war (1,000 deaths) or conflict that year. The pairs that touch today come from near.ts, measured on Natural Earth's map, and those that once did from `GONE`."""
    civil = panel["civil"].reset_index()
    once = pd.DataFrame(data=[(*pair, last) for (a, b), last in GONE.items() for pair in ((a, b), (b, a))], columns=["a", "b", "last"])
    joined = pd.concat(objs=[pairs.assign(last=LAST), once], ignore_index=True).merge(right=civil, left_on="b", right_on="iso3")
    joined = joined[joined["year"] <= joined["last"]]
    near = joined.groupby(["a", "year"])["civil"].max().rename("nearby").rename_axis(["iso3", "year"])
    return panel.join(other=near).fillna(value={"nearby": 0})


def main() -> None:
    logging.getLogger(name="country_converter").setLevel(level=logging.CRITICAL)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raw", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    options = parser.parse_args()
    raw: Path = options.raw
    people = pd.read_csv(raw / "wppind" / "w.csv.gz", low_memory=False, encoding="utf-8-sig")
    people = people[people["ISO3_code"].notna() & people["Time"].between(FIRST, LAST)]
    wanted = {"TPopulation1July": "pop", "LEx": "life", "TFR": "fertility", "Q5": "child", "IMR": "infant", "MedianAgePop": "age", "CNMR": "migration", "CDR": "deaths", "CBR": "births"}
    panel = people.rename(columns={"ISO3_code": "iso3", "Time": "year", **wanted}).set_index(["iso3", "year"])[list(wanted.values())]
    panel["pop"] = panel["pop"] * 1000
    ages = pd.read_csv(raw / "wppage" / "w.csv.gz", low_memory=False, encoding="utf-8-sig", usecols=["ISO3_code", "Time", "AgeGrpStart", "PopTotal"])
    ages = ages[ages["ISO3_code"].notna() & ages["Time"].between(FIRST, LAST)]
    wide = ages.pivot_table(index=["ISO3_code", "Time"], columns="AgeGrpStart", values="PopTotal", aggfunc="sum").rename_axis(["iso3", "year"])
    adults = wide.loc[:, 15:].sum(axis=1)
    panel["youth"] = (wide[15] + wide[20]) / adults
    panel["work"] = wide.loc[:, 15:60].sum(axis=1) / wide.sum(axis=1)
    panel["old"] = wide.loc[:, 65:].sum(axis=1) / wide.sum(axis=1)
    panel = panel.sort_index()
    panel = income(panel=panel, raw=raw)
    panel = freedom(panel=panel, raw=raw)
    panel = panel.join(other=grapher(raw=raw, folder="eldem", column=pd.read_csv(raw / "eldem" / "d.csv", nrows=1).columns[3], name="eldem"))
    panel = conflicts(panel=panel, raw=raw)
    panel = power(panel=panel, raw=raw)
    panel = neighbours(panel=panel, pairs=pd.read_csv(options.out.with_name("borders.csv")))
    coups = pd.read_csv(raw / "coups2" / "c.csv")
    coups["iso3"] = iso_of(codes=coups["cow_code"])
    tried = coups.dropna(subset=["iso3"]).groupby(["iso3", "year"])
    panel = panel.join(other=[tried.size().rename("coups"), tried["outcome"].apply(lambda outcomes: int((outcomes == "successful").sum())).rename("coupsWon")])
    panel = panel.fillna(value={"coups": 0, "coupsWon": 0})
    for code, name in {
        "SI.POV.GINI": "gini", "EN.ATM.PM25.MC.M3": "pm25", "EN.ATM.PM25.MC.T1.ZS": "smoky", "VC.IHR.PSRC.P5": "homicide", "SH.H2O.BASW.ZS": "water", "EG.ELC.ACCS.ZS": "power",
        "GC.DOD.TOTL.GD.ZS": "debt", "NE.GDI.TOTL.ZS": "invest", "SE.SEC.ENRR": "school", "NE.TRD.GNFS.ZS": "trade", "FP.CPI.TOTL.ZG": "inflation",
    }.items():
        panel = panel.join(other=world_bank(raw=raw, code=code).rename(name))
    for line in ("pip", "pip20", "pip30"):
        table = pd.read_csv(raw / line / "p.csv", low_memory=False)
        # Argentina is surveyed in its cities only: the figure for its cities stands for the country, as in the World Bank's own totals.
        table = table[(table["reporting_level"] == "national") | (table["country_code"] == "ARG")].drop_duplicates(subset=["country_code", "reporting_year"])
        table = table.set_index(["country_code", "reporting_year"]).rename_axis(["iso3", "year"])
        panel = panel.join(other=table["headcount"].rename({"pip": "under10", "pip20": "under20", "pip30": "under30"}[line]))
    # What the World Bank gives as the middle and the average of a day's income or spending, and the years that lie on or between surveys.
    panel = panel.join(other=[table["median"].rename("median"), table["mean"].rename("average"), table["estimation_type"].rename("estimation"), table["estimation_type"].isin(["survey", "interpolation"]).astype(int).rename("surveyed")])
    panel = panel.join(other=fund(raw=raw, code="GGXWDG_NGDP").rename("debtAll"))
    co2 = coded(path=raw / "co2" / "c.csv").set_index(["iso_code", "year"])[["co2", "primary_energy_consumption"]].rename_axis(["iso3", "year"])
    panel = panel.join(other=co2)
    energy = coded(path=raw / "energy" / "e.csv").set_index(["iso_code", "year"])
    panel = panel.join(other=energy[["electricity_generation", "solar_electricity", "wind_electricity", "fossil_share_energy", "low_carbon_share_elec"]].rename_axis(["iso3", "year"]))
    panel["primary_energy_consumption"] = panel["primary_energy_consumption"].fillna(value=energy["primary_energy_consumption"].rename_axis(["iso3", "year"]))
    # Kept: states and territories of at least 300,000 people that the atlas shows.
    dependencies = {"GLP", "MTQ", "REU", "GUF", "MYT", "NCL", "PYF", "ESH", "CUW", "GUM", "MAC"}
    latest = panel["pop"].xs(key=LAST, level="year")
    kept = [str(iso3) for iso3 in latest[latest >= 300_000].index if iso3 not in dependencies]
    panel = panel.loc[kept]
    spans = members(raw=raw)
    panel["state"] = [int(any(first <= year <= last for first, last in spans.get(str(iso3), []))) for iso3, year in panel.index]
    options.out.parent.mkdir(parents=True, exist_ok=True)
    panel.round(decimals=5).to_csv(options.out)
    print(len(kept), "countries,", len(panel), "rows")
    print(panel.notna().groupby(level="year").mean().loc[[1960, 1980, 2000, 2015, 2024, 2025]].round(2).T.to_string())


if __name__ == "__main__":
    main()
