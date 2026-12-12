# /// script
# requires-python = ">=3.13,<3.14"
# dependencies = ["pypdf==6.5.0"]
# ///
"""Largest 2020 affiliation by atlas place, from the pinned 2025 Pew report."""

import argparse
import hashlib
import json
from pathlib import Path
import re
from typing import TypedDict
import unicodedata

from pypdf import PdfReader

ATLAS = Path(__file__).resolve().parents[2] / "src/data/atlas"
REPORT = "https://www.pewresearch.org/wp-content/uploads/sites/20/2025/06/PR_2025.06.09_global-religious-change_report.pdf"
SHA256 = "4fbeebe0298798077792b370f9976b593f84baef144c5e94bdc54f6e9acc4b7e"
LABELS = ("Christian", "Muslim", "Religiously unaffiliated", "Buddhist", "Hindu", "Jewish", "Other religions")
HEADER = "Place Year Population % Christian % Muslim % religiously unaffiliated % Buddhist % Hindu % Jewish % other religions"
ROW = re.compile(r"([A-Za-zÀ-ÿ.,’()' -]+) (2010|2020) ([,\d]+) ((?:[<>]?\d+\.\d%? ?){7})")
AGGREGATES = {
    "World", "Asia-Pacific", "Europe", "Latin America-Caribbean", "Middle East-North Africa",
    "North America", "Sub-Saharan Africa",
}
EXTRA = {"French Guiana", "Guadeloupe", "Martinique", "Mayotte", "Reunion", "Taiwan", "Western Sahara"}
ALIASES = {
    "Bahamas": "BHS", "Bolivia": "BOL", "Bosnia-Herzegovina": "BIH", "Brunei": "BRN",
    "Cape Verde": "CPV", "Czech Republic": "CZE", "D.R. Congo": "COD", "Egypt": "EGY",
    "Federated States of Micronesia": "FSM", "Gambia": "GMB", "Hong Kong": "HKG", "Iran": "IRN",
    "Ivory Coast": "CIV", "Kyrgyzstan": "KGZ", "Laos": "LAO", "Macao": "MAC", "North Korea": "PRK",
    "Palestinian territories": "PSE", "Puerto Rico": "PRI", "Republic of the Congo": "COG",
    "Russia": "RUS", "Slovakia": "SVK", "Somalia": "SOM", "South Korea": "KOR", "Syria": "SYR",
    "Turkey": "TUR", "U.S. Virgin Islands": "VIR", "Venezuela": "VEN", "Yemen": "YEM",
}


class Result(TypedDict):
    place: str
    page: int
    label: str
    percent: float


def normalize(*, name: str) -> str:
    return re.sub("[^a-z]", "", unicodedata.normalize("NFD", name.lower()))


def leading(*, cells: list[str], place: str, page: int) -> Result:
    # Each decimal is rounded to a tenth. A <0.1 cell may be anywhere in [0, 0.1).
    if len(cells) != len(LABELS) or any(
        cell != "<0.1" and not re.fullmatch(r"\d{1,2}\.\d", cell) for cell in cells
    ):
        raise ValueError(f"Unexpected share in {place}")
    bounds: list[tuple[int, int]] = []
    for cell in cells:
        if cell == "<0.1":
            bounds.append((0, 10))
        else:
            hundredths = int(cell.replace(".", "")) * 10
            bounds.append((hundredths - 5, hundredths + 5))
    if sum(lo for lo, _ in bounds) > 10_000 or sum(hi for _, hi in bounds) < 10_000:
        raise ValueError(f"Incompatible rounded shares for {place}")
    winner = max(range(len(cells)), key=lambda index: bounds[index][0])
    if any(hi >= bounds[winner][0] for index, (_, hi) in enumerate(bounds) if winner != index):
        raise ValueError(f"Indistinguishable leading categories in {place}")
    return Result(place=place, page=page, label=LABELS[winner], percent=float(cells[winner]))


def extract(*, path: Path) -> dict[str, Result]:
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA256:
        raise ValueError("Pew report changed. Review columns, geography and estimates before refreshing.")
    source: dict[str, dict[str, str]] = json.loads((ATLAS / "series.json").read_text(encoding="utf-8"))["countries"]
    codes = {normalize(name=row["name"]): iso for iso, row in source.items() if iso != "WLD"}
    if len(codes) != len(source) - 1:
        raise ValueError("Ambiguous country name")
    reader = PdfReader(stream=path)
    results: dict[str, Result] = {}
    seen: set[str] = set()
    for page in range(181, 202):
        text = " ".join(reader.pages[page - 1].extract_text().split())
        if text.count(HEADER) != 1 or not text.startswith(f"{page - 1} PEW RESEARCH CENTER"):
            raise ValueError(f"Check header on page {page}")
        rows = list(ROW.finditer(text.split(HEADER)[1]))
        for old, current in zip(rows[::2], rows[1::2], strict=True):
            place = current.group(1).strip().replace("- ", "-")
            if old.group(1).strip() != current.group(1).strip() or (old.group(2), current.group(2)) != ("2010", "2020"):
                raise ValueError(f"Check year alignment in {place}")
            if place in seen:
                raise ValueError(f"Duplicate row for {place}")
            seen.add(place)
            if place in AGGREGATES or place in EXTRA:
                continue
            iso = ALIASES.get(place) or codes.get(normalize(name=place))
            if not iso or iso not in source or iso in results:
                raise ValueError(f"Check atlas match for {place}")
            results[iso] = leading(cells=current.group(4).split(), place=place, page=page)
    if len(seen) != 208 or not (AGGREGATES | EXTRA).issubset(seen) or len(results) != 194:
        raise ValueError("Unexpected coverage for Appendix B")
    return results


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ATLAS / "religion.json")
    args = parser.parse_args()
    payload = {
        "source": "Pew Research Center",
        "copyright": "© Pew Research Center 2025",
        "title": "How the Global Religious Landscape Changed From 2010 to 2020",
        "year": 2020,
        "published": "2025-06-09",
        "retrieved": "2026-12-12",
        "url": "https://www.pewresearch.org/religion/2025/06/09/how-the-global-religious-landscape-changed-from-2010-to-2020/",
        "terms": "https://www.pewresearch.org/about/terms-and-conditions/",
        "report": REPORT,
        "sha256": SHA256,
        "countries": extract(path=args.report),
    }
    args.output.write_text(json.dumps(payload, indent=2, sort_keys=True, ensure_ascii=False, allow_nan=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
