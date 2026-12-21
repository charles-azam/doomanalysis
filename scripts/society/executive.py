# /// script
# requires-python = ">=3.13"
# dependencies = ["pypdf==7.4.2"]
# ///
"""uv run scripts/society/executive.py

Separate noncommercial adaptation of EPR Core 2021, CC BY-NC-SA 4.0.
Retain political assessment periods and source state identities. Omit sizes entirely.
"""

import csv
import re
import unicodedata
from typing import TypedDict

from pypdf import PdfReader

from source import atlas, source, write

HOST = "https://icr.ethz.ch/data/epr/core/"
TEK = "https://icr.ethz.ch/data/epr/tek/"
CREDIT = {
    "title": "EPR Core and Transborder Ethnic Kin (TEK) 2021",
    "authors": "Manuel Vogt, Nils-Christian Bormann, Seraina Rüegger, Lars-Erik Cederman, Philipp Hunziker, Luc Girardin",
    "publication": "Integrating Data on Ethnicity, Geography, and Conflict: The Ethnic Power Relations Data Set "
                   "Family. Journal of Conflict Resolution 59(7), 1327–42 (2015).",
    "article": "https://icr.ethz.ch/publications/integrating-data-on-ethnicity-geography-and-conflict/",
    "source": HOST,
    "csv": HOST + "EPR-2021.csv",
    "codebook": HOST + "EPR_2021_Codebook_EPR.pdf",
    "tek": TEK,
    "matches": TEK + "TEK-2021.csv",
    "atlas": TEK + "TEK_Atlas_2021.pdf",
    "tekMethod": TEK + "EPR_2021_Codebook_TEK.pdf",
    "license": "https://creativecommons.org/licenses/by-nc-sa/4.0/",
    "changes": "Doom Analysis, 2026. Reorganized by source state and group, linked current states to the atlas, "
               "omitted demographic sizes, joined TEK codes to source group IDs and indexed TEK atlas headings. "
               "Years are inclusive. Blank regional fields are null. TEK entries are undated name matches.",
    "notice": "This dataset and the adapted display are licensed under CC BY-NC-SA 4.0. "
              "Noncommercial use only. No endorsement by the authors is implied.",
}

# Gleditsch-Ward codes. A historic state never acquires the ISO code of a successor.
GEO = """
2:USA 20:CAN 31:BHS 40:CUB 41:HTI 42:DOM 51:JAM 52:TTO 53:BRB 70:MEX 80:BLZ 90:GTM 91:HND 92:SLV 93:NIC 94:CRI 95:PAN
100:COL 101:VEN 110:GUY 115:SUR 130:ECU 135:PER 140:BRA 145:BOL 150:PRY 155:CHL 160:ARG 165:URY
200:GBR 205:IRL 210:NLD 211:BEL 212:LUX 220:FRA 225:CHE 230:ESP 235:PRT 260:DEU 290:POL 305:AUT 310:HUN 316:CZE
317:SVK 325:ITA 338:MLT 339:ALB 340:SRB 341:MNE 343:MKD 344:HRV 346:BIH 347:XKX 349:SVN 350:GRC 352:CYP 355:BGR
359:MDA 360:ROU 365:RUS 366:EST 367:LVA 368:LTU 369:UKR 370:BLR 371:ARM 372:GEO 373:AZE 375:FIN 380:SWE 385:NOR
390:DNK 395:ISL 402:CPV 404:GNB 411:GNQ 420:GMB 432:MLI 433:SEN 434:BEN 435:MRT 436:NER 437:CIV 438:GIN 439:BFA
450:LBR 451:SLE 452:GHA 461:TGO 471:CMR 475:NGA 481:GAB 482:CAF 483:TCD 484:COG 490:COD 500:UGA 501:KEN 510:TZA
516:BDI 517:RWA 520:SOM 522:DJI 530:ETH 531:ERI 540:AGO 541:MOZ 551:ZMB 552:ZWE 553:MWI 560:ZAF 565:NAM 570:LSO
571:BWA 572:SWZ 580:MDG 581:COM 590:MUS 600:MAR 615:DZA 616:TUN 620:LBY 625:SDN 626:SSD 630:IRN 640:TUR 645:IRQ
651:EGY 652:SYR 660:LBN 663:JOR 666:ISR 670:SAU 678:YEM 690:KWT 692:BHR 694:QAT 696:ARE 698:OMN 700:AFG 701:TKM
702:TJK 703:KGZ 704:UZB 705:KAZ 710:CHN 712:MNG 713:TWN 731:PRK 732:KOR 740:JPN 750:IND 760:BTN 770:PAK 771:BGD
775:MMR 780:LKA 781:MDV 790:NPL 800:THA 811:KHM 812:LAO 816:VNM 820:MYS 830:SGP 835:BRN 840:PHL 850:IDN 860:TLS
900:AUS 910:PNG 920:NZL 940:SLB 950:FJI
"""
LINKS = {int(pair.split(":")[0]): pair.split(":")[1] for pair in GEO.split()}
HISTORIC = {265, 315, 345, 511, 680, 711, 817}


