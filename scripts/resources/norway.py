# /// script
# requires-python = ">=3.13"
# dependencies = ["pyproj==3.8.0"]
# ///
"""Norwegian field accounts by NPD ID. No name matching or inferred volumes.

Replay with uv run scripts/resources/norway.py. Public Norwegian Offshore
Directorate FactPages exports, NLOD. The digest covers the selected release,
excluding volatile last-sync metadata and incomplete production years.
"""

import csv
import hashlib
import json
from collections import defaultdict

from pyproj import Transformer
from sources import DEST, source, write

REPORT = "https://factpages.sodir.no/public?/Factpages/external/tableview/{name}&rs:Command=Render&rc:Toolbar=false&rc:Parameters=f&IpAddress=not_used&CultureCode=en&rs:Format=CSV&Top100=false"
NAMES = {
    "info": "field",
    "res": "field_reserves",
    "vol": "field_in_place_volumes",
    "production": "field_production_yearly",
    "wells": "wellbore_exploration_all",
    "investment": "field_investment_yearly",
    "expected": "field_investment_expected",
}


def rows(table: str) -> list[dict[str, str]]:
    src = source(name=f"sodir-{table}.csv", url=REPORT.format(name=NAMES[table]))
    with src.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def records() -> list:
    fields = {r["fldNpdidField"]: r for r in rows("info")}
    volume = {r["fldNpdidField"]: r for r in rows("vol") if r["fldDateOffResEstDisplay"] == "31.12.2025"}
    wells = {r["wlbNpdidWellbore"]: r for r in rows("wells")}
    reserves = defaultdict(dict)
    for r in rows("res"):
        year = int(r["fldVersion"])
        if 2004 <= year <= 2025:
            pages = reserves[r["fldNpdidField"]]
            assert year not in pages
            pages[year] = [
                float(r[key]) if r[key] else None
                for key in ("fldRecoverableOil", "fldRemainingOil", "fldRecoverableGas", "fldRemainingGas")
            ]
    production = defaultdict(dict)
    for r in rows("production"):
        year = int(r["prfYear"])
        if year <= 2025:
            pages = production[r["prfNpdidInformationCarrier"]]
            assert year not in pages
            # Retain small negative net corrections as published.
            pages[year] = [
                float(r[key]) if r[key] else None
                for key in ("prfPrdOilNetMillSm3", "prfPrdGasNetBillSm3", "prfPrdProducedWaterInFieldMillSm3")
            ]
    # Use 2024 as last actual year. 2025 and 2026 are all-zero placeholders
    # excluded by the Directorate on the historical investment field sheet.
    investment = defaultdict(int)
    for r in rows("investment"):
        if int(r["prfYear"]) <= 2024:
            investment[r["prfNpdidInformationCarrier"]] += int(r["prfInvestmentsMillNOK"])
    planned = {
        r["fldNpdidField"]: int(r["fldInvestmentExpected"])
        for r in rows("expected")
        if r["fldInvExpFixYear"] == "2025"
    }
    fields_25 = {k for k, history in reserves.items() if 2025 in history}
    assert len(fields_25) == 141 and not fields_25 - fields.keys()
    # Two rows (Sindre and Troldhaugen) have no 2025 reserve record.
    # The page never labels field summaries as national totals.
    assert {k for k, h in production.items() if 2025 in h} - fields_25 == {"17196400", "29401178"}
    wgs = Transformer.from_crs(crs_from="EPSG:4230", crs_to="EPSG:4326", always_xy=True)
    records = []
    for key in sorted(fields_25):
        f = fields[key]
        pin = None
        depth = None
        well = wells.get(f["wlbNpdidWellbore"])
        if well:
            assert well["wlbGeodeticDatum"] == "ED50"
            lon, lat = wgs.transform(xx=float(well["wlbEwDecDeg"]), yy=float(well["wlbNsDecDeg"]))
            assert -1 < lon < 40 and 55 < lat < 77, (key, lon, lat)
            pin = [round(lon, 4), round(lat, 4)]
            depth = float(well["wlbWaterDepth"]) or None
        vol = volume.get(key)
        accounts = []
        for year in sorted(reserves[key].keys() | production[key].keys()):
            accounts.append(
                [year, *production[key].get(year, [None] * 3), *reserves[key].get(year, [None] * 4)]
            )
        records.append(
            {
                "id": key,
                "name": f["fldName"].title(),
                "operator": f["cmpLongName"],
                "sea": f["fldMainArea"].title(),
                "type": f["fldHcType"],
                "well": f["wlbName"],
                "discovery": int(f["wlbCompletionDate"][-4:]) if f["wlbCompletionDate"] else None,
                "depth": depth,
                "pin": pin,
                "capital": investment.get(key),
                "plan": planned.get(key),
                "oil": float(vol["fldInplaceOil"]) if vol else None,
                "liquids": float(vol["fldInplaceAssLiquid"]) if vol else None,
                "accounts": accounts,
            }
        )
    return records


if __name__ == "__main__":
    data = records()
    actual = hashlib.sha256(
        json.dumps(data, sort_keys=True, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode()
    ).hexdigest()
    print(len(data), actual)
    if actual != "833ceef080828fc52b22707f55f6c6a63977e9e7f8596648d37ed21f9e9c935b":
        raise ValueError(f"{actual} changed. Audit revisions before updating.")
    write(path=DEST / "norway.json", data=data)
