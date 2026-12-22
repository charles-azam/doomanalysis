"""Reproduce the Societies snapshots outside the site build."""

import csv
import gzip
import hashlib
import json
import os
import subprocess
import tempfile
from collections.abc import Iterator
from pathlib import Path
from typing import TypedDict

ROOT = Path(__file__).resolve().parents[2]
ATLAS = ROOT / "src/data/atlas"
CACHE = Path(os.environ.get("ATLAS_CACHE", str(Path(tempfile.gettempdir()) / "doom-atlas"))) / "society"
WPP = "https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/"


class Place(TypedDict):
    id: str
    numeric: str
    name: str


def atlas() -> list[Place]:
    return json.loads((ATLAS / "observations.json").read_text())["rows"]


def require_download(*, path: Path) -> None:
    if os.environ.get("ATLAS_CACHE_ONLY") == "1":
        raise FileNotFoundError(f"Offline import requires a cached source at {path}")


def source(*, name: str, url: str, sha: str | None = None, refresh: bool = False) -> Path:
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / name
    if refresh or not path.exists():
        require_download(path=path)
        pending = path.with_suffix(path.suffix + ".partial")
        subprocess.run(
            ["curl", "-fsSL", "--retry", "3", "-o", str(pending), url],
            check=True,
        )
        pending.replace(path)
    if sha:
        with path.open("rb") as file:
            digest = hashlib.file_digest(file, "sha256").hexdigest()
        if digest != sha:
            raise ValueError(f"{name} has changed ({digest}). Review before refreshing the atlas.")
    return path


def write(*, name: str, payload: object) -> None:
    path = ATLAS / "society" / (name + ".json.gz")
    path.parent.mkdir(parents=True, exist_ok=True)
    content = json.dumps(payload, allow_nan=False, ensure_ascii=False, separators=(",", ":")).encode()
    path.write_bytes(gzip.compress(content, compresslevel=9, mtime=0))
    print(f"{path.name} · {len(content):,} bytes → {path.stat().st_size:,}")


def un_rows(*, ages: bool = False) -> Iterator[dict[str, str]]:
    # 2024 is the first *projection* in this release. Drop it and every later year.
    dataset = "PopulationByAge5GroupSex" if ages else "Demographic_Indicators"
    path = source(
        name="wppage" if ages else "wppdata",
        url=f"{WPP}WPP2024_{dataset}_Medium.csv.gz",
        sha=(
            "a04d7d1486a5eb2832cc812d599448f0a71e8ac9e1e7e6fa4066673d6a2487cd"
            if ages
            else "286ac36bb1415e2e1ade03acfef0a29f0e4c087e2f78e38c48f50c5df89082bc"
        ),
    )
    with gzip.open(path, "rt", encoding="utf-8-sig", newline="") as file:
        for row in csv.DictReader(file):
            if int(row["Time"]) < 2024:
                yield row


def un_places() -> dict[int, str]:
    return {
        int(row["LocID"]): row["ISO3_code"]
        for row in un_rows()
        if row["ISO3_code"] and row["Time"] == "2023"
    }
