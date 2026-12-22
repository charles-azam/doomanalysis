# /// script
# requires-python = ">=3.13"
# dependencies = ["shapely==2.1.2", "pypdf>=6.0,<7"]
# ///
"""uv run scripts/relations/lebanon.py [--refresh]

Audit the EU election observation reports against SAGE precinct returns.
Use only aggregates for the 15 legal electoral districts. Group the public
COD-AB cadastral geography separately. No polling-room points are shipped.
"""
import csv
import hashlib
import io
import json
import math
import re
from collections import Counter, defaultdict
from pathlib import Path
from typing import NamedTuple, TypedDict
from zipfile import ZipFile

import shapely
from pypdf import PdfReader
from shapely.geometry import MultiPolygon, Polygon, shape

from common import download, save

MAP = "https://data.humdata.org/dataset/569beba7-bad7-4951-a19d-468a035461cd/resource/06683b5c-4f43-4d16-977b-d2ee0c13a04a/download/lbn_admin_boundaries.geojson.zip"
REPORTS = {
    2018: "https://www.eeas.europa.eu/sites/default/files/final_report_eu_eom_lebanon_2018_english_17_july_2018.pdf",
    2022: "https://www.eeas.europa.eu/sites/default/files/documents/EU%20EOM%20Lebanon%202022%20Final%20report%20English.pdf",
}
CHECKS = {
    "lebanon-eu.pdf": "beb807838744d60b4c23521f4c7dfed904a51e7d6241684dd051bc024f0ce065",
    "eu2018.pdf": "efe7e12051db127360cac0fc930a50b9de16376517f4878fa3afc015a52a00cf",
    "sage-leb2022.zip": "24279f39f39a1af0149cffc682bf15325753d4ef51babfc5aefcffee24447538",
    "sage-leb2018.zip": "3123ba912d46c9eabdc09d7879bfabe8f369f9d7826bd64eca918bebb5588717",
    "lebanon-boundaries.zip": "0d097ba7fef8625c67aafddd21891ab16e4f2f055245c78be9ef7f1c57e4590b",
}
SYRIA = "https://api.unhcr.org/population/v1/population/?yearFrom=1975&yearTo=2025&coa=LBN&coo=SYR&cf_type=ISO&limit=100"
DISPLACED = "https://api.unhcr.org/population/v1/population/?yearFrom=1975&yearTo=2025&coa=LBN&coo=LBN&cf_type=ISO&limit=100"


def checked(*, name: str, url: str) -> Path:
    path = download(name=name, url=url)
    assert hashlib.sha256(path.read_bytes()).hexdigest() == CHECKS[name]
    return path


class District(NamedTuple):
    label: str
    components: str
    quota: str
    codes: tuple[int, ...]


# Annex 1, EU EOM 2022. Sunni, Shia, Druze, Maronite, Greek Catholic,
# Greek Orthodox, Evangelical, Armenian Catholic, Armenian Orthodox,
# Minorities, Alawite. One digit per column. This is a statutory allocation.
DISTRICTS: dict[str, District] = {
    "b1": District("Beirut 1", "Achrafieh, Rmeil, Saifi and Medawar", "00011101310", ()),
    "b2": District("Beirut 2", "Eight other Beirut quarters", "62100110000", ()),
    "m1": District("Mount Lebanon 1", "Jbeil and Keserwan", "01070000000", (34, 35)),
    "m2": District("Mount Lebanon 2", "Metn", "00041200100", (36,)),
    "m3": District("Mount Lebanon 3", "Baabda", "02130000000", (32,)),
    "m4": District("Mount Lebanon 4", "Chouf and Aley", "20451100000", (33, 31)),
    "s1": District("South Lebanon 1", "Saida city and Jezzine", "20021000000", (62,)),
    "s2": District("South Lebanon 2", "Tyre and Saida villages", "06001000000", (63, 61)),
    "s3": District("South Lebanon 3", "Bint Jbeil, Nabatieh, Marjayoun and Hasbaya", "18100100000", (41, 42, 43, 44)),
    "e1": District("Bekaa 1", "Zahle", "11012100100", (25,)),
    "e2": District("Bekaa 2", "West Bekaa and Rashaya", "21110100000", (24, 23)),
    "e3": District("Bekaa 3", "Baalbek and Hermel", "26011000000", (21, 22)),
    "n1": District("North Lebanon 1", "Akkar", "30010200001", (51,)),
    "n2": District("North Lebanon 2", "Tripoli, Minieh and Dinnieh", "80010100001", (56, 55)),
    "n3": District("North Lebanon 3", "Zgharta, Bcharre, Koura and Batroun", "00070300000", (57, 53, 54, 52)),
}


