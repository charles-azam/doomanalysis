# /// script
# requires-python = ">=3.13"
# dependencies = [
#     "numpy==2.5.5", "scipy==1.18.1", "fiona==1.10.1", "rasterio==1.5.2", "shapely==2.2.0",
#     "netCDF4==1.7.6", "pandas==3.1.2", "pypdf==7.4.2", "openpyxl==3.1.5", "pyproj==3.8.0",
# ]
# ///
"""Rebuild Planet from cached source archives in an empty temporary checkout."""

import argparse
import gzip
import hashlib
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from tempfile import gettempdir
from time import monotonic

from source import DOWNLOADS, ROOT

SCRIPTS = Path("scripts/earth")
DATA = Path("src/data/atlas/earth")
PUBLIC = Path("public/atlas/earth")
IMPORTERS = (
    "nations",
    "basins",
    "terrain",
    "water",
    "forests",
    "timber",
    "climate",
    "support",
    "humidity",
    "pressure",
    "stored_water",
    "reservoirs",
    "aquifers",
    "texas",
    "egypt",
    "emissions",
    "suitability",
    "crop_maps",
    "exposure_weights",
    "exposure",
    "frequency",
    "fire",
    "flood",
    "access",
    "access_pairs",
)
LAYERS = ("spei03", "spei12", "tmax35", "tmax40", "tmin25", "tm35low25", "tmrun35")


INDEX = ROOT / SCRIPTS / "inputs.tsv"
PRESET = "GHS_POP_E2020_GLOBE_R2023A_4326_30ss"
POPULATION_SOURCE = (
    "https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/GHSL/GHS_POP_GLOBE_R2023A/"
    f"{PRESET}/V1-0/{PRESET}_V1_0.zip"
)
SETTLEMENT = (
    Path(os.environ.get("ATLAS_CACHE", str(Path(gettempdir()) / "doom-atlas")))
    / "society"
)


def source_line(*, filename: str, url: str) -> str:
    location = Path(filename)
    if (
        location.is_absolute()
        or ".." in location.parts
        or not url.startswith(("https://", "http://"))
    ):
        raise ValueError(f"Unknown source reference {filename}")
    book, name = filename.split("/", 1)
    directory = {"earth": DOWNLOADS, "society": SETTLEMENT}[book]
    path = directory / name
    if not path.is_file():
        raise FileNotFoundError(f"Missing source {path} from {url}")
    with path.open(mode="rb") as stream:
        signature = hashlib.file_digest(stream, "sha256").hexdigest()
    return f"{filename}\t{path.stat().st_size}\t{signature}\t{url}\n"


def confirm_inputs(*, sources: dict[str, str], save: Path | None) -> None:
    print(f"Checking {len(sources)} original files", flush=True)
    records = ["file\tbytes\tsha256\turl\n"] + [
        source_line(filename=name, url=url) for name, url in sorted(sources.items())
    ]
    if save:
        with save.open(mode="x", encoding="utf-8") as ledger:
            ledger.writelines(records)
        print(f"Wrote {save}. Review before replacing the reference list.")
        return
    original = INDEX.read_text(encoding="utf-8").splitlines(keepends=True)
    if records != original:
        changes = sorted(
            {row.split("\t")[0] for row in set(records).symmetric_difference(original)}
        )
        raise SystemExit("Changed inputs or addresses: " + ", ".join(changes))
    print("All source sizes, SHA-256 digests and addresses match.")


def receipts(*, folder: Path) -> dict[str, str]:
    sources = {"society/" + PRESET + ".tif": POPULATION_SOURCE}
    directory = folder / "receipts"
    for file in directory.rglob("*.urls"):
        names = set(file.read_text(encoding="utf-8").splitlines())
        if len(names) != 1:
            raise ValueError(f"One cache file used for several URLs in {file}: {names}")
        sources["earth/" + str(file.relative_to(directory))[:-5]] = names.pop()
    return sources


def files(*, root: Path) -> set[Path]:
    return {
        path.relative_to(root)
        for folder in (DATA, PUBLIC)
        for path in (root / folder).rglob("*")
        if path.suffix in {".json", ".gz", ".bin"}
    }


def compare(*, folder: Path) -> None:
    expected = files(root=ROOT)
    produced = files(root=folder)
    changes = [f"Missing {path}" for path in sorted(expected - produced)]
    changes.extend(f"Unexpected {path}" for path in sorted(produced - expected))
    identical = 0
    for path in sorted(expected & produced):
        saved = (ROOT / path).read_bytes()
        new = (folder / path).read_bytes()
        if saved == new:
            identical += 1
        elif path.suffix == ".json" or gzip.decompress(data=saved) != gzip.decompress(
            data=new
        ):
            changes.append(f"Changed {path}")
    if changes:
        raise SystemExit("\n".join(changes))
    print(
        f"Verified {len(expected)} Planet files from {len(IMPORTERS)} importers "
        f"({identical} byte-identical including compression)."
    )


def reproduce(*, folder: Path) -> None:
    for path in (SCRIPTS, DATA, PUBLIC):
        (folder / path).mkdir(parents=True)
    for code in (ROOT / SCRIPTS).iterdir():
        if code.suffix in {".py", ".json"}:
            shutil.copyfile(src=code, dst=folder / SCRIPTS / code.name)
    index = DATA.parent / "observations.json"
    shutil.copyfile(src=ROOT / index, dst=folder / index)
    # Share only the originals. Recompute country masks, annual burn grids,
    # population and crop weights, point histories and fine-resolution screens.
    environment = dict(
        os.environ,
        EARTH_CACHE=str(folder / "work"),
        EARTH_DOWNLOADS=str(DOWNLOADS.resolve()),
        ATLAS_CACHE_ONLY="1",
        EARTH_RECEIPTS=str(folder / "receipts"),
        GDAL_NUM_THREADS="1",
        OPENBLAS_NUM_THREADS="1",
        VECLIB_MAXIMUM_THREADS="1",
        OMP_NUM_THREADS="1",
    )
    environment.pop("PYTHONOPTIMIZE", None)
    start = monotonic()
    for name in IMPORTERS:
        print(f"[{monotonic() - start:.0f}s] Importing {name}", flush=True)
        args = LAYERS if name == "frequency" else ()
        subprocess.run(
            args=[sys.executable, "-u", str(SCRIPTS / f"{name}.py"), *args],
            cwd=folder,
            env=environment,
            check=True,
        )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--keep", type=Path, help="Retain outputs in a new directory for inspection"
    )
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument(
        "--inputs-only",
        action="store_true",
        help="Check all cached originals without rebuilding",
    )
    mode.add_argument(
        "--save-inputs",
        type=Path,
        help="Record a new list only after matching the released output",
    )
    options = parser.parse_args()
    if options.inputs_only:
        entries = INDEX.read_text(encoding="utf-8").splitlines()[1:]
        sources = {row.split("\t")[0]: row.split("\t")[3] for row in entries}
        confirm_inputs(sources=sources, save=None)
        return
    destination = options.keep
    if destination:
        destination.mkdir()
        reproduce(folder=destination.resolve())
        compare(folder=destination.resolve())
        confirm_inputs(
            sources=receipts(folder=destination.resolve()), save=options.save_inputs
        )
    else:
        with tempfile.TemporaryDirectory(prefix="planet-replay-") as directory:
            reproduce(folder=Path(directory))
            compare(folder=Path(directory))
            confirm_inputs(
                sources=receipts(folder=Path(directory)), save=options.save_inputs
            )


if __name__ == "__main__":
    main()
