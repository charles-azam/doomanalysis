# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""Swiss FSO Structural Survey. Rebuild with Python 3.13 and openpyxl."""

import gzip
import json
import re
import unicodedata
from collections.abc import Sequence
from io import BytesIO
from typing import TypedDict

import openpyxl
from openpyxl.cell.read_only import ReadOnlyCell
from openpyxl.workbook.workbook import Workbook
from source import ATLAS, source, write

FILES = {
    "chsReligion": (36347560, "0dfdee004874ce44d44e17241327603fe96537d10fb476545e8a1abb76e6c48a"),
    "chsLang": (36399483, "f8784579efeda26960285de2c0e7527c64d5d17f5a7f1a34f51ee1fe90aa41c5"),
    "chsReligionStruct": (36347567, "b83e711d4b971ef8ccaad3e33be5763e068c650ce3f6cb0e7fc409f01d1d3da9"),
    "chsLangStruct": (36399500, "35ec3e889e7cfaa03ce00f2bbe189ed47308272e209489b2338f86a20b54c5ac"),
    "chsLangHome": (36399541, "10c5da4a2b913c4786effba8c90416b5968e25824ddf70d630424d78c6d33bca"),
    "chsLangWork": (36399568, "809a8ac14be38f296dc35f34cc4488051723d8dcd425372cef82af7e8caceded"),
    "chsLangMulti": (36399598, "815ba93d5ba819900582fc21c07dddeef9fed7c0988dd3e5db1bb27e1939865b"),
    "chsLangSchool": (36399584, "8dd4c364243d94d18655e9e68abfbb60f0d35e7d9d8315751c70695d86152c1c"),
    "chsReligionNat": (36347562, "96c04bc34f08d147f5cbc2842d14dafe7df961b99548fad1aec55233512b10e7"),
    "chsLangNat": (36399498, "bae6f5f07c4be62095680d39354e294cf01e572832c7d7ffc1df8032e83486e5"),
    "chsLangHomeNat": (36399538, "53aa606bf0d0cb8d16c1fb968384c724defe38b67f4c732366ef0c5bdcea9132"),
    "chsLangWorkNat": (36399555, "87e4ada93ddccf0e557466c2c622fe8b8cb5f6a27bb4d548a57f0fd199fe962a"),
    "chsMultiNat": (36399604, "ff372b0b8fda12cb8beb35e44671f65dd4d0b644132d57661b825ad7898c5f37"),
    "chsLangSchoolNat": (36399574, "fff900ab1498b0349f0f6ffbb3b30ed55895c7917160a40d0eb5e654dec32bd2"),
}
SURVEY = "https://dam-api.bfs.admin.ch/hub/api/dam/assets/"
HISTORY = {
    "religion": ("chsReligion", ["Total", "Protestant Reformed", "Roman Catholic", "Other Christian",
                                     "Jewish", "Muslim and related", "Other religions", "No affiliation", "Unknown"]),
    "language": ("chsLang", ["Population totale", "German or Swiss German", "French or local dialect",
                                  "Italian or local dialect", "Romansh", "English", "Portuguese",
                                  "Bosnian, Croatian, Montenegrin or Serbian", "Albanian", "Spanish", "Turkish", "Other languages"]),
}
SPOKEN = ["Swiss German", "German", "French or local dialect", "Ticino or Grisons Italian dialect",
          "Italian", "Romansh", "English", "Other languages"]
PROFILES = {
    "affiliation": ("chsReligionStruct", "chsReligionNat",
                    ["Total", "Protestant Reformed", "Roman Catholic", "Old Catholic", "Other Christian",
                     "Jewish", "Muslim and related", "Other religions", "No affiliation", "Unknown"]),
    "main": ("chsLangStruct", "chsLangNat", ["Total", "German or Swiss German", "French or local dialect",
                                              "Italian or local dialect", "Romansh", "English", "Other languages"]),
    "multiple": ("chsLangMulti", "chsMultiNat", ["Total", "One", "Two", "More than two"]),
    "home": ("chsLangHome", "chsLangHomeNat", ["Total", *SPOKEN]),
    "work": ("chsLangWork", "chsLangWorkNat", ["People in employment", *SPOKEN]),
    "study": ("chsLangSchool", "chsLangSchoolNat", ["People in education or training", *SPOKEN]),
}
STRATA = {
    5: "All respondents", 6: "Men", 7: "Women", 8: "Age 15–24", 9: "Age 25–44", 10: "Age 45–64", 11: "Age 65+",
    12: "Citizenship · Swiss", 13: "Citizenship · EU or EFTA", 14: "Citizenship · Other Europe",
    15: "Citizenship · Outside Europe", 17: "Swiss · No migration background", 18: "Swiss · Migration background",
    19: "Foreign citizen · First generation", 20: "Foreign citizen · Second or later",
}


class Precision(TypedDict):
    relative: bool
    margins: dict[str, list[list[float | None]]]
    caution: dict[str, list[list[int]]]


class Sheet(TypedDict):
    labels: list[str]
    strata: list[str]
    rows: dict[str, list[list[int | None]]]
    precision: Precision
    annual: bool


