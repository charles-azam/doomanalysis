# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""IHFC observed terrestrial heat flow, one reading per published parent ID."""

import csv
import gzip
import sys
from array import array
from collections import defaultdict
from io import TextIOWrapper
from math import floor, isfinite
from statistics import median
from zipfile import ZipFile

from sources import DEST, PUBLIC, source, write

URL = "https://datapub.gfz-potsdam.de/download/10.5880.FIDGEO.2024.014-VEueRf/GHFBD-R2024_v.2026-03.zip"
CHECKSUM = "3442369abbbe3d904fc99e7acaf6cf002b94d10ee1257ee95d21b630919386d9"


def build() -> None:
    locations: dict[str, tuple[float, float, float]] = {}
    archive = source(name="heat.zip", url=URL, digest=CHECKSUM)
    with (
        ZipFile(file=archive) as z,
        TextIOWrapper(z.open("IHFC_2024_GHFDB_v.2026.03.txt"), encoding="latin-1", newline="") as file,
    ):
        header = [next(file) for _ in range(12)]
        assert "Attribution 4.0" in header[1] and "mW/m" in header[11]
        rows = csv.DictReader(file, delimiter="\t")
        count = 0
        for row in rows:
            count += 1
            q = float(row["q"])
            lat = float(row["lat_NS"])
            lon = float(row["long_EW"])
            key = row["ID_parent"]
            assert key.startswith("R24-P")
            assert isfinite(q) and -90 <= lat <= 90 and -180 <= lon <= 180
            assert locations.setdefault(key, (q, lat, lon)) == (q, lat, lon)
    assert count == 91182 and len(locations) == 71934
    cells: dict[int, list[tuple[float, int]]] = defaultdict(list)
    for k, (q, lat, lon) in locations.items():
        cell = min(179, floor(90 - lat)) * 360 + min(359, floor(180 + lon))
        cells[cell].append((q, int(k[5:])))
    medians = {k: median([q for q, i in points]) for k, points in cells.items()}
    codes = sorted(set(medians.values()))
    by_value = {q: i for i, q in enumerate(codes)}
    assert len(codes) < 65535
    details: dict[int, list[float | int]] = {}
    raw = array("H", [65535]) * (360 * 180)
    for index, group in cells.items():
        ordered = sorted(group)
        lo = ordered[0][0]
        hi = ordered[-1][0]
        ids = [ordered[(len(group) - 1) // 2][1]]
        if len(group) % 2 == 0:
            ids.append(ordered[len(group) // 2][1])
        details[index] = [len(group), lo, hi, *ids]
        raw[index] = by_value[medians[index]]
    if sys.byteorder != "little":
        raw.byteswap()
    print(len(locations), "parent records", len(cells), "observed cells", len(codes), "distinct medians")
    write(path=DEST / "heat-values.json", data=codes)
    write(path=PUBLIC / "heat.json", data=details)
    (PUBLIC / "heat.bin").write_bytes(gzip.compress(data=raw.tobytes(), mtime=0))


if __name__ == "__main__":
    build()
