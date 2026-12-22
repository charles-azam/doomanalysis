# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy>=2", "openpyxl>=3.1", "netCDF4>=1.7"]
# ///
"""National inventories, the world carbon budget and mean ecosystem fluxes.

Rebuild with uv run scripts/earth/emissions.py. The checksums protect against a
changed release at a stable URL. No projected values from the publisher are read.
"""

import csv
import json
from collections import defaultdict
from hashlib import file_digest
from io import BytesIO
from math import fsum, isfinite
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from netCDF4 import Dataset
from openpyxl import load_workbook
from openpyxl.workbook.workbook import Workbook

from source import book, fetch, packed, places, publish

CO2 = 3.664  # tonnes CO2 per tonne C, as specified by GCB
SECONDS = 86400 * 365.3  # calendar years 2016 through 2025 include three leap days
MANIFEST: dict[str, dict[str, str]] = json.loads(
    Path(__file__).with_name("emissions-manifest.json").read_text()
)
CODES = {code for code, _, _ in places()}
NAMES = {name: code for code, _, name in places()} | {
    "Brunei Darussalam": "BRN",
    "Congo": "COG",
    "Democratic Republic of the Congo": "COD",
    "Micronesia (Federated States of)": "FSM",
    "Faeroe Islands": "FRO",
    "State of Palestine": "PSE",
    "Türkiye": "TUR",
    "Viet Nam": "VNM",
    "USA": "USA",
}

type Numbers = dict[str, dict[str, dict[int, tuple[float, str]]]]
type Sectors = dict[str, dict[int, float]]
type Annual = dict[int, dict[str, float]]

# The workbook uses a short national name for the combined reporting areas
# listed in the 2026 country table, https://edgar.jrc.ec.europa.eu/report_2026
# Each gets one inventory. Preserve its extent on every exported observation.
EDGAR_GROUPS = {
    "FRA+MCO": "France & Monaco",
    "ISR+PSE": "Israel & Palestine",
    "ITA+SMR+VAT": "Italy, San Marino & the Holy See",
    "ESP+AND": "Spain & Andorra",
    "SDN+SSD": "Sudan & South Sudan",
    "CHE+LIE": "Switzerland & Liechtenstein",
}
EDGAR_FLAGS = {group[:3]: "JRC " + group for group in EDGAR_GROUPS}
FLAGS = {
    "GCP": "Global Carbon Project · fossil & industrial CO₂",
    "Pop": "Population in the fossil CO₂ release",
    "MRIO": "Consumption estimate from multi-region input–output accounts",
    "Δ": "Consumption minus territory in the same year",
    "Σ": "Sum of every annual value since 1990",
    "GCB": "Mean land-use change estimate across three models",
    "B": "BLUE · land use",
    "O": "OSCAR · land use",
    "L": "LUCE · land use",
    "JRC": "European Commission · EDGAR 2026",
    **{"JRC " + key: name for key, name in EDGAR_GROUPS.items()},
}
FUELS = {
    "territorial": "Fossil fuel and industry CO₂",
    "coal": "Coal",
    "oil": "Oil",
    "gas": "Gas",
    "cement": "Cement process",
    "flaring": "Flaring",
    "other": "Other industrial processes",
}
DEFINITIONS = {
    **{k: (v, "Mt CO₂") for k, v in FUELS.items()},
    "people": ("Population", "million people"),
    "consumption": ("Consumption-based CO₂", "Mt CO₂"),
    "gap": ("Consumption less territorial emissions", "Mt CO₂"),
    "transfers": ("Reported emissions transfers · positive for exports", "Mt CO₂"),
    "since1990": ("Cumulative fossil CO₂ since 1990", "Mt CO₂"),
    "landUse": ("Net land-use change CO₂", "Mt CO₂"),
    **{m: ("Land-use change · " + m, "Mt CO₂") for m in ["BLUE", "OSCAR", "LUCE"]},
    "ch4": ("Methane", "kt CH₄"),
    "n2o": ("Nitrous oxide", "kt N₂O"),
}


