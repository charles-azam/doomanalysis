"""One bilateral network per product. Preserve unavailable quantities explicitly.

BACI HS22, 2024. USDA FAS Grain World Markets and Trade, August 2023 p.18,
for milled rice and wheat-equivalent coefficients. Corn uses the HS 1005 proxy.
"""

import argparse
import csv
import io
import math
from pathlib import Path
from typing import TypedDict
from zipfile import ZipFile

from doom_pipeline.networks import dollars
from doom_pipeline.trade import SHA256, VERSION, YEAR, archive_path, save

ROOT = Path(__file__).resolve().parents[2]
GRAIN = {
    "100610": ("rice", 0.7),
    "100620": ("rice", 0.875),
    "100630": ("rice", 1.0),
    "100640": ("rice", 1.0),
    "100111": ("wheat", 1.0),
    "100119": ("wheat", 1.0),
    "100191": ("wheat", 1.0),
    "100199": ("wheat", 1.0),
    "110100": ("wheat", 1.368),
    "190430": ("wheat", 1.368),
    "190219": ("wheat", 1.368),
    "190230": ("wheat", 1.368),
    "190240": ("wheat", 1.368),
    "100510": ("maize", 1.0),
    "100590": ("maize", 1.0),
}
# Reconciled dollar values in the other networks. Never combine with tonnes.
VALUE = {"270900": "oil", "271111": "lng", "310210": "urea",
         "854143": "solar", "300431": "insulin", "740311": "copper",
         "854231": "processors", "848620": "equipment", "854232": "memory"}


class Corridor(TypedDict):
    routes: list[tuple[str, str, float]]
    missing: list[tuple[str, str, str]]
    unit: str


def equivalent(*, hs: str, weight: str) -> float | None:
    if weight in ("", "NA"):
        return None
    qty = float(weight)
    if not math.isfinite(qty) or qty < 0:
        raise ValueError(f"Bad quantity {weight}")
    return qty * GRAIN[hs][1]


def extract(*, cache: Path) -> dict[str, Corridor]:
    with ZipFile(archive_path(cache=cache)) as source:
        with io.TextIOWrapper(source.open(f"country_codes_V{VERSION}.csv"), encoding="utf-8-sig") as file:
            codes = {r["country_code"]: r["country_iso3"] for r in csv.DictReader(file)}
        wanted = {k.encode("ascii") for k in (*GRAIN, *VALUE)}
        observed: set[str] = set()
        totals: dict[str, dict[tuple[str, str], float]] = {}
        missing: dict[str, list[tuple[str, str, str]]] = {}
        with source.open(f"BACI_HS22_Y{YEAR}_V{VERSION}.csv") as file:
            if file.readline().strip() != b"t,i,j,k,v,q":
                raise ValueError("Unexpected columns")
            for line in file:
                if line.split(b",", 4)[3] not in wanted:
                    continue
                year, seller, buyer, hs, value, weight = line.decode("ascii").strip().split(",")
                observed.add(hs)
                pair = codes[seller], codes[buyer]
                if int(year) != YEAR or pair[0] == pair[1]:
                    raise ValueError("Unexpected year or internal flow")
                key = GRAIN[hs][0] if hs in GRAIN else VALUE[hs]
                qty = equivalent(hs=hs, weight=weight) if hs in GRAIN else dollars(value=value)
                if qty is None:
                    missing.setdefault(key, []).append((*pair, hs))
                elif qty > 0:
                    book = totals.setdefault(key, {})
                    book[pair] = book.get(pair, 0) + qty
    if observed != set(GRAIN) | set(VALUE):
        raise ValueError(f"Missing customs codes {(set(GRAIN) | set(VALUE)) - observed}")
    return {
        key: {"routes": [(a, b, round(q, 9) if key not in VALUE.values() else round(q))
                         for (a, b), q in sorted(rows.items())],
              "missing": sorted(missing.get(key, [])),
              "unit": "USD" if key in VALUE.values() else "t"}
        for key, rows in totals.items()
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ROOT / "src/data/atlas/corridors.json")
    args = parser.parse_args()
    books = extract(cache=args.cache)
    save(path=args.output, data={"year": YEAR, "sha256": SHA256, "release": VERSION, "grain": GRAIN,
                                 "value": VALUE, "books": books})
    for key, book in sorted(books.items()):
        print(key, len(book["routes"]), len(book["missing"]))


if __name__ == "__main__":
    main()
