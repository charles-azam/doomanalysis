# /// script
# requires-python = ">=3.13,<3.14"
# dependencies = ["pyreadr==0.5.9", "polars==2.2.0"]
# ///
"""Extract pinned UCDP and V-Dem country-years. See research/v1/conflict.md."""

import argparse
import csv
import hashlib
import io
import json
import math
from pathlib import Path
import urllib.request
from zipfile import ZipFile

import polars as pl
import pyreadr

ATLAS = Path(__file__).resolve().parents[2] / "src/data/atlas"
SOURCES = {
    "violence": (
        "https://ucdp.uu.se/downloads/organizedviolencecy/organizedviolencecy-261-csv.zip",
        "66910888f5653af42776d2debc1d72fe527559e7f7fc82e69b7c8771467f2d34",
    ),
    "groups": (
        "https://ucdp.uu.se/downloads/nsos/ucdp-nonstate-261-csv.zip",
        "ab0bd86cf55123272705a6ad7874618ab71fae87b5d9662f6a40acee198a3cd2",
    ),
    "politics": (
        "https://raw.githubusercontent.com/vdeminstitute/vdemdata/f4dd26922e658442524dfd954bf14f7ebe622d5d/data/vdem.RData",
        "39b412d39a061c18f20c98e4ad4d6355b05a0441df31be4ee9aec420dc3d95ea",
    ),
}

# Gleditsch & Ward state numbers. No split of predecessor states or ID 666.
CODES = """
2:USA 20:CAN 31:BHS 40:CUB 41:HTI 42:DOM 51:JAM 52:TTO 53:BRB 54:DMA 55:GRD
56:LCA 57:VCT 58:ATG 60:KNA 70:MEX 80:BLZ 90:GTM 91:HND 92:SLV 93:NIC 94:CRI 95:PAN
100:COL 101:VEN 110:GUY 115:SUR 130:ECU 135:PER 140:BRA 145:BOL 150:PRY 155:CHL
160:ARG 165:URY 200:GBR 205:IRL 210:NLD 211:BEL 212:LUX 220:FRA 221:MCO 223:LIE
225:CHE 230:ESP 232:AND 235:PRT 260:DEU 290:POL 305:AUT 310:HUN 316:CZE 317:SVK
325:ITA 331:SMR 338:MLT 339:ALB 341:MNE 343:MKD 344:HRV 345:SRB 346:BIH 347:XKX
349:SVN 350:GRC 352:CYP 355:BGR 359:MDA 360:ROU 365:RUS 366:EST 367:LVA 368:LTU
369:UKR 370:BLR 371:ARM 372:GEO 373:AZE 375:FIN 380:SWE 385:NOR 390:DNK 395:ISL
402:CPV 403:STP 404:GNB 411:GNQ 420:GMB 432:MLI 433:SEN 434:BEN 435:MRT 436:NER
437:CIV 438:GIN 439:BFA 450:LBR 451:SLE 452:GHA 461:TGO 471:CMR 475:NGA 481:GAB
482:CAF 483:TCD 484:COG 490:COD 500:UGA 501:KEN 510:TZA 516:BDI 517:RWA 520:SOM
522:DJI 530:ETH 531:ERI 540:AGO 541:MOZ 551:ZMB 552:ZWE 553:MWI 560:ZAF 565:NAM
570:LSO 571:BWA 572:SWZ 580:MDG 581:COM 590:MUS 591:SYC 600:MAR 615:DZA 616:TUN
620:LBY 625:SDN 626:SSD 630:IRN 640:TUR 645:IRQ 651:EGY 652:SYR 660:LBN 663:JOR
670:SAU 678:YEM 690:KWT 692:BHR 694:QAT 696:ARE 698:OMN 700:AFG 701:TKM 702:TJK
703:KGZ 704:UZB 705:KAZ 710:CHN 712:MNG 731:PRK 732:KOR 740:JPN 750:IND 760:BTN
770:PAK 771:BGD 775:MMR 780:LKA 781:MDV 790:NPL 800:THA 811:KHM 812:LAO 816:VNM
820:MYS 830:SGP 835:BRN 840:PHL 850:IDN 860:TLS 900:AUS 910:PNG 920:NZL 935:VUT
940:SLB 950:FJI 970:KIR 971:NRU 972:TON 973:TUV 983:MHL 986:PLW 987:FSM 990:WSM
"""
GW = dict(pair.split(":") for pair in CODES.split())
# Start after the transition, on full territorial years. Do not assign predecessor observations.
FIRST = {
    iso: year for year, codes in {
        1991: "DEU YEM NAM ZAF",
        1992: "RUS EST LVA LTU UKR BLR ARM GEO AZE MDA TKM TJK KGZ UZB KAZ HRV SVN MKD",
        1993: "CZE SVK BIH", 1994: "ETH ERI", 2003: "IDN TLS", 2007: "MNE",
        2009: "SRB XKX", 2012: "SDN SSD",
    }.items() for iso in codes.split()
}
DEATHS = {"intra": "sb_intrastate_deaths", "nonstate": "ns_total_deaths", "civilians": "os_total_deaths"}
POLITICS = {"power": "v2pepwrsoc", "freedom": "v2clrelig", "polarization": "v2cacamps"}
type Record = dict[str, int | float | list[float]]
type Panel = dict[str, dict[int, Record]]


