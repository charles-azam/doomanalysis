# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy", "h5py"]
# ///
"""Surface climatology, commercial port coordinates and Norway's site register.
These are independent context. They are never substituted into the Gentry model.
Run with 'uv run scripts/resources/sea_access.py' before aquaculture.py.
"""

import csv
import gzip
import hashlib
import re
from datetime import datetime
from pathlib import Path

import h5py
import numpy as np
from sources import ARCHIVE, PUBLIC, source, write

FILES = {
    "noaa-sea.nc": (
        "https://downloads.psl.noaa.gov/Datasets/noaa.oisst.v2.highres/sst.mon.ltm.1991-2020.nc",
        "5bcb7c974b5e440466d477d209b02fa538a41f173cebe9611ab6e729c130c346",
    ),
    "ports.csv": (
        "https://portwatch.imf.org/api/download/v1/items/acc668d199d1472abaaf2467133d4ca4/csv?redirect=true&layers=0",
        "cb40a1877990d4f6f045823319420d9d82e670d15d2336813dac06fde4e654a6",
    ),
    "fishdir-register.csv": (
        "https://api.fiskeridir.no/pub-aqua/api/v1/dump/new-legacy-csv-file",
        "a32851224cadf8ce4f4d61384f6877adef66ab41af96fb2b4b2d285d3c126826",
    ),
}


def pinned(*, name: str) -> Path:
    url, digest = FILES[name]
    # The shipping importer also keeps a snapshot one directory above.
    if name == "ports.csv" and not (ARCHIVE / name).exists() and (ARCHIVE.parent / name).exists():
        name = "../ports.csv"
    return source(name=name, url=url, digest=digest)


def packed(*, name: str, values: np.ndarray) -> None:
    assert values.ndim == 2 and values.shape[0] * 2 == values.shape[1]
    assert values.min() >= 0 and values.max() <= 65535
    path = PUBLIC / (name + ".bin")
    data = values.astype("<u2").tobytes()
    path.write_bytes(gzip.compress(data, compresslevel=8, mtime=0))
    print(name, values.shape, hashlib.sha256(data).hexdigest(), path.stat().st_size)


def sea_temperature() -> None:
    with h5py.File(pinned(name="noaa-sea.nc")) as grid:
        assert np.allclose(grid["lat"][:], np.arange(-89.875, 90, 0.25))
        assert np.allclose(grid["lon"][:], np.arange(0.125, 360, 0.25))
        raw = np.roll(grid["sst"][:][:, ::-1], 720, axis=2)
        complete = np.roll(grid["valid_yr_count"][:][:, ::-1], 720, axis=2) == 30
    assert raw.shape == (12, 720, 1440)
    assert np.array_equal(complete, raw >= -3)
    assert np.all(complete == complete[:1]) and raw.max() < 36
    ocean = complete[0]
    assert ocean.sum() == 691_150
    for name, pick in [("cold", np.argmin), ("warm", np.argmax)]:
        # Keep the first month of ties, before rounding. Cold and warm refer to
        # long term monthly means, not daily extremes or a range within one year.
        month = pick(raw, axis=0)
        temp = np.take_along_axis(raw, month[None], axis=0)[0]
        safe = np.where(ocean, temp, 0).astype(np.float64)
        code = np.rint((safe + 3) * 10) * 12 + month
        packed(name="sea-" + name, values=np.where(ocean, code, 65535))


def commercial_ports() -> None:
    with pinned(name="ports.csv").open(newline="", encoding="utf-8-sig") as file:
        rows = list(csv.DictReader(file))
    # Retain no vessel counts or cargo estimates. The displayed km are our own
    # spherical distance to the nearest point in the ports layer.
    items = []
    for r in sorted(rows, key=lambda r: r["portid"]):
        lon, lat = round(float(r["lon"]), 6), round(float(r["lat"]), 6)
        assert abs(lon) <= 180 and abs(lat) <= 90 and re.fullmatch(r"[a-f0-9]{32}", r["pageid"])
        items.append({"name": r["portname"], "country": r["ISO3"], "point": [lon, lat], "page": r["pageid"]})
    assert len({r["page"] for r in items}) == len(items) == 2071
    write(path=PUBLIC / "sea-ports.json", data=items)


def salmon_sites() -> list[dict]:
    # Norwegian Directorate of Fisheries NLOD. Kilde: Fiskeridirektoratet.
    # No holder identifiers, permit numbers, people or contact information.
    sites = {}
    asof = datetime(2026, 12, 21)
    with pinned(name="fishdir-register.csv").open(newline="", encoding="utf-8-sig") as file:
        vintage = file.readline().split(";")[0].strip()
        assert vintage == "AKVAKULTURTILLATELSER PR. 21-12-2026"
        n = 0
        for r in csv.DictReader(file, delimiter=";"):
            if not (
                r["FORMÅL"] == "KOMMERSIELL"
                and r["ART"] == "Laks"
                and r["VANNMILJØ"] == "SALT"
                and r["LOK_PLASS"] in ("SJØ", "HAV")
                and "MATFISK" in r["PRODUKSJONSFORM"]
                and r["LOK_ENHET"] == "TN"
            ):
                continue
            if any(
                r[k] and datetime.strptime(r[k], "%d-%m-%Y") < asof for k in ["TIDSBEGRENSET", "UTGÅR_DATO"]
            ):
                continue
            n += 1
            id = r["LOK_NR"]
            cap = float(r["LOK_KAP"])
            lon, lat = float(r["Ø_GEOWGS84"]), float(r["N_GEOWGS84"])
            assert 4 < lon < 32 and 57 < lat < 72 and cap > 0 and cap.is_integer()
            row = {
                "id": id,
                "name": r["LOK_NAVN"].title(),
                "county": r["LOK_FYLKE"].title().replace(" Og ", " og "),
                "municipality": r["LOK_KOM"].title().replace(" Og ", " og "),
                "point": [lon, lat],
                "cap": int(cap),
                "area": int(r["PROD_OMR"]) if r["PROD_OMR"] else None,
            }
            assert datetime.strptime(r["TILDELINGSTIDSPUNKT"], "%d-%m-%Y") <= asof
            assert id not in sites or sites[id] == row
            sites[id] = row
    assert len(sites) == 957 and n == 6704
    assert {row["area"] for row in sites.values()} == set(range(1, 14))
    return [sites[k] for k in sorted(sites, key=int)]


if __name__ == "__main__":
    sea_temperature()
    commercial_ports()
