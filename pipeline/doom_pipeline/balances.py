"""Reproduce the atlas's physical flows from pinned, public statistical releases."""

import argparse
import csv
import hashlib
import io
import json
import math
import urllib.request
from dataclasses import dataclass, field
from pathlib import Path
from typing import NotRequired, TypedDict
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "src/data/atlas/balances.json"
RETRIEVED = "2026-12-11"
ENERGY_URL = "https://ember-energy.org/data/yearly-electricity-data/"
FBS_URL = "https://www.fao.org/faostat/en/#data/FBS"
RFN_URL = "https://www.fao.org/faostat/en/#data/RFN"
WATER_URL = "https://data.worldbank.org/indicator/ER.H2O.FWTL.K3"
EIA_URL = "https://www.eia.gov/international/data/"
WATER_FIELDS = {
    "ER.H2O.FWTL.K3": "withdrawals", "ER.H2O.FWAG.ZS": "agricultureShare",
    "ER.H2O.FWDM.ZS": "domesticShare", "ER.H2O.FWIN.ZS": "industryShare", "ER.H2O.INTR.K3": "internal",
}
CITATIONS = [
    f"Ember. 2026. Yearly Electricity Data, 1 December. Accessed on 11 December 2026. {ENERGY_URL} Licence: CC BY 4.0.",
    f"FAO. 2026. FAOSTAT: Food Balances (2010-). Accessed on 11 December 2026. {FBS_URL} Licence: CC BY 4.0.",
    f"FAO. 2026. FAOSTAT: Fertilizers by Nutrient. Accessed on 11 December 2026. {RFN_URL} Licence: CC BY 4.0.",
    f"FAO. 2026. AQUASTAT via World Bank, World Development Indicators. Accessed on 11 December 2026. {WATER_URL} Licence: CC BY 4.0.",
    f"U.S. Energy Information Administration. International Energy Statistics, November–December 2026. Accessed on 11 December 2026. {EIA_URL}",
]


@dataclass(frozen=True)
class Snapshot:
    file: str
    url: str
    release: str
    sha256: str


DOWNLOADS = (
    Snapshot(file="primaryenergy.csv", url=EIA_URL + "csv/primaryenergy_annual.csv",
             release="2026-11-18", sha256="7d8cab570de2d97fae04538b318cf174642af926a79838124371853c8d328d3c"),
    Snapshot(file="naturalgas.csv", url=EIA_URL + "csv/naturalgas_annual.csv",
             release="2026-11-18", sha256="d8e4e93d9beb91d0af496d20cda0ce883ccea13f985e55e8e96d91cabeca7ae5"),
    Snapshot(file="petroleum.csv", url=EIA_URL + "csv/petroleum_annual.csv",
             release="2026-12-03", sha256="3d4081b529f8a1d626ea7ad066abb58ca39c91695b633f951c30be2c2e72d979"),
    Snapshot(file="electricity.csv", url="https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv",
             release="2026-12-01", sha256="130295933e12e7918c64a998b71aef07e7c139d470b1c0f520a937a1767b3f81"),
    Snapshot(file="food.zip", url="https://bulks-faostat.fao.org/production/FoodBalanceSheets_E_All_Data_(Normalized).zip",
             release="2026-11-23", sha256="0543004bacfcb0edef6637febb836a082828bf5016f86e3da735ff2734d2751a"),
    Snapshot(file="fertilizers.zip", url="https://bulks-faostat.fao.org/production/Inputs_FertilizersNutrient_E_All_Data_(Normalized).zip",
             release="2026-07-30", sha256="6cf684dd5366d96fd8554b626dd3a60d57f8ac5c8a7775394334d52ec3a498ae"),
    Snapshot(file="water.json", url=f"https://api.worldbank.org/v2/country/all/indicator/{';'.join(WATER_FIELDS)}?source=2&date=2010:2026&format=json&per_page=30000",
             release="2026-11-11", sha256="01d3d93b1d1eeb4623862cec45f2559c1af8cab494063247c4fa7142c436bf80"),
)


