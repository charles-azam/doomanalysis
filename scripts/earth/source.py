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
DOWNLOADS = Path(os.environ.get("EARTH_DOWNLOADS", str(CACHE)))
PUBLIC = ROOT / "public" / "atlas" / "earth"
DATA = ROOT / "src" / "data" / "atlas" / "earth"
for base in (CACHE, PUBLIC, DATA):
    base.mkdir(exist_ok=True, parents=True)


def places() -> Iterator[tuple[str, str, str]]:
    for row in json.loads((DATA.parent / "observations.json").read_text())["rows"]:
        yield row["id"], row["numeric"], row["name"]


def fetch(*, name: str, url: str) -> Path:
    location = DOWNLOADS / name
    if not location.exists():
        if os.environ.get("ATLAS_CACHE_ONLY") == "1":
            raise FileNotFoundError(f"Missing source {location} from {url}")
        location.parent.mkdir(exist_ok=True, parents=True)
        temp = location.with_suffix(location.suffix + ".part")
        subprocess.run(args=["curl", "--max-time", "1200", "--fail", "--retry", "3", "-LsS", "-o", str(temp), url],
                       check=True)
        temp.replace(target=location)
    # During an isolated replay, keep a list of the requested originals.
    # A successful run can check both the source files and the derived output.
    if target := os.environ.get("EARTH_RECEIPTS"):
        receipt = Path(target) / (name + ".urls")
        receipt.parent.mkdir(parents=True, exist_ok=True)
        with receipt.open(mode="a", encoding="utf-8") as entries:
            entries.write(url + "\n")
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

def book(*, name: str, numbers: dict[str, dict[str, dict[int, tuple[float,str]]]],
         definitions: dict[str,tuple[str,str]], flags: dict[str,str], original: dict[str,str]) -> None:
    data = json.dumps(obj=numbers, sort_keys=True, separators=(",", ":"), allow_nan=False)
    (DATA / f"{name}.json.gz").write_bytes(data=gzip.compress(data=data.encode(),compresslevel=9,mtime=0))
    inventory: dict[str,tuple[str,str,int,int,int,int]] = {}
    for code,(label,unit) in definitions.items():
        series = [codes[code] for codes in numbers.values() if code in codes]
        dates = [year for region in series for year in region]
        inventory[code] = label,unit,min(dates),max(dates),len(series),len(dates)
    metadata = dict(variables=inventory, flags=flags,original=original)
    (DATA / f"{name}.json").write_text(data=json.dumps(obj=metadata,sort_keys=True,ensure_ascii=False,indent=2)+"\n")
    print(name,len(numbers),"economies",len(definitions),"variables")
