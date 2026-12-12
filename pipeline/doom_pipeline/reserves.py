"""Extract annual USDA FAS grain balances. Run with --cache /path/to/atlas-reserves."""

import argparse
import csv
import json
from decimal import Decimal
from io import TextIOWrapper
from pathlib import Path
from zipfile import ZipFile

from doom_pipeline.balances import ROOT, Snapshot, cached

OUTPUT = ROOT / "src/data/atlas/reserves.json"
SOURCE = Snapshot(
    file="grains.zip",
    url="https://apps.fas.usda.gov/psdonline/downloads/psd_grains_pulses_csv.zip",
    release="2026-12-10",
    sha256="cf7d44ea59f618f3175456e4be22c4255c682095cd65ef380055b667a7dab500",
)
CROPS = {"0410000": ("wheat", "Wheat"), "0440000": ("maize", "Corn"), "0422110": ("rice", "Rice, Milled")}
FIELDS = {
    "020": ("opening", "Beginning Stocks"), "028": ("production", "Production"), "057": ("imports", "Imports"),
    "088": ("exports", "Exports"), "125": ("use", "Domestic Consumption"), "176": ("closing", "Ending Stocks"),
    "086": ("supply", "Total Supply"), "178": ("distribution", "Total Distribution"),
}


def crosswalk() -> dict[str, str]:
    # The USDA two-letter codes are not ISO2. Resolve names against the locked ISO dependency.
    directory = ROOT / "node_modules/i18n-iso-countries"
    iso: list[list[str]] = json.loads((directory / "codes.json").read_bytes())
    labels: dict[str, str | list[str]] = json.loads((directory / "langs/en.json").read_bytes())["countries"]
    result: dict[str, str] = {}
    for row in iso:
        aliases = labels[row[0]]
        for name in [aliases] if isinstance(aliases, str) else aliases:
            result[name] = row[1]
    result.update({
        "Brunei": "BRN", "Burma": "MMR", "Cabo Verde": "CPV", "Congo (Brazzaville)": "COG",
        "Congo (Kinshasa)": "COD", "European Union": "EU27", "Gambia, The": "GMB", "Korea, North": "PRK",
        "Korea, South": "KOR", "Laos": "LAO", "Moldova": "MDA", "Syria": "SYR",
    })
    return result


def build(*, path: Path) -> dict[str, object]:
    iso_by_name = crosswalk()
    observations: dict[tuple[str, str, int], dict[str, int]] = {}
    names: dict[str, str] = {}
    with ZipFile(path) as archive, archive.open("psd_grains_pulses.csv") as binary:
        with TextIOWrapper(binary, encoding="latin-1", newline="") as stream:
            for record in csv.DictReader(stream):
                crop = CROPS.get(record["Commodity_Code"])
                field = FIELDS.get(record["Attribute_ID"])
                year = int(record["Market_Year"])
                if not crop or not field or not 2000 <= year <= 2024:
                    continue
                name = record["Country_Name"]
                if name == "Serbia and Montenegro" or (name in {"Sudan", "South Sudan"} and year < 2012):
                    continue
                if name in {"European Union", "United Kingdom"} and year < 2016:
                    continue
                iso = iso_by_name[name]
                if (record["Commodity_Description"] != crop[1] or record["Attribute_Description"] != field[1]
                        or record["Unit_Description"] != "(1000 MT)" or record["Unit_ID"] != "08"):
                    raise ValueError(f"Unexpected definition {record}")
                value = Decimal(record["Value"])
                key = (iso, crop[0], year)
                row = observations.setdefault(key, {})
                if field[0] in row or not value.is_finite() or value < 0 or value != int(value):
                    raise ValueError(f"Invalid or duplicate record {record}")
                row[field[0]] = int(value)
                names[iso] = name
    countries: dict[str, dict[str, list[dict[str, int]]]] = {}
    empty: list[list[str | int]] = []
    for (iso, grain, year), row in sorted(observations.items()):
        if len(row) != len(FIELDS):
            raise ValueError(f"Missing field in {iso} {year} {grain}")
        total = row["opening"] + row["production"] + row["imports"]
        if not total == row.pop("supply") == row.pop("distribution") == row["use"] + row["closing"] + row["exports"]:
            raise ValueError(f"Unbalanced {iso} {grain} {year}")
        if total == 0:
            empty.append([iso, grain, year])
            continue
        series = countries.setdefault(iso, {}).setdefault(grain, [])
        if series and series[-1]["year"] == year - 1 and series[-1]["closing"] != row["opening"]:
            raise ValueError(f"Stock discontinuity {iso} {grain} {year}")
        series.append({"year": year, **row})
    return {
        "countries": countries, "names": {iso: names[iso] for iso in countries}, "excludedEmpty": empty,
        "source": {**vars(SOURCE), "retrieved": "2026-12-12", "status": "USDA estimates subject to revision"},
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--out", type=Path, default=OUTPUT)
    args = parser.parse_args()
    result = build(path=cached(directory=args.cache, source=SOURCE))
    args.out.parent.mkdir(exist_ok=True, parents=True)
    args.out.write_text(json.dumps(result, sort_keys=True, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n")
    print(f"USDA grain balances saved in {args.out}")


if __name__ == "__main__":
    main()
