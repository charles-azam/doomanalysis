"""Annual nominal export totals by BACI supplier for the atlas HS4 headings."""

import argparse
import csv
import io
import math
from collections import defaultdict
from collections.abc import Iterable
from pathlib import Path
from zipfile import ZipFile

from doom_pipeline.trade import ESSENTIALS, SHA256, VERSION, YEAR, archive_path, save

ROOT = Path(__file__).resolve().parents[2]
type Exports = dict[str, dict[str, int]]


def totals(*, rows: Iterable[bytes], year: int, codes: dict[bytes, str], products: set[bytes]) -> Exports:
    """Sum across all destinations. No quantity filter, matching trade.py."""
    values: Exports = {hs: defaultdict(int) for hs in ESSENTIALS}
    expected = str(year).encode("ascii")
    selected = {code: code[:4].decode("ascii") for code in products if code[:4].decode("ascii") in ESSENTIALS}
    for line in rows:
        date, exporter, importer, hs6, value, _quantity = line.split(b",")
        if date != expected or hs6 not in products:
            raise ValueError(f"Unknown date or product {date} {hs6}")
        if hs6 not in selected:
            continue
        if codes[exporter] == codes[importer]:
            raise ValueError("Domestic trade")
        amount = float(value) * 1000
        usd = round(amount)
        if usd <= 0 or not math.isclose(usd, amount, rel_tol=0, abs_tol=0.0001):
            raise ValueError(f"Invalid or fractional dollar amount {value}")
        values[selected[hs6]][codes[exporter]] += usd
    return values


def generate(*, cache: Path, output: Path) -> None:
    years: dict[int, Exports] = {}
    with ZipFile(archive_path(cache=cache)) as source:
        with io.TextIOWrapper(source.open(f"country_codes_V{VERSION}.csv"), encoding="utf-8-sig") as file:
            codes = {row["country_code"].encode("ascii"): row["country_iso3"] for row in csv.DictReader(file)}
        with io.TextIOWrapper(source.open(f"product_codes_HS22_V{VERSION}.csv"), encoding="utf-8-sig") as file:
            products = {row["code"].encode("ascii") for row in csv.DictReader(file)}
        for year in (2022, 2023, YEAR):
            with source.open(f"BACI_HS22_Y{year}_V{VERSION}.csv") as data:
                if data.readline().strip() != b"t,i,j,k,v,q":
                    raise ValueError("Unexpected BACI columns")
                years[year] = totals(rows=data, year=year, codes=codes, products=products)
            if any(not row for row in years[year].values()):
                raise ValueError(f"Missing product in {year}")
            print(year, sum(map(len, years[year].values())), "exporter totals")
    output.parent.mkdir(exist_ok=True, parents=True)
    save(path=output, data={"release": VERSION, "sha256": SHA256, "years": years})


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ROOT / "src/data/atlas/analogues.json")
    args = parser.parse_args()
    generate(cache=args.cache, output=args.output)


if __name__ == "__main__":
    main()
