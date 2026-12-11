"""Reproduce the observed shipment network for conditional trade experiments."""

import argparse
import csv
import io
from pathlib import Path
from typing import TypedDict
from zipfile import ZipFile

from doom_pipeline.trade import SHA256, VERSION, YEAR, archive_path, save

PRODUCTS = ("100199", "100590", "100630", "120190", "100390", "100290", "270900", "270112")
ROOT = Path(__file__).resolve().parents[2]


class Market(TypedDict):
    label: str
    flows: list[tuple[str, str, float | None]]


def read_year(*, source: ZipFile, vintage: int, names: dict[str, str], codes: dict[str, str]) -> dict[str, Market]:
    markets: dict[str, Market] = {hs: {"label": names[hs], "flows": []} for hs in PRODUCTS}
    with source.open(f"BACI_HS22_Y{vintage}_V{VERSION}.csv") as data:
        if data.readline().strip() != b"t,i,j,k,v,q":
            raise ValueError("Unexpected BACI columns")
        wanted = {hs.encode("ascii") for hs in PRODUCTS}
        for line in data:
            row = line.strip().split(b",")
            if row[3] not in wanted:
                continue
            year, supplier, buyer, product, _, quantity = line.decode("ascii").strip().split(",")
            tonnes = None if quantity in ("NA", "") else float(quantity)
            if int(year) != vintage or supplier == buyer or (tonnes is not None and not 0 <= tonnes < 1e12):
                raise ValueError(f"Unexpected shipment {line}")
            markets[product]["flows"].append((codes[supplier], codes[buyer], tonnes))
    for market in markets.values():
        routes = market["flows"]
        routes.sort()
        if not routes or len({(a, b) for a, b, _ in routes}) != len(routes):
            raise ValueError("Missing or repeated route")
    return markets


def generate(*, cache: Path, output: Path) -> None:
    with ZipFile(archive_path(cache=cache)) as source:
        with io.TextIOWrapper(source.open(f"country_codes_V{VERSION}.csv"), encoding="utf-8-sig") as file:
            codes = {r["country_code"]: r["country_iso3"] for r in csv.DictReader(file)}
        with io.TextIOWrapper(source.open(f"product_codes_HS22_V{VERSION}.csv"), encoding="utf-8-sig") as file:
            names = {r["code"]: r["description"] for r in csv.DictReader(file)}
        markets = read_year(source=source, vintage=YEAR, names=names, codes=codes)
        earlier = {str(y): read_year(source=source, vintage=y, names=names, codes=codes) for y in (2022, 2023)}
    output.parent.mkdir(exist_ok=True, parents=True)
    save(path=output, data={"year": YEAR, "release": VERSION, "sha256": SHA256, "markets": markets})
    save(path=output.with_name(output.stem + "-prior.json"), data={"release": VERSION, "sha256": SHA256, "years": earlier})
    print(f"{sum(len(m['flows']) for m in markets.values())} trade rows across {len(markets)} products")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ROOT / "src/data/atlas/shipments.json")
    args = parser.parse_args()
    generate(cache=args.cache, output=args.output)


if __name__ == "__main__":
    main()
