# /// script
# requires-python = ">=3.13"
# dependencies = ["pycountry>=24.6","openpyxl>=3.1"]
# ///
"""EnDAT maximum installable capacity and annual output, with 2030 unit costs rebuilt from inputs."""

import csv
import json
import re
from collections import defaultdict
from pathlib import Path

import openpyxl
import pycountry
from sources import DEST, countries, source, write

BASE = "https://zenodo.org/api/records/18599752/files/"
TECHNOLOGIES = {
    "ground": "pv_open_area_fixed_S",
    "roof": "pv_rooftop",
    "onshore": "wind_onshore",
    "fixed": "wind_offshore_foundation",
    "floating": "wind_offshore_floating",
}
FILES = {
    "pv_open_area_fixed_S_costs_4NRL_2030.csv": "fe6409fb3192aaf4191fbbe251ef3f537466225c6f2a98b18a06c5b2e1c950a0",
    "pv_rooftop_costs_4NRL_2030.csv": "f090c782a928422323d0d16b4f66ffeaa633e1466d3ccf4a198a981454a636f7",
    "wind_offshore_floating_costs_4NRL_2030.csv": "ac2b8851478ecee09cd2c6aaf60ed753f77722d1ae1552b167341d73a5787d45",
    "wind_offshore_foundation_costs_4NRL_2030.csv": "9dcf7d653a9de8a01f720846cbff8f71bd0f31ff15b2301ffdcd8c9e53dabe10",
    "wind_onshore_costs_4NRL_2030.csv": "879cd0eb1244e6d5039e7aa8f0fa5ca30549485f076bc2970fa2525f3daa21ab",
    "oemetadata.json": "743f633b98e138dc250f4307c91db312ae0ce3676bc0d9fd744ae56f62009079",
    "EnDAT_Para_NoRaLock_20250407.xlsx": "15844d389dee208d009cae443d48f55e675bfd9ff61b1d7b4fd3a3017d1a6014",
}
NAMES = {
    "Brunei": "BRN",
    "CapeVerde": "CPV",
    "Comores": "COM",
    "Curacao": "CUW",
    "DemocraticRepublicOfTheCongo": "COD",
    "Faeroe": "FRO",
    "FalklandIslands": "FLK",
    "FalklandMalvinasIslands": "FLK",
    "IvoryCoast": "CIV",
    "Kosovo": "XKX",
    "Macedonia": "MKD",
    "Micronesia": "FSM",
    "Palestine": "PSE",
    "RepublicOfCongo": "COG",
    "Reunion": "REU",
    "Russia": "RUS",
    "Saint-Barthelemy": "BLM",
    "Saint-Martin": "MAF",
    "SaintHelena": "SHN",
    "Sint-Maarten": "SXM",
    "Swaziland": "SWZ",
    "Turkey": "TUR",
    "UnitedStatesVirginIslands": "VIR",
}


def normalized(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.lower())


CODES = {
    normalized(getattr(c, k)): c.alpha_3
    for c in pycountry.countries
    for k in ("name", "common_name", "official_name")
    if hasattr(c, k)
}


def fetch(*, name: str) -> Path:
    return source(name=name, url=BASE + name + "/content", digest=FILES[name])


def load(*, params: Path, metadata: Path) -> dict[str, dict[str, float]]:
    workbook = openpyxl.load_workbook(filename=params, data_only=True, read_only=True)
    table = workbook["NoRaLock_Para"]
    assert table["D1"].value == 2030
    data: dict[str, dict[str, float]] = defaultdict(dict)
    for category, field, _, value, *unused in table.values:
        if isinstance(value, (int, float)):
            data[category][field] = value
    workbook.close()
    assert data["interest_rate"]["i"] == 0.06
    fields = json.loads(s=metadata.read_text())["resources"]
    for technology in TECHNOLOGIES.values():
        entry = next(
            r
            for r in fields
            if r["name"].lower().startswith(technology.lower() + "_costs") and "2030" in r["name"]
        )
        units = {v["name"]: v["unit"] for v in entry["schema"]["fields"]}
        assert units["pinst"].split()[0] == "MW" and units["yearsum"].startswith("MWh/a")
        assert entry["licenses"][0]["name"] == "CC BY 4.0"
    return dict(data)


def compile_data() -> None:
    atlas = countries()
    data = load(
        params=fetch(name="EnDAT_Para_NoRaLock_20250407.xlsx"), metadata=fetch(name="oemetadata.json")
    )
    compiled: dict[str, dict[str, object]] = {}
    for key, tech in TECHNOLOGIES.items():
        p = data[tech]
        # Use cost assumptions in EUR per kW and EUR per kWh, never the annual cost
        # column whose stored numbers appear to be in kEUR, despite metadata stating MEUR.
        capital = p["c_inv"]
        annuity = p["f_annuity"]
        assert abs(annuity - 0.06 / (1 - 1.06 ** -p["N"])) < 1e-10
        fixed = capital * (annuity + p["c_fixop"])
        variable = p["c_varop"]
        name = tech + "_costs_4NRL_2030.csv"
        by_id: dict[str, list[tuple[float, float]]] = defaultdict(list)
        counts: dict[str, int] = defaultdict(int)
        sums: dict[str, float] = defaultdict(float)
        names: dict[str, str] = {}
        unique: set[str] = set()
        with fetch(name=name).open(encoding="utf-8-sig", newline="") as file:
            for row in csv.DictReader(file):
                assert row["technology"] == tech
                area = row["Country"]
                assert row["region"].startswith(area + ".") and row["region"] not in unique
                unique.add(row["region"])
                mw = float(row["pinst"])
                mwh = float(row["yearsum"])
                assert mw > 0 and 0 < mwh <= 8784 * mw
                counts[area] += 1
                sums[area] += mw
                # Allow source float32 totals and two-decimal formatting.
                assert (
                    abs(sums[area] - float(row["cumSum"])) < 0.0051 * (counts[area] + 1) + 1e-6 * sums[area]
                ), (tech, area, sums[area], row)
                annual_eur = 1000 * (fixed * mw + variable * mwh)
                assert abs(annual_eur - 1000 * float(row["cost"])) < 1000 + 1e-6 * annual_eur, (
                    tech,
                    area,
                    annual_eur,
                    row,
                )
                iso = NAMES.get(area, CODES.get(normalized(area), ""))
                if not iso or iso not in atlas:
                    continue
                assert names.setdefault(iso, area) == area, (iso, area, names[iso])
                by_id[iso].append((mw, mwh))
        # A category ID is based on 2050 groupings. Re-sort by reconstructed 2030 EUR/MWh.
        for blocks in by_id.values():
            blocks.sort(key=lambda t: fixed * t[0] / t[1])
        print(
            key,
            len(by_id),
            "economies",
            sum(len(rows) for rows in by_id.values()),
            "of",
            len(unique),
            "blocks",
        )
        compiled[key] = {
            "capex": capital,
            "fixed": p["c_fixop"],
            "variable": variable,
            "years": p["N"],
            "annuity": annuity,
            "rows": dict(by_id),
        }
    write(path=DEST / "potential.json", data=compiled)


if __name__ == "__main__":
    compile_data()
