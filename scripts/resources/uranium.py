# /// script
# requires-python = ">=3.13"
# dependencies = ["pymupdf==2.3", "pycountry>=24.6"]
# ///
"""OECD NEA & IAEA, Uranium 2024, revised April 2025, NEA 7683, CC BY 4.0.

Read original reporting tables, preserving cumulative cost ranges, country
footnotes, estimates, zeroes and global totals. Coordinates below are PDF
page numbers and column boundaries in points in this edition.
"""

import re
from collections.abc import Iterator
from typing import TypeAlias

import pycountry
import pymupdf
from sources import DEST, countries, source, write

REPORT = "https://oecd-nea.org/upload/docs/application/pdf/2025-04/7683_uranium_2024_-_resources_production_and_demand_2025-04-22_14-29-2_928.pdf"
DIGEST = "88abc1112a96af219d59b105394134709944c06081f25c85f8fd2ac0c0f98287"
COSTS = [40, 80, 130, 260]
STOCKS = {"recovered": 24, "ground": 26, "assured": 30, "inferred": 34}
TOTALS = {
    "recovered": [666900, 1881100, 5925700, 7934500],
    "ground": [808300, 2313000, 7943700, 10714400],
    "assured": [364700, 1180700, 3868800, 4778700],
    "inferred": [302200, 700400, 2056900, 3155700],
}
ALIASES = {
    "Congo, Dem. Rep.": "COD",
    "Congo, Dem. Rep. of": "COD",
    "Denmark (Greenland)": "GRL",
    "Iran (Islamic Republic of)": "IRN",
    "Iran, Islamic Rep of": "IRN",
    "Iran, Islamic Republic of": "IRN",
    "Korea": "KOR",
    "Russia": "RUS",
    "Total": "WLD",
    "Total World": "WLD",
}
Stocks: TypeAlias = dict[str, dict[str, list[int]]]


def text(*, doc: pymupdf.Document, page: int) -> str:
    return " ".join(doc[page - 1].get_text().split())


def country(*, raw: str) -> str:
    name = re.sub(r"\*|\([a-k,]+\)", "", raw).strip()
    if name in ALIASES:
        return ALIASES[name]
    return pycountry.countries.lookup(name).alpha_3


def rows(*, doc: pymupdf.Document, page: int) -> Iterator[tuple[str, list[str]]]:
    cols = {
        46: [142, 195, 255, 313, 380, 433],
        86: [172, 229, 277, 327, 374, 444],
        114: [135, 183, 238, 285, 340, 399, 451],
    }.get(page, [212, 278, 354, 424])
    start = 59 if page == 114 else 79
    words = doc[page - 1].get_text("words")
    for x, y, _, _, label, *_ in words:
        if abs(x - start) > 1.5 or label in ("Country", "Totals", "Continued", "Source:", "Data"):
            continue
        band = sorted(w for w in words if abs(w[1] - y) < 2.3)
        if len(band) < 2:
            continue
        values = [""] * (len(cols) + 1)
        for word in band:
            ix = sum(word[0] >= t for t in cols)
            values[ix] += (" " if ix == 0 and values[ix] else "") + word[4]
        key, *cells = values
        if not cells[-1] or not all(re.fullmatch(r"\d+(?:\.\d+)?(?:%|\*|\(e\))?|NA|", v) for v in cells):
            continue
        if page == 46 and not cells[-1].endswith("%"):
            continue
        yield key, cells


def quantities(*, doc: pymupdf.Document) -> tuple[Stocks, dict[str, str]]:
    report: Stocks = {}
    flags: dict[str, str] = {}
    for key, first in STOCKS.items():
        parsed: dict[str, list[int]] = {}
        for page in [first, first + 1]:
            section = text(doc=doc, page=page)
            assert all(f"<USD {cost}/kgU" in section for cost in COSTS)
            assert "as of 1 January 2023" in section
            for raw, cells in rows(doc=doc, page=page):
                code = country(raw=raw)
                assert code not in parsed, raw
                values = [int(cell) for cell in cells]
                assert values == sorted(values) and all(v % 100 == 0 for v in values)
                parsed[code] = values
                if key == "recovered" and code != "WLD":
                    marks = re.search(r"\(([a-h,]+)\)$", raw)
                    notes = ("*" if "*" in raw else "") + (marks[1].replace(",", "") if marks else "")
                    if notes:
                        flags[code] = notes
        assert parsed["WLD"] == TOTALS[key]
        for i, world in enumerate(parsed["WLD"]):
            observed = sum(row[i] for code, row in parsed.items() if code != "WLD")
            assert abs(observed - world) <= 300
        report[key] = parsed
    assert [len(table) - 1 for table in report.values()] == [59, 59, 50, 54]
    assert (
        set(report["ground"]) == set(report["recovered"]) == set(report["assured"]) | set(report["inferred"])
    )
    for code, values in report["recovered"].items():
        for i, value in enumerate(values):
            assert value <= report["ground"][code][i]
            # Treat a missing component as absent for this reconciliation
            # only. Do not generate any new zero for display or ranking.
            parts = sum(report[k].get(code, [0] * 4)[i] for k in ("assured", "inferred"))
            assert abs(value - parts) <= 100, (code, i, value, parts)
    pairs = text(doc=doc, page=28).replace(" ", "")
    for k in ("recovered", "ground"):
        assert "".join(map(str, TOTALS[k])) in pairs
    assert "Australia does not report resources in either" in text(doc=doc, page=41)
    assert "the United States does not report IR" in text(doc=doc, page=41)
    assert "cumulative, from lowest cost to highest" in text(doc=doc, page=583)
    assert {k for k, v in flags.items() if "d" in v} == {"IND", "BGR"}
    return report, flags


