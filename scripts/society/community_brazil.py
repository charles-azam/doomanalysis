# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""IBGE 2022 Census. National and state observations from the SIDRA API."""

import gzip
import json
import re
from typing import TypedDict

from source import ATLAS, source, write

FILES = {
    "ibgeFaith": (
        "https://servicodados.ibge.gov.br/api/v3/agregados/9537/periodos/2022/variaveis/140?localidades=N1%5Ball%5D%7CN3%5Ball%5D&classificacao=133%5Ball%5D%7C2%5Ball%5D%7C58%5Ball%5D",
        "db90542da21bd001ff91f8c37f2a442a523124c2b18d3fe8d405649afe37f115",
    ),
    "ibgeCor": (
        "https://servicodados.ibge.gov.br/api/v3/agregados/9606/periodos/2022/variaveis/93?localidades=N1%5Ball%5D%7CN3%5Ball%5D&classificacao=86%5Ball%5D%7C2%5Ball%5D%7C287%5Ball%5D",
        "77beef1ef69adf2203b25b2fe4d68a76879eafd6ddef0e4f7b3fce41e7d6eb78",
    ),
    "ibgeAggregate": (
        "https://servicodados.ibge.gov.br/api/v3/agregados/9845/periodos/2022/variaveis/350?localidades=N1%5Ball%5D%7CN3%5Ball%5D&classificacao=1714%5Ball%5D",
        "f27656c2edc591e176dd7f9d56996d85ef7a0a6c805d232871a47786f2af26d7",
    ),
    "ibgeFaithIndigenous": (
        "https://servicodados.ibge.gov.br/api/v3/agregados/10204/periodos/2022/variaveis/363?localidades=N1%5Ball%5D%7CN3%5Ball%5D&classificacao=133%5Ball%5D%7C2%5Ball%5D",
        "26cf0c11edd021541468aab60304b62aa1953361baac08521b36c86cd80527d9",
    ),
    "ibgeEthnicBase": (
        "https://servicodados.ibge.gov.br/api/v3/agregados/10426/periodos/2022/variaveis/350?localidades=N1%5Ball%5D%7CN3%5Ball%5D&classificacao=15%5Ball%5D%7C1440%5Ball%5D",
        "d7a1c6ae7f4abe849c0fd4b63415d8fbc7ebc2cb2c5dad1c19d7763df4919430",
    ),
    "ibgeEthnic": (
        "https://servicodados.ibge.gov.br/api/v3/agregados/10395/periodos/2022/variaveis/350?localidades=N1%5Ball%5D%7CN3%5Ball%5D&classificacao=1840%5Ball%5D%7C1440%5Ball%5D",
        "0671bd0cd9f087ba83c2a74a5f474b5d2cf06d80986d5acbd101b49ec69183f4",
    ),
    "ibgeIndigUse": (
        "https://servicodados.ibge.gov.br/api/v3/agregados/10392/periodos/2022/variaveis/13245?localidades=N1%5Ball%5D%7CN3%5Ball%5D&classificacao=1168%5Ball%5D%7C1336%5Ball%5D%7C1440%5Ball%5D",
        "53482986fe99e8a3be78be8582c7345b93167bf1b17561873d23c99dd6b87e04",
    ),
    "ibgeIndigLang": (
        "https://servicodados.ibge.gov.br/api/v3/agregados/10423/periodos/2022/variaveis/13245?localidades=N1%5Ball%5D%7CN3%5Ball%5D&classificacao=2105%5Ball%5D%7C1440%5Ball%5D",
        "e43d78104ed8099f0d6f07bdeab36c694756c4567ddcfb70f7a2f23611fe6307",
    ),
}
FAITH = [
    "Total", "Roman Catholic", "Evangelical", "Spiritist", "Umbanda and Candomblé",
    "Indigenous traditions", "Other religions", "No religion", "Does not know", "No answer",
]
COLOUR = ["Total", "Branca", "Preta", "Amarela", "Parda", "Indígena", "No answer"]
LOCATION = {"58106": "All locations", "60078": "On Indigenous lands",
            "60079": "Elsewhere · Urban", "72231": "Elsewhere · Rural"}
