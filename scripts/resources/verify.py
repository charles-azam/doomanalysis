# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""Regenerate every resource asset in scratch space and compare exact bytes.

Run from any directory with uv run scripts/resources/verify.py. Select the
raw snapshot with RESOURCE_CACHE or --archive. No data downloads are allowed.
Pass --offline to require locally cached Python tools and packages as well.
"""

import argparse
import filecmp
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ("src/data/atlas/resources", "public/atlas/resources")
# Existing country crosswalk and the manually selected HS6 headings. Every
# other resource file, including the joins used by later importers, is rebuilt.
INPUTS = ("src/data/atlas/observations.json", "src/data/atlas/resources/mineral-goods.json")


def assets(*, root: Path) -> set[Path]:
    return {
        file.relative_to(root)
        for folder in OUT
        for file in (root / folder).rglob("*")
        if file.is_file() and not file.name.startswith(".") and str(file.relative_to(root)) not in INPUTS
    }


def compare(*, scratch: Path) -> None:
    expected = assets(root=ROOT)
    fresh = assets(root=scratch)
    missing = expected - fresh
    extra = fresh - expected
    changed = {p for p in expected & fresh if not filecmp.cmp(ROOT / p, scratch / p, shallow=False)}
    if missing or extra or changed or not fresh:
        for label, files in [("Missing", missing), ("Unexpected", extra), ("Changed", changed)]:
            for file in sorted(files):
                print(label, file)
        raise SystemExit(
            "Resource replay differs. Review the inputs, tool versions and the affected figures."
        )
    print(f"Verified {len(expected)} generated files byte for byte.")


def replay(*, archive: Path, scratch: Path, offline: bool) -> None:
    if not archive.is_dir():
        raise SystemExit(f"No resource archive at {archive}. Set RESOURCE_CACHE or --archive.")
    scripts = scratch / "scripts/resources"
    scripts.mkdir(parents=True)
    for script in HERE.glob("*.py"):
        shutil.copyfile(src=script, dst=scripts / script.name)
    for relative in INPUTS:
        dest = scratch / relative
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src=ROOT / relative, dst=dest)
    # The first stages must precede the fisheries joins and coastal screens.
    first = ["fishstat", "sea_access"]
    remaining = sorted(
        script.stem for script in scripts.glob("*.py") if script.stem not in {*first, "sources", "verify"}
    )
    stages = first + remaining
    command = ["uv", "run", *(["--offline"] if offline else []), "--python", "3.13"]
    env = {**os.environ, "RESOURCE_CACHE": str(scratch / "cache"), "RESOURCE_REPLAY_ARCHIVE": str(archive)}
    for index, name in enumerate(stages, start=1):
        print(f"{index}/{len(stages)} {name}", flush=True)
        result = subprocess.run(
            args=[*command, str(scripts / (name + ".py"))],
            cwd=scratch,
            env=env,
            capture_output=True,
            text=True,
            check=False,
        )
        if result.returncode:
            print(result.stdout[-1500:])
            print(result.stderr[-3000:])
            raise SystemExit(f"Resource replay failed at {name}.")
    compare(scratch=scratch)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    default = Path(os.environ.get("RESOURCE_CACHE", Path(tempfile.gettempdir()) / "doom-atlas/resources"))
    parser.add_argument(
        "--archive", type=Path, default=default, help="Raw archive, defaults to RESOURCE_CACHE"
    )
    parser.add_argument(
        "--offline", action="store_true", help="Require cached uv packages as well as archived data"
    )
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="atlas-resource-check-") as work:
        replay(archive=args.archive.resolve(), scratch=Path(work), offline=args.offline)


if __name__ == "__main__":
    main()