def cached(*, directory: Path, source: Snapshot) -> Path:
    path = directory / source.file
    if not path.exists():
        directory.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(source.url, timeout=300) as response:
            data = response.read()
        digest = hashlib.sha256(data).hexdigest()
        if digest != source.sha256:
            raise ValueError(f"{path.name} has changed to {digest}. Review the release before updating the snapshot.")
        path.write_bytes(data)
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != source.sha256:
            raise ValueError(f"Checksum mismatch for {path}")
    return path


class Reading(TypedDict):
    year: int
    values: dict[str, float]
    status: NotRequired[dict[str, str]]
    flags: NotRequired[list[str]]


class Term(TypedDict):
    id: str
    name: str
    formula: NotRequired[str]
    unit: NotRequired[str]


def term(*, key: str, name: str, unit: str = "", formula: str = "") -> Term:
    row: Term = {"id": key, "name": name}
    if unit:
        row["unit"] = unit
    if formula:
        row["formula"] = formula
    return row


@dataclass
class Atlas:
    countries: dict[str, dict[str, Reading]] = field(default_factory=dict)
    systems: list[dict[str, object]] = field(default_factory=list)
    world_primary_tj: dict[int, float] = field(default_factory=dict)

    def store(self, *, code: str, system: str, reading: Reading) -> None:
        if not all(math.isfinite(v) for v in reading["values"].values()):
            raise ValueError(f"Invalid value in {code} {system}")
        target = self.countries.setdefault(code, {})
        if system in target:
            raise ValueError(f"Duplicate observation for {code} {system}")
        target[system] = reading


def net_trade(*, values: dict[str, float], denominator: str | None = None) -> None:
    if "imports" in values and "exports" in values:
        values["netImports"] = values["imports"] - values["exports"]
    if denominator and "netImports" in values and values.get(denominator, 0) > 0:
        values["netShare"] = values["netImports"] / values[denominator] * 100


POWER = {
    "Total generation": "generation", "Net imports": "netImports", "Demand": "demand",
    "Fossil": "fossil", "Renewables": "renewables", "Nuclear": "nuclear", "Coal": "coal",
    "Gas": "gas", "Other fossil": "otherFossil", "Hydro": "hydro", "Wind": "wind", "Solar": "solar",
    "Bioenergy": "bioenergy", "Other renewables": "otherRenewables",
}


def electricity(*, path: Path, atlas: Atlas, codes: set[str]) -> dict[str, list[Reading]]:
    terms = [term(key=key, name=name) for name, key in POWER.items()]
    terms.insert(3, term(key="netShare", name="Net imports / demand", unit="%", formula="100 × net imports ÷ demand"))
    terms += [term(key="capacity", name="Installed capacity", unit="GW"), term(key="intensity", name="Emissions intensity", unit="g CO₂e/kWh")]
    atlas.systems.append({
        "id": "electricity", "name": "Electricity", "group": "energy", "unit": "TWh",
        "source": "Ember · Yearly Electricity Data", "url": ENERGY_URL, "terms": terms,
        "definition": "Demand equals generation plus net imports. Negative net imports mean net exports. Fossil and renewables include the fuels listed below.",
    })
    by_year: dict[tuple[str, int], dict[str, float]] = {}
    with path.open(encoding="utf-8-sig", newline="") as stream:
        for record in csv.DictReader(stream):
            code = "WLD" if record["Area"] == "World" else record["ISO 3 code"]
            term_id = POWER.get(record["Electricity source"])
            if code not in codes or term_id is None or not record["Generation (TWh)"]:
                continue
            values = by_year.setdefault((code, int(record["Year"])), {})
            if term_id in values:
                raise ValueError(f"Duplicate generation from {term_id} in {code}")
            values[term_id] = float(record["Generation (TWh)"])
            if term_id == "generation":
                for metric, column in (("capacity", "Capacity (GW)"), ("intensity", "Emissions intensity (gCO2e/kWh)")):
                    if record[column]:
                        values[metric] = float(record[column])
    history: dict[str, list[Reading]] = {}
    for (code, year), values in sorted(by_year.items()):
        if not {"generation", "demand"} <= values.keys():
            continue
        if "netImports" in values and abs(values["generation"] + values["netImports"] - values["demand"]) > 0.002:
            raise ValueError(f"Demand does not reconcile for {code} {year}")
        net_trade(values=values, denominator="demand")
        if not all(math.isfinite(value) for value in values.values()):
            raise ValueError(f"Invalid electricity in {code} {year}")
        history.setdefault(code, []).append({"year": year, "values": values})
    for code, records in history.items():
        atlas.store(code=code, system="electricity", reading=records[-1])
    return history