class Return(NamedTuple):
    page: int
    registered: int
    ballots: int
    invalid: int
    blank: int
    winners: dict[int, int]


# EU EOM 2018 Annex 6 and 2022 Annex 4. Each key is the unique ballot
# total for a winning list within that district. Cross-check all against
# the SAGE poll returns, then check every district seat and ballot sum.
RESULTS: dict[int, dict[str, Return]] = {
    2018: {
        "b1": Return(76, 134736, 44714, 1048, 313, {18373: 4, 16772: 3, 6842: 1}),
        "b2": Return(76, 353414, 147801, 3972, 1077, {62970: 6, 47087: 4, 15773: 1}),
        "e1": Return(76, 175613, 94082, 2414, 545, {36391: 3, 23546: 2, 18702: 2}),
        "e2": Return(77, 143812, 68227, 1745, 541, {32578: 3, 31817: 3}),
        "e3": Return(77, 315643, 190268, 3199, 701, {140747: 8, 35607: 2}),
        "n1": Return(77, 283790, 136947, 3535, 838, {76452: 5, 34430: 2}),
        "n2": Return(77, 350117, 151759, 5340, 2272, {51937: 5, 42019: 4, 29101: 2}),
        "n3": Return(78, 249416, 117811, 2015, 1130, {40788: 4, 37376: 3, 33342: 3}),
        "m1": Return(78, 176711, 117603, 1984, 465, {54544: 4, 26980: 2, 18553: 2}),
        "m2": Return(78, 180137, 92446, 2044, 558, {38897: 4, 19003: 2, 13779: 1, 13138: 1}),
        "m3": Return(78, 166135, 80052, 1585, 538, {40669: 4, 26500: 2}),
        "m4": Return(79, 329870, 173320, 2683, 1498, {98967: 9, 39027: 4}),
        "s1": Return(79, 122524, 67346, 1608, 820, {22083: 2, 20127: 2, 16470: 1}),
        "s2": Return(79, 304192, 150264, 2962, 1753, {134068: 7}),
        "s3": Return(79, 460565, 228563, 2775, 1980, {193224: 11}),
    },
    2022: {
        "b1": Return(71, 134825, 48311, 1615, 395, {11271: 2, 10950: 2, 13220: 2, 8261: 2}),
        "b2": Return(71, 370862, 154721, 5795, 1498, {19421: 1, 20439: 2, 18060: 1, 36962: 3, 14931: 1, 32823: 3}),
        "m1": Return(71, 182103, 121693, 3314, 657, {27939: 2, 14979: 1, 25713: 2, 34192: 3}),
        "m2": Return(72, 183441, 95853, 2704, 573, {21301: 2, 15997: 2, 22523: 2, 20533: 2}),
        "m3": Return(72, 171746, 87114, 2386, 619, {29801: 3, 33962: 3}),
        "m4": Return(72, 346451, 184202, 4226, 1358, {83389: 7, 41545: 3, 42077: 3}),
        "n1": Return(72, 309517, 153878, 5252, 1509, {41848: 4, 41761: 3}),
        "n2": Return(73, 377111, 151521, 6880, 2882, {29277: 2, 30006: 3, 16215: 1, 28041: 2, 14181: 1, 16825: 2}),
        "n3": Return(73, 257964, 126018, 3707, 977, {14121: 1, 39844: 3, 22613: 2, 26475: 2, 17077: 2}),
        "s1": Return(74, 129229, 63366, 2076, 623, {18783: 3, 13948: 2}),
        "s2": Return(74, 328064, 167557, 4474, 2135, {138242: 7}),
        "s3": Return(74, 497531, 238610, 6410, 3042, {197822: 9, 30384: 2}),
        "e1": Return(74, 183425, 95377, 2686, 831, {15477: 1, 25646: 3, 27872: 3}),
        "e2": Return(75, 153975, 68346, 2198, 616, {28920: 3, 11397: 1, 19054: 2}),
        # Annex prints 143,358. SAGE sums to 154,358. The latter reconciles
        # to the published district total after deducting blank ballots.
        "e3": Return(75, 341263, 195116, 3977, 1593, {154358: 9, 23308: 1}),
    },
}


class ListResult(TypedDict):
    name: str
    arabic: str
    sponsors: list[str]
    page: int
    votes: int
    abroad: int
    seats: int


class Ballot(TypedDict):
    page: int
    registered: int
    ballots: int
    invalid: int
    blank: int
    lists: list[ListResult]