def source(*, directory: Path, key: str) -> Path:
    url, digest = SOURCES[key]
    file = directory / url.split("/")[-1]
    if not file.exists():
        with urllib.request.urlopen(url=url, timeout=180) as stream:
            raw = stream.read()
    else:
        raw = file.read_bytes()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError(f"Check revised input {url}")
    if not file.exists():
        file.write_bytes(raw)
    return file


def rows(*, path: Path) -> list[dict[str, str]]:
    with ZipFile(file=path) as archive:
        (name,) = archive.namelist()
        with io.TextIOWrapper(buffer=archive.open(name=name), encoding="utf-8-sig") as file:
            return list(csv.DictReader(f=file))


def add_violence(*, panel: Panel, groups: Path, violence: Path) -> None:
    org: dict[str, int] = {}
    for item in rows(path=groups):
        code = int(item["org"])
        if org.setdefault(item["dyad_id"], code) != code:
            raise ValueError("Dyad classification varies by year")
    for item in rows(path=violence):
        if item["country_id"] in {"265", "315", "327", "666", "680", "713"}:
            continue
        iso = GW[item["country_id"]]
        year = int(item["year"])
        if year < FIRST.get(iso, 1989):
            continue
        if year in panel[iso]:
            raise ValueError(f"Duplicate UCDP row {iso} {year}")
        ids = [] if item["ns_dyad_ids"] == "NO_DYAD" else item["ns_dyad_ids"].split("; ")
        if len(set(ids)) != int(item["ns_dyad_count"]) or len(set(ids)) != len(ids):
            raise ValueError(f"Check dyad list {iso} {year}")
        row: Record = {
            "year": year,
            "communal": sum(org[ident] == 3 for ident in ids),
            "pairs": int(item["sb_intrastate_dyad_count"]),
        }
        for field, column in DEATHS.items():
            low, best, high = (int(item[column + suffix]) for suffix in ("_low", "_best", "_high"))
            row[field] = best
            if (iso, year, field, low, best, high) == ("ARM", 2022, "intra", 154, 154, 153):
                continue  # Inverted bounds in 26.1. Preserve the best estimate only.
            if not 0 <= low <= best <= high:
                raise ValueError(f"Check bounds {iso} {year} {column}")
            row[field + "Range"] = [low, high]
        panel[iso][year] = row


def add_politics(*, panel: Panel, path: Path) -> None:
    frame: pl.DataFrame = pyreadr.read_r(path=str(path), output_format="polars")["vdem"]
    selected = [k + s for k in POLITICS.values() for s in ("", "_codelow", "_codehigh", "_nr")]
    data = frame.filter(pl.col("year").is_between(1989, 2025)).select("country_text_id", "year", *selected)
    seen: set[tuple[str, int]] = set()
    for item in data.iter_rows(named=True):
        iso, year = str(item["country_text_id"]), int(item["year"])
        if iso in {"DDR", "PSG", "PSE", "SML", "SOM", "TWN", "YMD", "ZZB"} or year < FIRST.get(iso, 1989):
            continue
        if (iso, year) in seen:
            raise ValueError(f"Duplicate V-Dem row {iso} {year}")
        seen.add((iso, year))
        for field, column in POLITICS.items():
            count = item[column + "_nr"]
            if count is None or not count >= 5:
                continue
            values = [item[column + suffix] for suffix in ("_codelow", "", "_codehigh")]
            if not all(v is not None and math.isfinite(v) for v in values):
                continue
            low, best, high = values
            if not low <= best <= high:
                raise ValueError(f"Check bounds {iso} {year} {column}")
            row = panel[iso].setdefault(year, {"year": year})
            row[field] = best
            row[field + "Range"] = [low, high]
            row[field + "N"] = int(count)


def generate(*, directory: Path) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    countries: dict[str, object] = json.loads((ATLAS / "series.json").read_text())["countries"]
    panel: Panel = {iso: {} for iso in sorted(countries) if iso != "WLD"}
    add_violence(panel=panel, groups=source(directory=directory, key="groups"),
                 violence=source(directory=directory, key="violence"))
    add_politics(panel=panel, path=source(directory=directory, key="politics"))
    result = {
        "license": "https://creativecommons.org/licenses/by-sa/4.0/",
        "credit": "Doom Analysis extract of UCDP OrganizedViolenceCY and Non-State Conflict 26.1 (CC BY 4.0) and V-Dem v16 (CC BY-SA 4.0). See research/v1/conflict.md.",
        "sources": {key: link for key, (link, _) in SOURCES.items()},
        "first": FIRST,
        "histories": {iso: [years[y] for y in sorted(years)] for iso, years in panel.items()},
    }
    (ATLAS / "conflict.json").write_text(json.dumps(result, allow_nan=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, required=True)
    generate(directory=parser.parse_args().cache)
