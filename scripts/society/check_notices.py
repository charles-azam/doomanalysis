# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""Check the exact source notices reviewed for the GHS-SPAS extracts.

Run after regions.py. The optional audit reads about 329 MB of compressed
ReadMe files on its first run. ATLAS_CACHE_ONLY=1 requires an existing cache.
"""

import gzip
import hashlib
import json
from functools import cache
from typing import TypedDict
from zipfile import ZipInfo

from source import ATLAS, source
from spas import DIRECT, directory, read_member, verify_release

GEOMETRY = (
    "https://www.geoboundaries.org/data/snapshots/"
    "1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/"
)
BOUNDARIES = {
    "MCO": ("ADM2", "1049c0c7b816d85dca71f260e17879d67ef7e05040080b83b519b2cf0c844398"),
    "RUS": ("ADM1", "4369798fc05d86487015ba9b57a278fd422df899fcfa81b3bb919cf83ce2d2f7"),
}
EXPECTED = "22d3208d19597d956a193e74b6f5b6c7f03781a1c04eebfef03e30ac662d25fc"


class SourceEntry(TypedDict):
    sources: list[str]


@cache
def listing(*, country: str) -> dict[str, ZipInfo]:
    return {entry.filename: entry for entry in directory(country)}


def check() -> None:
    verify_release()
    with gzip.open(ATLAS / "society/regions.json.gz", "rt") as handle:
        profiles: dict[str, SourceEntry] = json.load(handle)
    selected = sorted(
        entry
        for country, profile in profiles.items()
        if len(country) == 3 and country not in DIRECT
        for entry in profile["sources"]
    )
    digest = hashlib.sha256()
    size = 0
    for entry in selected:
        name = "ReadMe_" + entry.removesuffix(".gpkg") + ".html"
        item = listing(country=entry[:3])[name]
        size += item.compress_size
        digest.update(name.encode())
        digest.update(hashlib.sha256(read_member(item=item)).digest())
    if len(selected) != 234 or digest.hexdigest() != EXPECTED:
        raise ValueError(f"{len(selected)} source notices, digest {digest.hexdigest()}. Review credits before updating.")
    for country, (level, sha) in BOUNDARIES.items():
        path = source(
            name=f"gb{country}_metadata",
            url=f"{GEOMETRY}{country}/{level}/geoBoundaries-{country}-{level}-metaData.json",
            sha=sha,
        )
        metadata = json.loads(path.read_text())
        assert metadata["boundarySource"] == "OpenStreetMap, Wambacher"
        assert metadata["boundaryLicense"] == "Open Data Commons Open Database License 1.0"
    print(f"Checked {len(selected)} regional source notices ({size / 1e6:.1f} MB) and two geoBoundaries records.")


if __name__ == "__main__":
    check()
