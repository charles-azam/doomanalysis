# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""Archived World Factbook, country Religions entries. Run with Python 3.13."""

import html
import json
import re
from typing import TypedDict
from zipfile import ZipFile

from source import atlas, source, write

VERSION = "783ed27f7a1116663c10e7b39d162d0c4500505d"
# The Factbook uses FIPS codes. Most names match exactly, these links were checked
# separately. The West Bank and Gaza Strip have separate entries. Neither alone
# is used for PSE.
ALIASES = {
    "bf": "BHS", "cv": "CPV", "ct": "CAF", "iv": "CIV", "uc": "CUW", "dr": "DOM",
    "cg": "COD", "fk": "FLK", "ga": "GMB", "mc": "MAC", "fm": "FSM", "bm": "MMR",
    "cf": "COG", "rn": "MAF", "nn": "SXM", "ae": "ARE", "vq": "VIR", "vt": "VAT",
}

# Punctuation only. Keep the original label (including spelling) and magnitude.
PUNCTUATION = {
    "BEL": ("other Christian, 2.8%", "other Christian 2.8%"),
    "CMR": ("27.1% other", "27.1%, other"),
    "COL": ("believer, 0.2%. agnostic", "believer 0.2%, agnostic"),
    "ECU": ("8.2% don't", "8.2%, don't"),
    "ISL": ("58.6% Roman", "58.6%, Roman"),
    "NZL": ("Muslim, 1.3%", "Muslim 1.3%"),
    "TJK": ("98% other", "98%, other"),
    "VEN": ("atheist, 0.4%", "atheist 0.4%"),
    "ZAF": (
        "ancestral, tribal, animist, or other traditional African religions",
        "ancestral / tribal / animist / other traditional African religions",
    ),
}

SKIP = {
    "AND": "Missing unit on the largest figure.",
    "COD": "Malformed percentage in the Christian entry.",
    "LBN": "Citizens only. The reported groups overlap. See the separate resident and citizen estimates.",
    "SAU": "Only a breakdown of Muslim citizens is given.",
    "UKR": "No national percentages in this entry.",
    "URY": "Conflicting breakdowns in the same entry.",
}
# A local entry can still be useful even when it should not be mapped.
WITHHOLD = {
    "AUT": "Different dates by faith, including a 2016 estimate for Muslims.",
    "BRA": "Published rows exceed 101% in total.",
    "CHL": "Repeated none and no religion categories. Published rows already exceed 100%.",
    "HND": "The source repeats the same distribution for Honduras and Panama.",
    "JPN": "Among people reporting a religious affiliation only.",
    "NZL": "Multiple responses allowed.",
    "PAN": "The source repeats the same distribution for Honduras and Panama.",
    "PNG": "Citizens only.",
    "PRT": "The age restriction and the ‘not applicable’ category leave the base unclear.",
    "ROU": "Only people declaring a religion. The source gives nonresponse as 13.9%.",
    "RUS": "Estimates of practicing worshippers only.",
    "SGP": "Resident population aged 15 and over in the 2020 census.",
    "SWE": "Membership in the Church of Sweden and religious communities eligible for state funding.",
    "VUT": "Published subgroups exceed the reported Protestant total.",
}
SCOPE = {
    "ARE": "Includes foreign residents.",
    "AZE": "Some very small categories have no printed unit and are omitted.",
    "CUB": "The source flags limited evidence for this estimate.",
    "CYP": "Government-controlled areas only.",
    "FRA": "An estimate. The national census does not ask about religion.",
    "HTI": "Vodou practice can overlap with other affiliations.",
    "KWT": "Includes foreign residents.",
    "MAR": "Excludes Western Sahara.",
    "MMR": "Includes an estimate for people in Rakhine State missed by the 2014 census.",
    "PHL": "The combined none or unspecified row lacks a printed unit and is omitted.",
    "XKX": "Northern Kosovo excluded. Some groups boycotted the 2011 census.",
}

class Entry(TypedDict, total=False):
    url: str
    date: str
    year: int
    scope: str
    omit: str
    rows: list[tuple[str, float | str]]