def water(*, path: Path, atlas: Atlas, codes: set[str]) -> None:
    meta, rows = json.loads(path.read_bytes())
    if meta["pages"] != 1 or len(rows) != meta["total"]:
        raise ValueError("Incomplete AQUASTAT query")
    sectors = ("agriculture", "industry", "domestic")
    terms = [term(key="withdrawals", name="Freshwater withdrawals")]
    for sector in sectors:
        terms += [term(key=sector + "Share", name=sector.title() + " share", unit="%"),
                  term(key=sector, name=sector.title() + " withdrawals", formula=f"Withdrawals × {sector} share ÷ 100")]
    terms.append(term(key="internal", name="Internal renewable resources"))
    atlas.systems.append({
        "id": "water", "name": "Fresh water", "group": "water", "unit": "km³",
        "source": "FAO AQUASTAT via World Bank", "url": WATER_URL, "terms": terms,
        "definition": "Annual withdrawals by sector. Internal resources are long-run average flows generated within the country. They exclude incoming rivers.",
    })
    by_year: dict[tuple[str, int], dict[str, float]] = {}
    for row in rows:
        code = row["countryiso3code"]
        if code not in codes or row["value"] is None:
            continue
        values = by_year.setdefault((code, int(row["date"])), {})
        key = WATER_FIELDS[row["indicator"]["id"]]
        if key in values:
            raise ValueError(f"Duplicate freshwater data for {code}")
        values[key] = row["value"]
    for (code, year), values in sorted(by_year.items(), reverse=True):
        if "water" in atlas.countries.get(code, {}) or "withdrawals" not in values:
            continue
        reading: Reading = {"year": year, "values": values}
        shares = {s: values[s + "Share"] for s in sectors if s + "Share" in values}
        total = sum(shares.values())
        if (any(v < 0 or v > 100 for v in shares.values()) or total > 100.1
                or (len(shares) == len(sectors) and total < 99.9)):
            reading["flags"] = ["Published sector shares conflict with the total. Sector volumes withheld."]
        else:
            for sector, share in shares.items():
                values[sector] = values["withdrawals"] * share / 100
        atlas.store(code=code, system="water", reading=reading)


FOODS = {
    "2511": "wheat", "2905": "cereals", "2807": "rice", "2514": "maize", "2531": "potatoes",
    "2911": "pulses", "2943": "meat", "2948": "milk", "2918": "vegetables", "2919": "fruit",
    "2914": "oils", "2555": "soybeans", "2901": "diet",
}
NUTRIENTS = {"3102": "nitrogen", "3103": "phosphate", "3104": "potash"}
ELEMENTS = {
    "5511": "production", "5611": "imports", "5911": "exports", "5072": "stocks", "5301": "supply",
    "5142": "food", "5521": "feed", "5527": "seed", "5123": "losses", "5131": "processing",
    "5154": "other", "5171": "tourist", "5170": "residual", "664": "kcal", "674": "protein",
    "684": "fat", "645": "perCapita", "5510": "production", "5610": "imports", "5910": "exports", "5157": "use",
}
FOOD_UNITS = {"kcal": "kcal/cap/d", "protein": "g/cap/d", "fat": "g/cap/d", "perCapita": "kg/cap"}
TRADE = [term(key="production", name="Production"), term(key="imports", name="Imports"), term(key="exports", name="Exports")]
NET = term(key="netImports", name="Net imports", formula="Imports − exports")
NUTRITION = [term(key="kcal", name="Energy supply", unit="kcal/person/day"),
             term(key="protein", name="Protein supply", unit="g/person/day"), term(key="fat", name="Fat supply", unit="g/person/day")]
