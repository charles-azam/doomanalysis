# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""uv run scripts/society/community_canada.py

Read the 2021 Census of Population tables released under the Statistics
Canada Open Licence. The 8.4 GB language table is streamed inside its ZIP.
Only national totals and census divisions are retained.
"""

import csv
import gzip
import io
import json
import re
from collections import defaultdict
from collections.abc import Iterator
from typing import NotRequired, TypedDict
from zipfile import ZipFile

from source import ATLAS, source, write

FILES = {
    "0354": "512f0943441beaf9875a79168fe9905346f64146c1cc9a3b938eb379e76633ba",
    "0357": "8c66f98396199d4e23387a2c9c2a882e6d900e4eef82098d187c2a758450284d",
    "0193": "fce10f19dee271f53f3c778b3013b85e364d31cad053629b06caa13a6e78e738",
}
type Rows = dict[str, list[list[int]]]


class Topic(TypedDict):
    labels: list[str]
    strata: list[str]
    rows: Rows
    quality: NotRequired[dict[str, tuple[float, bool]]]


def quality(*, edition: str) -> dict[str, tuple[float, bool]]:
    code = "9810" + edition
    raw = source(
        name="CAN" + edition, url=f"https://www150.statcan.gc.ca/n1/tbl/csv/{code}-eng.zip", sha=FILES[edition],
    )
    with ZipFile(raw) as z, z.open(code + "_MetaData.csv") as f:
        metadata = list(csv.reader(io.TextIOWrapper(f, encoding="utf-8-sig")))
    fields: dict[str, dict[str, str]] = defaultdict(dict)
    for row in metadata:
        if len(row) == 7 and row[0] == "1":
            fields[row[1]][row[3]] = row[6]
    name = "TNR_SHORT_FORM" if edition == "0193" else "TNR_LONG_FORM"
    result: dict[str, tuple[float, bool]] = {}
    for entry in fields.values():
        dguid = entry.get("DGUID", "")
        if dguid != "2021A000011124" and not dguid.startswith("2021A0003"):
            continue
        key = "total" if dguid == "2021A000011124" else dguid[-4:]
        result[key] = (float(entry[name]), "incompletely" in entry["DQF_NOTE"])
    assert len(result) == 294 and sum(1 for _, missing in result.values() if missing) == 34
    return result


def data(*, edition: str) -> Iterator[list[str]]:
    code = "9810" + edition
    raw = source(
        name="CAN" + edition, url=f"https://www150.statcan.gc.ca/n1/tbl/csv/{code}-eng.zip", sha=FILES[edition],
    )
    marker = {"0354": b",2021 Counts,", "0357": b",Total - Age,Total - Gender,Count,",
              "0193": b",Total - Gender,Total - Age,"}[edition]
    with ZipFile(raw) as z, z.open(code + ".csv") as file:
        yield next(csv.reader([next(file).decode("utf-8-sig")]))
        for line in file:
            if marker not in line or (b",2021A0003" not in line and b",2021A000011124," not in line):
                continue
            row = next(csv.reader([line.decode("utf-8")]))
            assert row[0] == "2021"
            if row[2] == "2021A000011124":
                row[2] = "total"
            else:
                assert re.fullmatch(r"2021A0003\d{4}", row[2])
                row[2] = row[2][-4:]
            yield row


def canada(*, edition: str) -> dict[str, Topic]:
    reader = iter(data(edition=edition))
    header = next(reader)
    if edition == "0354":
        labels = [re.sub(r"\[\d+\]$", "", s.split(":", maxsplit=1)[1]) for s in header[7::2]]
        strata = ["Total - Age", "0 to 14 years", "15 to 24 years", "25 to 54 years", "55 to 64 years", "65 years and over"]
        rows: Rows = defaultdict(list)
        for row in reader:
            if row[3] not in strata or row[4] != "Total - Gender":
                continue
            assert row[5] == "2021 Counts" and all(not status for status in row[8::2])
            values = list(map(int, row[7::2]))
            assert len(values) == len(labels) == 25
            assert row[3] == strata[len(rows[row[2]])]
            rows[row[2]].append(values)
        print("Religion", len(rows), flush=True)
        return {"religion": Topic(labels=labels, strata=strata, rows=rows)}
    origins = edition == "0357"
    count = 530 if origins else 331
    by_area: dict[str, list[list[int]]] = defaultdict(list)
    labels = []
    for row in reader:
        key = row[2]
        name = row[6] if origins else row[5]
        start = 8 if origins else 7
        rank = int(row[start-1].split(".")[-1])
        assert rank == 1 + len(by_area[key])
        if key == "total":
            labels.append(name)
        assert labels[rank-1] == name and not any(row[start+1::2])
        by_area[key].append(list(map(int, row[start::2])))
    assert len(labels) == count
    assert all(len(obs) == count for obs in by_area.values())
    print(edition, len(by_area), flush=True)
    if origins:
        return {"origin": Topic(
            labels=labels, strata=["Any mention", "Single response", "Multiple responses"],
            rows={key: [list(v) for v in zip(*obs, strict=True)] for key, obs in by_area.items()},
        )}
    return {
        "language": Topic(labels=labels, strata=["All residents in scope"],
                          rows={key: [[v[0] for v in obs]] for key, obs in by_area.items()}),
        "official": Topic(
            labels=[re.sub(r"\[\d+\]$", "", s.split(":", maxsplit=1)[1]) for s in header[7::2]],
            strata=["All residents in scope"], rows={key: [obs[0]] for key, obs in by_area.items()},
        ),
    }


def main() -> None:
    with gzip.open(ATLAS / "society/regions.json.gz") as source_file:
        expected = {a["id"] for a in json.load(source_file)["CAN"]["areas"]} | {"total"}
    tables: dict[str, Topic] = {}
    for edition in FILES:
        notes = quality(edition=edition)
        next_group = canada(edition=edition)
        for item in next_group.values():
            item["quality"] = notes
        tables.update(next_group)
    for k, table in tables.items():
        labels = table["labels"]
        actual = set(table["rows"])
        print(k, len(labels), len(actual), "missing", expected-actual, "extra", actual-expected)
        assert actual == expected
        for obs in table["rows"].values():
            assert len(obs) == len(table["strata"])
            assert all(len(v) == len(labels) and v[0] > 0 and min(v) >= 0 and max(v) == v[0] for v in obs)
    write(name="communities-can", payload=tables)


if __name__ == "__main__":
    main()
