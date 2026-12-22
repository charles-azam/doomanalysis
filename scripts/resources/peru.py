# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""Peruvian anchoveta, eastern Pacific conditions and international product trade.

Pin BCRP checks at full precision before rounding to tonnes / dollars. Monthly
exports remain distinct from landings. The seasons are a north-central stock
account and explicitly span calendar years. No residual is labelled as food.
"""

import csv
import gzip
import json
from collections import defaultdict
from decimal import Decimal
from hashlib import sha256
from io import TextIOWrapper
from statistics import mean
from zipfile import ZipFile

from mineral_trade import BACI, FILE
from sources import DEST, countries, source, write

BASE = "https://estadisticas.bcrp.gob.pe/estadisticas/series/api/"
URLS = {
    "anchovy": (
        "PM05116AA/json/2005/2025",
        "e9d3b802ec196ebf8bc57da5d332467c8e3c2ac3dae0702f6e994340e70bd30c",
    ),
    "month": (
        "PN01848AM/json/2003-1/2025-12",
        "f6abca7d84558b1fa3b7b101adf401fb3870cd0dae1972ebae8e247c2beb281a",
    ),
    "export": (
        "PM40070BA-PM40071BA-PM40072BA-PM40073BA-PM40074BA-PM40075BA/json/2012/2025",
        "95cf976fae87e03933f72c58a9793d73c8e4ff89d260953041b51faf7218047c",
    ),
    "month-export": (
        "PN38764BM-PN38765BM-PN38766BM-PN38767BM-PN38768BM-PN38769BM/json/2012-1/2025-12",
        "202ff8d6723454838aeee4396dfffaa6458dbb481361007f2b71f5dc52ae4c14",
    ),
}
MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
OISST = "https://www.cpc.ncep.noaa.gov/data/indices/sstoi.indices"
ARCHIVE = "376f9b4cda53710a580f347b9bae69c5fb16911d0ae19b50896c109bd5dfb1f7"
YEAR = range(2005, 2026)

# IMARPE and PRODUCE via BCRP Memoria 2023 p.26, 2025 p.28, table 8 in each.
# (Biomass Mt, quota Mt, % taken, catch Mt) for each season. The volumes and
# percentages are separately rounded in the source. 2017–23 agree in both.
SEASONS = {
    2015: ((9.5, 2.6, 97, 2.5), (5.6, 1.1, 98, 1.1)),
    2016: ((7.3, 1.8, 51, 0.9), (6.9, 2.0, 98, 2.0)),
    2017: ((7.8, 2.8, 86, 2.4), (6.1, 1.5, 47, 0.7)),
    2018: ((10.9, 3.3, 98, 3.2), (7.2, 2.1, 100, 2.1)),
    2019: ((7.0, 2.1, 95, 2.0), (8.3, 2.8, 36, 1.0)),
    2020: ((10.1, 2.4, 98, 2.4), (8.4, 2.8, 88, 2.5)),
    2021: ((9.9, 2.5, 98, 2.5), (7.0, 2.0, 99, 2.0)),
    2022: ((9.8, 2.8, 84, 2.4), (6.8, 2.3, 84, 1.9)),
    2023: ((6.2, 1.1, 21, 0.2), (7.2, 1.7, 76, 1.3)),
    2024: ((10.0, 2.5, 99, 2.4), (7.8, 2.5, 96, 2.4)),
    2025: ((10.9, 3.0, 83, 2.5), (5.4, 1.6, 98, 1.6)),
}


def bank(*, name: str) -> dict[str, list[float]]:
    path, digest = URLS[name]
    book = json.loads(s=source(name="peru-" + name + ".json", url=BASE + path, digest=digest).read_text())
    metadata = book["config"]["series"]
    width = 6 if "export" in name else 1
    assert len(metadata) == width
    if width == 6:
        assert all(
            ("Harina de Pescado" if i < 3 else "Aceite de Pescado") in row["name"]
            for i, row in enumerate(metadata)
        )
        assert all(
            "Volumen (miles de toneladas)" in metadata[i]["name"]
            and "Precio (US$ por toneladas)" in metadata[i + 1]["name"]
            for i in [1, 4]
        )
    else:
        assert "Consumo Industrial - Anchoveta" in metadata[0]["name"]
    data = {row["name"]: [float(x) for x in row["values"]] for row in book["periods"]}
    assert len(data) == len(book["periods"])
    assert all(len(line) == width and min(line) >= 0 for line in data.values())
    if width == 6:
        for row in data.values():
            for i in (0, 3):
                assert abs(row[i] * 1_000_000 - row[i + 1] * 1_000 * row[i + 2]) < 0.01
    return data


def temperature() -> dict[str, tuple[float, float]]:
    lines = source(name="peru-oisst.txt", url=OISST).read_text().splitlines()
    assert lines[0].split()[:4] == ["YR", "MON", "NINO1+2", "ANOM"]
    sample = "\n".join(r for r in lines[1:] if 2005 <= int(r[:4]) <= 2025)
    assert (
        sha256(sample.encode()).hexdigest()
        == "4d73d161d778e3fb825250bb8c89a66a1bb12ce00052179b1422983c899fa4ed"
    )
    baseline: dict[int, list[float]] = defaultdict(list)
    monthly: dict[str, tuple[float, float]] = {}
    for line in lines[1:]:
        y, m, sst, anomaly, *_ = line.split()
        if 1991 <= int(y) <= 2020:
            baseline[int(m)].append(float(sst))
        if int(y) not in YEAR:
            continue
        key = MONTHS[int(m) - 1] + "." + y
        assert key not in monthly
        monthly[key] = float(sst), float(anomaly)
    assert len(monthly) == 252 and len(baseline) == 12 and all(len(r) == 30 for r in baseline.values())
    for key, (sst, anomaly) in monthly.items():
        expected = mean(baseline[MONTHS.index(key[:3]) + 1])
        assert abs(sst - anomaly - expected) <= 0.011
    return monthly


def shipments(*, row: list[float]) -> list[tuple[int, float, float]]:
    # Value in whole US dollars, volume in tonnes, average US dollars per tonne.
    return [(round(row[i] * 1_000_000), round(row[i + 1] * 1000, 3), round(row[i + 2], 2)) for i in (0, 3)]


def extraction() -> list[dict[str, object]]:
    annual = bank(name="anchovy")
    months = bank(name="month")
    export = bank(name="export")
    sales = bank(name="month-export")
    assert (len(annual), len(months), len(export), len(sales)) == (21, 276, 14, 168)
    ocean = json.loads(s=gzip.decompress(data=(DEST / "ocean-details.json.gz").read_bytes()))["PER"]
    assert {k for k in ocean["modes"]["catch"] if k.startswith("p")} == {"p87"}
    all_uses = ocean["modes"]["catch"]["sVET"]
    assert len(all_uses) == 75
    sst = temperature()
    output = []
    for year in YEAR:
        yyyy = str(year)
        labels = [m + "." + yyyy for m in MONTHS]
        assert abs(annual[yyyy][0] - sum(months[t][0] for t in labels)) < 1e-7
        row: dict[str, object] = {
            "year": year,
            "tonnes": round(annual[yyyy][0] * 1000, 3),
            "months": [(round(months[key][0] * 1000, 3), *sst[key]) for key in labels],
        }
        if year <= 2024:
            row["fao"] = all_uses[year - 1950]
        if year >= 2012:
            for i in (0, 1, 3, 4):
                assert abs(export[yyyy][i] - sum(sales[t][i] for t in labels)) < 1e-7
            row["sales"] = shipments(row=export[yyyy])
            row["monthlySales"] = [shipments(row=sales[t]) for t in labels]
        if year in SEASONS:
            for biomass, quota, percent, caught in SEASONS[year]:
                assert biomass > quota >= caught > 0
                assert (quota - 0.05) * (percent - 0.5) <= 100 * (caught + 0.05)
                assert (quota + 0.05) * (percent + 0.5) >= 100 * (caught - 0.05)
            row["seasons"] = SEASONS[year]
        output.append(row)
    return output


def markets() -> dict[str, list[dict[str, object]]]:
    atlas = countries()
    targets = {"230120": b"230120", "150420": b"150420"}
    reports: dict[str, list[dict[str, object]]] = {k: [] for k in targets}
    with ZipFile(file=source(name=FILE, url=BACI, digest=ARCHIVE)) as archive:
        with TextIOWrapper(archive.open("country_codes_V202601.csv"), encoding="utf-8-sig") as file:
            names = {r["country_code"].encode(): r["country_iso3"] for r in csv.DictReader(file)}
        with TextIOWrapper(archive.open("product_codes_HS22_V202601.csv"), encoding="utf-8-sig") as file:
            selected = {r["code"]: r["description"] for r in csv.DictReader(file) if r["code"] in targets}
            assert "molluscs" in selected["230120"] and "excluding liver-oils" in selected["150420"]
        for year in (2022, 2023, 2024):
            records: dict[str, dict[tuple[str, str], tuple[int, float | None]]] = {k: {} for k in targets}
            with archive.open("BACI_HS22_Y" + str(year) + "_V202601.csv") as file:
                assert next(file).strip() == b"t,i,j,k,v,q"
                for raw in file:
                    if b",230120," not in raw and b",150420," not in raw:
                        continue
                    y, i, j, k, v, q = raw.rstrip().split(b",")
                    if k not in targets.values():
                        continue
                    seller, buyer = names[i], names[j]
                    code = k.decode()
                    # A few BACI fields have floating point tails (e.g. 5204.0869999999995).
                    precise = Decimal(v.decode()) * 1000
                    usd = round(precise)
                    assert abs(precise - usd) < Decimal("0.0001")
                    tonnes = float(q) if q and q != b"NA" else None
                    assert (
                        int(y) == year
                        and seller != buyer
                        and (seller, buyer) not in records[code]
                        and usd > 0
                    )
                    records[code][seller, buyer] = (usd, tonnes)
            for code, data in records.items():
                received: dict[str, int] = defaultdict(int)
                sent: dict[str, int] = defaultdict(int)
                for (seller, buyer), (usd, _) in data.items():
                    received[buyer] += usd
                    sent[seller] += usd
                buyers = {
                    peer: [value, tonnes, received[peer]]
                    for (seller, peer), (value, tonnes) in data.items()
                    if seller == "PER"
                }
                assert set(buyers) <= set(atlas) | {"S19"}
                assert sum(x[0] for x in buyers.values()) == sent["PER"]
                assert sum(sent.values()) == sum(received.values())
                reports[code].append(
                    {
                        "year": year,
                        "world": sum(sent.values()),
                        "peru": sent["PER"],
                        "flows": len(data),
                        "buyers": buyers,
                    }
                )
                print(year, code, len(data), len(buyers), sum(sent.values()), sent["PER"])
    return reports


if __name__ == "__main__":
    write(path=DEST / "peru.json", data={"series": extraction(), "markets": markets()})