FOOD_TERMS = [
    *TRADE, term(key="stocks", name="Change in stocks"), term(key="supply", name="Domestic supply"), NET,
    term(key="netShare", name="Net imports / supply", unit="%", formula="100 × (imports − exports) ÷ domestic supply"),
    term(key="food", name="Food"), term(key="feed", name="Animal feed"), term(key="seed", name="Seed"), term(key="losses", name="Losses"),
    term(key="processing", name="Processing"), term(key="other", name="Other uses"), term(key="tourist", name="Tourist consumption"),
    term(key="residual", name="FAO residual"), term(key="perCapita", name="Food per person", unit="kg/person/year"), *NUTRITION,
]
STATUS = {"A": "official", "I": "imputed", "E": "estimated", "P": "provisional", "X": "external"}


def check_food(*, values: dict[str, float]) -> None:
    """Five independently rounded mass terms can differ by up to 2.5 thousand tonnes."""
    if {"production", "imports", "exports", "stocks", "supply"} <= values.keys():
        difference = values["production"] + values["imports"] - values["exports"] - values["stocks"] - values["supply"]
        if abs(difference) > 2.5:
            raise ValueError(f"Food supply fails reconciliation by {difference} thousand tonnes")


def fao(*, path: Path, atlas: Atlas, areas: dict[str, str], fertilizer: bool) -> None:
    collected: dict[str, dict[str, Reading]] = {}
    names: dict[str, str] = {}
    with ZipFile(path) as archive:
        (member,) = [name for name in archive.namelist() if name.endswith("_(Normalized).csv")]
        with archive.open(member) as binary:
            # Drop older rows before CSV conversion. These pinned files have one line per record.
            lines = (line.decode("latin-1") for line in binary if b'"2024","2024"' in line)
            for record in csv.reader(lines):
                # The fertilizer extract lacks the extra "Item Code (FBS)" column.
                code = areas.get(record[1].removeprefix("'"))
                item = record[3]
                key = ELEMENTS.get(record[-8])
                if code is None or key is None or record[-2] in ("L", "M") or not record[-3]:
                    continue
                unit = "t" if fertilizer else FOOD_UNITS.get(key, "1000 t")
                if record[-4] != unit or record[-5] != "2024" or record[-2] not in STATUS:
                    raise ValueError(f"Unexpected FAOSTAT row {record}")
                names[item] = record[-9]
                reading = collected.setdefault(item, {}).setdefault(code, {"year": 2024, "values": {}, "status": {}})
                if key in reading["values"]:
                    raise ValueError(f"Duplicate {key} for {item} in {code}")
                reading["values"][key] = float(record[-3])
                reading["status"][key] = record[-2]
    featured = list(NUTRIENTS if fertilizer else FOODS)
    for item in sorted(names, key=lambda x: (featured.index(x) if x in featured else len(featured), names[x])):
        aggregate = item.startswith("29")
        if fertilizer:
            system = NUTRIENTS[item]
            name = {"3102": "Nitrogen (N)", "3103": "Phosphate (P₂O₅)", "3104": "Potash (K₂O)"}[item]
            terms = [*TRADE, NET, term(key="use", name="Agricultural use")]
            definition = "Fertiliser flows by nutrient. Stock changes and non-farm uses can separate apparent supply from agricultural use."
        else:
            system = FOODS.get(item, f"fbs-{item}")
            name = "Dietary supply" if system == "diet" else names[item].replace(";", ",")
            if item in ("2744", "2848", "2899"):
                name += " (product)"
            terms = NUTRITION if item in ("2901", "2941", "2903") else FOOD_TERMS
            definition = ("Food available per person before household waste." if terms is NUTRITION else
                          "Domestic supply ≈ production + imports − exports − stock growth. Net imports can exceed supply during stock building. Food is availability before household waste.")
            if aggregate:
                definition += " This group overlaps individual products."
        seen: set[str] = set()
        for code, reading in collected[item].items():
            values = reading["values"]
            if not fertilizer:
                check_food(values=values)
            net_trade(values=values, denominator=None if fertilizer else "supply")
            if code == "WLD":
                # International discrepancies in reported exports and imports do not mean the planet imports food.
                values.pop("netImports", None)
                values.pop("netShare", None)
            seen.update(values)
            flags = [label for status, label in STATUS.items() if status in reading["status"].values()]
            reading["flags"] = ["FAO values · " + ", ".join(flags)]
            if values.get("supply", 0) < 0:
                reading["flags"].append("FAO reports negative apparent supply. The trade share is undefined.")
            if code == "WLD" and "imports" in values and "exports" in values and values["imports"] != values["exports"]:
                reading["flags"].append("Reported world imports and exports differ. Global net trade withheld.")
            atlas.store(code=code, system=system, reading=reading)
        if seen - {t["id"] for t in terms}:
            raise ValueError(f"Unmapped term in {item}")
        atlas.systems.append({
            "id": system, "name": name, "group": "materials" if fertilizer else "food",
            "source": "FAO · Fertilizers by Nutrient" if fertilizer else "FAO · Food Balances",
            "url": RFN_URL if fertilizer else FBS_URL, "item": item, "aggregate": aggregate,
            "unit": "t" if fertilizer else ("kcal/person/day" if terms is NUTRITION else "thousand t"),
            "terms": [t for t in terms if t["id"] in seen], "definition": definition,
        })


