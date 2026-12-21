"""Compute selected civic comparisons from public EVS/WVS frequency tables.

uv run --python 3.13 --with pypdf==7.4.2 scripts/relations/values.py

EVS/WVS (2024). European Values Study and World Values Survey: Joint EVS/WVS
2017-2022 Dataset – Variable Report (Documentation/Tables). June 2024 (v.5).
GESIS Data Archive, Cologne and JD Systems Institute, Madrid.
Survey release doi:10.4232/1.14320. No respondent records are used.
"""
import re
from collections import Counter
from datetime import datetime
from hashlib import sha256
from pathlib import Path
from typing import TypedDict

from pypdf import PdfReader

from common import COUNTRIES, download, save

GESIS = "https://access.gesis.org/dbk/"
DOCS = "74f4a3cb2c02d372f98a0f1c680e429b4840bc64d522bbbdaedf22c0044bc851"
FREQ = "8f888d026b0102c7d93c555625f0afa5d57786db8bfe361a05cc2b134335c785"
# Survey coverage uses its own place units. No UK observation is reported.
PLACES = {v: k for k, v in COUNTRIES.items()} | {
    "Great Britain": "GBN", "Northern Ireland": "NIR", "Hong Kong SAR": "HKG",
    "Macau SAR": "MAC", "Taiwan ROC": "TWN", "Uzbequistan": "UZB",
}
# Include the distribution for every mapped response, retaining non-response.
KEYS = """
A165 D001_B G007_18_B G007_33_B G007_34_B G007_35_B G007_36_B
A065 A066 A067 A068 A071 A072 A074
E023 E025 E026 E027 E028
E069_12 E069_11 E069_06 E069_17 E069_07
E114 E115 E116 E117 D059
""".split()
EGYPT_BLANKS = {"E069_11", "E069_06", "E069_17", "E116"}


class Sample(TypedDict):
    place: str
    source: str
    start: str
    end: str
    page: int
    total: int
    answers: dict[str, tuple[int, list[float | None]]]


def document(*, key: int, name: str, expected: str) -> list[str]:
    path: Path = download(name=name, url=f"{GESIS}{key}?download_purpose=-99")
    assert sha256(path.read_bytes()).hexdigest() == expected
    return [""] + [p.extract_text() for p in PdfReader(stream=path).pages]


def fieldwork(*, pages: list[str]) -> dict[str, tuple[str, str, int]]:
    body = "\n".join(pages[9:12]).split("WVS7 Fieldwork period")[-1].split("This information is also available")[0]
    body = body.replace("Herze-\ngovina", "Herzegovina").replace("02- 04- 2018", "02-04-2018").replace(".", "-")
    pattern = r"(EVS|WVS)\s+(\d{2}-\d{2}-\d{4})\s*[-–]\s*(\d{2}-\d{2}-\d{4})"
    dates: dict[str, tuple[str, str, int]] = {}
    previous = 0
    place = ""
    for item in re.finditer(pattern, body):
        preceding = " ".join(body[previous:item.start()].split())
        named = [name for name in PLACES if preceding.endswith(name)]
        if named:
            place = PLACES[max(named, key=len)]
        else:
            assert item[1] == "WVS" and (place + "EVS") in dates, preceding
        key = place + item[1]
        assert key not in dates, key
        start = datetime.strptime(item[2], "%d-%m-%Y").date().isoformat()
        end = datetime.strptime(item[3], "%d-%m-%Y").date().isoformat()
        # The German EVS combined in-person, mail and web samples. The last
        # web interview came after the printed main face-to-face date range.
        if key == "DEUEVS":
            assert "20-09-2018 – 28-11-2018" in body
            end = "2018-11-28"
        assert start <= end and "2017" <= start and end <= "2023-12-31"
        page = 9 if item.start() < body.index("2017-2022 Dataset 9") else (
            10 if item.start() < body.index("10 Joint EVS/WVS") else 11)
        dates[key] = (start, end, page)
        previous = item.end()
    assert len(dates) == 102
    return dates


def rows_for(*, source: list[str], key: str) -> dict[str, tuple[int, int, list[float | None]]]:
    index = next(i for i, p in enumerate(source) if p.startswith(key + "- "))
    rows: dict[str, tuple[int, int, list[float | None]]] = {}
    pattern = r"^(.+?) ([\d,]{3,5}) ((?:(?:\d+\.\d|-)(?: |$))+)$"
    for page in [index, index + 1]:
        assert "weighted by 'gwght" in source[page]
        for match in re.finditer(pattern, source[page], re.M):
            name = match[1].strip()
            if name == "TOTAL":
                continue
            assert name not in rows
            # A printed dash differs from both a rounded 0.0 and a missing question.
            shares = [None if s == "-" else float(s) for s in match[3].split()]
            assert abs(sum(s or 0 for s in shares) - 100) <= 0.4, (key, name)
            rows[name] = (page, int(match[2].replace(",", "")), shares)
    return rows


def build() -> None:
    docs = document(key=69548, name="joint5.pdf", expected=DOCS)
    tables = document(key=69549, name="joint5-table.pdf", expected=FREQ)
    dates = fieldwork(pages=docs)
    base = rows_for(source=tables, key="wave")
    assert len(base) == len(dates)
    samples: dict[str, Sample] = {}
    for name, (_, total, wave) in base.items():
        place = PLACES[re.sub(r" (EVS|WVS)$", "", name)]
        source = "EVS" if wave == [100, None] else "WVS"
        assert source == "EVS" or wave == [None, 100]
        start, end, page = dates[place + source]
        samples[name] = Sample(place=place, source=source, start=start, end=end, page=page, total=total, answers={})
    assert {s["place"] + s["source"] for s in samples.values()} == set(dates)
    questions: dict[str, int] = {}
    for key in KEYS:
        questions[key] = next(i for i, p in enumerate(docs) if (key + " - ") in p)
        rows = rows_for(source=tables, key=key)
        missing = {"Egypt"} if key in EGYPT_BLANKS else set()
        assert rows.keys() == samples.keys() - missing, (key, samples.keys() - rows.keys())
        for name, (page, total, shares) in rows.items():
            sample = samples[name]
            assert sample["total"] == total
            if shares[-1] == 100:
                # All responses coded missing. This is different from 0% support.
                assert key == "E116" and name == "Turkey"
                continue
            assert None not in shares[:2], (name, key)
            sample["answers"][key] = (page, shares)
    places: dict[str, list[Sample]] = {}
    # A country can have separate survey teams and field periods even within
    # a single release. Never pool them or sum their weights.
    for sample in sorted(samples.values(), key=lambda s: (s["end"], s["source"]), reverse=True):
        places.setdefault(sample["place"], []).append(sample)
    print(Counter(s["source"] for s in samples.values()), "samples in", len(places), "territories")
    print(sum(len(s["answers"]) for s in samples.values()), "weighted comparisons")
    save(name="values", data={"questions": questions, "places": dict(sorted(places.items()))})


if __name__ == "__main__":
    build()