class Period(TypedDict):
    start: int
    end: int
    status: str
    regional: bool | None
    umbrella: str | None


class Group(TypedDict):
    name: str
    periods: list[Period]
    matches: list[str]


class State(TypedDict):
    name: str
    place: str | None
    groups: dict[str, Group]


def connections(*, states: dict[int, State]) -> dict[str, tuple[int, str]]:
    source(
        name="tekbook", url=CREDIT["tekMethod"],
        sha="48a80223283d9e97dd1c9e76e50d2bef684362bc572044f4eaafd818d6af47f0",
    )
    path = source(
        name="tek", url=CREDIT["matches"],
        sha="0a3a74640de1d89c8545e28ca18d3b580dead699874ba79909bc93583d8b6888",
    )
    match_ids: set[str] = set()
    with path.open(encoding="utf-8-sig", newline="") as file:
        for row in csv.DictReader(file):
            entry = states[int(row["gwid"])]["groups"][row["gwgroupid"]]
            assert entry["name"] == row["groupname"] and row["tekid"] not in entry["matches"]
            entry["matches"].append(row["tekid"])
            match_ids.add(row["tekid"])
    pdf = source(
        name="tekatlas", url=CREDIT["atlas"],
        sha="a1af4438b753b3974b6be69dfe046535eaeaa3a156fae464b7de7d138ee5dd9b",
    )
    labels: dict[str, tuple[int, str]] = {}
    for page, obj in enumerate(PdfReader(pdf).pages, 1):
        if page <= 10:
            continue
        text = unicodedata.normalize("NFKC", obj.extract_text())
        heading = re.search(r"TEK code:\s*(\d+)", text)
        if not heading:
            continue
        code = heading.group(1)
        assert code in match_ids and code not in labels
        labels[code] = (page, text[:heading.start()].strip().replace("Guaran ́ı", "Guaraní"))
    # 23 of the source codes have no dedicated heading. Keep numeric references.
    assert len(labels) == 144 and len(match_ids) == 167
    return labels


def main() -> None:
    source(
        name="ethbook", url=CREDIT["codebook"],
        sha="c0ffec442a7d0a2498194a5bf44362777772144dd92e488f27e18a998e9f44b8",
    )
    path = source(
        name="ethcsv", url=CREDIT["csv"],
        sha="98e2d56431f55355d5d69deaa28c9063a49e859722bbb6d777a541ee831bcfe0",
    )
    assert len(set(LINKS.values())) == len(LINKS) == 174
    assert set(LINKS.values()) <= {country["id"] for country in atlas()}
    states: dict[int, State] = {}
    with path.open(encoding="utf-8-sig", newline="") as file:
        for row in csv.DictReader(file):
            gw = int(row["gwid"])
            state = states.setdefault(gw, State(name=row["statename"], place=LINKS.get(gw), groups={}))
            assert state["name"] == row["statename"]
            group = state["groups"].setdefault(row["gwgroupid"], Group(name=row["group"], periods=[], matches=[]))
            assert group["name"] == row["group"]
            start, end = int(row["from"]), int(row["to"])
            assert 1946 <= start <= end <= 2021
            group["periods"].append(Period(
                start=start, end=end, status=row["status"], umbrella=row["umbrella"] or None,
                regional={"true": True, "false": False, "": None}[row["reg_aut"]],
            ))
    assert set(states) == set(LINKS) | HISTORIC
    for gw, state in states.items():
        windows: set[tuple[int, int]] = set()
        for group in state["groups"].values():
            earlier = 0
            for record in group["periods"]:
                assert record["start"] > earlier
                earlier = record["end"]
                windows.add((record["start"], record["end"]))
        ordered = sorted(windows)
        assert all(end + 1 == start for (_, end), (start, _) in zip(ordered, ordered[1:]))
        assert (ordered[-1][1] == 2021) == (gw in LINKS)
    print(f"{len(states)} EPR polities, {sum(len(s['groups']) for s in states.values())} group IDs")
    write(name="executive", payload={"credit": CREDIT, "states": states, "labels": connections(states=states)})


if __name__ == "__main__":
    main()
