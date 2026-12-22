# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""Reproduce the Societies files in a temporary directory, without changing the release."""

import argparse
import gzip
import hashlib
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from source import CACHE, ROOT

SCRIPTS = Path("scripts/society")
DATA = Path("src/data/atlas/society")
GRIDS = Path("public/atlas/society")
IMPORTERS = (
    "population", "cities", "settlement", "regions",
    "migration", "registers", "flows", "outcomes", "france", "france_regions", "nordic",
    "mothers", "protection", "displacement",
    "census", "census_sources", "affiliation", "eurobarometer", "executive", "sweden_votes", "households",
    "community_uk", "community_swiss", "community_brazil", "community_us", "community_india", "community_canada",
)


def files(*, root: Path) -> set[Path]:
    return {
        path.relative_to(root)
        for folder in (DATA, GRIDS)
        for path in (root / folder).iterdir()
        if path.name.endswith((".json", ".json.gz", ".bin"))
    }


def payload(*, path: Path) -> str:
    # Compressors may differ across platforms. The JSON text and decoded
    # UInt16 grids must still be byte-for-byte identical.
    raw = path.read_bytes()
    if path.suffix in {".gz", ".bin"}:
        raw = gzip.decompress(data=raw)
    return hashlib.sha256(raw).hexdigest()


def verify(*, folder: Path) -> None:
    expected = files(root=ROOT)
    produced = files(root=folder)
    changes = [f"Missing {path}" for path in sorted(expected - produced)]
    changes += [f"Unexpected {path}" for path in sorted(produced - expected)]
    for path in sorted(expected & produced):
        stored = payload(path=ROOT / path)
        fresh = payload(path=folder / path)
        if stored != fresh:
            changes.append(f"{path} · expected {stored}, got {fresh}")
    if changes:
        raise SystemExit("\n".join(changes))
    print(f"Verified {len(expected)} Societies files from {len(IMPORTERS)} importers.")


def reproduce(*, folder: Path, offline: bool) -> None:
    for path in (SCRIPTS, DATA, GRIDS):
        (folder / path).mkdir(parents=True)
    for code in (ROOT / SCRIPTS).glob("*.py"):
        shutil.copyfile(src=code, dst=folder / SCRIPTS / code.name)
    index = DATA.parent / "observations.json"
    shutil.copyfile(src=ROOT / index, dst=folder / index)
    environment = dict(os.environ, ATLAS_CACHE=str(CACHE.parent.resolve()))
    if offline:
        environment.update(UV_OFFLINE="1", ATLAS_CACHE_ONLY="1")
    environment.pop("PYTHONOPTIMIZE", None)  # Keep the importers' source checks enabled.
    for name in IMPORTERS:
        print(f"Importing {name}", flush=True)
        subprocess.run(
            ["uv", "run", "--python", "3.13", "--no-project", str(SCRIPTS / (name + ".py"))],
            cwd=folder, env=environment, check=True,
        )
    verify(folder=folder)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--offline", action="store_true", help="Require cached packages and source files.")
    options = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="atlas-society-") as directory:
        reproduce(folder=Path(directory), offline=options.offline)


if __name__ == "__main__":
    main()
