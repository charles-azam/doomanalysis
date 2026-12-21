# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""uv run scripts/society/registers.py [--refresh]

Keep the two national classifications and the two Eurostat tables separate.
No inference about a person's nationality from a parent or a place of birth.
"""

import json
import sys
from typing import TypedDict
from urllib.parse import quote

from source import ATLAS, source, write

SCB = "https://statistikdatabasen.scb.se/api/v2/tables/"
DST = "https://api.statbank.dk/v1/data/"
EU = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/"
PERIODS = 8
type Vector = list[int]
type CrossTable = dict[str, dict[str, Vector]]


class Labels(TypedDict):
    label: dict[str, str]
    index: dict[str, int]


class Dimension(TypedDict):
    category: Labels


class Scb(TypedDict):
    size: list[int]
    dimension: dict[str, Dimension]
    value: Vector


class Europe(TypedDict):
    id: list[str]
    size: list[int]
    dimension: dict[str, Dimension]
    value: dict[str, int]
    status: dict[str, str]
    updated: str


def fetch(*, name: str, url: str) -> str:
    return source(name=name, url=url, refresh="--refresh" in sys.argv).read_text(encoding="utf-8-sig")


def denmark(*, name: str, table: str, query: str, sizes: list[int]) -> Scb:
    text = fetch(name=name, url=f"{DST}{table}/JSONSTAT?lang=en&{query}")
    raw = json.loads(text)["dataset"]
    assert raw["dimension"]["size"] == sizes
    result: Scb = raw
    assert all(v is not None and v >= 0 for v in result["value"])
    return result


def sweden(*, name: str, table: int, choices: dict[str, str], sizes: list[int]) -> Scb:
    query = "&".join(f"valuecodes%5B{field}%5D={quote(key, safe='*')}" for field, key in choices.items())
    text = fetch(name=name, url=f"{SCB}TAB{table}/data?lang=en&outputFormat=json-stat2&{query}")
    result: Scb = json.loads(text)
    assert result["size"] == sizes and all(v is not None and v >= 0 for v in result["value"])
    return result


def sum_rows(*, values: Vector, offset: int, rows: int, width: int) -> Vector:
    return [sum(values[offset + i:offset + rows * width:width]) for i in range(width)]


def danish() -> dict[str, object]:
    years = list(range(2019, 2027))
    dates = "&Tid=" + ",".join(str(yr) + "K1" for yr in years)
    base = "OMR%C3%85DE=000&K%C3%98N=TOT&ALDER=IALT&"
    origins = denmark(
        name="dkorigin", table="FOLK1C", query=base + "HERKOMST=*&IELAND=*" + dates,
        sizes=[1, 1, 1, 4, 242, 1, PERIODS],
    )
    countries = denmark(
        name="dkcit", table="FOLK1B", query=base + "STATSB=*" + dates,
        sizes=[1, 1, 1, 242, 1, PERIODS],
    )
    citizenship = denmark(
        name="dkcitall", table="FOLK1D", query=base + "STATSB=*" + dates,
        sizes=[1, 1, 1, 3, 1, PERIODS],
    )
    assert list(citizenship["dimension"]["STATSB"]["category"]["index"]) == ["TOT", "DANSK", "UDLAND"]
    assert list(origins["dimension"]["HERKOMST"]["category"]["index"]) == ["TOT", "5", "4", "3"]
    assert origins["dimension"]["IELAND"]["category"] == countries["dimension"]["STATSB"]["category"]
    labels = origins["dimension"]["IELAND"]["category"]
    names = labels["label"].copy()
    total = origins["value"][:PERIODS]
    assert total == countries["value"][:PERIODS] == citizenship["value"][:PERIODS]
    series: CrossTable = {}
    offset = PERIODS * 242
    for code, position in labels["index"].items():
        i = position * PERIODS
        series[code] = {
            "citizens": countries["value"][i:i + PERIODS],
            "immigrants": origins["value"][offset * 2 + i:offset * 2 + i + PERIODS],
            "descendants": origins["value"][offset * 3 + i:offset * 3 + i + PERIODS],
        }
    summary = series.pop("0000")
    del names["0000"]
    summary["residents"] = total
    summary["citizens"] = citizenship["value"][-PERIODS:]
    summary["danish"] = origins["value"][offset:offset + PERIODS]
    for pos, year in enumerate(years):
        assert total[pos] == summary["danish"][pos] + summary["immigrants"][pos] + summary["descendants"][pos]
        # BEF5 separates Greenland and the Faroe Islands. KRYDS3 combines
        # them with Denmark, so only BEF5 is used for individual birthplace.
        table = denmark(
            name=f"dkbef{year}", table="BEF5",
            query=f"K%C3%98N=*&ALDER=*&FODLAND=*&Tid={year}",
            sizes=[2, 126, 243, 1, 1],
        )
        births = table["dimension"]["FODLAND"]["category"]
        counts = sum_rows(values=table["value"], offset=0, rows=2 * 126, width=243)
        assert sum(counts) == total[pos]
        for code, index in births["index"].items():
            label = births["label"][code]
            assert code not in names or names[code] == label
            names[code] = label
            series.setdefault(code, {}).setdefault("born", []).append(counts[index])
    summary["domestic"] = series["5100"]["born"]
    assert summary["residents"][-1] == 6_025_603 and summary["domestic"][-1] == 5_133_434
    return {"years": years, "summary": summary, "rows": series, "names": names}


def swedish() -> dict[str, object]:
    years = list(range(2018, 2026))
    past = ",".join(map(str, years[:-1]))
    origins = sweden(
        name="swedish", table=6772,
        choices={"Ursprung": "*", "Kon": "TotSa", "Fodelseland": "*", "Tid": "*", "ContentsCode": "*"},
        sizes=[6, 1, 206, 1, PERIODS],
    )
    current = sweden(
        name="scb2025", table=6648,
        choices={"Region": "00", "UtlBakgrund": "*", "Alder": "TOT1", "Kon": "TotSa", "ContentsCode": "*", "Tid": "*"},
        sizes=[1, 5, 1, 1, 1, 1],
    )
    previous = sweden(
        name="scb2024", table=4824,
        choices={"Region": "00", "UtlBakgrund": "*", "Alder": "*", "Kon": "*", "ContentsCode": "*", "Tid": past},
        sizes=[1, 4, 101, 2, 1, 7],
    )
    nationals = sweden(
        name="scbcitall", table=6647,
        choices={"Medbland": "*", "Alder": "TotSA", "Kon": "TotSa", "ContentsCode": "*", "Tid": "*"},
        sizes=[209, 1, 1, 1, 1],
    )
    older = sweden(
        name="scbcitoldall", table=4012,
        choices={"Medbland": "*", "Alder": "tot", "Kon": "*", "ContentsCode": "*", "Tid": past},
        sizes=[209, 1, 2, 1, 7],
    )
    assert list(current["dimension"]["UtlBakgrund"]["category"]["index"]) == ["TotUI", "08", "4", "5", "6"]
    assert list(previous["dimension"]["UtlBakgrund"]["category"]["index"]) == ["08", "4", "5", "6"]
    assert nationals["dimension"]["Medbland"]["category"] == older["dimension"]["Medbland"]["category"]
    assert list(origins["dimension"]["Tid"]["category"]["index"]) == list(map(str, years))
    summary: dict[str, Vector] = {}
    for k, field in enumerate(("born", "two", "one", "neither")):
        counts = sum_rows(values=previous["value"], offset=k * 202 * 7, rows=202, width=7)
        summary[field] = counts + [current["value"][k + 1]]
    summary["residents"] = [sum(counts) for counts in zip(*summary.values(), strict=True)][:-1] + [current["value"][0]]
    fields = {
        "Utr": "born", "Inr2uS": "both", "Inr2uOF": "twoFather", "Inr2uOM": "twoMother",
        "Inr1uF": "oneFather", "Inr1uM": "oneMother",
    }
    groups = origins["dimension"]["Ursprung"]["category"]["index"]
    assert set(fields) == set(groups)
    countries = origins["dimension"]["Fodelseland"]["category"]
    names = countries["label"].copy()
    series: CrossTable = {}
    for code, i in countries["index"].items():
        series[code] = {}
        for field, position in groups.items():
            start = (position * len(names) + i) * PERIODS
            series[code][fields[field]] = origins["value"][start:start + PERIODS]
    for code, i in nationals["dimension"]["Medbland"]["category"]["index"].items():
        label = nationals["dimension"]["Medbland"]["category"]["label"][code]
        counts = sum_rows(values=older["value"], offset=i * 14, rows=2, width=7) + [nationals["value"][i]]
        if code == "TOT":
            summary["citizens"] = counts
            continue
        assert code not in names or names[code] == label
        names[code] = label
        series.setdefault(code, {})["citizens"] = counts
    # 2025 uses the Cell Key Method. Use the independently protected aggregates,
    # never force individual counts to reconcile with the official totals.
    for i in range(7):
        by_field = {
            field: sum(row[field][i] for row in series.values() if field in row)
            for field in fields.values()
        }
        assert by_field["born"] == summary["born"][i]
        assert by_field["twoFather"] == by_field["twoMother"]
        assert by_field["both"] + by_field["twoFather"] == summary["two"][i]
        assert by_field["oneFather"] + by_field["oneMother"] == summary["one"][i]
    assert summary["residents"][-1] == 10_605_529 and summary["born"][-1] == 2_210_638
    return {"years": years, "summary": summary, "rows": series, "names": names}


def europe() -> dict[str, object]:
    params = "?lang=en&age=TOTAL&sex=T&sinceTimePeriod=2019"
    births: Europe = json.loads(fetch(
        name="eubirth", url=EU + "migr_pop3ctb" + params + "&c_birth=TOTAL&c_birth=FOR&c_birth=UNK",
    ))
    citizens: Europe = json.loads(fetch(
        name="eucit2", url=EU + "migr_pop1ctz" + params + "&citizen=TOTAL&citizen=NAT&citizen=FOR_STLS"
        "&citizen=STLS&citizen=UNK&citizen=NEU27_2020_FOR&citizen=EU27_2020_FOR&citizen=EXT_EU27_2020",
    ))
    codes = {row["iso2"]: row["id"] for row in json.loads((ATLAS / "observations.json").read_text())["rows"]}
    codes |= {"EL": "GRC"}
    # Eurostat permits commercial republication of these EU, EFTA and candidate-country data.
    # https://ec.europa.eu/eurostat/help/copyright-notice
    coverage = set("BE BG CZ DK DE EE IE EL ES FR HR IT CY LV LT LU HU MT NL AT PL PT RO SI SK FI SE IS LI NO CH TR".split())
    years = list(range(2019, 2026))
    places: dict[str, dict[int, dict[str, int | str]]] = {}
    for table, measures in [
        (births, {"FOR": "foreign", "TOTAL": "birthTotal", "UNK": "unknownBirth"}),
        (citizens, {"FOR_STLS": "nonCitizen", "TOTAL": "citizenTotal", "STLS": "stateless", "UNK": "unknownCitizen"}),
    ]:
        assert table["id"][2:] == ["age", "unit", "sex", "geo", "time"]
        assert list(table["dimension"]["time"]["category"]["index"])[:7] == list(map(str, years))
        category = table["dimension"][table["id"][1]]["category"]["index"]
        places_index = table["dimension"]["geo"]["category"]["index"]
        for iso2, country in places_index.items():
            if iso2 not in coverage:
                continue
            for code, label in measures.items():
                for t, year in enumerate(years):
                    key = str((category[code] * len(places_index) + country) * table["size"][-1] + t)
                    status = table["status"].get(key, "")
                    if key not in table["value"] or "N" in status:
                        continue
                    assert set(status).issubset(set("bep"))
                    record = places.setdefault(codes[iso2], {}).setdefault(year, {})
                    record[label] = table["value"][key]
                    if status:
                        record[label + "Status"] = status
    assert places["DNK"][2025]["foreign"] == 862_074
    assert places["SWE"][2025]["nonCitizen"] == 822_876
    return {"years": years, "places": places, "releases": [births["updated"], citizens["updated"]]}


if __name__ == "__main__":
    write(name="registers", payload={"DNK": danish(), "SWE": swedish(), "europe": europe()})
