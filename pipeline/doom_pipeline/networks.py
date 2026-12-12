"""Read selected HS 2022 trade routes from the same BACI release as the atlas.

Values are reconciled by CEPII, in thousands of current US dollars at export
prices. Keep each route once, in integer dollars. See research/v1/chains.md.
"""

import argparse
import csv
import io
import math
from pathlib import Path
from typing import TypedDict
from zipfile import ZipFile

from doom_pipeline.trade import SHA256, VERSION, YEAR, archive_path, save

# Wafer inputs, semiconductor equipment, silicon, photovoltaic cells and modules, transformers,
# ammonia, alumina, refined copper wire, insulin, syringes and MRI equipment.
PRODUCTS = ("381800", "848620", "848640", "280461", "854142", "854143", "850423", "281410",
            "281820", "740819", "293712", "300431", "901831", "901813")
YEARS = (2022, 2023, 2024)
ROOT = Path(__file__).resolve().parents[2]


class Product(TypedDict):
    label: str
    years: dict[int, list[tuple[str, str, int]]]


def dollars(*, value: str) -> int:
    amount = float(value) * 1000
    usd = round(amount)
    if usd <= 0 or not math.isclose(usd, amount, rel_tol=0, abs_tol=0.0001):
        raise ValueError(f"Invalid or fractional dollar amount {value}")
    return usd


def read(*, source: ZipFile) -> dict[str, Product]:
    with io.TextIOWrapper(source.open(f"country_codes_V{VERSION}.csv"), encoding="utf-8-sig") as file:
        codes = {r["country_code"]: r["country_iso3"] for r in csv.DictReader(file)}
    with io.TextIOWrapper(source.open(f"product_codes_HS22_V{VERSION}.csv"), encoding="utf-8-sig") as file:
        names = {r["code"]: r["description"] for r in csv.DictReader(file)}
    products: dict[str, Product] = {hs: {"label": names[hs], "years": {}} for hs in PRODUCTS}
    wanted = {hs.encode("ascii") for hs in PRODUCTS}
    for year in YEARS:
        with source.open(f"BACI_HS22_Y{year}_V{VERSION}.csv") as data:
            if data.readline().strip() != b"t,i,j,k,v,q":
                raise ValueError("Unexpected BACI columns")
            for line in data:
                if line.split(b",", 4)[3] not in wanted:
                    continue
                date, supplier, buyer, hs, value, _ = line.decode("ascii").split(",")
                a, b = codes[supplier], codes[buyer]
                if int(date) != year or a == b:
                    raise ValueError(f"Unexpected trade route {line}")
                products[hs]["years"].setdefault(year, []).append((a, b, dollars(value=value)))
        for product in products.values():
            routes = product["years"].get(year, [])
            routes.sort()
            if not routes or len({(a, b) for a, b, _ in routes}) != len(routes):
                raise ValueError("Missing or repeated route")
    return products


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ROOT / "src/data/atlas/networks.json")
    args = parser.parse_args()
    with ZipFile(archive_path(cache=args.cache)) as source:
        products = read(source=source)
    save(path=args.output, data={"year": YEAR, "release": VERSION, "sha256": SHA256, "products": products})
    print(f"{len(products)} HS6 products across {len(YEARS)} years")


if __name__ == "__main__":
    main()