STATUS = [
    "Total", "One Indigenous language", "Two Indigenous languages", "Three Indigenous languages",
    "Undetermined", "Unclear response", "Does not know", "No Indigenous language at home",
]
SEX = {"6794": "All", "4": "Men", "5": "Women"}


class Sheet(TypedDict):
    labels: list[str]
    strata: list[str]
    rows: dict[str, list[list[int]]]


type Measures = dict[tuple[str, ...], dict[str, int]]
type Keys = dict[str, str]


def states() -> Keys:
    with gzip.open(ATLAS / "society/regions.json.gz") as file:
        geographies = json.load(file)["BRA"]["areas"]
    result = {row["name"].casefold(): row["id"] for row in geographies}
    assert len(result) == 27
    return {"brasil": "total", **result}


def fetch(*, name: str, dimensions: list[str], areas: Keys) -> tuple[Measures, list[Keys]]:
    url, digest = FILES["ibge" + name]
    data = json.loads(source(name="ibge" + name, url=url, sha=digest).read_bytes())[0]
    assert data["unidade"] == "Pessoas"
    values: Measures = {}
    labels: list[Keys] = [{} for _ in dimensions]
    for row in data["resultados"]:
        columns = row["classificacoes"]
        assert [c["id"] for c in columns] == dimensions
        key: list[str] = []
        for i, column in enumerate(columns):
            [(value, title)] = column["categoria"].items()
            assert labels[i].setdefault(value, title) == title
            key.append(value)
        entries: dict[str, int] = {}
        for record in row["series"]:
            location = record["localidade"]
            assert location["nivel"]["id"] in {"N1", "N3"}
            code = areas[location["nome"].casefold()]
            raw = record["serie"]["2022"]
            # SIDRA convention "-" = numerical zero. Never silently import other flags.
            assert raw.isdecimal() or raw == "-"
            entries[code] = int(raw) if raw.isdecimal() else 0
        assert len(entries) == 28 and tuple(key) not in values
        # The religion estimates are rounded separately for every geography.
        gap = entries["total"] - sum(v for a, v in entries.items() if a != "total")
        assert abs(gap) <= (6 if name.startswith("Faith") else 0)
        values[tuple(key)] = entries
    return values, labels


def strata(*, ages: Keys) -> dict[tuple[str, ...], str]:
    if not ages:
        return {(sex,): text for sex, text in SEX.items()}
    total = next(code for code, name in ages.items() if name == "Total")
    groups = {(sex, total): text for sex, text in SEX.items()}
    for code, title in ages.items():
        if re.fullmatch(r"\d+ a \d+ anos|\d+ anos ou mais", title):
            interval = title.replace(" a ", "–").replace(" anos ou mais", "+").replace(" anos", "")
            groups[("6794", code)] = "Age " + interval
    return groups


def population(*, name: str, areas: Keys) -> Sheet:
    race = name == "Cor"
    dimensions = {"Cor": ["86", "2", "287"], "Faith": ["133", "2", "58"],
                  "FaithIndigenous": ["133", "2"]}[name]
    data, columns = fetch(name=name, dimensions=dimensions, areas=areas)
    assert list(columns[0]) == (["95251", "2776", "2777", "2778", "2779", "2780"] if race else
                                ["95278", "95263", "95277", "2826", "2827", "95274", "95275", "2836", "12890", "2837"])
    keys = strata(ages=columns[2] if len(columns) == 3 else {})
    table: Sheet = {"labels": COLOUR if race else FAITH, "strata": list(keys.values()), "rows": {}}
    for area in areas.values():
        rows: list[list[int]] = []
        for key in keys:
            row = [data[(group, *key)][area] for group in columns[0]]
            gap = row[0] - sum(row[1:])
            if race:
                assert gap >= 0
                row.append(gap)
            else:
                assert abs(gap) <= 5
            rows.append(row)
        table["rows"][area] = rows
    return table