def observers(*, year: int, pages: list[str], votes: dict[str, Counter[str]]) -> dict[tuple[str,int], tuple[int, list[str]]]:
    """Keep the observers' list labels separate from SAGE's ballot names.

    All list totals are unique within each district. The 2022 report has
    three malformed counts. See the reconciliation below. Do not assign a
    sponsor from the last two values for South 1.
    """
    results: dict[tuple[str,int], tuple[int,list[str]]] = {}
    source: list[tuple[int,str]] = []
    current: str = ""
    headings = {r.registered:key for key,r in RESULTS[year].items()}
    for page,text in enumerate(pages, start=76 if year == 2018 else 71):
        body = text.split("FINAL REPORT" if year == 2018 else "15 May 2022")[-1]
        body = re.sub(r"^\s*\d+\b", "", body)
        if year == 2018:
            body = body.split("LIST SEATS")[-1]
        else:
            body = re.sub(r"(?s)^.*?Seat\s+s\s+Beirut 1", "Beirut 1", body)
        for line in body.splitlines():
            clean = " ".join(line.split())
            if clean:
                source.append((page,clean))
    carry = ""
    for page,line in source:
        if line.upper().startswith("TOTAL"):
            break
        # A district heading can wrap in the PDF.
        header = next((key for count,key in headings.items() if f"{count:,} " in line),None)
        if header is not None:
            current, carry = header, ""
            continue
        if not current:
            continue
        row = (carry+" "+line).strip()
        pattern = r"^(.+?)\s+([\d,]+)\s+[\d.]+(?:\s+(\d+))?$" if year == 2018 else r"^(.+?)\s+([\d,]+)(?:\s+(\d+))?$"
        match = re.fullmatch(pattern,row)
        if not match:
            carry = row
            continue
        label,number,won = match.groups()
        # District names ("Mount Lebanon 1") also end in a digit.
        if re.fullmatch(r"(?:Mount|Mt-)\s*Lebanon\s+\d",row):
            carry = row
            continue
        n = int(number.replace(",",""))
        if year == 2022 and current == "e3" and n == 143358:
            n = 154358
        if year == 2022 and current == "s1" and number in ("128,1","846,9"):
            n = {"128,1":1128,"846,9":9846}[number]
            label = ""
        key = (current,n)
        assert key not in results and n in votes[current].values(), (year,page,key,line,row)
        assert int(won or 0) == RESULTS[year][current].winners.get(n,0), (year,page,key,line)
        # The 2018 report appends the local ballot name. Match only
        # organizations printed in its prefix. Never create seat-by-party
        # allocations from a joint list.
        labels = re.split(r"\s*/\s*",label.replace("F PM","FPM")) if year == 2022 else re.findall(
            r"\b(?:FPM|FM|PSP|LF|Amal|Hezbollah|Marada|Kataeb|SSNP|NLP|Tashnag|Hunchak|Ahbash|LDP|IND|Azm|Kulluna Watani|Communist Party|Civil Society|Democratic Left|Ramgavar|Nasserites|Green|Baath|Tawhid|LOP|Al Jamaa Al Islamiya|Jamaa Islamiya|Al Jamaa Islamiya|Makhzoumi|Michel Murr|A(?:ch|sh)raf Rifi|Popular Bloc)\b",
            label)
        results[key] = (page,[s if s != "IND" else "Independent" for s in labels if s])
        carry = ""
    assert len(results) == sum(len(v) for v in votes.values()), (len(results),results)
    assert sum(not row[1] for row in results.values()) == (2 if year == 2022 else 0)
    return results


