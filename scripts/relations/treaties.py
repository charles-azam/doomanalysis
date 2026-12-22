# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""uv run scripts/relations/treaties.py [--refresh] · World Bank DTA v2."""
from collections import Counter, defaultdict
from datetime import datetime
from itertools import groupby

from openpyxl import load_workbook
from common import COUNTRIES, download, save

SOURCE = ("https://datacatalogfiles.worldbank.org/ddh-published/0065624/2/DR0093615/"
          "DTA%201.0%20-%20Horizontal%20Content%20%28v2%29.xlsx")


def date_text(value: object) -> str:
    return value.date().isoformat() if isinstance(value, datetime) else ""


def read() -> None:
    book = load_workbook(filename=download(name="wbdta2.xlsx", url=SOURCE), read_only=True, data_only=True)
    records = {int(row[2]): row for row in book["Agreements"].iter_rows(values_only=True, min_row=2)}
    assert len(records) == 400
    coverage: defaultdict[int, list[str]] = defaultdict(list)
    for sheet, n in [("WTO+ AC", 14), ("WTO-X AC", 38)]:
        table = list(book[sheet].iter_rows(values_only=True, min_row=2))
        repeats = Counter(int(row[1]) for row in table)
        for row in table:
            tid = int(row[1])
            assert records[tid][1].strip() == row[2].strip()
            if repeats[tid] != 1:
                continue  # duplicate WB ID in WTO-X, do not join by name or guess
            flags = row[3:3+n]
            assert all(value in (0, 1) for value in flags)
            coverage[tid].append("".join(str(v) for v in flags))
    # Dates in the bilateral sheet can differ from an instrument's initial
    # entry into force, for example when a new state accedes later.
    observations: defaultdict[tuple[str, str, int], set[int]] = defaultdict(set)
    undated = 0
    predecessors = 0
    for a, b, name, key, year, *_ in book["Bilateral Information"].iter_rows(values_only=True, min_row=2):
        tid = int(key)
        if year is None:
            undated += 1
            continue
        if a not in COUNTRIES or b not in COUNTRIES or a == b:
            continue
        assert records[tid][1].strip() == name.strip(), (tid, name, records[tid][1])
        assert 1958 <= year <= 2023
        # The 1973 protocol is indexed to Serbia retrospectively. The
        # original instrument named Yugoslavia. For this undifferentiated
        # annual series start with the first full year after June 2006.
        # WB 224 has a precise 3 June 2006 date and is retained separately.
        if "SRB" in (a, b) and tid == 317 and year < 2007:
            predecessors += 1
            continue
        observations[a, b, tid].add(int(year))
    assert undated == 216
    assert predecessors == 2 * 15 * 34
    # A bilateral fact must appear in both directions. Keep gaps, including
    # leave/re-entry episodes. The final observed year isn't a termination date.
    matching: defaultdict[str, list[list[int]]] = defaultdict(list)
    for (a, b, tid), dates in sorted(observations.items()):
        if a >= b:
            continue
        shared = sorted(dates & observations.get((b, a, tid), set()))
        for _, seq in groupby(enumerate(shared), key=lambda item: item[1] - item[0]):
            block = [year for _, year in seq]
            matching[a+b].append([tid, block[0], block[-1]])
    meta: dict[int, dict[str, str]] = {}
    for tid in sorted({i for spans in matching.values() for i, _, _ in spans}):
        row = records[tid]
        policy = "".join(coverage[tid])
        meta[tid] = {
            "name": row[1].strip(), "coverage": row[4].strip(), "type": row[5].strip(),
            "goods": date_text(row[11]), "services": date_text(row[12]),
            "areas": policy if len(policy) == 52 else "",
        }
    book.close()
    print(f"World Bank DTA v2 · {len(matching):,} pairs, {len(meta)} agreements, "
          f"{sum(bool(row['areas']) for row in meta.values())} with coded topics.")
    save(name="treaties", data={"agreements": meta, "pairs": matching})


if __name__ == "__main__":
    read()