def membership(*, areas: Keys, colour: Sheet) -> Sheet:
    data, columns = fetch(name="Aggregate", dimensions=["1714", "2", "286", "287", "2661"], areas=areas)
    assert list(columns[0]) == ["60024", "60025", "60026", "60029"]
    rows = {}
    for area in areas.values():
        all_people = colour["rows"][area][0]
        total, answer, followup, other = (r[area] for r in data.values())
        assert total == answer + followup and answer == all_people[5] and not other
        rows[area] = [[all_people[0], total, answer, followup]]
    return {"labels": ["Total residents", "Indigenous population", "Colour or race question", "Additional question"],
            "strata": ["All ages"], "rows": rows}


def responses(*, areas: Keys) -> tuple[Sheet, Sheet]:
    ethnic, columns = fetch(name="EthnicBase", dimensions=["15", "1440"], areas=areas)
    assert list(columns[0]) == ["201", "202", "203", "204", "205", "206", "207"]
    language, stat = fetch(name="IndigUse", dimensions=["1168", "1336", "1440", "15"], areas=areas)
    assert list(stat[0]) == ["208", "2773", "2774", "2775", "50654", "50655", "57189", "57960"]
    assert list(stat[1]) == ["57961", "58104", "58105", "81448"]
    ethnic_rows = {}
    language_rows = {}
    for area in areas.values():
        a = [[ethnic[(group, loc)][area] for group in columns[0]] for loc in LOCATION]
        b = [[language[(group, "57961", loc, "201")][area] for group in stat[0]] for loc in LOCATION]
        assert all(r[0] == sum(r[1:]) for r in a + b)
        ethnic_rows[area] = a
        language_rows[area] = b
    return ({"labels": ["Total", "One group", "Two groups", "Undetermined", "Unclear response", "Does not know",
                        "No answer"], "strata": list(LOCATION.values()), "rows": ethnic_rows},
            {"labels": STATUS, "strata": list(LOCATION.values()), "rows": language_rows})


def names(*, areas: Keys, language: bool, base: Sheet) -> Sheet:
    data, columns = fetch(
        name="IndigLang" if language else "Ethnic",
        dimensions=["2105", "1440", "1336", "2106"] if language else ["1840", "1440", "2", "58", "2108"],
        areas=areas,
    )
    assert list(columns[1]) == list(LOCATION)
    labels = list(columns[0].values())
    codes = [name.split()[0] for name in labels]
    # Family and branch totals are published alongside their components.
    # Only leaves can be reconciled to mentions. Published status rows are also leaves.
    leaves = [i for i, k in enumerate(codes) if not any(j != k and j.startswith(k) for j in codes)]
    assert len(leaves) == (310 if language else 396)
    assert all(len(group) == 1 for group in columns[2:])
    fixed = [next(iter(key)) for key in columns[2:]]
    table: Sheet = {"labels": ["Total", *labels], "strata": list(LOCATION.values()), "rows": {}}
    for area in areas.values():
        rows = []
        for j, loc in enumerate(LOCATION):
            basis = base["rows"][area][j]
            entries = [data[(key, loc, *fixed)][area] for key in columns[0]]
            if language:
                mentions = basis[1] + 2 * basis[2] + 3 * basis[3] + sum(basis[4:7])
            else:
                mentions = basis[0] + basis[2]
            assert sum(entries[k] for k in leaves) == mentions
            assert max(entries) <= basis[0]
            rows.append([basis[0], *entries])
        assert all(r[0] == sum(r[1:]) for r in zip(*rows, strict=True))
        table["rows"][area] = rows
    return table


def main() -> None:
    areas = states()
    ethnic, speech = responses(areas=areas)
    colour = population(name="Cor", areas=areas)
    members = membership(areas=areas, colour=colour)
    for area in areas.values():
        assert members["rows"][area][0][1] == ethnic["rows"][area][0][0]
    write(name="communities-bra", payload={
        "religion": population(name="Faith", areas=areas),
        "colour": colour, "indigenous": members, "declarations": ethnic,
        "peoples": names(areas=areas, language=False, base=ethnic),
        "spoken": speech, "languages": names(areas=areas, language=True, base=speech),
        "indigFaith": population(name="FaithIndigenous", areas=areas),
    })


if __name__ == "__main__":
    main()
