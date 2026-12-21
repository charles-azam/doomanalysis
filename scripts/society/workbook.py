"""Read the original UN Excel tables and the associated geographic notes."""

from openpyxl import load_workbook

from source import source

type Row = tuple[str | float | int | None, ...]


def workbook(*, name: str, archive: str, sha: str, sheets: list[str]) -> dict[str, list[Row]]:
    path = source(name=name, url=f"https://snapshots.owid.io/{archive}", sha=sha)
    book = load_workbook(filename=path, read_only=True, data_only=True)
    tables = {sheet: list(book[sheet].iter_rows(values_only=True)) for sheet in sheets}
    book.close()
    return tables


def wording(*, value: str | int | float | None) -> str:
    # One place name in the workbook's English notes has double-encoded diacritics.
    return " ".join(str(value).replace("CuraÃ§ao", "Curaçao").split())