def reconcile(*, year: int) -> dict[str, Ballot]:
    elections = RESULTS[year]
    pdf = checked(name="eu2018.pdf" if year == 2018 else "lebanon-eu.pdf", url=REPORTS[year])
    pages = PdfReader(pdf).pages
    subset = pages[75:79] if year == 2018 else pages[70:75]
    report_pages = [page.extract_text() for page in subset]
    text = " ".join(report_pages)
    single = " ".join(text.split())
    sage = checked(name=f"sage-leb{year}.zip", url=(
        f"https://storage.googleapis.com/sage-archive/csv/Lebanon/SAGE_Lebanon_{year}_csv.zip"))
    votes: defaultdict[str, Counter[str]] = defaultdict(Counter)
    overseas: Counter[tuple[str, str]] = Counter()
    arabic: dict[tuple[str, str], str] = {}
    codes = {d.label.replace("Bekaa", "Beqaa"): k for k, d in DISTRICTS.items()}
    row_count = 0
    with ZipFile(file=sage) as archive, archive.open(name=f"SAGE_Lebanon_{year}.csv") as file:
        for row in csv.DictReader(io.TextIOWrapper(file, encoding="utf-8-sig", newline="")):
            assert row["iso3"] == "LBN" and int(row["year"]) == year and row["special_type"] in ("", "Abroad")
            code, name, n = codes[row["NAME1"]], row["party"], int(row["votes"])
            assert n >= 0 and name
            assert arabic.setdefault((code, name), row["party_b"]) == row["party_b"]
            votes[code][name] += n
            if row["special_type"] == "Abroad":
                overseas[code, name] += n
            row_count += 1
    assert row_count == (51226 if year == 2018 else 81284)
    assert votes.keys() == elections.keys() == DISTRICTS.keys()
    public = observers(year=year,pages=report_pages,votes=votes)
    records: dict[str, Ballot] = {}
    for key, row in elections.items():
        clean = row.ballots - row.invalid - row.blank
        official = clean + (row.blank if year == 2022 else 0)
        seats = sum(map(int, DISTRICTS[key].quota))
        counts = rf"{row.registered:,} {row.ballots:,} [\d.]+ {row.invalid:,} {row.blank:,} {official:,} {seats}(?: |$)"
        assert re.search(counts, single), (key, year, counts)
        assert votes[key].total() == clean, (key, year, votes[key].total(), clean)
        assert sum(row.winners.values()) == seats
        for n, seat_count in row.winners.items():
            printed = 143358 if year == 2022 and key == "e3" and n == 154358 else n
            pattern = f"{printed:,} " + (r"[\d.]+ " if year == 2018 else "") + str(seat_count) + r"(?: |$)"
            assert re.search(pattern, single), (key, year, printed, seat_count)
            assert list(votes[key].values()).count(n) == 1, (key, year, n)
        lists = [
            ListResult(name=name, arabic=arabic[key, name], votes=n,page=public[key,n][0], sponsors=public[key,n][1],
                       abroad=overseas[key, name], seats=row.winners.get(n, 0))
            for name, n in votes[key].most_common()
        ]
        records[key] = Ballot(page=row.page, registered=row.registered, ballots=row.ballots,
                              invalid=row.invalid, blank=row.blank, lists=lists)
    print(f"{year} · {row_count:,} SAGE rows · {sum(len(s) for s in votes.values())} lists · "
          f"{sum(x.total() for x in votes.values()):,} votes incl. {overseas.total():,} abroad")
    return records

def assignment(*, district: int, zone: int) -> str:
    if district == 11:
        # Beirut Central District is an extra cadastral polygon. There is
        # no corresponding quarter in Annex 1. Do not assign it by location.
        if zone == 10999:
            return "gap"
        if zone in (10510, 10550, 10610, 10650):
            return "b1"
        assert zone in (10110, 10150, 10210, 10250, 10310, 10350, 10410, 10450)
        return "b2"
    if district == 61:
        # City of Saida is the historic core, Dekerman and Wastani (CDR /
        # World Bank project baseline, p. 26). Villages are in South 2.
        if zone == 61001:  # Litige
            return "gap"
        if zone in (61111, 61115, 61119):
            return "s1"
    return next(key for key, d in DISTRICTS.items() if district in d.codes)


