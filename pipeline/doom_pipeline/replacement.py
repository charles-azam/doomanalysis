"""Extract annual HS12 BACI quantities for the atlas shipment headings, 2012–2024."""

import argparse
import csv
import hashlib
import io
import math
import shutil
import urllib.request
from collections.abc import Iterable
from pathlib import Path
from zipfile import ZipFile

from doom_pipeline.scenarios import PRODUCTS, ROOT
from doom_pipeline.trade import save

RELEASE = "202601"
ARCHIVE = f"BACI_HS12_V{RELEASE}.zip"
DOWNLOAD = f"https://www.cepii.fr/DATA_DOWNLOAD/baci/data/{ARCHIVE}"
SHA256 = "2dd0dd6174f11e9fc33b9bacf001d50c1913dbfeed9cba30876a1668b2b75bf9"
type Route = tuple[str, str, int | None, int]
type Panel = dict[str, list[Route]]


def archive_path(*, cache: Path) -> Path:
    cache.mkdir(parents=True, exist_ok=True)
    target = cache / ARCHIVE
    path = target if target.is_file() else target.with_suffix(".part")
    if path != target:
        with urllib.request.urlopen(DOWNLOAD, timeout=300) as response, path.open("wb") as file:
            shutil.copyfileobj(response, file)
    with path.open("rb") as file:
        if hashlib.file_digest(file, "sha256").hexdigest() != SHA256:
            raise ValueError(f"{path} differs from the reviewed HS12 release")
    if path != target:
        path.replace(target)
    return target


def thousand(*, value: bytes) -> int:
    amount = float(value) * 1000
    if not math.isclose(round(amount), amount, rel_tol=0, abs_tol=0.0001):
        raise ValueError(f"Check precision of {value}")
    return round(amount)


def extract(*, rows: Iterable[bytes], year: int, codes: dict[bytes, str]) -> Panel:
    panel: Panel = {p: [] for p in PRODUCTS}
    expected = str(year).encode("ascii")
    selected = {p.encode("ascii"): p for p in PRODUCTS}
    for line in rows:
        date, exporter, importer, hs6, value, quantity = line.split(b",")
        if hs6 not in selected:
            continue
        origin, buyer = codes[exporter], codes[importer]
        quantity = quantity.strip()
        kg = None if quantity in (b"", b"NA") else thousand(value=quantity)
        usd = thousand(value=value)
        if date != expected or origin == buyer or usd <= 0 or (kg is not None and kg < 0):
            raise ValueError(f"Unexpected datum {line}")
        panel[selected[hs6]].append((origin, buyer, kg, usd))
    for routes in panel.values():
        if len(routes) != len({(a, b) for a, b, _, _ in routes}):
            raise ValueError("Repeated route")
        routes.sort()
    return panel


def generate(*, cache: Path, output: Path) -> None:
    years: dict[int, Panel] = {}
    with ZipFile(archive_path(cache=cache)) as source:
        with io.TextIOWrapper(source.open(f"country_codes_V{RELEASE}.csv"), encoding="utf-8-sig") as file:
            codes = {row["country_code"].encode("ascii"): row["country_iso3"] for row in csv.DictReader(file)}
        with io.TextIOWrapper(source.open(f"product_codes_HS12_V{RELEASE}.csv"), encoding="utf-8-sig") as file:
            names = {row["code"]: row["description"] for row in csv.DictReader(file) if row["code"] in PRODUCTS}
        if set(names) != set(PRODUCTS):
            raise ValueError("HS classification mismatch")
        for year in range(2012, 2025):
            with source.open(f"BACI_HS12_Y{year}_V{RELEASE}.csv") as data:
                if data.readline().strip() != b"t,i,j,k,v,q":
                    raise ValueError("Unexpected columns")
                years[year] = extract(rows=data, year=year, codes=codes)
            if not all(years[year].values()):
                raise ValueError(f"Missing product in {year}")
            print(year, sum(map(len, years[year].values())), "routes", flush=True)
    output.parent.mkdir(exist_ok=True, parents=True)
    save(path=output, data={"release": RELEASE, "url": DOWNLOAD, "sha256": SHA256, "labels": names, "years": years})


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ROOT / "src/data/atlas/replacement.json")
    args = parser.parse_args()
    generate(cache=args.cache, output=args.output)


if __name__ == "__main__":
    main()
