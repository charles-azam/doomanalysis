# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""2020–24 ACS and Puerto Rico Community Survey tables, by state then county."""

import csv
import gzip
import json
import re
from typing import TypedDict

from source import ATLAS, source, write

FILES = {
    "acsLang": (
        "https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-c16001.dat",
        "dae7f251470e964510ce46eedb520b5609835a8244190a530638e022ecd1a84e",
    ),
    "acsEth": (
        "https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-b03002.dat",
        "ef1a9310905393bf477820de8edb2935c1e9bdb356be65b5ee5fb6fceda911c1",
    ),
    "acsCounties": (
        "https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-b16001.dat",
        "6313fccfa33594fe860a6b0b4084ae721e95687ffe00dbeaeb2864d215a191ef",
    ),
    "acsLanguages": (
        "https://api.census.gov/data/2024/acs/acs5/groups/C16001.json",
        "082f0be108480f5b6a95cf0e645dda6f05dca42766535f6b9c1c2a39c90a15a4",
    ),
    "acsEthnicities": (
        "https://api.census.gov/data/2024/acs/acs5/groups/B03002.json",
        "775fc3f28b5c949af5b4a51c6778caf8f95b8df99e39560652ebb53c2870fded",
    ),
    "acsCountiesDesc": (
        "https://api.census.gov/data/2024/acs/acs5/groups/B16001.json",
        "9994ff7e3479cae9b99ca813ebcb4c5ca12c914cb370d794909ad7fb3ed1b300",
    ),
}
# The third table is state-only. Files use the local cache names assigned during acquisition.
TABLES = {
    "C16001": ("acsLang", "acsLanguages", 38),
    "B03002": ("acsEth", "acsEthnicities", 21),
    "B16001": ("acsCounties", "acsCountiesDesc", 128),
}


class Precision(TypedDict):
    relative: bool
    margins: dict[str, list[list[int | None]]]
    caution: dict[str, list[list[int]]]


class Sheet(TypedDict):
    labels: list[str]
    strata: list[str]
    rows: dict[str, list[list[int]]]
    precision: Precision


type Data = dict[str, list[tuple[int, int | None]]]
type Areas = dict[str, str]


def table(*, name: str) -> tuple[Data, list[str]]:
    file, meta, width = TABLES[name]
    url, digest = FILES[meta]
    labels = json.loads(source(name=meta, url=url, sha=digest).read_bytes())["variables"]
    titles = [labels[f"{name}_{i:03d}E"]["label"].removeprefix("Estimate!!Total:!!").rstrip(":")
              for i in range(1, width + 1)]
    titles[0] = "Total"
    url, digest = FILES[file]
    data: Data = {}
    with source(name=file, url=url, sha=digest).open() as stream:
        lines = csv.reader(stream, delimiter="|")
        assert next(lines) == ["GEO_ID", *(f"{name}_{k}{i:03d}" for i in range(1, width + 1) for k in "EM")]
        for line in lines:
            if not re.fullmatch(r"(?:0100000US|0400000US\d{2}|0500000US\d{5})", line[0]):
                continue
            key = line[0][9:]
            assert key not in data and len(line) == 1 + width * 2
            estimates = list(map(int, line[1::2]))
            margins = list(map(int, line[2::2]))
            assert all(x >= 0 for x in estimates) and all(x >= 0 or x == -555555555 for x in margins)
            if name == "B03002":
                assert estimates[0] == estimates[1] + estimates[11]
                for i in (1, 11):
                    assert sum(estimates[i + 1:i + 8]) == estimates[i]
                    assert estimates[i + 7] == estimates[i + 8] + estimates[i + 9]
            else:
                assert estimates[1] + sum(estimates[2::3]) == estimates[0]
                assert all(estimates[i] == sum(estimates[i + 1:i + 3]) for i in range(2, width, 3))
            data[key] = [(n, m if m >= 0 else None) for n, m in zip(estimates, margins, strict=True)]
    assert len(data) == (53 if name == "B16001" else 3275)
    return data, titles


def subset(*, data: Data, areas: Areas, labels: list[str], strata: list[str], groups: list[list[int]]) -> Sheet:
    assert all(len(group) == len(labels) for group in groups) and len(strata) == len(groups)
    precision: Precision = {"relative": False, "margins": {}, "caution": {}}
    result: Sheet = {"labels": labels, "strata": strata, "rows": {}, "precision": precision}
    for area, key in areas.items():
        series = [[data[key][i] for i in group] for group in groups]
        result["rows"][area] = [[n for n, _ in row] for row in series]
        precision["margins"][area] = [[m for _, m in row] for row in series]
        # An atlas flag for very uncertain estimates. The ACS does not call this a quality threshold.
        precision["caution"][area] = [
            [i for i, (n, m) in enumerate(row) if m is not None and m >= n] for row in series
        ]
    return result


def language(*, data: Data, names: list[str], areas: Areas) -> tuple[Sheet, Sheet]:
    codes = list(range(2, len(names), 3))
    assert all("!!" not in names[i] for i in codes)
    spoken = [0, 1, *codes]
    home = subset(data=data, areas=areas, labels=[names[i] for i in spoken], strata=["Age 5+"], groups=[spoken])
    skill = subset(data=data, areas=areas,
                   labels=["Speakers", 'Speak English "very well"', 'Speak English less than "very well"'],
                   strata=[names[i] for i in codes], groups=[[i, i + 1, i + 2] for i in codes])
    return home, skill


def main() -> None:
    with gzip.open(ATLAS / "society/regions.json.gz") as file:
        geographies = json.load(file)
    broad, languages = table(name="C16001")
    detail, names = table(name="B16001")
    origin, races = table(name="B03002")
    assert set(broad) == set(origin)
    assert broad["11001"] == broad["11"] and origin["11001"] == origin["11"]
    assert all(broad[place][:5] == counts[:5] for place, counts in detail.items())
    # Two origins, seven mutually exclusive race rows under each. Omit only the two-race subcategories.
    race_keys = [0, *range(1, 9), *range(11, 19)]
    race_labels = [races[i].replace(":!!", " · ") for i in race_keys]
    states = {a["id"]: a["name"] for a in geographies["USA"]["areas"]}
    books: dict[str, dict[str, Sheet]] = {}
    counties = []
    used: set[str] = set()
    for profile in sorted(k for k in geographies if k in {"USA", "PRI"} or re.fullmatch(r"US\d{2}", k)):
        codes = geographies[profile]["areas"]
        reference = {"USA": "", "PRI": "72"}.get(profile, profile[2:])
        areas: Areas = {"total": reference, **{a["id"]: a["id"] for a in codes}}
        assert len(areas) == len(codes) + 1
        if reference:
            assert all(a["id"].startswith(reference) for a in codes)
        if profile not in ("USA", "PRI"):
            counties.append({"id": reference, "name": states[reference], "count": len(codes)})
        used.update(areas.values())
        home, english = language(data=broad, names=languages, areas=areas)
        race = subset(data=origin, areas=areas, labels=race_labels, strata=["All residents"], groups=[race_keys])
        books[profile.lower()] = {"language": home, "english": english, "origin": race}
        if profile == "USA":
            specific, proficiency = language(data=detail, names=names, areas=areas)
            books["usa"].update({"detail": specific, "fluency": proficiency})
    assert len(counties) == 50 and used | {"11001"} == set(broad)
    write(name="communities-acs", payload=books)
    (ATLAS / "society/us-districts.json").write_text(json.dumps(counties, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
