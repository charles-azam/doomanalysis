"""Dated trade milestones from the public WTO member and accession profiles.

uv run --python 3.13 --with pypdf==7.4.2 scripts/relations/multilateral.py

Use factual dates and links to the original legal instruments. No source
pages, notices, text, schedules or publications are redistributed.
https://www.wto.org/english/info_e/copyrights_permissions_e.htm
"""
import html
import re
import time
from datetime import datetime
from hashlib import sha256
from pathlib import Path
from typing import NotRequired, TypedDict

from pypdf import PdfReader

from common import CACHE, COUNTRIES, download, save
from governance import normalize

ROOT = "https://www.wto.org"
DIRECTORY = ROOT + "/library/news/news_vars_e.js"
GATT = ROOT + "/english/thewto_e/gattmem_e.htm"
REGISTER = ROOT + "/english/res_e/booksp_e/Status_of_Legal_Instruments_-_2026_version_-_9789287091208.pdf"
DIGEST = "3548e8b6ab5fb0d6b4b13ce1104efe52965fd7659c715918d634ea83e4d31332"
UNTC = "https://treaties.un.org/pages/showDetails.aspx?objid=08000002800ade6c"
TUNISIA = ROOT + "/gatt_docs/English/HTM/1689.RFT.HTM"
DATE = r"\b\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*\s+\d{4}\b"
CODES = {"CHT": "TWN", "ROM": "ROU"}


class Milestones(TypedDict):
    page: str
    talks: NotRequired[str]
    joined: NotRequired[str]
    gatt: NotRequired[str]
    customs: NotRequired[tuple[str, int, int]]
    fisheries: NotRequired[tuple[str, int, int]]


def plain(*, text: str) -> str:
    return " ".join(html.unescape(re.sub(r"<[^>]*>", "", text)).split())


def convert(*, value: str) -> str:
    day, month, year = value.split()
    return datetime.strptime(f"{day} {month[:3]} {year}", "%d %b %Y").date().isoformat()


def profile(*, code: str, url: str) -> list[str]:
    path = CACHE / ("wto-profile-" + code)
    if not path.exists():
        time.sleep(1.25)
    source = download(name=path.name, url=ROOT + url).read_text(encoding="latin-1")
    text = plain(text=re.sub(r"<(script|style)[^>]*>.*?</\1>", "", source, flags=re.I | re.S))
    text = text.replace("30 March1987", "30 March 1987")
    if "/acc_e/" in url:
        match = re.search(r"working party.{0,70}?(" + DATE + ")", text, re.I)
        assert match, code
        return [convert(value=match[1])]
    return [convert(value=d) for d in re.findall(DATE, text, re.I)]


def directory() -> dict[str, dict[str, str]]:
    # Official public directory supplies the per-country profile links.
    # Parse the fixed records as text. Never execute remote scripts.
    body = download(name="wto-common-members.js", url=DIRECTORY).read_text(encoding="latin-1")
    raw = re.findall(r"country\[country.length\]\s*=\s*\{(.*?)\};", body, re.S)
    records = [dict(re.findall(r'(\w+)\s*:\s*"([^"]*)"', part)) for part in raw]
    return {r["code"]: r for r in records if r["status"] in {"MBR", "ACC"}}


def read_profiles(*, listing: dict[str, dict[str, str]]) -> dict[str, Milestones]:
    ledger: dict[str, Milestones] = {}
    gatt = plain(text=download(name="wto-gatt.html", url=GATT).read_text(encoding="latin-1"))
    for code, info in listing.items():
        key = CODES.get(code, code)
        page = info["page"]
        assert re.fullmatch(r"/english/thewto_e/(?:countries_e|acc_e)/[a-zA-Z0-9_]+\.htm", page)
        assert key in COUNTRIES or key == "EEC"
        assert key not in ledger
        record: Milestones = {"page": page}
        dates = profile(code=code, url=page)
        if info["status"] == "ACC":
            record["talks"] = dates[0]
        else:
            # EU profile begins with a name change. Its member date follows.
            joined = dates[1 if key == "EEC" else 0]
            assert joined == info["joindate"][:10].replace(".", "-")
            record["joined"] = joined
            if info["gatt_date"]:
                record["gatt"] = dates[1]
                # For Tunisia the GATT notice GLI/292 confirms 19 August,
                # matching the member profile. The history table prints 29.
                if key == "TUN":
                    assert record["gatt"] == "1990-08-19"
                else:
                    assert record["gatt"] == convert(value=info["gatt_date"])
                assert record["gatt"] < joined
        ledger[key] = record
    # The chronology explicitly identifies the jurisdiction under its old name.
    # No single successor is assigned for the former Yugoslavia.
    assert "Zaire 11 September 1971 (now known as Democratic Republic of the Congo)" in gatt
    ledger["COD"]["gatt"] = "1971-09-11"
    assert len(ledger) == 188 and sum("joined" in r for r in ledger.values()) == 166
    assert sum("gatt" in r for r in ledger.values()) == 127
    return ledger