def source(name: str) -> Path:
    item = MANIFEST[name]
    path = fetch(name=name, url=item["source"])
    with path.open(mode="rb") as f:
        assert file_digest(f, "sha256").hexdigest() == item["sha256"], name
    return path


def excel(name: str) -> Workbook:
    path = source(name=name)
    if path.suffix == ".zip":
        with ZipFile(file=path) as bundle:
            members = [f for f in bundle.namelist() if f.endswith(".xlsx")]
            assert len(members) == 1
            return load_workbook(
                filename=BytesIO(bundle.read(name=members[0])),
                read_only=True,
                data_only=True,
            )
    return load_workbook(filename=path, read_only=True, data_only=True)


def record(
    *, data: Numbers, code: str, key: str, year: int, value: float, flag: str
) -> None:
    assert code in CODES and key in DEFINITIONS and flag in FLAGS and isfinite(value)
    series = data.setdefault(code, {}).setdefault(key, {})
    assert 1750 <= year <= 2025 and year not in series, (code, key, year)
    series[year] = (value, flag)


def national(
    *, work: Workbook, sheet: str, header: int, count: int, first: int
) -> Annual:
    lines = work[sheet].iter_rows(
        min_row=header,
        max_row=header + 2026 - first,
        max_col=count + 1,
        values_only=True,
    )
    labels = next(lines)
    by_id = {i: NAMES[str(name)] for i, name in enumerate(labels) if str(name) in NAMES}
    assert len(set(by_id.values())) == len(by_id) == (208 if count == 219 else 195)
    result: Annual = {}
    for year, row in enumerate(lines, start=first):
        assert year == row[0], (sheet, year, row[0])
        result[year] = {
            code: float(row[j]) * CO2 for j, code in by_id.items() if row[j] is not None
        }
    assert len(result) == 2026 - first
    return result


