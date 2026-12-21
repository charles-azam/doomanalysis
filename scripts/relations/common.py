"""Shared cache and deterministic output for the Societies evidence pages."""
import csv
import gzip
import io
import json
import os
import subprocess
import sys
import tempfile
from collections.abc import Iterator
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
CACHE = Path(os.environ.get("ATLAS_CACHE", Path(tempfile.gettempdir()) / "doom-atlas")) / "relations"
OUT = ROOT / "src/data/atlas/relations"
ATLAS = json.loads((ROOT / "src/data/atlas/observations.json").read_text(encoding="utf-8"))
COUNTRIES: dict[str, str] = {row["id"]: row["name"] for row in ATLAS["rows"]}


def download(*, name: str, url: str) -> Path:
    CACHE.mkdir(parents=True, exist_ok=True)
    file = CACHE / name
    if "--refresh" in sys.argv or not file.exists() or file.stat().st_size == 0:
        partial = file.with_suffix(file.suffix + ".part")
        subprocess.run(
            args=["curl", "--fail", "--location", "--retry", "2", "--max-time", "600",
                  "--show-error", "--silent", "--output", str(partial), url],
            check=True,
        )
        partial.replace(target=file)
    return file


def rows(*, path: Path, encoding: str = "utf-8-sig", member: str = "") -> Iterator[dict[str, str]]:
    with ZipFile(file=path) as archive:
        csv_file = next(file for file in archive.namelist() if file.endswith(".csv") and member in file)
        with archive.open(name=csv_file) as data, io.TextIOWrapper(data, encoding=encoding, newline="") as text:
            yield from csv.DictReader(text)


def save(*, name: str, data: object) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    encoded = json.dumps(obj=data, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode()
    file = OUT / (name + ".json.gz")
    file.write_bytes(gzip.compress(encoded, compresslevel=9, mtime=0))
    print(f"{file.name} · {len(encoded):,} bytes → {file.stat().st_size:,} compressed")
