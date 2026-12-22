"""Membership dates, vote allocations and IMF executive constituencies.

uv run --python 3.13 --with pypdf==7.4.2 scripts/relations/governance.py

Source tables, reporting dates and usage notes are also visible on the page.
IMF Annual Reports, Appendix IV. https://www.imf.org/en/about/copyright-and-terms
World Bank Group Finances One, CC BY 4.0. https://financesone.worldbank.org/
AIIB member statistics. https://www.aiib.org/en/general/disclaimer/index.html

Only vote allocations are measured here. No actual ballot is inferred.
"""
import json
import re
import unicodedata
from datetime import datetime
from typing import NotRequired, TypedDict

from pypdf import PdfReader

from common import COUNTRIES, download, save

DIRECTORY = "https://www.imf.org/external/pubs/ft/ar/"
IMF_DATES = "https://www.imf.org/external/np/sec/memdir/memdate.htm"
AIIB_VOTES = "https://www.aiib.org/en/about-aiib/governance/members-of-bank/.content/voting-power.js"
FINANCES = "https://datacatalogapi.worldbank.org/dexapps/fone/api/apiservice"
# 2023 and 2024 link directly to the appendices on the annual report homepages.
REPORTS = {
    2018: DIRECTORY + "2018/eng/assets/pdf/imf-ar-2018-appendix-i-to-v.pdf",
    2019: DIRECTORY + "2019/eng/assets/pdf/imf-ar-2019-appendix-i-to-v.pdf",
    2020: DIRECTORY + "2020/eng/downloads/appendix.pdf",
    2021: DIRECTORY + "2021/eng/downloads/appendix.pdf",
    2022: DIRECTORY + "2022/downloads/appendix.pdf",
    2023: "https://cdn.sanity.io/files/un6gmxxl/production/fcf8c6131482fbcfed9a5a9f832259ffaab23132.pdf",
    2024: "https://cdn.sanity.io/files/yg4ck731/production/e2b836d46e7640286f7551ed344a28ecebbae717.pdf/Appendices.pdf",
    2025: DIRECTORY + "2025/pdfs/imf-annual-report-2025-appendices.pdf",
    2026: "https://www.imf.org/annual-report/2026/pdfs/imf-annual-report-2026-appendices.pdf",
}
# First page, last page, votes listed for executive directors, full vote denominator.
# 2021 footnote 2 repeats the eligible total while the table states 99.23%.
# Preserve the vote counts. Do not recover a denominator by inverting a rounded rate.
PAGES = {
    2018: (35, 39, 5031614, 5031614),
    2019: (35, 39, 5031614, 5031614),
    2020: (33, 38, 5034311, 5034311),
    2021: (35, 39, 4996418, None),
    2022: (35, 39, 5001244, 5039930),
    2023: (33, 37, 4989920, 5039930),
    2024: (33, 37, 4989920, 5039930),
    2025: (35, 39, 4991063, 5041052),
    2026: (34, 38, 4991063, 5041052),
}
# IMF columns touch on some lines in the 2018 report, including some director
# names. Recover the exact country string from the right, with a closed list.
JOINED = (
    "Albania", "Brazil", "Armenia", "Kiribati", "Benin", "Botswana", "Bolivia", "Bahrain", "France",
    "Estonia", "Bhutan", "Japan", "Angola", "Austria", "Greece", "Algeria", "Belgium",
)
# These are the names actually present in the records. Truncated names occur
# on wrapped PDF lines and are allowed only as explicitly matched below.
LABELS = {
    "AFG": ["Afghanistan, Islamic Rep. of", "Afghanistan, Islamic Republi", "Afghanistan, Islamic Republic",
            "Afghanistan, Islamic Republic of"],
    "AND": ["Andorra, Principality of"], "BHS": ["Bahamas, The"], "BRN": ["Brunei Darussalam"],
    "CPV": ["Cabo Verde"], "COD": ["Congo, Democratic Republic", "Congo, Democratic Republic of",
                                  "Congo, Democratic Republic of the"],
    "COG": ["Congo, Republic of", "Congo, Republic of the"], "COK": ["Cook Islands"],
    "CZE": ["Czech Republic"], "EGY": ["Egypt, Arab Republic of"], "FJI": ["Fiji, Republic of"],
    "GMB": ["Gambia, The"], "HKG": ["Hong Kong, China"], "IRN": ["Iran, Islamic Republic of"],
    "KOR": ["Korea", "Korea, Republic of"], "KGZ": ["Kyrgyz Republic"],
    "LAO": ["Lao P.D.R.", "Lao People's Democratic", "Lao People's Democratic Rep", "Lao People's Democratic Republic"],
    "LIE": ["Liechtenstein, Principality of"], "MKD": ["Macedonia, former Yugoslav Republic of", "Macedonia, former Yugoslav"],
    "FSM": ["Micronesia, Federated States", "Micronesia, Federated States of"], "NRU": ["Naoero"],
    "NLD": ["Netherlands, The"], "PHL": ["Philippines, The"], "RUS": ["Russian Federation"],
    "SVK": ["Slovak Republic"], "SOM": ["Somalia, Federal Republic of"], "SSD": ["South Sudan, Republic of"],
    "KNA": ["St. Kitts and Nevis"], "LCA": ["St. Lucia"], "VCT": ["St. Vincent and the Grenadines", "St. Vincent and the Grenadin"],
    "SWZ": ["Swaziland"], "SYR": ["Syrian Arab Republic"], "TUR": ["Turkiye"], "ARE": ["UAE"],
    "VEN": ["Venezuela, República", "Venezuela, República Boliva", "Venezuela, República Bolivariana de"],
    "YEM": ["Yemen, Republic of"],
}