def energy(*, files: dict[str, Path], atlas: Atlas, iso: list[list[str]]) -> None:
    # FIPS codes are not ISO2 (for example, CG denotes Congo-Kinshasa). Match names.
    labels: dict[str, str | list[str]] = json.loads(
        (ROOT / "node_modules/i18n-iso-countries/langs/en.json").read_bytes()
    )["countries"]
    names = {name: row[1] for row in iso for name in (
        [labels[row[0]]] if isinstance(labels[row[0]], str) else labels[row[0]]
    )}
    names.update({
        "The Bahamas": "BHS", "Burma": "MMR", "Brunei": "BRN", "Congo-Brazzaville": "COG",
        "Congo-Kinshasa": "COD", "Cabo Verde": "CPV", "Falkland Islands": "FLK", "Micronesia": "FSM",
        "Gambia, The": "GMB", "Laos": "LAO", "Macau": "MAC", "Moldova": "MDA", "Palestinian Territories": "PSE",
        "Syria": "SYR", "Turkiye": "TUR", "Saint Vincent/Grenadines": "VCT", "British Virgin Islands": "VGB",
        "U.S. Virgin Islands": "VIR", "World": "WLD", "Kosovo": "XKX",
    })
    production = term(key="production", name="Production")
    consumption = term(key="consumption", name="Consumption")
    difference = term(key="gap", name="Consumption less production", formula="Consumption − production")
    coverage = term(key="coverage", name="Production / consumption", unit="%", formula="100 × production ÷ consumption")
    for system, title, unit, terms, definition in (
        ("primary", "Primary energy", "TJ", [production, consumption, difference, coverage],
         "All sources before conversion. Trade, stocks and accounting differences contribute to the gap."),
        ("gas", "Dry natural gas", "billion m³", [*TRADE, NET, consumption,
         term(key="netShare", name="Net imports / consumption", unit="%", formula="100 × net imports ÷ consumption")],
         "Dry gas after processing. Stock movements and statistical differences can separate supply from consumption."),
        ("coal", "Coal", "quadrillion Btu", [production, consumption, difference, coverage],
         "Energy contained in coal. Trade, stocks and accounting differences contribute to the gap."),
        ("oil", "Petroleum and other liquids", "thousand barrels/day",
         [term(key="production", name="Total liquids production"), term(key="crude", name="Crude oil and lease condensate"),
          term(key="refining", name="Refinery processing gain")],
         "Annual average output. Total liquids include crude oil, natural gas plant liquids, other liquids and refinery processing gain."),
    ):
        atlas.systems.append({"id": system, "name": title, "unit": unit, "group": "energy",
                              "source": "U.S. EIA · International Energy Statistics", "url": EIA_URL,
                              "terms": terms, "definition": definition})
    products = {
        ("primary energy", "TJ"): ("primary", 2024), ("coal", "QBTU"): ("coal", 2024),
        ("dry natural gas", "BCM"): ("gas", 2025),
        ("total petroleum and other liquids", "MBPD"): ("oil", 2025),
        ("crude oil including lease condensate", "MBPD"): ("oil", 2025),
        ("refinery processing gain", "MBPD"): ("oil", 2025),
    }
    collected: dict[tuple[str, str], Reading] = {}
    for file in ("primaryenergy.csv", "naturalgas.csv", "petroleum.csv"):
        with files[file].open(encoding="utf-8-sig", newline="") as stream:
            for row in csv.DictReader(stream):
                selected = products.get((row["PRODUCT"], row["UNIT"]))
                if not selected or row["SOURCE_NAME"] != "Energy Information Administration, United States":
                    continue
                system, year = selected
                record_year = int(row["DATE"][-4:])
                if row["GEOGRAPHY"] == "World" and system == "primary" and row["ACTIVITY"] == "consumption":
                    atlas.world_primary_tj[record_year] = float(row["DATAVALUE_UNROUNDED"])
                if record_year != year or row["GEOGRAPHY"] in {"Wake Island", "Netherlands Antilles", "U.S. Pacific Islands"}:
                    continue
                code = names[row["GEOGRAPHY"].strip()]
                key = {"crude oil including lease condensate": "crude", "refinery processing gain": "refining"}.get(
                    row["PRODUCT"], row["ACTIVITY"])
                reading = collected.setdefault((code, system), {"year": year, "values": {}, "flags": ["EIA estimates"]})
                if key in reading["values"]:
                    raise ValueError(f"Duplicate {key} for {system} in {code}")
                reading["values"][key] = float(row["DATAVALUE_UNROUNDED"])
    for (code, system), reading in collected.items():
        values = reading["values"]
        if system in {"primary", "coal"} and "consumption" in values and "production" in values:
            values["gap"] = values["consumption"] - values["production"]
            if values["consumption"] > 0:
                values["coverage"] = values["production"] / values["consumption"] * 100
        if system == "gas" and code != "WLD":
            net_trade(values=values, denominator="consumption")
        if system == "oil" and values.get("production", 0) < 0:
            reading["flags"].append("EIA includes refinery volume losses in this negative total.")
        atlas.store(code=code, system=system, reading=reading)