def proximity(*, doc: pymupdf.Document, recovered: dict[str, list[int]]) -> dict[str, int]:
    result: dict[str, int] = {}
    rows80: dict[str, int] = {}
    for raw, cells in rows(doc=doc, page=46):
        code = country(raw=raw)
        total, quantity, percent = (int(s.strip("%")) for s in cells[3:])
        if code == "WLD":
            assert total == 4_866_300 and quantity == 3_185_800 and quantity == sum(result.values())
            assert total == sum(recovered[key][2] for key in result)
            continue
        assert code not in result and total == recovered[code][2]
        assert quantity <= total and round(100 * quantity / total) == percent
        result[code] = quantity
        if cells[0] != "NA":
            assert int(cells[0]) == recovered[code][1]
            rows80[code] = int(cells[1])
    assert len(result) == 8 and len(rows80) == 7
    # Table 1.12's $80 and $130 data give reversed near-centre
    # quantities for Kazakhstan. Only use the single $130 cross-section.
    assert {k for k, q in rows80.items() if q > result[k]} == {"KAZ"}
    assert (rows80["KAZ"], result["KAZ"]) == (679600, 675500)
    return result


def production(*, doc: pymupdf.Document) -> tuple[dict[str, list[int]], dict[str, list[int]]]:
    extracted: dict[str, list[int]] = {}
    estimates: dict[str, list[int]] = {}
    for raw, cells in rows(doc=doc, page=86):
        parsed = [int(v.strip("*").replace("(e)", "")) for v in cells]
        if raw == "USSR(k)":
            assert parsed[1:4] + parsed[5:] == [0] * 4
            continue
        if raw == "Total OECD-only":
            continue
        code = country(raw=raw)
        assert code not in extracted and sum(parsed[:4]) == parsed[4], (raw, parsed)
        extracted[code] = parsed[1:4] + parsed[5:]
        marked = [2020 + i for i, v in enumerate(cells[1:4] + cells[5:]) if "*" in raw or "*" in v]
        if marked:
            estimates[code] = marked
    assert len(extracted) == 39
    assert extracted["WLD"] == [47588, 47361, 49490, 54345]
    for i, world in enumerate(extracted["WLD"]):
        assert sum(row[i] for code, row in extracted.items() if code != "WLD") == world
    assert sum(row[2] > 0 for code, row in extracted.items() if code != "WLD") == 17
    return extracted, estimates


def requirements(*, doc: pymupdf.Document) -> dict[str, int]:
    needed: dict[str, int] = {}
    for raw, cells in rows(doc=doc, page=114):
        if raw in ("Total OECD", "Total Non-OECD"):
            continue
        code = country(raw=raw)
        assert code not in needed
        needed[code] = int(cells[-1])
    note = text(doc=doc, page=114)
    assert "included in the world total but not in the total for China" in note
    assert "304 tU* as 2022 uranium requirements" in note
    needed["TWN"] = 304
    assert len(needed) == 37 and needed["WLD"] == 59_018
    assert sum(v for code, v in needed.items() if code != "WLD") == needed["WLD"]
    return needed


def main() -> None:
    with pymupdf.open(source(name="redbook.pdf", url=REPORT, digest=DIGEST)) as doc:
        assert "Revised version, 15 April 2025" in text(doc=doc, page=4)
        assert "CC BY 4.0" in text(doc=doc, page=4)
        available, notes = quantities(doc=doc)
        continuations = {
            key: [country(raw=raw) for raw, _ in rows(doc=doc, page=first + 1)]
            for key, first in STOCKS.items()
        }
        near = proximity(doc=doc, recovered=available["recovered"])
        mine, estimated = production(doc=doc)
        need = requirements(doc=doc)
        atlas = countries()
        assert (set(available["recovered"]) | set(mine) | set(need)) - set(atlas) == {"WLD"}
    write(
        path=DEST / "uranium.json",
        data={
            "report": REPORT,
            "costs": COSTS,
            "stocks": available,
            "flags": notes,
            "continuations": continuations,
            "near": near,
            "output": mine,
            "estimated": estimated,
            "needs": need,
        },
    )


if __name__ == "__main__":
    main()