def check_un(*, path: Path, listing: dict[str, dict[str, str]], ledger: dict[str, Milestones]) -> None:
    # Independent check against legal effect dates of instruments on the UN register.
    # The registration table includes historical spellings and non-party actions.
    names = {plain(text=r["name"]): CODES.get(k, k) for k, r in listing.items()}
    names.update({
        "Bahrain": "BHR", "Bolivia": "BOL", "European Community": "EEC", "Hong Kong": "HKG",
        "Kuwait": "KWT", "Kyrgyzstan": "KGZ", "Lao People's Democratic Republic": "LAO", "Macau": "MAC",
        "Republic of Korea": "KOR", "Republic of Moldova": "MDA", "Slovakia": "SVK",
        "St. Kitts and Nevis": "KNA", "St. Lucia": "LCA", "St. Vincent and the Grenadines": "VCT",
        "Swaziland": "SWZ", "Turkey": "TUR", "United Kingdom of Great Britain and Northern Ireland": "GBR",
        "United Republic of Tanzania": "TZA", "United States of America": "USA", "Venezuela": "VEN",
    })
    parsed: set[str] = set()
    matches: set[str] = set()
    pattern = (r'<a href="/Pages/showActionDetails.aspx\?objid=\w+.*?>([^<]*)</a></td><td[^>]*>'
               r'([^<]*)</td><td[^>]*>[^<]*</td><td[^>]*>([^<]*)</td>')
    for party, action, when in re.findall(pattern, path.read_text(encoding="utf-8")):
        name = html.unescape(party)
        if action in {"Communication", "Territorial application"} or name == "None" or "/" not in when:
            continue
        key = names[name]
        parsed.add(key)
        if datetime.strptime(when, "%d/%m/%Y").date().isoformat() == ledger[key]["joined"]:
            matches.add(key)
    # Where the register contains several instruments for one place, require
    # the WTO date to match at least one independently listed date of effect.
    mismatches = parsed - matches
    print(len(parsed), "UN checks. Date differs for", sorted(mismatches))
    assert len(parsed) == 147 and mismatches == {"BOL", "BGR"}


def check_instruments(*, ledger: dict[str, Milestones], listing: dict[str, dict[str, str]]) -> None:
    # Each country date is the legal date of effect, cross-checked from the
    # instrument number and separate acceptance register. Keep the date, page
    # and notice reference only. The EU instrument has a record of its own.
    path = download(name="access-wto.pdf", url=REGISTER)
    assert sha256(path.read_bytes()).hexdigest() == DIGEST
    file = PdfReader(stream=path)
    aliases = {normalize(name=plain(text=r["name"])): key for key, r in listing.items()}
    aliases.update({
        "THEGAMBIA": "GMB", "MOLDOVATHEREPUBLICOF": "MDA", "PERUDECLARAQUEDADOQUENOESPERU": "PER",
        "ANDTHEISLEOFMAN": "GBR", "UNITEDSTATESOFAMERICA": "USA", "CONTINUEDACCEPTANCE": "GBR",
    })
    for page in [*range(118, 124), *range(125, 129)]:
        lines = [line.strip() for line in file.pages[page - 1].extract_text(extraction_mode="layout").splitlines()
                 if line.strip()]
        for index, line in enumerate(lines):
            match = re.search(r"^(.+?)\.{2,}.*?WT/Let/(\d+)", line, re.I)
            if not match:
                continue
            notice = int(match[2])
            raw = re.findall(DATE, line)
            if notice == 1043:
                raw += re.findall(DATE, lines[index + 1])
            if notice == 1624:
                raw.insert(0, lines[index + 1].strip())
            assert len(raw) == 2, (line, raw)
            field = "fish" if page > 124 else "tradfa"
            code = aliases[normalize(name=match[1])]
            entry = listing[code]
            key = CODES.get(code, code)
            recorded = ledger[key]
            accepted = convert(value=raw[0])
            force = convert(value=raw[1])
            independent = convert(value=entry[field + "_date"])
            threshold = "2025-09-15" if field == "fish" else "2017-02-22"
            # Acceptance dates disagree in three sources. The relevant dates
            # all precede the same legal threshold. Verify that only the
            # effective date is used and that it agrees by both routes.
            if accepted != independent:
                assert (code, field) in {("COD", "fish"), ("EEC", "fish"), ("MKD", "tradfa")}
            assert force == max(threshold, accepted) == max(threshold, independent)
            assert recorded["joined"] <= force
            if field == "fish":
                assert "fisheries" not in recorded
                recorded["fisheries"] = (force, page, notice)
            else:
                assert "customs" not in recorded
                recorded["customs"] = (force, page, notice)
    assert sum("customs" in row for row in ledger.values()) == 135
    assert sum("fisheries" in row for row in ledger.values()) == 97
    # Two new instruments after the annual register's 31 October cut-off.
    # After the threshold has been met, the date of deposit is the effective date.
    for key, date in (("VUT", "2026-11-23"), ("AGO", "2026-12-04")):
        assert convert(value=listing[key]["fish_date"]) == date and "fisheries" not in ledger[key]
        ledger[key]["fisheries"] = (date, 0, 0)
    assert {k for k, r in listing.items() if r.get("fish_date")} == {
        k for k in listing if "fisheries" in ledger[CODES.get(k, k)]
    }
    assert {k for k, r in listing.items() if r.get("tradfa_date")} == {
        k for k in listing if "customs" in ledger[CODES.get(k, k)]
    }


def build() -> None:
    listing = directory()
    ledger = read_profiles(listing=listing)
    check_un(path=download(name="access-wtoUN.html", url=UNTC), listing=listing, ledger=ledger)
    check_instruments(ledger=ledger, listing=listing)
    print("WTO register, including the EU", {k: sum(k in record for record in ledger.values())
                                               for k in ["joined", "gatt", "talks", "customs", "fisheries"]})
    save(name="multilateral", data={
        "credit": {"source": "World Trade Organization, country and accession profiles and legal instruments",
                   "terms": ROOT + "/english/info_e/copyrights_permissions_e.htm",
                   "register": REGISTER, "gatt": GATT, "tunisia": TUNISIA, "check": UNTC},
        "records": ledger,
    })


if __name__ == "__main__":
    build()