def build(*, directory: Path) -> Atlas:
    files = {s.file: cached(directory=directory, source=s) for s in DOWNLOADS}
    iso: list[list[str]] = json.loads((ROOT / "node_modules/i18n-iso-countries/codes.json").read_bytes())
    areas = {row[2]: row[1] for row in iso}
    areas["001"] = "WLD"
    codes = set(areas.values()) | {"XKX"}
    atlas = Atlas()
    electricity(path=files["electricity.csv"], atlas=atlas, codes=codes)
    energy(files=files, atlas=atlas, iso=iso)
    water(path=files["water.json"], atlas=atlas, codes=codes)
    fao(path=files["fertilizers.zip"], atlas=atlas, areas=areas, fertilizer=True)
    fao(path=files["food.zip"], atlas=atlas, areas=areas, fertilizer=False)
    return atlas


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--out", type=Path, default=OUTPUT)
    args = parser.parse_args()
    atlas = build(directory=args.cache)
    if not {"FRA", "EGY", "WLD"} <= atlas.countries.keys() or len(atlas.systems) < 100:
        raise ValueError("Incomplete geographical or product coverage")
    result = {"systems": atlas.systems, "countries": atlas.countries, "citations": CITATIONS, "worldPrimaryTJ": atlas.world_primary_tj,
              "retrieved": RETRIEVED, "sources": [vars(s) for s in DOWNLOADS]}
    args.out.parent.mkdir(exist_ok=True, parents=True)
    args.out.write_text(json.dumps(result, sort_keys=True, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n")
    print(f"{len(atlas.systems)} balances across {len(atlas.countries)} places including WLD")


if __name__ == "__main__":
    main()