def cartography() -> dict[str, object]:
    polygons: defaultdict[str, list[Polygon | MultiPolygon]] = defaultdict(list)
    file = checked(name="lebanon-boundaries.zip", url=MAP)
    with ZipFile(file=file) as archive:
        rows = json.loads(archive.read("lbn_admin3.geojson"))["features"]
    assert len(rows) == 1609
    for row in rows:
        meta = row["properties"]
        code = assignment(district=int(meta["adm2_srcid"][2:]), zone=int(meta["adm3_srcid"]))
        area = shape(row["geometry"])
        assert area.is_valid and isinstance(area, (Polygon, MultiPolygon))
        polygons[code].append(area)
    assert polygons.keys() == set(DISTRICTS) | {"gap"}
    assert len(polygons["gap"]) == 2 and len(polygons["s2"]) == 148
    full = [shapely.coverage_union_all(group) for group in polygons.values()]
    assert shapely.coverage_is_valid(full)
    simple = shapely.coverage_simplify(full, tolerance=0.00045)
    assert shapely.coverage_is_valid(simple)
    paired: dict[str, MultiPolygon | Polygon] = dict(zip(polygons, simple, strict=True))
    for key, original, reduced in zip(polygons, full, simple, strict=True):
        assert reduced.is_valid and not reduced.is_empty
        difference = abs(original.area - reduced.area) / original.area
        assert difference < .03, (key, difference)
    west, south, east, north = shapely.total_bounds(full)
    height = 510
    scale = height / (north - south)
    kx = scale * math.cos(math.radians((north + south) / 2))

    def xcoord(value: float) -> float:
        return round(float(8 + kx * (value - west)), 2)

    def ycoord(value: float) -> float:
        return round(float(8 + scale * (north - value)), 2)

    def path(*, area: MultiPolygon | Polygon) -> str:
        items = area.geoms if isinstance(area, MultiPolygon) else [area]
        pieces: list[str] = []
        for poly in items:
            for ring in [poly.exterior, *poly.interiors]:
                points = " ".join(f"{xcoord(x):g},{ycoord(y):g}" for x, y in ring.coords[:-1])
                pieces.append("M" + points + "Z")
        return "".join(pieces)

    def viewport(*, group: list[str]) -> str:
        left, bottom, right, top = shapely.total_bounds([paired[code] for code in group])
        return f"{xcoord(left)-1:.2f} {ycoord(top)-1:.2f} {xcoord(right)-xcoord(left)+2:.2f} {ycoord(bottom)-ycoord(top)+2:.2f}"

    def label(*, area: MultiPolygon | Polygon) -> list[float]:
        # A centroid can land in a neighbouring district (or in the sea).
        circle = shapely.maximum_inscribed_circle(geometry=area, tolerance=0.00015)
        x, y = circle.coords[0]
        assert area.contains(shapely.Point(x, y))
        return [xcoord(x), ycoord(y), round(float(circle.length * kx), 2)]

    return {
        "view": f"0 0 {math.ceil(xcoord(east))+8} {height+16}",
        "beirut": viewport(group=["b1", "b2"]),
        "paths": {code: path(area=area) for code, area in paired.items()},
        "labels": {code: label(area=area) for code, area in paired.items() if code != "gap"},
    }


def displaced(*, name: str, url: str, origin: str, field: str, first: int) -> tuple[dict[int, int], list[int]]:
    table = json.loads(download(name=name, url=url).read_text(encoding="utf-8"))
    assert table["maxPages"] == 1
    annual: dict[int, int] = {}
    zeros: list[int] = []
    for row in table["items"]:
        assert row["coo_iso"] == origin and row["coa_iso"] == "LBN"
        if first <= row["year"] <= 2025:
            year, value = int(row["year"]), int(row[field])
            assert year not in annual and year not in zeros and value >= 0
            if value > 0:
                annual[year] = value
            else:
                # The API combines many populations. These zero fields
                # occur on rows with a separate nonzero population.
                assert int(row["ooc"]) > 0
                zeros.append(year)
    return annual, sorted(zeros)


def main() -> None:
    quota = [list(map(int, d.quota)) for d in DISTRICTS.values()]
    assert list(map(sum, zip(*quota, strict=True))) == [27, 27, 8, 34, 8, 14, 1, 1, 5, 1, 2]
    earlier = reconcile(year=2018)
    latest = reconcile(year=2022)
    districts = [
        {"id": key, "label": d.label, "components": d.components, "quota": list(map(int, d.quota)),
         "returns": {2018: earlier[key], 2022: latest[key]}}
        for key, d in DISTRICTS.items()
    ]
    displaced_syrians, refugee_zeros = displaced(name="unhcr-lbn", url=SYRIA, origin="SYR", field="refugees", first=1975)
    internally, zeros = displaced(name="unhcr-idp", url=DISPLACED, origin="LBN", field="idps", first=1975)
    assert len(displaced_syrians) == 29 and len(internally) == 4
    assert not refugee_zeros and zeros == [2005, 2019, 2020, 2021, 2022, 2023]
    data = {
        "districts": districts,
        "map": cartography(),
        "refugees": displaced_syrians,
        "internal": internally,
        "internalZeroFields": zeros,
        "displacementSource": {
            "source": "UNHCR Refugee Population Statistics Database",
            "terms": "https://www.unhcr.org/what-we-do/data-and-publications/data-and-statistics/terms-use-datasets",
            "license": "https://creativecommons.org/licenses/by/4.0/",
            "refugees": SYRIA,
            "internal": DISPLACED,
            "adaptation": "Selected year-end records for Lebanon, 1975–2025. Positive counts and zero fields separate.",
        },
    }
    save(name="lebanon", data=data)


if __name__ == "__main__":
    main()
