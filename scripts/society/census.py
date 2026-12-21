# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""uv run scripts/society/census.py

UN Statistics Division, Demographic Statistics Database tables 26–28.
https://data.un.org/Host.aspx?Content=UNdataUse
Preserve the published categories, bases, scopes and footnotes as separate country tables.
"""

import csv
import hashlib
import io
from collections import defaultdict
from itertools import chain
from typing import TypedDict
from zipfile import ZipFile

from source import atlas, source, write

type Raw = list[str]
type RawGroups = dict[str, list[Raw]]
type Unit = tuple[str, str, str, str, str]
type Row = tuple[str, int | float, int, list[int]]


class Table(TypedDict):
    basis: Row | None
    rows: list[Row]
    notes: list[int]


class Record(TypedDict):
    code: str
    year: int
    date: str
    place: str
    method: str
    status: str
    editions: list[int]
    notes: dict[int, str]
    groups: dict[str, Table]


type Book = dict[str, dict[str, list[Record]]]

# Check decompressed CSV rather than the ZIP wrapping which has a fresh timestamp on each request.
SOURCES = {
    26: ("ethnicity", "18833b67c21376a7cdfe7ed6fb1bee15813a3e501d1f1752569751b62718c594"),
    27: ("language", "1ec112e758b51e51b59aa06c328896ea1fad486644a0a2f62afeb37baef1ab85"),
    28: ("religion", "4bf13145029e5622aa2d1a4d37d94aad9ca4f69eb7d1e02c5b25798012d9f938"),
}


def notes(*, row: Raw) -> list[int]:
    return [int(key) for key in row[16].split(",") if key]


def table(*, rows: list[Raw]) -> Table:
    common = set.intersection(*(set(notes(row=row)) for row in rows))
    result = Table(basis=None, rows=[], notes=sorted(common))
    assert len({row[8] for row in rows}) == len(rows)
    for row in rows:
        value = float(row[15])
        assert value >= 0
        record: Row = (
            row[9].strip(), int(value) if value.is_integer() else value,
            int(row[14]), [key for key in notes(row=row) if key not in common],
        )
        if row[8] == "999999":
            assert row[9] == "Total" and result["basis"] is None
            result["basis"] = record
        else:
            result["rows"].append(record)
    if result["basis"]:
        assert all(record[1] <= result["basis"][1] for record in result["rows"])
    return result


def load(*, number: int, digest: str, topic: str, codes: dict[int, str], book: Book) -> None:
    url = f"https://data.un.org/legacy/Handlers/DownloadHandler.ashx?DataFilter=tableCode:{number}"
    url += "&DataMartId=POP&Format=csv&s=_countryEnglishNameOrderBy:asc,refYear:desc,areaCode:asc"
    url += "&c=1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16"
    source_path = source(name=f"tab{number}", url=url)
    with ZipFile(source_path) as archive:
        payload = archive.read(archive.namelist()[0])
    assert hashlib.sha256(payload).hexdigest() == digest, f"Review table {number} after revision"
    reader = csv.reader(io.StringIO(payload.decode("utf-8-sig"), newline=""))
    headers = next(reader)
    assert len(headers) == 17 and headers[8].startswith("Code of ") and headers[15] == "Value"
    footnotes: dict[int, str] = {}
    groups: dict[Unit, RawGroups] = defaultdict(dict)
    for row in reader:
        if len(row) != 17:
            if len(row) in (2, 3) and row[0].isdigit():
                footnotes[int(row[0])] = ",".join(row[1:]).strip()
            continue
        code = codes.get(int(row[0]))
        if not code:
            continue
        assert row[5] == ["Total", "Urban", "Rural"][int(row[4])]
        assert row[7] == ["Both Sexes", "Male", "Female"][int(row[6])]
        # Malaysia has both an adjusted and an unadjusted return in 2010. Fiji
        # reported both resident and present populations at its 2007 census.
        split = row[14] if code == "MYS" and row[2] == "2010" else ""
        key = (code, row[2], row[3], row[10], split)
        groups[key].setdefault(row[4] + row[6], []).append(row)
    for (code, year, date, method, edition), slices in groups.items():
        rows = list(chain.from_iterable(slices.values()))
        assert "00" in slices and len({row[13] for row in rows}) == 1
        identifiers = sorted({key for row in rows for key in notes(row=row)})
        record = Record(
            code="-".join(filter(None, [year, method, edition])),
            year=int(year), date=date, place=rows[0][1], method=rows[0][11], status=rows[0][13],
            editions=sorted({int(row[14]) for row in rows}),
            notes={key: footnotes[key] for key in identifiers},
            groups={part: table(rows=values) for part, values in slices.items()},
        )
        items = book.setdefault(code, {}).setdefault(topic, [])
        assert not any(item["code"] == record["code"] for item in items)
        items.append(record)
    places = [place[topic] for place in book.values() if topic in place]
    for records in places:
        records.sort(key=lambda item: -item["year"])
    print(f"{topic} · {len(places)} places · {len(groups)} observations")


def main() -> None:
    codes = {int(row["numeric"]): row["id"] for row in atlas() if row["numeric"].isdigit()}
    book: Book = {}
    for number, (topic, digest) in SOURCES.items():
        load(number=number, digest=digest, topic=topic, codes=codes, book=book)
    assert len(book["CHE"]["language"][0]["groups"]["00"]["rows"]) == 22
    assert len([r for r in book["MYS"]["religion"] if r["year"] == 2010]) == 2
    print(f"{len(book)} places with a national return")
    write(name="census", payload=book)


if __name__ == "__main__":
    main()
