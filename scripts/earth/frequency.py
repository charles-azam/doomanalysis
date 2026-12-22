# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy"]
# ///
"""Recurrence of a given threshold over two equal non-overlapping periods.
Run after exposure.py. Reuse annual grids, preserving missing observations.
"""

import argparse
import gzip

import numpy as np
from source import PUBLIC, packed

MISSING = 65535
SHAPE = 360, 720


def count(*, key: str) -> None:
    drought = key.startswith("spei")
    start = 1902 if drought else 1979
    first = 1961 if drought else 1994
    years = 30 if drought else 16
    thresholds = (1, 3, 6, 9) if drought else (1, 7, 30, 90)
    frames = np.empty((2, years, *SHAPE), dtype="<u2")
    for i, grid in enumerate(frames):
        for j in range(years):
            index = first + i * years + j - start
            raw = (PUBLIC / "exposure" / key / f"y{index}.bin").read_bytes()
            grid[j] = np.frombuffer(gzip.decompress(data=raw), dtype="<u2").reshape(
                SHAPE
            )
    complete = np.all(frames != MISSING, axis=(0, 1))
    print(key, int(complete.sum()), "cells present in both periods")
    assert complete.sum() > 35000
    for level in thresholds:
        totals = np.sum(frames >= level, axis=1)
        # Both intervals encoded in a single cell, first in the high byte.
        joined = np.where(complete, totals[0] * 256 + totals[1], MISSING)
        packed(path=f"exposure/{key}/frequency{level}.bin", values=joined)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "layers",
        nargs="+",
        choices=[
            "spei03",
            "spei12",
            "tmax35",
            "tmax40",
            "tmin25",
            "tm35low25",
            "tmrun35",
        ],
    )
    for name in parser.parse_args().layers:
        count(key=name)
