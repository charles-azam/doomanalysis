# /// script
# requires-python = ">=3.13,<3.14"
# dependencies = ["xlrd==2.0.2"]
# ///
"""WTO consultation requests, Bown and Reynolds (2014). See research/v1/disputes.md."""

import argparse
from collections import defaultdict
from collections.abc import Iterator
from dataclasses import asdict, dataclass
import hashlib
import io
import json
from pathlib import Path
import urllib.request
from zipfile import ZipFile

import xlrd
from xlrd.book import Book
from xlrd.xldate import xldate_as_datetime

ATLAS = Path(__file__).resolve().parents[2] / "src/data/atlas"
CATALOG = "https://datacatalog.worldbank.org/search/dataset/0040667/wto-trade-flows-and-trade-disputes"
SOURCE = "https://datacatalogfiles.worldbank.org/ddh-published-v2/0040667/1/DR0050703/bown-reynolds-tftd-july-2014-database_0.zip"
SHA256 = "631190a08ed744c4481ba9627c4a34ca8fa4524af11dbe72254aab8245cbadbd"
PAPER = "https://documents1.worldbank.org/curated/en/100881468322777701/pdf/WPS6979.pdf"


@dataclass(frozen=True)
class Dispute:
    id: int
    date: str
    respondent: str
    complainants: list[str]
    topic: int
    chapters: list[str]


def workbook(*, directory: Path) -> Book:
    directory.mkdir(parents=True, exist_ok=True)
    file = directory / SOURCE.split("/")[-1]
    if not file.exists():
        with urllib.request.urlopen(url=SOURCE, timeout=180) as stream:
            raw = stream.read()
    else:
        raw = file.read_bytes()
    if hashlib.sha256(raw).hexdigest() != SHA256:
        raise ValueError(f"Check revised input {SOURCE}")
    if not file.exists():
        file.write_bytes(raw)
    with ZipFile(file=io.BytesIO(raw)) as archive:
        content = archive.read(name="Bown-Reynolds-TFTD-July-2014-Database.xls")
    return xlrd.open_workbook(file_contents=content, on_demand=True)


def rows(*, book: Book, name: str) -> Iterator[dict[str, str | float]]:
    sheet = book.sheet_by_name(sheet_name=name)
    header = [str(value) for value in sheet.row_values(rowx=0)]
    for i in range(1, sheet.nrows):
        yield dict(zip(header, sheet.row_values(rowx=i), strict=True))


def parse(*, book: Book) -> list[Dispute]:
    complainants: dict[int, list[str]] = defaultdict(list)
    for r in rows(book=book, name="WTO_PARTNERS"):
        if r["COMP_DUMMY"] == 1:
            complainants[int(r["DS_NO"])].append(str(r["PARTNER_CODE"]))
    products: dict[int, set[str]] = defaultdict(set)
    for r in rows(book=book, name="WTO_PRODUCTS_V2"):
        code = str(r["HS_CODE"])
        if len(code) != 6 or not code.isdigit():
            raise ValueError(f"Check HS code {code}")
        products[int(r["DS_NO"])].add(code[:2])
    cases: list[Dispute] = []
    for r in rows(book=book, name="WTO_MASTER"):
        docket, topic = int(r["DS_NO"]), int(r["Topic"])
        respondent = str(r["RESP_CODE"])
        parties = sorted(complainants.pop(docket))
        if not parties or len(set(parties)) != len(parties) or respondent in parties or not 1 <= topic <= 19:
            raise ValueError(f"Check parties and topic DS{docket}")
        date = xldate_as_datetime(xldate=float(r["INIT_DATE"]), datemode=book.datemode).date().isoformat()
        cases.append(Dispute(id=docket, date=date, respondent=respondent, complainants=parties,
                             topic=topic, chapters=sorted(products.pop(docket, set()))))
    if complainants or products or sorted(c.id for c in cases) != list(range(1, 428)):
        raise ValueError("Check docket coverage and unmatched partners or goods")
    return sorted(cases, key=lambda c: (c.date, c.id), reverse=True)


def generate(*, directory: Path) -> None:
    cases = parse(book=workbook(directory=directory))
    data = {
        "credit": "Chad P. Bown and Kara M. Reynolds (2014), WTO Trade Flows and Trade Disputes, World Bank. Doom Analysis selection, joins and HS chapter grouping.",
        "license": "https://creativecommons.org/licenses/by/4.0/",
        "source": SOURCE, "catalog": CATALOG, "paper": PAPER,
        "cases": [asdict(c) for c in cases],
    }
    (ATLAS / "disputes.json").write_text(json.dumps(data, allow_nan=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, required=True)
    generate(directory=parser.parse_args().cache)