def fossil(*, data: Numbers, original: dict[str, str]) -> Annual:
    world: Annual = defaultdict(dict)
    industry = excel(name="gcb26fossil.xlsx")
    reported = national(
        work=industry, sheet="Territorial Emissions", header=12, count=219, first=1850
    )
    with source(name="GCBpopulation_flat.csv").open(encoding="utf-8-sig") as file:
        for name, country, _, date, people in list(csv.reader(file))[1:]:
            code = "XKX" if country == "KSV" else country
            year = int(date)
            if code not in CODES or year < 1950 or not people or float(people) <= 0:
                continue
            original[code] = name
            record(
                data=data,
                code=code,
                key="people",
                year=year,
                value=float(people) / 1e6,
                flag="Pop",
            )
    matches = 0
    with source(name="GCBMtCO2_flat.csv").open(encoding="utf-8-sig") as file:
        rows = csv.reader(file)
        assert next(rows)[4:] == [
            "Total",
            "Coal",
            "Oil",
            "Gas",
            "Cement",
            "Flaring",
            "Other",
            "Per Capita",
        ]
        for name, country, _, date, *cells in rows:
            year = int(date)
            if country in {"WLD", "XIA", "XIS"} and cells[0]:
                world[year][country] = float(cells[0])
                continue
            code = "XKX" if country == "KSV" else country
            if code not in CODES or not cells[0]:
                continue
            original[code] = name
            total = float(cells[0])
            assert abs(total - fsum(float(v) for v in cells[1:7] if v)) < 0.0000031, (
                name,
                year,
            )
            if year in reported:
                assert abs(total - reported[year][code]) <= 0.00000051, (name, year)
                matches += 1
            for key, cell in zip(FUELS, cells[:7], strict=True):
                if cell:
                    assert float(cell) >= 0
                    record(
                        data=data,
                        code=code,
                        key=key,
                        year=year,
                        value=float(cell),
                        flag="GCP",
                    )
            people_row = data[code].get("people", {}).get(year)
            if people_row and cells[7]:
                population = people_row[0]
                assert abs(total / population - float(cells[7])) < 0.00000051 * (
                    1 + 1 / population
                )
    complete = 0
    for code, panel in data.items():
        annual = panel.get("territorial", {})
        for yr in range(1990, 2026):
            if yr not in annual:
                break
            record(
                data=data,
                code=code,
                key="since1990",
                year=yr,
                value=round(fsum(annual[y][0] for y in range(1990, yr + 1)), 6),
                flag="Σ",
            )
        if 2025 in panel.get("since1990", {}):
            complete += 1
    print("GCP · matched fossil CO₂", matches, "· complete 1990–2025", complete)
    footprints = national(
        work=industry, sheet="Consumption Emissions", header=9, count=219, first=1990
    )
    transfers = national(
        work=industry, sheet="Emissions Transfers", header=9, count=219, first=1990
    )
    industry.close()
    assert not footprints[2025]
    odd, mismatches = [], []
    for year, snapshot in footprints.items():
        for code, value in snapshot.items():
            annual = data[code]["territorial"]
            if year not in annual:
                assert (code, year, value) == ("NAM", 1990, 0)
                record(
                    data=data,
                    code=code,
                    key="consumption",
                    year=year,
                    value=value,
                    flag="MRIO",
                )
                continue
            total = annual[year][0]
            gap = value - total
            transfer = transfers[year].get(code)
            if transfer is not None and abs(transfer + gap) > 1:
                mismatches.append((code, year))
            if value < 0:
                odd.append((code, year))
                continue
            record(
                data=data,
                code=code,
                key="consumption",
                year=year,
                value=round(value, 9),
                flag="MRIO",
            )
            if transfer is not None:
                record(
                    data=data,
                    code=code,
                    key="transfers",
                    year=year,
                    value=round(transfer, 9),
                    flag="MRIO",
                )
            record(
                data=data,
                code=code,
                key="gap",
                year=year,
                value=round(gap, 9),
                flag="Δ",
            )
    assert odd == [("PAN", y) for y in [2006, 2008, 2016]], odd
    assert len(mismatches) == 53
    print(
        "Transfer rows outside 1 Mt",
        len(mismatches),
        "· negative consumption withheld",
        odd,
    )
    return dict(world)


def land(*, data: Numbers, original: dict[str, str]) -> None:
    workbook = excel(name="gcb26land.xlsx")
    models = {
        k: national(work=workbook, sheet=k, header=8, count=197, first=1850)
        for k in ["BLUE", "OSCAR", "LUCE"]
    }
    workbook.close()
    for year in range(1850, 2026):
        assert len(models["BLUE"][year]) == 195
        for code in models["BLUE"][year]:
            row = {model: series[year][code] for model, series in models.items()}
            for model, value in row.items():
                record(
                    data=data,
                    code=code,
                    key=model,
                    year=year,
                    value=round(value, 9),
                    flag=model[0],
                )
            record(
                data=data,
                code=code,
                key="landUse",
                year=year,
                value=round(fsum(row.values()) / 3, 9),
                flag="GCB",
            )
            original.setdefault(code, code)