def workbook(*, key: str) -> Workbook:
    asset, checksum = FILES[key]
    file = source(name=key, url=f"{SURVEY}{asset}/master", sha=checksum)
    return openpyxl.load_workbook(BytesIO(file.read_bytes()), read_only=True, data_only=True)


def plain(*, name: str) -> str:
    text = {"Appenzell A. Rh.": "Appenzell Ausserrhoden", "Appenzell I. Rh.": "Appenzell Innerrhoden",
            "Valais": "Valais / Wallis"}.get(name, name)
    return re.sub(r"[^a-z]", "", unicodedata.normalize("NFD", text.lower()))


def cantons() -> dict[str, str]:
    with gzip.open(ATLAS / "society/regions.json.gz") as file:
        geographies = json.load(file)["CHE"]["areas"]
    result = {plain(name=row["name"]): row["id"] for row in geographies}
    assert len(result) == 26
    return result


def sheet(*, labels: list[str], strata: list[str], annual: bool) -> Sheet:
    return {"labels": labels, "strata": strata, "rows": {}, "annual": annual,
            "precision": {"relative": True, "margins": {}, "caution": {}}}


def add(*, result: Sheet, row: Sequence[ReadOnlyCell], area: str, offset: int) -> None:
    values: list[int | None] = []
    margins: list[float | None] = []
    caution: list[int] = []
    for i in range(len(result["labels"])):
        # In annual tables the total has one column. A pair of columns follows for each response.
        at = offset + i * 2 - int(result["annual"] and i > 0)
        cell = row[at]
        value = cell.value
        margin = row[at + 1].value if i or not result["annual"] else None
        if value == "X":
            assert margin in ("X", "*")
            values.append(None)
            margins.append(None)
            continue
        assert isinstance(value, (int, float)) and value >= 0, (area, at, cell)
        assert margin is None or isinstance(margin, (int, float)) and margin >= 0, (area, at, margin)
        if "\\(" in cell.number_format:
            caution.append(i)
        values.append(round(value))
        margins.append(round(margin, 1) if margin is not None else None)
    if values[0] is None:
        assert all(v is None for v in values)
    else:
        assert all(v is None or v <= values[0] for v in values)
    result["rows"].setdefault(area, []).append(values)
    result["precision"]["margins"].setdefault(area, []).append(margins)
    result["precision"]["caution"].setdefault(area, []).append(caution)


def annual(*, countries: dict[str, str], key: str, labels: list[str]) -> Sheet:
    years = workbook(key=key)
    assert years.sheetnames == [str(y) for y in range(2024, 2009, -1)]
    result = sheet(labels=labels, strata=years.sheetnames, annual=True)
    titles = None
    for data in years:
        lines = list(data)
        start = next(i for i, row in enumerate(lines) if row[0].value == "Total")
        header = [c.value for c in lines[start - 2] if c.value]
        assert len(header) == len(labels) and header[0] == labels[0]
        if titles is None:
            titles = header
        assert titles == header
        for line in lines[start:start + 32]:
            name = line[0].value
            area = "total" if name == "Total" else countries.get(plain(name=name))
            if area:
                add(result=result, row=line, area=area, offset=1)
    assert len(result["rows"]) == 27 and all(len(series) == 15 for series in result["rows"].values())
    return result


def profile(*, countries: dict[str, str], cantonal: str, national: str, labels: list[str], conditional: bool) -> Sheet:
    areas = workbook(key=cantonal)
    totals = workbook(key=national)
    result = sheet(labels=labels, strata=list(STRATA.values()), annual=False)
    reference = list(totals["Total"])
    titles = [c.value for c in reference[3] if c.value]
    assert len(titles) == len(labels) + int(conditional)
    for i in STRATA:
        add(result=result, row=reference[i], area="total", offset=3 + int(conditional) * 2)
    for title in areas.sheetnames[1:]:
        data = list(areas[title])
        assert data[5][1].value == title and [c.value for c in data[3] if c.value] == titles
        for i in STRATA:
            assert reference[i][2].value == data[i][3].value
            add(result=result, row=data[i], area=countries[plain(name=title)], offset=4 + int(conditional) * 2)
    assert len(result["rows"]) == 27 and all(len(series) == len(STRATA) for series in result["rows"].values())
    return result


def main() -> None:
    areas = cantons()
    payload = {topic: annual(countries=areas, key=key, labels=labels) for topic, (key, labels) in HISTORY.items()}
    for topic, (cantonal, national, labels) in PROFILES.items():
        payload[topic] = profile(countries=areas, cantonal=cantonal, national=national, labels=labels,
                                 conditional=topic in ("work", "study"))
    for area, series in payload["religion"]["rows"].items():
        assert [r[0] for r in series] == [r[0] for r in payload["language"]["rows"][area]]
        # The detailed table splits Old Catholic out of other Christian responses.
        detail = payload["affiliation"]["rows"][area][0]
        assert series[0][:3] == detail[:3] and series[0][4:] == detail[5:]
        assert payload["language"]["rows"][area][0][:6] == payload["main"]["rows"][area][0][:6]
    write(name="communities-che", payload=payload)


if __name__ == "__main__":
    main()
