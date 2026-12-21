# /// script
# requires-python = ">=3.13"
# dependencies = ["pypdf==7.4.2"]
# ///
"""uv run scripts/society/eurobarometer.py

European Commission. Special Eurobarometer 535 and 540, spring and autumn 2023.
The EU row is the published weighted EU result. Never average member-state percentages.
PDF headings rotate, so columns below are in verified page order, not PDF text order.
"""

import json
import re
from typing import TypedDict

from pypdf import PdfReader

from source import ATLAS, source, write

URL = "https://europa.eu/eurobarometer/api/deliverable/download/file?deliverableId="
FILES = {
    "annex535": (88635, "376565fd3151436ba11e6bef379fabfd0445e02374921b4d51d3134cdcc74aec"),
    "report535": (88556, "d343b995367be358bac4f962fead61de1950d74166357a6059c04f828986fbbf"),
    "annex540": (92141, "96ab745d24d2c98d9e950be527844b9734a2767d995de4f23198d7fdff66f94b"),
    "report540": (92148, "15f020e14b9bdf94a64b1717d86d35c929e76a6bb676fc9c5de29613621ce0f9"),
}
KEYS = "EU BE BG CZ DK DE EE IE EL ES FR HR IT CY LV LT LU HU MT NL AT PL PT RO SI SK FI SE".split()
# Number of interviews from the image tables in both reports, Technical Specifications TS2.
SAMPLES = {
    535: [
        26404, 1018, 1014, 1025, 1019, 1525, 1009, 1016, 1014, 1004, 1006, 1012, 1027, 504,
        1009, 1005, 508, 1021, 514, 1004, 1012, 1015, 1021, 1053, 1000, 1021, 1009, 1019,
    ],
    540: [
        26523, 1011, 1038, 1013, 1010, 1532, 1004, 1015, 1014, 1009, 1003, 1033, 1047, 504,
        1000, 1017, 508, 1020, 510, 1036, 1012, 1015, 1030, 1054, 1002, 1008, 1004, 1074,
    ],
}
type Question = tuple[str, str, list[str]]
# Use the selected self-identification items. An omitted item does not mean zero answers.
CONTACT = ["Yes", "No", "Don’t know"]
PAGES: dict[int, dict[int, Question]] = {
    535: {
        171: ("QSD1", "ethnicity", ["Ethnic minority", "Minority by skin colour", "Religious minority", "Roma", "", ""]),
        172: ("QSD1", "ethnicity", ["", "", "", "Refused", "Don’t know", ""]),
        173: ("QSD3", "religion", [
            "Catholic", "Orthodox Christian", "Protestant", "Other Christian",
            "Jewish", "Muslim · Shia", "Muslim · Sunni", "Other Muslim",
        ]),
        174: ("QSD3", "religion", [
            "Sikh", "Buddhist", "Hindu", "Atheist", "Non-believer or agnostic", "Other", "Refused", "Don’t know",
        ]),
        175: ("QSD4.1", "origin", CONTACT),
        179: ("QSD4.6", "belief", CONTACT),
    },
    540: {
        26: ("D48a", "language", [
            "Albanian", "Arabic", "Basque", "Bulgarian", "Catalan", "Chinese",
            "Croatian", "Czech", "Danish", "Dutch", "Estonian",
        ]),
        27: ("D48a", "language", [
            "English", "Finnish", "French", "Frisian", "Friulian", "Galician",
            "Greek", "German", "Hungarian", "Irish / Gaelic", "Italian",
        ]),
        28: ("D48a", "language", [
            "Japanese", "Kurdish", "Latvian", "Lithuanian", "Low German", "Luxembourgish",
            "Maltese", "Occitan", "Polish", "Portuguese", "Romanian",
        ]),
        29: ("D48a", "language", [
            "Romany", "Russian", "Sami", "Sardinian", "Serbian / Bosnian / Montenegrin",
            "Slovak", "Slovenian", "Spanish", "Swedish", "Turkish", "Ukrainian", "Yiddish",
            "Other", "No mother tongue", "Don’t know",
        ]),
        43: ("D48f.2ndmtongues", "second", ["Second mother tongue"]),
    },
}


class Answer(TypedDict):
    label: str
    percent: int
    change: int | None
    page: int


class Respondents(TypedDict):
    samples: dict[int, int]
    answers: dict[str, list[Answer]]


def load(*, name: str) -> PdfReader:
    address, checksum = FILES[name]
    return PdfReader(source(name="eb" + name, url=URL + str(address), sha=checksum))


def main() -> None:
    codes = {row["iso2"]: row["id"] for row in json.loads((ATLAS / "observations.json").read_text())["rows"]}
    codes |= {"EU": "EU", "EL": "GRC"}
    places: dict[str, Respondents] = {}
    for survey, questions in PAGES.items():
        report = load(name=f"report{survey}")
        ts = 173 if survey == 535 else 94
        assert "aged 15 years and over" in report.pages[ts - 1].extract_text()
        assert "TS2" in report.pages[ts].extract_text()
        assert SAMPLES[survey][0] == sum(SAMPLES[survey][1:])
        for code, sample in zip(KEYS, SAMPLES[survey], strict=True):
            places.setdefault(codes[code], Respondents(samples={}, answers={}))["samples"][survey] = sample
        annex = load(name=f"annex{survey}")
        for page, (question, theme, labels) in questions.items():
            lines = annex.pages[page - 1].extract_text().splitlines()
            assert question in lines
            data = [line.split() for line in lines if re.match(r"^(?:EU27|[A-Z]{2}) [0-9]", line)]
            assert [row[0].removesuffix("27") for row in data] == KEYS
            for key, row in zip(KEYS, data, strict=True):
                counts = list(map(int, row[1:]))
                stride = 1 if theme == "second" else 2
                assert len(counts) == stride * len(labels)
                response = places[codes[key]]["answers"].setdefault(theme, [])
                for i, label in enumerate(labels):
                    if not label:
                        continue
                    value = counts[stride * i]
                    assert 0 <= value <= 100
                    # Preserve the published 2019 change only for the two contact measures.
                    change = counts[stride * i + 1] if theme in {"origin", "belief"} else None
                    response.append(Answer(label=label, percent=value, change=change, page=page))
    for place in places.values():
        for theme, answers in place["answers"].items():
            if theme in {"origin", "belief", "language", "religion"}:
                total = sum(answer["percent"] for answer in answers)
                assert 95 <= total <= 105
    assert places["FRA"]["answers"]["origin"][0] == Answer(label="Yes", percent=80, change=6, page=175)
    assert places["FRA"]["answers"]["language"][13]["percent"] == 89
    write(name="eurobarometer", payload=places)


if __name__ == "__main__":
    main()
