# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""Insee 2019–20 partner, family language and generational survey tables.

The three published populations differ. Multiple grandparents' origins
(Figure 3a) must never be treated as the single origin used in Figure 2c.
"""

from pathlib import Path

from openpyxl import load_workbook
from openpyxl.workbook.workbook import Workbook
from openpyxl.worksheet.worksheet import Worksheet

from source import source, write

INSEE = "https://www.insee.fr/fr/statistiques/fichier/"
FILES = {
    "Unions": ("6793232/IMMFRA23-F5.xlsx", "9e06f0d9a2c9bd4e99a918229fed98d0df91d20ca8f6c1ca71a70d9ff9db5c96"),
    "Languages": ("6793260/IMMFRA23-F19.xlsx", "f61fd42c71c534a98f90989d20bd4c9af4808c88658e084b5667739383bde078"),
    "Grandparents": ("6468640/ip1910.xlsx", "abdddf581944e4022b0de36479edc6e3b532bab5442f84e04ef00d7ae41ae154"),
}
# Matching Insee headings, in the same order as both partner tables.
LABELS = {
    "AFR": "Afrique",
    "maghreb": "Maghreb",
    "DZA": "Algérie",
    "ma-tn": "Maroc, Tunisie",
    "exMaghreb": "Autres pays d'Afrique",
    "sahel": "Afrique sahélienne",
    "guinea": "Afrique guinéenne ou centrale",
    "ASIA": "Asie",
    "middleEastTurkiye": "Turquie, Moyen-Orient",
    "TUR": "Turquie",
    "exMiddleEast": "Autres pays d'Asie",
    "southeast": "Asie du Sud-Est",
    "EUROPE": "Europe",
    "southern": "Europe du Sud",
    "PRT": "Portugal",
    "es-it": "Espagne, Italie",
    "otherEU": "Autres pays de l'UE27",
    "nonEU": "Autres pays d'Europe",
    "AM-OC": "Amérique, Océanie",
    "all": "Ensemble",
}
ORIGINS = (
    "Espagne, Italie, Portugal", "Autres pays de l'UE27", "Autres pays d'Europe", "Maghreb",
    "Autres pays d'Afrique", "Asie", "Autres pays du monde", "Toutes origines confondues",
)
type Shares = list[float | None]


def workbook(*, key: str) -> Workbook:
    path, digest = FILES[key]
    file: Path = source(name=f"fr{key}X", url=INSEE + path, sha=digest)
    with file.open(mode="rb") as stream:
        return load_workbook(filename=stream, data_only=True)


def values(*, sheet: Worksheet, row: int, offset: int = 2, count: int) -> Shares:
    result: Shares = []
    for col in range(offset, offset + count):
        value = sheet.cell(row=row, column=col).value
        if value in ("ns", "nd", "//", "-"):
            result.append(None)
            continue
        assert isinstance(value, (int, float)) and 0 <= value <= 100
        assert abs(value - round(value, 1)) < 1e-8
        result.append(round(value, 1))
    return result


def group(*, sheet: Worksheet, row: int) -> str:
    label = str(sheet.cell(row=row, column=1).value).split(", dont")[0].strip()
    return next(k for k, s in LABELS.items() if s == label)


def check_partition(*, cells: Shares, margin: float = 1) -> None:
    if cells[0] is None:
        assert all(v is None for v in cells)
    else:
        assert all(v is not None for v in cells)
        assert abs(sum(v for v in cells if v is not None) - 100) <= margin


def partners() -> dict[str, list[Shares]]:
    b = workbook(key="Unions")
    result: dict[str, list[Shares]] = {k: [] for k in LABELS}
    for tab in ("Figure 1", "Figure  2"):
        sheet = b[tab]
        assert "France hors Mayotte" in sheet["A27"].value
        assert "Emploi 2019-2020" in sheet["A28"].value
        for row, name in enumerate(LABELS, start=5):
            assert name == group(sheet=sheet, row=row)
            for offset in (2, 6):
                assert sheet.cell(row=4, column=offset + 3).value == "Endogame"
                cells = values(sheet=sheet, row=row, offset=offset, count=4)
                check_partition(cells=cells[:3])
                # Same-country origin overlaps the categories of immigrant and
                # France-born with an immigrant parent. It is not a fourth segment.
                assert cells[3] <= cells[1] + cells[2] + 1
                result[name].append(cells)
    return result


def languages() -> tuple[dict[str, list[Shares]], dict[str, Shares]]:
    b = workbook(key="Languages")
    sheet = b["Figure 1"]
    assert "18 à 59 ans" in sheet["A22"].value and "Trajectoires et Origines" in sheet["A23"].value
    childhood: dict[str, list[Shares]] = {}
    for row in range(5, 19):
        name = group(sheet=sheet, row=row)
        groups = [values(sheet=sheet, row=row, offset=offset, count=3) for offset in (2, 5, 8)]
        for cells in groups:
            check_partition(cells=cells)
        childhood[name] = groups
    sheet = b["Figure 2"]
    assert "ne parlaient pas exclusivement français" in sheet["A23"].value
    assert sheet["F4"].value.startswith("Avec le conjoint") and sheet["G4"].value.startswith("Avec les enfants")
    adult: dict[str, Shares] = {}
    for row in (*range(6, 16), 17, 18, 19):
        name = "two" if row == 17 else "one" if row == 18 else group(sheet=sheet, row=row)
        cells = values(sheet=sheet, row=row, count=6)
        check_partition(cells=cells[:4])
        adult[name] = cells
    # Insee's total for use with children exceeds both parent-count subgroups
    # in the workbook and in the published HTML. No replacement is inferred.
    assert [adult[k][-1] for k in ("two", "one", "all")] == [36, 23, 40]
    adult["all"][-1] = None
    assert len(childhood) == 14 and len(adult) == 13
    assert set(adult) - set(childhood) == {"one", "two"}
    return childhood, adult


def age_bands(*, book: Workbook) -> dict[str, list[Shares]]:
    output: dict[str, list[Shares]] = {}
    for tab in ("Figure 2a", "Figure 2b1", "Figure 2c"):
        sheet = book[tab]
        assert tuple(c.value for c in sheet[4][1:9]) == ORIGINS
        for row in range(5, 26):
            label = str(sheet.cell(row=row, column=1).value).strip()
            label = {"60 ou plus": "60+", "60 ans plus": "60+", "80 ou plus": "80+", "Ensemble": "all"}.get(label, label)
            cells = values(sheet=sheet, row=row, count=8)
            if tab == "Figure 2c" and (16 <= row <= 20 or row >= 24):
                assert all(x is None for x in cells)
            else:
                assert all(x is not None for x in cells)
                assert abs(sum(x for x in cells[:-1] if x is not None) - cells[-1]) <= 0.21
            output.setdefault(label, []).append(cells)
    assert len(output) == 21 and all(len(r) == 3 for r in output.values())
    return output


def grandparents(*, book: Workbook) -> list[list[Shares]]:
    sheet = book["Figure 3a"]
    result: list[list[Shares]] = []
    for first in (7, 17):
        cohort: list[Shares] = []
        for i, origin in enumerate(("France", *ORIGINS[:7], "Ensemble")):
            row = first + i
            assert sheet.cell(row=row, column=1).value.startswith(origin)
            cells = values(sheet=sheet, row=row, count=5)
            check_partition(cells=cells[1:], margin=2)
            cohort.append(cells)
        result.append(cohort)
    return result


def main() -> None:
    b = workbook(key="Grandparents")
    childhood, adult = languages()
    write(name="households", payload={
        "partners": partners(),
        "childhood": childhood,
        "adult": adult,
        "ages": age_bands(book=b),
        "grandparents": grandparents(book=b),
    })


if __name__ == "__main__":
    main()
