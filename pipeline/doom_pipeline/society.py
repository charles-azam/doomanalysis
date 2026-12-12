# /// script
# requires-python = ">=3.13,<3.14"
# dependencies = ["pyreadr==0.5.9", "polars==2.2.0"]
# ///
"""Political opposition and contention. Run as a script. See research/v1/society.md."""

import argparse
import csv
import hashlib
import json
import math
from pathlib import Path
import urllib.request

import polars as pl
import pyreadr

from conflict import ATLAS, FIRST, GW

# First pinned release of each vintage in the V-Dem Institute R package, except
# v11.1 (April 2021 correction). Do not combine latent values across releases.
ARCHIVE = {
    11: ("cbaa6d59d74ff2e6f3f3efff8597ee9fbe9e2ae2", "4a171101b830952df7e27675a3a99c682187f6fd094eeb29576c3a7366cb653c"),
    12: ("cf87496460cd6eff8ef534b9d7f39e20dc558d23", "0b6da7f13970ef882596d7fb88262a2c1a0c4cb7da06e3c3a7026202f2cd3dc0"),
    13: ("8b8fd298a5352e57bac113cdcf1ca9c616958c3d", "1e8749eed57bf4ce34356123dcc074c1e5be27887abf1803ff605bbe187e68a8"),
    14: ("93f2c195505274842dfabd966447ef8c41340328", "946a92b4002112e26e6ab0429d3b2476843c86f3666bc3b05ab9ec756fd1720a"),
    15: ("c7836967c508fd463ad4ef866529933938e30cb0", "4b715190a1e351a81daf11cbe6f9f77e67d8914f0ed612b93e2d8fba5523e540"),
    16: ("f4dd26922e658442524dfd954bf14f7ebe622d5d", "39b412d39a061c18f20c98e4ad4d6355b05a0441df31be4ee9aec420dc3d95ea"),
}
MEC = "https://dataverse.harvard.edu/api/access/datafile/13992597"
MEC_SHA = "6fd1a0b96e46983133ace16f5562bb9f26b74fad63fea5b60f8e7cc2a7f60ac1"
EXCLUDE = {"DDR", "PSG", "PSE", "SML", "SOM", "TWN", "YMD", "ZZB"}
FIELDS = {
    "activity": "v2csantimv_ord", "level": "v2csantimv", "party": "v2regoppgroups_2",
    "business": "v2regoppgroups_3", "power": "v2pepwrsoc", "polarization": "v2cacamps",
    "mobilization": "v2cagenmob",
}
EXTRA = {
    "low": "v2csantimv_ord_codelow", "high": "v2csantimv_ord_codehigh",
    "n": "v2csantimv_nr", "opponents": "v2regoppgroups_nr", "powerN": "v2pepwrsoc_nr",
    "polarizationN": "v2cacamps_nr", "mobilizationN": "v2cagenmob_nr",
}
type Panel = dict[str, list[list[float | None]]]


def get(*, url: str, digest: str, path: Path) -> Path:
    if path.exists():
        raw = path.read_bytes()
    else:
        request = urllib.request.Request(
            url=url, headers={"User-Agent": "DoomAnalysis/1.0 (+https://doomanalysis.com/society/)"}
        )
        with urllib.request.urlopen(url=request, timeout=180) as response:
            raw = response.read()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError(f"Unreviewed source at {url}")
    if not path.exists():
        path.write_bytes(raw)
    return path


def campaigns(*, directory: Path) -> dict[str, list[tuple[int, int, str]]]:
    path = get(url=MEC, digest=MEC_SHA, path=directory / "mec.tab")
    codes = {**GW, "679": "YEM", "955": "TON"}
    groups: dict[str, list[tuple[int, int, str]]] = {iso: [] for iso in sorted(set(codes.values()))}
    with path.open(encoding="utf-8") as file:
        for record in csv.DictReader(f=file, delimiter="\t"):
            year = int(record["byear"])
            if year < 1989 or record["regchange"] != "1" or record["category"] != "4":
                continue
            if record["ccode"] in {"265", "315"}:
                continue
            iso = codes[record["ccode"]]
            if year >= FIRST.get(iso, 1989):
                groups[iso].append((year, int(record["id"]), record["campaign"]))
    return groups


def accepted(*, item: dict[str, float | None], column: str) -> float | None:
    num = item[column.split("_")[0] + "_nr"]
    value = item[column]
    if num is None or not num >= 5 or value is None or not math.isfinite(value):
        return None
    if column.startswith("v2csantimv_ord") and (value not in range(5)):
        raise ValueError(f"Non-ordinal observation {value} in {column}")
    if column in {"v2regoppgroups_2", "v2regoppgroups_3"} and not 0 <= value <= 1:
        raise ValueError(f"Unexpected opposition share {value}")
    return int(value) if value.is_integer() else value


def extract(*, path: Path, version: int, atlas: list[str]) -> Panel:
    data: pl.DataFrame = pyreadr.read_r(path=str(path), output_format="polars")["vdem"]
    if data["year"].max() != 2009 + version:
        raise ValueError(f"Check release horizon for version {version}")
    fields = {**FIELDS, **EXTRA} if version == 16 else FIELDS
    needed = sorted(set(fields.values()) | {s.split("_")[0] + "_nr" for s in fields.values()})
    subset = data.filter(pl.col("year") >= 1989).select("country_text_id", "year", *needed)
    panel: Panel = {iso: [] for iso in atlas}
    for record in subset.sort("year").iter_rows(named=True):
        iso, year = str(record["country_text_id"]), int(record["year"])
        if iso in EXCLUDE or year < FIRST.get(iso, 1989):
            continue
        if panel[iso] and panel[iso][-1][0] == year:
            raise ValueError(f"Duplicate observation for {iso} {year}")
        values = [accepted(item=record, column=column) for column in fields.values()]
        if any(v is not None for v in values):
            panel[iso].append([year, *values])
    return panel


def generate(*, directory: Path) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    countries: dict[str, object] = json.loads((ATLAS / "series.json").read_text())["countries"]
    atlas = sorted(set(countries) - {"WLD"})
    panels: dict[int, Panel] = {}
    for version, (commit, digest) in ARCHIVE.items():
        url = f"https://raw.githubusercontent.com/vdeminstitute/vdemdata/{commit}/data/vdem.RData"
        path = get(path=directory / f"vdem-v{version}.RData", digest=digest, url=url)
        panels[version] = extract(path=path, version=version, atlas=atlas)
        print(f"V-Dem {version}: {sum(map(len, panels[version].values()))} country-years", flush=True)
    result = {
        "license": "https://creativecommons.org/licenses/by-sa/4.0/",
        "credit": "Doom Analysis extract of V-Dem v11.1–16 and Chenoweth & Kang, Major Episodes of Contention v3 (CC0). See research/v1/society.md.",
        "commits": {version: commit for version, (commit, _) in ARCHIVE.items()},
        "fields": list(FIELDS), "extra": list(EXTRA), "panels": panels, "campaigns": campaigns(directory=directory),
    }
    (ATLAS / "society.json").write_text(json.dumps(result, allow_nan=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, required=True)
    generate(directory=parser.parse_args().cache)
