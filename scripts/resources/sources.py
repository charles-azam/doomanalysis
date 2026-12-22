"""Source downloads shared by the resource atlas importers.

Set RESOURCE_CACHE to replay an archived release. Changing any pinned raw file
requires rechecking units, footnotes, coverage and the reconciliation tests.
"""

import gzip
import hashlib
import json
import os
import shutil
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / "src/data/atlas/resources"
PUBLIC = ROOT / "public/atlas/resources"
CACHE = Path(os.environ.get("RESOURCE_CACHE", Path(tempfile.gettempdir()) / "doom-atlas/resources"))
# During a replay the raw archive and writable extraction scratch space differ.
ARCHIVE = Path(os.environ.get("RESOURCE_REPLAY_ARCHIVE", CACHE))
for folder in (CACHE, DEST, PUBLIC):
    folder.mkdir(parents=True, exist_ok=True)


def source_path(*, name: str) -> Path:
    path = ARCHIVE / name
    if "RESOURCE_REPLAY_ARCHIVE" in os.environ and not path.is_file():
        raise FileNotFoundError(f"Missing archived input {name}. Replay never downloads replacement data.")
    return path


def source(*, name: str, url: str, digest: str | None = None) -> Path:
    path = source_path(name=name)
    if not path.exists():
        pending = path.with_suffix(path.suffix + ".part")
        req = urllib.request.Request(url=url, headers={"User-Agent": "DoomAnalysis/1.0 (+https://doomanalysis.com/planet/)"})
        with urllib.request.urlopen(url=req, timeout=300) as response, pending.open(mode="wb") as file:
            shutil.copyfileobj(fsrc=response, fdst=file)
        pending.replace(target=path)
    with path.open(mode="rb") as file:
        actual = hashlib.file_digest(file, "sha256").hexdigest()
    if digest and digest != actual:
        raise ValueError(f"{name} changed (SHA-256 {actual}). Audit the new release before updating.")
    print(name, actual)
    return path


def write(*, path: Path, data: object) -> None:
    raw = json.dumps(obj=data, sort_keys=True, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode()
    if path.suffix == ".gz":
        raw = gzip.compress(data=raw, mtime=0)
    path.write_bytes(raw)


def countries() -> dict[str, dict[str, str]]:
    atlas = json.loads(s=(DEST.parent / "observations.json").read_text())
    return {row["id"]: {key: row[key] for key in ["name", "numeric"]} for row in atlas["rows"]}
