"""Extract individual legal tests from the pinned WBL 2.0 workbook, 2026 edition."""

import argparse
import hashlib
import json
from pathlib import Path
from typing import Final, TypedDict

from openpyxl import load_workbook
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[2]
DOWNLOAD = "https://wbl.worldbank.org/content/dam/sites/wbl/documents/2026/WBL26_FINAL_ALL.xlsx"
DIGEST = "6c3cf161d0798b847de909e12eeacc99501b017294c50dee387d39ca75200d57"
CATALOG = "https://datacatalog.worldbank.org/search/dataset/0038489/women-business-and-the-law"
HANDBOOK = "https://wbl.worldbank.org/content/dam/sites/wbl/documents/2026/WBL-Methodology-Handbook-2026-FINAL.pdf"

# The published 0/1 indicators here each answer one legal test. For multipart
# indicators take only a named Yes/No subquestion, never a partial score.
FIELDS: Final[tuple[tuple[str, str, str, str], ...]] = (
    ("residence", "Equal right to choose where to live", "2. Mobility", "Mob_Law_ChooseLive_is"),
    ("domestic_travel", "Equal right to leave the marital home and travel locally", "2. Mobility", "Mob_Law_LeaveHome_is"),
    ("abroad", "Equal right to travel abroad", "2. Mobility", "Mob_Law_TravelIntl_Abroad"),
    ("passport", "Equal right to apply for a passport", "2. Mobility", "Mob_Law_TravelIntl_Passpt"),
    ("job", "Equal right to get a job", "3. Work", "Wrk_Law_GetJob_is"),
    ("equal_pay", "Equal pay for work of equal value mandated", "4. Pay", "Pay_Law_EqRemEqVal_is"),
    ("divorce", "Equal right to obtain a divorce judgment", "5. Marriage", "Mar_Law_Divorce_is"),
    ("obedience_free", "No legal duty for a wife to obey her husband", "5. Marriage", "Mar_Law_Obedience_is"),
    ("inheritance", "Equal inheritance for daughters and sons", "9. Assets", "Ast_Law_InherChld_is"),
    ("spouse_inheritance", "Equal inheritance for surviving spouses", "9. Assets", "Ast_Law_InherSpse_is"),
    ("domestic_violence", "Domestic violence covered by law", "1. Safety", "Saf_Law_DomViolLaw"),
    ("marital_rape", "Domestic violence law covers sexual violence including marital rape", "1. Safety", "Saf_Law_DomViol_SexualMR"),
    ("protection_order", "Protection orders in domestic violence law", "1. Safety", "Saf_Law_DomViol_ProtOrd"),
    ("bank_account", "Equal right to open a bank account", "8. Entrepreneurship", "Ent_Law_EntActv_BnkAcc"),
    ("pregnancy", "Dismissal of pregnant workers prohibited", "6. Parenthood", "Par_Law_NonDismPreg_is"),
)


class Answer(TypedDict):
    value: bool | None
    basis: str
    cell: str
    basisCell: str


class Country(TypedDict):
    name: str
    sourceISO: str
    answers: dict[str, Answer]


class Question(TypedDict):
    id: str
    label: str
    sheet: str
    code: str
    question: str


def binary(*, raw: object, code: str) -> bool | None:
    if raw is None or raw in ("..", "N/A"):
        return None
    if code.endswith("_is") and type(raw) in (float, int) and raw in (0, 1):
        return raw == 1
    if not code.endswith("_is") and raw in ("Yes", "No"):
        return raw == "Yes"
    raise ValueError(f"Unexpected legal answer for {code}: {raw!r}")


def required(*, raw: object) -> str:
    if not isinstance(raw, str) or not raw.strip():
        raise ValueError("Missing or non-text field")
    return raw


def extract(*, path: Path) -> dict[str, object]:
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != DIGEST:
            raise ValueError("WBL file differs from the reviewed edition")
    workbook = load_workbook(filename=path, read_only=True, data_only=True)
    records: dict[str, Country] = {}
    questions: list[Question] = []
    tabs = {sheet: list(workbook[sheet].values) for sheet in sorted({s for _, _, s, _ in FIELDS})}
    workbook.close()
    for key, label, sheet, code in FIELDS:
        _, headings, titles, *rows = tabs[sheet]
        if titles[:3] != ("Economy", "Economy Code", "ISO Code") or headings.count(code) != 1:
            raise ValueError(f"Unexpected worksheet {sheet}")
        j = headings.index(code)
        if headings[j + 1] != code.removesuffix("_is") + "_LB" or titles[j + 1] != "Legal basis":
            raise ValueError(f"Missing legal basis for {code}")
        questions.append(Question(id=key, label=label, sheet=sheet, code=code, question=required(raw=titles[j])))
        for row_number, row in enumerate(rows, start=4):
            iso = required(raw=row[2])
            name = required(raw=row[0])
            if row[5] != 2026 or len(iso) != 3 or not iso.isupper():
                raise ValueError(f"Unexpected economy {sheet} {row_number}")
            # WBL's ISO column uses KSV for Kosovo. The WDI atlas uses XKX.
            identifier = "XKX" if iso == "KSV" else iso
            place = records.setdefault(identifier, Country(name=name, sourceISO=iso, answers={}))
            if place["sourceISO"] != iso or place["name"] != name or key in place["answers"]:
                raise ValueError(f"Inconsistent economy {identifier} in {sheet}")
            place["answers"][key] = Answer(
                value=binary(raw=row[j], code=code),
                basis=required(raw=row[j + 1]),
                cell=f"{get_column_letter(j + 1)}{row_number}",
                basisCell=f"{get_column_letter(j + 2)}{row_number}",
            )
    if len(records) != 190 or any(len(c["answers"]) != len(FIELDS) for c in records.values()):
        raise ValueError("Unexpected coverage for WBL 2026")
    return {
        "source": "World Bank · Women, Business and the Law 2026",
        "url": "https://wbl.worldbank.org/en/data/download-data",
        "download": DOWNLOAD,
        "method": HANDBOOK,
        "catalog": CATALOG,
        "license": "CC BY 4.0",
        "terms": "https://creativecommons.org/licenses/by/4.0/",
        "sha256": DIGEST,
        "edition": 2026,
        "published": "2026-02-23",
        "retrieved": "2026-12-12",
        "year": 2025,
        "asOf": "2025-10-01",
        "questions": questions,
        "countries": dict(sorted(records.items())),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workbook", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ROOT / "src/data/atlas/rights.json")
    args = parser.parse_args()
    issue = extract(path=args.workbook)
    args.output.write_text(json.dumps(issue, ensure_ascii=False, indent=2, allow_nan=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