def shares(*, place: str, text: str) -> list[tuple[str, float | str]]:
    # Parentheses give nested examples and breakdowns in this archive. Never
    # add a component to its parent (e.g. Sunni and all Muslims).
    while re.search(r"\([^()]*\)", text):
        text = re.sub(r"\([^()]*\)", "", text)
    text = " ".join(text.split()).split("; note -")[0].strip(" ;.,")
    if place in PUNCTUATION:
        old, corrected = PUNCTUATION[place]
        assert old in text
        text = text.replace(old, corrected)
    top, _, small = text.replace("less than 1 percent:", "less than 1%:").partition("less than 1%:")
    rows: list[tuple[str, float | str]] = []
    for item in top.strip(" ;,.").split(","):
        if not item.strip():
            continue
        if place in {"AZE", "PHL"} and item.strip().endswith("<0.1"):
            continue  # no % sign
        # A non-point estimate is kept verbatim. It cannot enter a sum.
        match = re.fullmatch(r"(.+?)\s+((?:(?:<|>|approximately|more than)\s*)?\d*\.?\d+(?:-\d+(?:\.\d+)?)?)%", item.strip())
        assert match, (place, item)
        label, number = match.groups()
        assert label and "%" not in label, (place, item)
        if re.fullmatch(r"\d*\.?\d+", number):
            assert 0 < float(number) <= 100
            rows.append((label, float(number)))
        else:
            rows.append((label, number))
    for label in small.strip(" ;,.").split(","):
        if label.strip():
            rows.append((label.strip(), "<1"))
    return rows


def extract(*, archive: ZipFile) -> dict[str, Entry]:
    names = {p["name"]: p["id"] for p in atlas()}
    profiles: dict[str, Entry] = {}
    for path in archive.namelist():
        if not path.endswith(".json") or path.count("/") != 2:
            continue
        _, region, filename = path.split("/")
        content = archive.read(path).decode()
        country = json.loads(content)
        naming = country.get("Government", {}).get("Country name", {})
        name = naming.get("conventional short form", {}).get("text") or naming.get("conventional long form", {}).get("text")
        place = ALIASES.get(filename[:-5], names.get(name))
        if not place:
            continue
        assert place not in profiles
        field = country.get("People and Society", {}).get("Religions", {})
        text = html.unescape(re.sub("<.*?>", "", field.get("text", "")))
        dates = re.findall(r"\(([^()]*\b(?:19|20)\d\d\b[^()]*)\)", text)
        location = region + "/" + filename
        if field:
            lines = content.splitlines()
            start = next(i for i, line in enumerate(lines) if '"Religions":' in line)
            end = next(i for i, line in enumerate(lines) if i > start and line.strip() in {"},", "}"})
            location += f"#L{start + 1}-L{end + 1}"
        record = Entry(url=location, rows=[])
        profiles[place] = record
        if not dates:
            record["omit"] = "No date for this entry." if field else "No religion entry."
            continue
        assert len(dates) == 1
        record["date"] = dates[0].replace("-", "–")
        record["year"] = int(dates[0][:4])
        if place in SKIP:
            record["omit"] = SKIP[place]
            continue
        record["rows"] = shares(place=place, text=text)
        if place in SCOPE:
            record["scope"] = SCOPE[place]
        if place in WITHHOLD:
            record["omit"] = WITHHOLD[place]
        totals = [v for _, v in record["rows"] if isinstance(v, float)]
        total = round(sum(totals), 2)
        if "omit" not in record and (total > 101 or (len(totals) == len(record["rows"]) and total < 99)):
            record["omit"] = f"The listed percentages add up to {total:g}%."
    assert set(names.values()) - profiles.keys() == {"PSE"}
    assert sum("year" in record for record in profiles.values()) == 201
    assert profiles["PAN"]["rows"] == profiles["HND"]["rows"]
    return profiles


def main() -> None:
    path = source(
        name="fbjan",
        url=f"https://codeload.github.com/factbook/factbook.json/zip/{VERSION}",
        sha="97130321cdc123d81c9f83940b22f6d3e10d12290a01a295240a704cfa35d175",
    )
    with ZipFile(path) as archive:
        profiles = extract(archive=archive)
    print("Profiles", len(profiles), "rows", sum(len(r["rows"]) for r in profiles.values()))
    write(name="affiliation", payload={"version": VERSION, "profiles": profiles})


if __name__ == "__main__":
    main()
