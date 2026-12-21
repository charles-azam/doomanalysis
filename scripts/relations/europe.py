"""Eurostat EU-SILC. Country profiles from age, sex and household tables.

uv run --python 3.13 scripts/relations/europe.py

© European Union, 2026. Data selected, reformatted and joined by the atlas.
Eurostat is not responsible for the resulting presentation or conclusions.
The two sets of survey tables can give slightly different population totals.
Keep the denominator associated with each breakdown and never impute blanks.
"""
import json
from collections import Counter
from typing import TypedDict

from common import COUNTRIES, download, save

ISO3 = dict(pair.split(":") for pair in """
BE:BEL BG:BGR CZ:CZE DK:DNK DE:DEU EE:EST IE:IRL EL:GRC ES:ESP FR:FRA HR:HRV IT:ITA
CY:CYP LV:LVA LT:LTU LU:LUX HU:HUN MT:MLT NL:NLD AT:AUT PL:POL PT:PRT RO:ROU SI:SVN SK:SVK
FI:FIN SE:SWE IS:ISL NO:NOR CH:CHE UK:GBR ME:MNE MK:MKD AL:ALB RS:SRB TR:TUR XK:XKX
""".split())
DATA = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/"
TABLES = {
    "pw03": ("socialTrust", False), "pw04": ("socialTrust", True),
    "pw06": ("support", False), "pw07": ("support", True),
    "pw10": ("leftOut", False), "pw11": ("leftOut", True),
    "scp19": ("activities", False), "scp20": ("activities", True),
}
ACTIVITY = {"AC41A": "formal", "AC42A": "informal", "AC43A": "citizenship"}
AGES = ["Y_GE16", "Y16-24", "Y25-34", "Y35-49", "Y50-64", "Y65-74", "Y_GE75"]


class Category(TypedDict):
    index: dict[str, int]


class Dimension(TypedDict):
    category: Category


class JsonStat(TypedDict):
    id: list[str]
    size: list[int]
    dimension: dict[str, Dimension]
    value: dict[str, float]
    status: dict[str, str]
    updated: str


type Metric = dict[str, dict[int, dict[str, tuple[float, str]]]]


def cohort(*, row: dict[str, str], household: bool) -> str | None:
    if not household:
        assert row["isced11"] == "TOTAL" and row["sex"] in {"F", "M", "T"}
        return row["sex"] + row["age"] if row["age"] in AGES else None
    if row["hhcomp"] not in {"TOTAL", "DCH", "NDCH"}:
        return None
    dims = [row[name] for name in ("quant_inc", "deg_urb", "hhcomp") if row[name] != "TOTAL"]
    if len(dims) > 1:
        return None
    return dims[0] if dims else "households"


def read(*, code: str, household: bool) -> JsonStat:
    tag = "free" if household else "all"
    url = DATA + "ilc_" + code + "?lang=en" + ("" if household else "&isced11=TOTAL")
    file = download(name=f"ilc_{code}-{tag}.json", url=url)
    data: JsonStat = json.loads(file.read_text(encoding="utf-8"))
    # Re-check all flags, fields, coverage and table discrepancies on a new release.
    assert data["updated"].startswith("2026-12-16")
    return data


def build() -> None:
    metrics: dict[str, Metric] = {}
    codes: dict[str, str] = {}
    flags: Counter[str] = Counter()
    for code, (topic, household) in TABLES.items():
        tab = read(code=code, household=household)
        indices = {dim: {pos: key for key, pos in tab["dimension"][dim]["category"]["index"].items()}
                   for dim in tab["id"]}
        # JSON-stat uses row-major arrays and sparse integer position keys.
        # Missing positions never get a zero or an adjacent year's value.
        for cell, value in tab["value"].items():
            position = int(cell)
            row: dict[str, str] = {}
            for dim, count in reversed(list(zip(tab["id"], tab["size"], strict=True))):
                position, slot = divmod(position, count)
                row[dim] = indices[dim][slot]
            assert position == 0 and row["freq"] == "A"
            if row["geo"] in {"EU27_2020", "EA21", "EA20"}:
                continue
            place = ISO3[row["geo"]]
            assert place in COUNTRIES
            group = cohort(row=row, household=household)
            if group is None:
                continue
            codes[place] = row["geo"]
            metric = ACTIVITY[row["acl00"]] if topic == "activities" else topic
            assert row["unit"] == ("RTG" if metric == "socialTrust" else "PC")
            assert 0 <= value <= (10 if metric == "socialTrust" else 100)
            flag = tab["status"].get(cell, "")
            assert flag in {"", "b", "u", "bu", "p"}, (metric, place, cell, flag)
            flags[flag] += 1
            by_year = metrics.setdefault(metric, {}).setdefault(place, {})
            entry = by_year.setdefault(int(row["time"]), {})
            assert group not in entry
            entry[group] = (value, flag)
    mismatches = 0
    for topic, layer in metrics.items():
        samples = [cell for country in layer.values() for cell in country.values()]
        for values in samples:
            assert "TY_GE16" in values
            if "households" in values:
                standard, by_income = values["TY_GE16"][0], values["households"][0]
                mismatches += int(standard != by_income)
                assert abs(standard - by_income) <= (0.101 if topic == "socialTrust" else 0.601)
        print(topic, len(layer), "countries", len(samples), "waves", sum(map(len, samples)), "observations")
    print(mismatches, "differences in overlapping national totals", flags)
    assert len(codes) == 37 and mismatches == 79 and sum(flags.values()) == 17628
    save(name="silc", data={"codes": codes, "metrics": metrics})


if __name__ == "__main__":
    build()
