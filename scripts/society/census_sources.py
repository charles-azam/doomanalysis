# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""Links to archived country entries for language and origin, kept outside UN figures."""

import html
import json
import re
from typing import TypedDict
from zipfile import ZipFile

from affiliation import VERSION, extract
from source import source, write

FIELDS = {"language": "Languages", "ethnicity": "Ethnic groups"}


class Credit(TypedDict, total=False):
    url: str
    date: str
    question: str
    territory: str


type Country = dict[str, list[Credit]]


def plain(text: str) -> str:
    return " ".join(html.unescape(re.sub("<.*?>", "", text)).split())


def question(*, topic: str, note: str) -> str:
    lower = note.lower()
    if topic == "ethnicity":
        if "data represent" in lower:
            for term, name in (
                ("country of birth", "Birthplace"), ("country of origin", "Country of origin"),
                ("citizenship", "Citizenship"), ("nationality", "Nationality"), ("ancestry", "Ancestry"),
            ):
                if term in lower:
                    return name
        if "self-identified their race" in lower:
            return "Race"
        return "Group labels"
    if "percentage of households" in lower:
        return "Households"
    if "languages read and written" in lower:
        return "Languages read and written"
    if "data represent" in lower:
        for term, name in (
            ("mother tongue", "Mother tongue"), ("at home", "Home language"),
            ("household language", "Household language"), ("in household", "Household language"),
            ("first language", "First language"), ("primary language", "Primary language"),
            ("native language", "Native language"), ("usual spoken language", "Usual language"),
        ):
            if term in lower:
                return name
    if "more than one answer" in lower or "multiple responses" in lower:
        return "Languages · Multiple responses"
    return "Languages"


def field_link(*, content: str, path: str, topic: str, field: str, territory: str) -> Credit:
    section = json.loads(content)["People and Society"][field]
    lines = content.splitlines()
    start = lines.index(f'    "{field}": {{')
    stop = next(i for i in range(start + 1, len(lines)) if lines[i].rstrip(",") == "    }")
    # Validate that the selected lines include the entire entry and its footnote.
    block = "\n".join(lines[start:stop+1]).rstrip(",")
    assert json.loads("{" + block + "}")[field] == section
    label = plain(section.get(field, section)["text"])
    note = plain(section.get("note", ""))
    dates = re.findall(r"\(((?:19|20)\d\d(?:-\d\d)?(?: est\.)?)\)", label)
    assert len(dates) < 2
    credit = Credit(url=f"{path}#L{start + 1}-L{stop + 1}", question=question(topic=topic, note=note))
    if dates:
        credit["date"] = dates[0]
    if topic == "ethnicity" and "data is a 1987 government estimate" in note:
        credit["date"] = "1987 est."
    if territory:
        credit["territory"] = territory
    return credit


def main() -> None:
    path = source(
        name="fbjan",
        url=f"https://codeload.github.com/factbook/factbook.json/zip/{VERSION}",
        sha="97130321cdc123d81c9f83940b22f6d3e10d12290a01a295240a704cfa35d175",
    )
    countries: dict[str, Country] = {}
    with ZipFile(path) as archive:
        profiles = extract(archive=archive)
        paths = {code: [(profile["url"].split("#")[0], "")] for code, profile in profiles.items()}
        paths["PSE"] = [("middle-east/we.json", "West Bank"), ("middle-east/gz.json", "Gaza Strip")]
        for code, files in paths.items():
            countries[code] = {"language": [], "ethnicity": []}
            for filename, territory in files:
                content = archive.read(f"factbook.json-{VERSION}/{filename}").decode()
                for topic, title in FIELDS.items():
                    countries[code][topic].append(field_link(content=content, path=filename, topic=topic,
                                                            field=title, territory=territory))
    assert len(countries) == 221
    assert countries["SWE"]["ethnicity"][0]["question"] == "Birthplace"
    assert countries["DNK"]["ethnicity"][0]["question"] == "Country of origin"
    assert countries["DEU"]["ethnicity"][0]["question"] == "Nationality"
    assert countries["PHL"]["language"][0]["question"] == "Households"
    for topic in FIELDS:
        print(topic, "dated links", sum("date" in c for fields in countries.values() for c in fields[topic]))
    write(name="census-sources", payload={"version": VERSION, "countries": countries})


if __name__ == "__main__":
    main()
