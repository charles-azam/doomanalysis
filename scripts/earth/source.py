"""Shared file cache and encoding for Planet data preparation."""
import gzip
import json
import os
import subprocess
from collections.abc import Iterator
from pathlib import Path
from tempfile import gettempdir

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
CACHE = Path(os.environ.get("EARTH_CACHE", str(Path(gettempdir()) / "doom-atlas" / "earth")))
PUBLIC = ROOT / "public" / "atlas" / "earth"
DATA = ROOT / "src" / "data" / "atlas" / "earth"
for base in (CACHE, PUBLIC, DATA):
    base.mkdir(exist_ok=True, parents=True)


def places() -> Iterator[tuple[str, str, str]]:
    for row in json.loads((DATA.parent / "observations.json").read_text())["rows"]:
        yield row["id"], row["numeric"], row["name"]


def fetch(*, name: str, url: str) -> Path:
    location = CACHE / name
    if not location.exists():
        temp = location.with_suffix(location.suffix + ".part")
        subprocess.run(args=["curl", "--max-time", "1200", "--fail", "--retry", "3", "-LsS", "-o", str(temp), url],
                       check=True)
        temp.replace(target=location)
    return location


def packed(*, path: str, values: np.ndarray, dtype: str = "<u2") -> None:
    if dtype == "<u2":
        assert int(values.min()) >= 0 and int(values.max()) <= 65535
    file = PUBLIC / path
    file.parent.mkdir(exist_ok=True, parents=True)
    file.write_bytes(data=gzip.compress(data=values.astype(dtype=dtype).tobytes(), compresslevel=8, mtime=0))


def publish(*, path: str, data: object) -> None:
    file = PUBLIC / path
    file.parent.mkdir(exist_ok=True, parents=True)
    file.write_text(data=json.dumps(obj=data, ensure_ascii=False, allow_nan=False, separators=(",", ":"))+"\n")
