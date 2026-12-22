# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""uv run scripts/society/community_uk.py

Keep England & Wales, Scotland, and Northern Ireland in different tables.
Published ONS upper-tier counts, NISRA district counts and NRS data-zone
aggregates have different dates and category definitions. No person linkage.
"""

import csv
import gzip
import io
import json
import re
from collections import defaultdict
from collections.abc import Iterator
from typing import TypedDict
from zipfile import ZipFile

import openpyxl

from source import ATLAS, source, write

NOMIS = "https://www.nomisweb.co.uk/output/census/2021/census2021-ts"
NISRA = "https://www.nisra.gov.uk/system/files/statistics/census-2021-main-statistics-for-northern-ireland-phase-1-all-tables.zip"
DZ = "https://www.scotlandscensus.gov.uk/media/zz8620251217_10_04_asdfsfgbsdtbbjutiui465in/Datazone2022.zip"
MATCH = "https://www.nrscotland.gov.uk/media/iz3evrqt/oa22_dz22_iz22.zip"
INDEX = "https://www.nrscotland.gov.uk/media/utrbt5ze/census_2022_index.zip"
FILES = {
    "030": "7b587bd7069030d96c1e7ce943cb5924c197e9e0420338967f6dda8cc29bb41a",
    "021": "ca2301d72a2de7e91c495695b6dceddb4dd318b580ae530b61582f851144fc78",
    "024": "838d36967704adc12ce61244a72c69a73e381e33a9ea091965c2615574101fa0",
    "075": "be6ccdec4de33ac7069b328edb59f9f67fff5dbf3112753fae9c7e45d4640a64",
    "026": "6fae1e0963ff791b080431ce8cc5fa4f76708ec765bf336a206fcf3cec289ba3",
    "023": "7910a82b16279d74d077557d3500469cdf476b429356db1ae0d1cee01d7a1a19",
    "027": "09deb7993e315d0199e6eb986551efa8e27d376601373918a0e22861838d3e1f",
    "029": "c4e0585b86699e0ea3845ed3586fa37584e488fb8cf0beefe2b55019e4429ab4",
}
# JRC's UK package stores the 2021 areas under its own identifiers.
# In particular, its Cumbria polygon covers the whole former county.
# Do not link that internal code to post-2023 Cumberland data.
UK_KEYS = {
    "E10000006": ("E06000063", "Cumbria"),
    "E10000023": ("E06000065", "North Yorkshire"),
    "E10000027": ("E06000066", "Somerset"),
}
type Count = int | None
type Observations = dict[str, list[list[Count]]]


class Topic(TypedDict):
    labels: list[str]
    strata: list[str]
    rows: Observations


def csv_rows(*, z: ZipFile, path: str) -> Iterator[list[str]]:
    with z.open(path) as file:
        yield from csv.reader(io.TextIOWrapper(file, encoding="utf-8-sig"))


def household(*, labels: list[str], rows: Observations) -> Topic:
    # Rebase direct ONS figures only. A 1-person household is absent from
    # the multi-person denominator rather than an observed zero.
    assert "One-person" in labels[1]
    for series in rows.values():
        values = series[0]
        n, one = values[:2]
        assert n and one and n > one
        assert sum(v for v in values[2:] if v is not None) == n - one
        series.append([n-one, None, *values[2:]])
    return Topic(labels=labels, strata=["All households", "Two or more residents"], rows=rows)


def england_wales(*, code: str, regions: dict[str, str]) -> Topic:
    path = source(name="GB" + code, url=NOMIS + code + ".zip", sha=FILES[code])
    result: Observations = {}
    labels: list[str] = []
    with ZipFile(path) as z:
        for unit in ["ctry", "utla"]:
            table = csv_rows(z=z, path=f"census2021-ts{code}-{unit}.csv")
            head = next(table)[3:]
            selected = list(range(len(head)))
            # TS027 repeats a text label for an aggregate and its residual.
            # Retain the disjoint detailed classification only.
            if code == "027":
                selected = [k for k in selected if k not in (6, 18, 19)]
            titles = [head[k].split(": ", maxsplit=1)[1].strip() for k in selected]
            if unit == "ctry":
                labels = titles
            else:
                assert labels == titles
            for year, name, key, *raw in table:
                assert year == "2021"
                if unit == "ctry":
                    if key != "K04000001":
                        continue
                    key = "total"
                elif key in UK_KEYS:
                    key, exact = UK_KEYS[key]
                    assert name == exact and regions[key] == exact
                assert key not in result
                values = [int(raw[k]) for k in selected]
                if code in ("024", "021", "029"):
                    assert sum(int(raw[i]) for i in range(1, len(head)) if head[i].count(":") == 1) == values[0]
                else:
                    assert sum(values[1:]) == values[0]
                result[key] = [list(values)]
    assert len(result) == 175
    if code in ("075", "023", "026"):
        return household(labels=labels, rows=result)
    return Topic(labels=labels, strata=["All respondents in scope"], rows=result)


def northern_ireland(*, z: ZipFile, code: str) -> Topic:
    book = openpyxl.load_workbook(
        io.BytesIO(z.read(f"census-2021-ms-b{code}.xlsx")), read_only=True, data_only=True,
    )
    result: Observations = {}
    labels: list[str] = []
    for area, length in [("LGD", 11), ("NI", 1)]:
        sheet = iter(book[area].values)
        head = next(r for r in sheet if r[0] == "Geography")
        names = [" ".join(re.sub(r"\[note \d+\]", "", str(s)).split()) for s in head[2:]]
        if labels:
            assert labels == names
        labels = names
        for _ in range(length):
            row = next(sheet)
            assert all(isinstance(n, int) for n in row[2:]) and sum(row[3:]) == row[2]
            key = row[1] if area == "LGD" else "total"
            assert key not in result
            result[key] = [list(row[2:])]
    book.close()
    assert len(result) == 12
    return Topic(labels=labels, strata=["All respondents in scope"], rows=result)


def council_zones() -> dict[str, str]:
    # Only OA + data zone + council identifiers are used. No postcode,
    # household, centroid, address, electoral association or record linkage.
    index = source(name="NRSindex", url=INDEX, sha="0e4096a321cba2318dc5d2e35c197bf815ac333aebdf4cb0ddce82112b57a261")
    lookup = source(name="NRSdzIndex", url=MATCH, sha="3565794561306479b6c618aaa3915f1f29fdce31ee798fdcdab45f880a7ba4aa")
    with ZipFile(index) as z:
        reader = csv_rows(z=z, path="Census_2022_Index/OA_TO_HIGHER_AREAS.csv")
        assert next(reader)[:2] == ["OA2022", "CA2019"]
        councils = {r[0]: r[1] for r in reader}
    with ZipFile(lookup) as z:
        reader = csv_rows(z=z, path="OA22_DZ22_IZ22.csv")
        assert next(reader)[:2] == ["OA22", "DZ22"]
        places: dict[str, str] = {}
        matched: set[str] = set()
        for code, district, _ in reader:
            assert code not in matched
            matched.add(code)
            assert places.setdefault(district, councils[code]) == councils[code]
    assert matched == set(councils) and len(councils) == 46363
    assert len(places) == 7392 and len(set(places.values())) == 32
    return places


def scotland(*, z: ZipFile, code: str, councils: dict[str, str]) -> Topic:
    name = next(s for s in z.namelist() if s.startswith("Table UV" + code + " "))
    reader = csv_rows(z=z, path=name)
    counts: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    labels: list[str] = []
    seen: dict[str, set[str]] = defaultdict(set)
    for row in reader:
        if len(row) != 3:
            continue
        zone, label, value = row
        assert zone in councils and label not in seen[zone]
        seen[zone].add(label)
        if label not in labels:
            labels.append(label)
        # Add reported numeric counts only. No tiny subtotals are displayed.
        if value == "-":
            continue
        n = int(value)
        assert n >= 0
        counts[councils[zone]][label] += n
        counts["total"][label] += n
    assert set(seen) == set(councils) and all(v == set(labels) for v in seen.values())
    result: Observations = {}
    for key, stats in counts.items():
        # Perturbed by the publisher at zone level. Keep only sums of at
        # least 500 and round these approximate totals to hundreds.
        result[key] = [[round(stats[k] / 100) * 100 if stats[k] >= 500 else None for k in labels]]
    assert len(result) == 33 and labels[0].lower().startswith("all")
    return Topic(labels=labels, strata=["Data-zone sums"], rows=result)


def main() -> None:
    with gzip.open(ATLAS / "society/regions.json.gz") as f:
        regions = {a["id"]: a["name"] for a in json.load(f)["GBR"]["areas"]}
    ew = {"religion": "030", "ethnicity": "021", "language": "024", "identity": "027", "english": "029",
          "faithHouse": "075", "languageHouse": "026", "ethnicHouse": "023"}
    ni = {"religion": "19", "upbringing": "23", "ethnicity": "01", "language": "12", "identity": "15", "english": "14"}
    sc = {"religion": "205", "ethnicity": "201", "language": "212", "identity": "202", "english": "210", "ethnicHouse": "203"}
    all_tables: dict[str, dict[str, Topic]] = {
        "ew": {k: england_wales(code=code, regions=regions) for k, code in ew.items()},
    }
    workbook = source(name="NISRAzip", url=NISRA, sha="62ed84c012845b8c1e32d2bb38af52f69b1023fb4d39c9afca3030bd3ee37ad3")
    with ZipFile(workbook) as z:
        all_tables["ni"] = {k: northern_ireland(z=z, code=code) for k, code in ni.items()}
    districts = source(name="NRSdz", url=DZ, sha="d13f7f094170d84b7cf4ca38c5db5ecfd0525e4ab5155d18b573dfdf7c4ccc5c")
    zones = council_zones()
    with ZipFile(districts) as z:
        all_tables["sc"] = {k: scotland(z=z, code=code, councils=zones) for k, code in sc.items()}
    for key, tables in all_tables.items():
        permitted = {k for k in regions if k[0].lower() in key} | {"total"}
        for label, item in tables.items():
            assert set(item["rows"]) == permitted
            assert len(item["labels"]) == len(set(item["labels"]))
            print(key, label, len(item["rows"])-1, "areas", item["rows"]["total"][0][0])
        write(name="communities-" + key, payload=tables)


if __name__ == "__main__":
    main()