def inventories(*, data: Numbers, original: dict[str, str], gas: str) -> None:
    """Only non-CO2 emissions, reported in Gg of the named gas (identical to kt)."""
    work = excel(name="ed26" + gas + ".zip")
    years = list(range(1970, 2026))
    codes = ["Y_" + str(y) for y in years]
    unit = DEFINITIONS[gas][1]
    result: dict[str, Sectors] = {}
    detail = work["IPCC 2006"].iter_rows(min_row=10, values_only=True)
    assert list(next(detail)[8:]) == codes
    for row in detail:
        country, source_id = str(row[2]), str(row[4])
        if country not in CODES:
            continue
        assert str(row[6]).lower() == gas
        key = gas + "." + source_id
        definition = DEFINITIONS.setdefault(key, (str(row[5]), unit))
        assert definition[0] == row[5]
        part = result.setdefault(country, {}).setdefault(key, {})
        for yr, amount in zip(years, row[8:], strict=True):
            if amount is not None:
                part[yr] = part.get(yr, 0) + float(amount)
    reports = work["TOTALS BY COUNTRY"].iter_rows(min_row=10, values_only=True)
    assert list(next(reports)[5:]) == codes
    countries = set()
    anomalies = []
    for row in reports:
        code = str(row[2])
        if code not in CODES:
            continue
        assert code not in countries and str(row[4]).lower() == gas
        countries.add(code)
        flag = EDGAR_FLAGS.get(code, "JRC")
        original.setdefault(code, str(row[3]))
        for year, amount in zip(years, row[5:], strict=True):
            assert amount is not None and float(amount) > 0
            sectors = {
                k: values[year] for k, values in result[code].items() if year in values
            }
            assert abs(fsum(sectors.values()) - float(amount)) < 1e-8, (gas, code, year)
            record(
                data=data,
                code=code,
                key=gas,
                year=year,
                value=float(amount),
                flag=flag,
            )
            if min(sectors.values()) < 0:
                anomalies.append((code, year))
                continue  # retain the published country total only
            for key, value in sectors.items():
                record(data=data, code=code, key=key, year=year, value=value, flag=flag)
    work.close()
    assert len(countries) == 207
    for group in EDGAR_GROUPS:
        main, *others = group.split("+")
        assert main in countries and not set(others) & countries
    assert anomalies == (
        [("MEX", y) for y in range(2023, 2026)] if gas == "ch4" else []
    )
    print(
        gas,
        "· country years matched",
        len(countries) * len(years),
        "· sector splits withheld",
        anomalies,
    )


def balance(*, world: Annual) -> None:
    """Budget data are in GtC. Annual release through 2025, no current-year projection."""
    work = excel(name="gcb26global.xlsx")
    lines = work["Global Carbon Budget"].iter_rows(
        min_row=23, max_row=89, max_col=8, values_only=True
    )
    result: Annual = {}
    keys = ["industry", "landUse", "air", "ocean", "land", "cement", "residual"]
    for year, line in enumerate(lines, start=1959):
        assert line[0] == year
        row = dict(zip(keys, [float(n) * CO2 for n in line[1:]], strict=True))
        assert (
            abs(row["industry"] + row["landUse"] - fsum(row[k] for k in keys[2:]))
            < 0.00000001
        )
        assert abs(row["industry"] * 1e3 - world[year]["WLD"]) < 0.000001, (
            year,
            row["industry"],
            world[year]["WLD"],
        )
        for code, field in [("XIS", "shipping"), ("XIA", "aviation")]:
            if code in world[year]:
                row[field] = world[year][code] / 1000
        result[year] = {k: round(value, 11) for k, value in row.items()}
    assert len(result) == 67
    work.close()
    with source(name="aggi26gases.csv").open(encoding="cp1252") as stream:
        ambient = {
            int(float(r[0])): list(map(float, r[1:4]))
            for r in csv.reader(stream)
            if r and r[0].endswith(".5")
        }
    assert sorted(ambient) == list(range(1979, 2026))
    forcing: Annual = {}
    with source(name="aggi26.csv").open(encoding="cp1252") as stream:
        table = csv.reader(stream)
        assert next(table)[1:7] == ["CO2", "CH4", "N2O", "CFC*", "HCFCs", "HFCs*"]
        names = [
            "co2",
            "ch4",
            "n2o",
            "cfc",
            "hcfc",
            "hfc",
            "total",
            "equivalent",
            "index",
        ]
        for year, row in enumerate(table, start=1979):
            assert int(row[0]) == year
            record_row = dict(zip(names, map(float, row[1:10]), strict=True))
            assert (
                abs(fsum(record_row[k] for k in names[:6]) - record_row["total"])
                < 0.0031
            )
            assert (
                abs(
                    record_row["index"]
                    - record_row["total"]
                    / float(forcing.get(1990, record_row)["total"])
                )
                < 0.001
                or year < 1990
            )
            record_row.update(
                dict(zip(["ppm", "methane", "nitrous"], ambient[year], strict=True))
            )
            forcing[year] = record_row
    assert set(forcing) == set(ambient)
    publish(path="carbon/world.json", data={"budget": result, "forcing": forcing})