def normalize(*, name: str) -> str:
    return re.sub(r"[^A-Z]+", "", unicodedata.normalize("NFKD", name.upper()))


CODES = {normalize(name=name): key for key, name in COUNTRIES.items()}
for place, spellings in LABELS.items():
    assert place in COUNTRIES or place == "COK"
    for spelling in spellings:
        assert CODES.setdefault(normalize(name=spelling), place) == place


class Seat(TypedDict):
    name: str
    members: list[str]
    page: int


class Allocation(TypedDict):
    date: str
    source: str
    total: int | None
    votes: dict[str, int]
    seats: NotRequired[list[Seat]]


def imf_dates() -> dict[str, str]:
    text = download(name="access-imfmember.html", url=IMF_DATES).read_text(encoding="utf-8-sig")
    cells = re.findall(r"<td[^>]*>(.*?)</td>", re.sub(r"<sup>.*?</sup>", "", text), re.S | re.I)
    labels = [re.sub("<[^>]+>", "", cell).strip() for cell in cells][3:]
    dates: dict[str, str] = {}
    for country, value in zip(labels[::2], labels[1::2], strict=True):
        # Parentheses mark earlier memberships or former states. The older
        # Yemen row spans two printed lines. IMF lists the current state separately.
        if country.startswith("(") or country == "Republic of (Southern Yemen))":
            continue
        code = CODES[normalize(name=country.split(" (")[0])]
        assert code not in dates
        dates[code] = datetime.strptime(value, "%B %d, %Y").date().isoformat()
    assert len(dates) == 191 and dates["LIE"] == "2024-10-21" and dates["POL"] == "1986-06-12"
    return dates


def imf(*, year: int, dates: dict[str, str]) -> Allocation:
    name = "access-imfa.pdf" if year == 2026 else f"access-y{year}.pdf"
    path = download(name=name, url=REPORTS[year])
    doc = PdfReader(stream=path)
    first, last, eligible, denominator = PAGES[year]
    votes: dict[str, int] = {}
    seats: list[Seat] = []
    members: list[str] = []
    director = ""
    starting = 0
    reporting_date = f"{year}-04-30"
    for p in range(first, last + 1):
        text = doc.pages[p - 1].extract_text(extraction_mode="layout")
        if p == first:
            assert f"April 30, {year}" in " ".join(text.split())
        for line in text.splitlines():
            if not re.search(r"\b\d{1,3},\d{3}\b", line) or re.search(
                r"[tT]otal [oO]f e|[pP]ercentages of|[fF]und votes|\d+,\d+,\d+", line
            ):
                continue
            row = re.fullmatch(r"(.+?)\s+([0-9,]+)(?:\s+([0-9,]+)\s+([\d.]+))?\s*", line)
            assert row, line
            text_cell = row[1].strip()
            country = re.split(r"\s{2,}", text_cell)[-1]
            if year == 2018 and normalize(name=country) not in CODES:
                country = next(label for label in JOINED if country.endswith(" " + label))
            code = CODES[normalize(name=country)]
            assert code not in votes and dates[code] <= reporting_date
            votes[code] = int(row[2].replace(",", ""))
            if not members:
                starting = p
                director = text_cell.removesuffix(country).strip()
                if year == 2018 and code == "AFG":
                    director = "Jafar Mojarrad"  # Below the first line of the wrapped country name.
                if year == 2026 and code == "BRN":
                    assert director == "Idwan Suhardi Bin"
                    director += " Hakim"
                assert director and (len(director.split()) > 1 or director == "Vacant")
            members.append(code)
            if row[3]:
                total = int(row[3].replace(",", ""))
                assert total == sum(votes[member] for member in members)
                if denominator:
                    assert abs(total * 100 / denominator - float(row[4])) <= 0.0051, (year, director, total, row[4])
                seats.append({"name": director, "members": members, "page": starting})
                members = []
    assert not members and len(seats) == (25 if year >= 2025 else 24)
    assert sum(votes.values()) == eligible
    absent = {"AFG", "MMR", "VEN"} if year >= 2023 else {"VEN"} if year >= 2021 else set()
    assert set(votes) == {code for code, joined in dates.items() if joined <= reporting_date} - absent
    return {"date": reporting_date, "source": REPORTS[year] + f"#page={first}",
            "total": denominator, "votes": votes, "seats": seats}


