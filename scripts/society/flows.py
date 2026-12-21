# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""uv run scripts/society/flows.py

Residence transitions. Preserve both reporting directions, missing pairs, status
codes and the national agencies' own figures. Do not combine source editions.
"""

import json
from typing import TypedDict
from urllib.parse import quote

from euro import REPORTERS, Table, codes, observe, read
from registers import DST, SCB, Scb
from source import atlas, source, write

PARAMS = "age=TOTAL&sex=T&sinceTimePeriod=2008"
YEARS = list(range(2008, 2025))
NORDIC = list(range(2008, 2026))
COUNTRIES = codes()
SUMMARY = {"TOTAL": "total", "EU27_2020_FOR": "eu", "NEU27_2020_FOR": "outside", "UNK": "unknown"}
type Value = tuple[int, str] | tuple[int] | None
type Vector = list[Value]
type Report = dict[str, Vector]


class Both(TypedDict):
    arrivals: Report
    departures: Report


def entry(*, table: Table, place: str, partner: str, year: int, independent: bool = False) -> Value:
    selection = {
        "freq": "A", "agedef": "REACH", "age": "TOTAL", "unit": "NR", "sex": "T", "geo": place, "time": str(year),
        "partner": partner,
    }
    cell = observe(data=table, selection=selection)
    if cell is None:
        return None
    count, flags = cell
    assert isinstance(count, int) and count >= 0 and set(flags).issubset(set("bep"))
    if independent:
        flags += "t"  # the separate all-ages table supplies the total
    return (count, flags) if flags else (count,)


def eurostat(*, arrivals: bool, names: dict[str, str]) -> dict[str, Report]:
    table = read(
        name="euroArrive" if arrivals else "euroLeave",
        table="migr_imm5prv" if arrivals else "migr_emi3nxt",
        params=PARAMS,
        sha=(
            "6713f216ff83a5fa1417a4f38f4d17f5cdaee8cca44564cbfdfd527562bcc6b3" if arrivals else
            "1630e733784be41d4a6b280128e944a36cad0ae048d6f9cd39f56494c683f549"
        ),
    )
    totals = read(
        name="euroTotals" if arrivals else "euroTotalsLeave",
        table="migr_imm8" if arrivals else "migr_emi2",
        params=PARAMS,
        sha=(
            "3d27160bbd2e8524d6145431f3f81d2ad59666d1d0d435f26de74d716050eb4c" if arrivals else
            "d03b0f337a2e5a458f18d01c12f67bd608f5ea81313ee494560e02633928a5e3"
        ),
    )
    assert table["updated"] == totals["updated"] == "2026-11-28T23:00:00+0100"
    assert list(table["dimension"]["time"]["category"]["index"]) == list(map(str, YEARS))
    labels = table["dimension"]["partner"]["category"]["label"]
    details: dict[str, Report] = {}
    checked = 0
    for place in sorted(REPORTERS):
        record: Report = {}
        for partner, label in labels.items():
            if len(partner) != 2 and partner not in SUMMARY:
                continue
            key = SUMMARY.get(partner) or COUNTRIES.get(partner, "EU-" + partner)
            assert key not in record
            if key not in SUMMARY.values():
                names.setdefault(key, label)
            cells = [entry(table=table, place=place, partner=partner, year=y) for y in YEARS]
            if partner == place:
                assert all(cell is None or cell[0] == 0 for cell in cells)
                continue
            if partner == "TOTAL":
                for i, year in enumerate(YEARS):
                    direct = cells[i]
                    alternate = entry(table=totals, place=place, partner="TOTAL", year=year, independent=True)
                    if direct and alternate:
                        assert direct[0] == alternate[0], (place, year)
                        checked += 1
                    if direct is None and alternate:
                        # Do not backfill a withheld observation. Historical totals
                        # missing in the partner file can use the all-ages file.
                        cells[i] = alternate
            if any(cells):
                record[key] = cells
        if not record:
            continue
        assert "total" in record
        for i, total in enumerate(record["total"]):
            reported = [v[i][0] for k, v in record.items() if k not in SUMMARY.values() and v[i] is not None]
            if reported:
                assert total is not None and sum(reported) <= total[0], (place, YEARS[i])
        details[COUNTRIES[place]] = record
    print(table["label"], len(details), "reporters · independently matched totals", checked)
    return details


def dk_file(*, inbound: bool, total: bool) -> Scb:
    partner = "INDVLAND" if inbound else "UDVLAND"
    table = "VAN1AAR" if inbound else "VAN2AAR"
    name = "DKFlow" + ("All" if total else "") + ("In" if inbound else "Out")
    query = "OMR%C3%85DE=000&" + ("" if total else f"{partner}=*&") + "Tid=*"
    sha = {
        "DKFlowIn": "e7d6dbd491b507c27aeb5353e4d6c06a6a9546b33d374106ba5be4b30f97d5a5",
        "DKFlowOut": "ff34e3e37a8638fa37ed890f237d6a0cecb0b08512adb4d6dc334d71357ccc47",
        "DKFlowAllIn": "5d306e2273209c969a85629e333ab840dbec4dee7cd91a6a87b9f62d071b6c54",
        "DKFlowAllOut": "9e21fb53f107569fe7cf891ecc661a1fea5660ca13f06740f5839f5bc8d540f0",
    }
    file = source(name=name, url=f"{DST}{table}/JSONSTAT?lang=en&{query}", sha=sha[name])
    return json.loads(file.read_text())["dataset"]


def dst(*, names: dict[str, str], inbound: bool) -> Report:
    data = dk_file(inbound=inbound, total=False)
    totals = dk_file(inbound=inbound, total=True)
    labels = data["dimension"]["INDVLAND" if inbound else "UDVLAND"]["category"]
    assert list(data["dimension"]["Tid"]["category"]["index"]) == list(map(str, [2007] + NORDIC))
    by_name = {r["name"]: r["id"] for r in atlas()} | {name: code for code, name in names.items() if len(code) == 3}
    aliases = {
        "5756": "MKD", "5776": "CZE", "5176": "VAT", "5278": "COD", "5279": "COG", "5282": "CIV", "5390": "USA",
        "5325": "CUW", "5532": "TLS", "5999": "unknown",
    }
    result: Report = {"total": [(v,) for v in totals["value"][1:]]}
    for key, offset in labels["index"].items():
        name = labels["label"][key].strip()
        code = aliases.get(key) or by_name.get(name, "DK-" + key)
        assert code not in result, (code, key)
        if code != "unknown":
            names.setdefault(code, name)
        result[code] = [(v,) for v in data["value"][offset * 19 + 1:(offset + 1) * 19]]
    for i, total in enumerate(totals["value"][1:]):
        assert sum(row[i][0] for k, row in result.items() if k != "total" and row[i] is not None) == total
    return result


def scb(*, names: dict[str, str]) -> Both:
    result = Both(arrivals={}, departures={})
    for newest in (False, True):
        choices = {
            "UtInFlyttnLand": "*", "Fodelselandgrupp": "SAMT2",
            "Alder": "TotSA" if newest else "SAMA", "Kon": "TotSa" if newest else "1+2",
            "ContentsCode": "*", "Tid": "*",
        }
        query = "&".join(f"valuecodes%5B{k}%5D={quote(v, safe='*')}" for k, v in choices.items())
        table = 6656 if newest else 6039
        file = source(
            name="SEflowNow" if newest else "SEflowOld", url=f"{SCB}TAB{table}/data?lang=en&outputFormat=json-stat2&{query}",
            sha=(
                "d347c444c8f955044e30b37aa7e3817a475a7371a6b538bb9b9842ae76d47875" if newest else
                "12ed01dc2e316a035b878a81f330e26367800dd46941e7c13731f6dce0ab7c23"
            ),
        )
        data: Scb = json.loads(file.read_text())
        size = 1 if newest else 25
        assert data["size"] == [204, 1, 1, 1, 3, size]
        assert list(data["dimension"]["ContentsCode"]["category"]["label"].values())[:2] == ["Immigrations", "Emigrations"]
        labels = data["dimension"]["UtInFlyttnLand"]["category"]
        for key, offset in labels["index"].items():
            code = {"TOT": "total", "OVOK": "unknown"}.get(key) or COUNTRIES.get(key, "SE-" + key)
            if code not in ("total", "unknown"):
                names.setdefault(code, labels["label"][key])
            for position, report in enumerate((result["arrivals"], result["departures"])):
                start = (offset * 3 + position) * size
                row = data["value"][start + (0 if newest else 8):start + size]
                report.setdefault(code, []).extend((n, "r") if newest else (n,) for n in row)
    for report, final_gap in ((result["arrivals"], -10), (result["departures"], -11)):
        assert all(len(v) == len(NORDIC) for v in report.values())
        for i, total in enumerate(report["total"]):
            assert total
            delta = sum(v[i][0] for k, v in report.items() if k != "total" and v[i] is not None) - total[0]
            # SCB applies disclosure protection to each 2025 cell independently.
            assert delta == (final_gap if NORDIC[i] == 2025 else 0)
    return result


def main() -> None:
    names: dict[str, str] = {}
    inbound, outbound = [eurostat(arrivals=arrivals, names=names) for arrivals in (True, False)]
    euro = {
        key: Both(arrivals=inbound.get(key, {}), departures=outbound.get(key, {}))
        for key in sorted(set(inbound) | set(outbound))
    }
    sweden = scb(names=names)
    denmark = Both(arrivals=dst(names=names, inbound=True), departures=dst(names=names, inbound=False))
    for key, records in (("arrivals", inbound), ("departures", outbound)):
        for year in (2008, 2021, 2024):
            i = YEARS.index(year)
            rows = [r for r in records.values() if r["total"][i] is not None]
            pairs = [sum(v[i] is not None for k, v in r.items() if k not in SUMMARY.values()) for r in rows]
            print(year, key, len(rows), "totals ·", sum(k > 0 for k in pairs), "with named partners ·", sum(pairs), "pairs")
    write(name="flows", payload={
        "names": names, "eurostat": {"years": YEARS, "places": euro},
        "register": {"years": NORDIC, "places": {"SWE": sweden, "DNK": denmark}},
    })


if __name__ == "__main__":
    main()