def grids() -> None:
    # Each file is a mean over 2016–25. The two driver experiments are
    # differences of simulations. Do not treat either pair as a budget identity.
    for number, name, key, width, multiplier in [
        (1, "Landuse_Cflux", "change", 1440, 1000 * CO2),
        (2, "fgco2_A", "ocean", 360, 12 * SECONDS * CO2),
        (2, "fgco2_CminusB", "seaCO2", 360, 12 * SECONDS * CO2),
        (2, "fgco2_AminusC", "seaClimate", 360, 12 * SECONDS * CO2),
        (4, "SLAND", "land", 720, 1000 * SECONDS * CO2),
        (5, "Landflux_CO2", "landCO2", 720, CO2),
        (5, "Landflux_CLIM", "landClimate", 720, CO2),
    ]:
        with Dataset(filename=str(source(name=f"gcbLayer{number}.nc"))) as ds:
            v = ds[name]
            assert (
                v.units
                == {1: "kg/m2/yr", 2: "mol m-2 s-1", 4: "Kg/m2/s", 5: "gC/m2/yr"}[
                    number
                ]
            )
            if number == 2:
                assert int(v.n_models) == 10 and v.period == "2016-2025"
            else:
                assert "2016-2025" in ds.Info
            lat = ds["lat"][:].astype(float)
            lon = ds["lon"][:].astype(float)
            values = v[:].squeeze().filled(np.nan).astype(float) * multiplier
            assert values.shape == (len(lat), width) and len(lon) == width
            # One archive uses 0–360. The land experiments end at 60.25 S.
            x = ((lon + 180) % 360 * width / 360 - 0.5).round().astype(int)
            y = ((90 - lat) * width / 360 - 0.5).round().astype(int)
            assert np.allclose((x + 0.5) * 360 / width, (lon + 180) % 360)
            assert np.allclose(90 - (y + 0.5) * 360 / width, lat)
            assert len(set(x)) == width and len(set(y)) == len(lat)
            plane = np.full(shape=(width // 2, width), fill_value=np.nan)
            plane[np.ix_(y, x)] = values
            valid = np.isfinite(plane)
            coded = np.where(valid, np.rint(plane * 10) + 14000, 65535)
            assert coded[valid].max() < 65535 and coded[valid].min() >= 0
            assert np.max(abs((coded[valid] - 14000) / 10 - plane[valid])) <= 0.050001
            packed(path="carbon/" + key + ".bin", values=coded)
            print(
                key, int(valid.sum()), "cells", plane[valid].min(), plane[valid].max()
            )


def run() -> None:
    data: Numbers = {}
    original: dict[str, str] = {}
    world = fossil(data=data, original=original)
    land(data=data, original=original)
    balance(world=world)
    for gas in ["ch4", "n2o"]:
        inventories(data=data, original=original, gas=gas)
    # Population is only a denominator here. Keep it confined to years
    # where its matching national fossil total or consumption estimate exists.
    for panel in data.values():
        if "people" in panel:
            people = panel.pop("people")
            matched = {
                y: v
                for y, v in people.items()
                if y in panel.get("territorial", {})
                or y in panel.get("consumption", {})
            }
            if matched:
                panel["people"] = matched
    assert set(original) == set(data)
    book(
        name="emissions",
        numbers=data,
        definitions=DEFINITIONS,
        flags=FLAGS,
        original=original,
    )
    grids()


if __name__ == "__main__":
    run()