def aiib() -> tuple[Allocation, dict[str, str]]:
    text = download(name="access-aiib.js", url=AIIB_VOTES).read_text(encoding="utf-8")
    assert 'var update_date = "December 03, 2026"' in text
    votes: dict[str, int] = {}
    dates: dict[str, str] = {}
    total = 1136676
    for line in re.findall(r'^"([^"]+\|[^"]+)"', text, re.M):
        cells = [c.strip() for c in line.split("|")]
        if len(cells) != 6 or not cells[1]:
            continue  # Subtotals and prospective members
        code = CODES[normalize(name=cells[0])]
        assert code not in votes
        votes[code] = int(cells[4].replace(",", ""))
        date = cells[1][:3] + " " + cells[1].split(" ", 1)[1]
        dates[code] = datetime.strptime(date, "%b %d, %Y").date().isoformat()
        assert abs(votes[code] * 100 / total - float(cells[5].rstrip("%"))) <= 0.000051
    assert len(votes) == 106 and sum(votes.values()) == total and votes["COK"] == 1292
    source = "https://www.aiib.org/en/about-aiib/governance/members-of-bank/index.html"
    return {"date": "2026-12-03", "source": source, "total": total, "votes": votes}, dates


class WorldBankRow(TypedDict):
    member: str
    number_of_votes: int
    percentage_of_total_voting_power: float
    fiscal_year: NotRequired[int]
    as_of_date: NotRequired[str]


class WorldBankResponse(TypedDict):
    count: int
    data: list[WorldBankRow]


def finance(*, code: int) -> list[WorldBankRow]:
    rows: list[WorldBankRow] = []
    historical = code == 1653
    resource = 986 if historical else code
    term = f"?datasetId=DS{code:05}&resourceId=RS{resource:05}"
    for skip in ([0, 1000, 2000] if historical else [0]):
        name = f"access-DS{code}" + ("-RS986" if historical else "") + (f"-{skip}" if skip else "") + ".json"
        path = download(name=name, url=FINANCES + term + f"&skip={skip}&top=1000&type=json")
        content: WorldBankResponse = json.loads(path.read_bytes())
        rows.extend(content["data"])
    assert len(rows) == content["count"]
    return rows


# IDA's executive summary reports 33,296,191 votes, two more than
# the member rows in the open Finances One API. Keep published counts
# unaltered. Use the same rule as for the other three banks.
BANKS = {
    "IBRD": (51, 189, 2918202),
    "IFC": (50, 186, 25723866),
    "IDA": (49, 175, 33296189),
    "MIGA": (45, 182, 221453),
}


def bank(*, code: int, year: int, rows: list[WorldBankRow]) -> Allocation:
    votes: dict[str, int] = {}
    date = "30-Sep-2026" if code == 49 else f"30-Jun-{year}"
    for row in rows:
        key = CODES[normalize(name=row["member"])]
        assert key not in votes and row.get("as_of_date", date) == date
        votes[key] = row["number_of_votes"]
        assert votes[key] > 0
    total = sum(votes.values())
    for row in rows:
        # Finances One rounds most percentages to two decimals. A few rows
        # are within one tolerance of the last digit of the submitted count.
        computed = 100 * row["number_of_votes"] / total
        assert abs(computed - row["percentage_of_total_voting_power"]) < 0.0051
    return {"date": datetime.strptime(date, "%d-%b-%Y").date().isoformat(),
            "source": f"https://financesone.worldbank.org/d/DS{code:05}", "total": total, "votes": votes}


def build() -> None:
    dates = imf_dates()
    annual: dict[str, dict[int, Allocation]] = {"IMF": {year: imf(year=year, dates=dates) for year in REPORTS}}
    aiib_book, aiib_dates = aiib()
    annual["AIIB"] = {2026: aiib_book}
    for key, (code, size, total) in BANKS.items():
        record = bank(code=code, year=2026, rows=finance(code=code))
        assert record["total"] == total and len(record["votes"]) == size
        annual[key] = {2026: record}
    archive = finance(code=1653)
    assert len(archive) == 2951 and {r["fiscal_year"] for r in archive} == set(range(2010, 2026))
    for year in range(2010, 2026):
        rows = [r for r in archive if r["fiscal_year"] == year]
        annual["IFC"][year] = bank(code=1653, year=year, rows=rows)
    for key, by_year in annual.items():
        print(key, len(by_year), "dates", sum(len(r["votes"]) for r in by_year.values()), "member records",
              len(by_year[2026]["votes"]), "in 2026")
    credits = {
        "IMF": "IMF, Annual Reports, Appendix IV. Individual shares calculated from general vote totals.",
        "IMF dates": IMF_DATES,
        "IMF terms": "https://www.imf.org/en/About/copyright-and-terms",
        "AIIB": "Asian Infrastructure Investment Bank, Members of the Bank. Voting rights and member dates.",
        "AIIB terms": "https://www.aiib.org/en/general/disclaimer/index.html",
        "World Bank Group": "Finances One. Member vote counts. Shares computed from their sum. CC BY 4.0.",
        "World Bank licence": "https://creativecommons.org/licenses/by/4.0/",
    }
    save(name="governance", data={"credit": credits, "annual": annual, "joined": {"IMF": dates, "AIIB": aiib_dates}})


if __name__ == "__main__":
    build()
