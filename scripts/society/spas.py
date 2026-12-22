"""Read only selected members of JRC's large country archives. Cache and verify each transfer."""

import io
import hashlib
import re
import struct
import subprocess
import zipfile
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from source import CACHE, atlas, require_download, source

ARCHIVE = "https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/GHSL/GHS_SPAS_R2026/V1-0/"
CACHE_DIR = CACHE / "spas"
# These bundles cite source-specific limits on republishing data or borders,
# or would require their own licensing arrangement. Prefer direct national
# releases where available rather than exposing their tabulations here.
EXCLUDED = {
    "IRN", "ISR", "LCA", "MAR", "MEX", "MUS", "MYS", "ROU", "VEN",
    "JPN", "QAT", "LKA", "SGP", "MAC", "SAU", "FSM",
    "LUX", "PRK",  # The JRC ReadMe files identify an unverified upstream source.
}
DIRECT = {"USA", "FRA", "PRI"}


def countries() -> list[str]:
    listing = source(
        name="spasRoot",
        url=ARCHIVE,
        sha="63b1b38a621a453214cdd9f0a0d455eaea1ade9f3beb8c5621dfcc60012d1831",
    )
    available = set(re.findall(r'href="GHS_SPAS_([A-Z]{3})_R2026.zip"', listing.read_text()))
    return sorted(available.intersection(rec["id"] for rec in atlas()))


def transfer(*, code: str, span: str, limit: int, path: Path) -> bytes:
    if not path.exists():
        require_download(path=path)
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        pending = path.with_suffix(path.suffix + ".partial")
        subprocess.run(
            [
                "curl", "-fsSL", "--retry", "3", "--range", span, "--max-filesize", str(limit),
                "--max-time", str(90 + limit // 75000), "-o", str(pending),
                f"{ARCHIVE}GHS_SPAS_{code}_R2026.zip",
            ],
            check=True,
        )
        pending.replace(path)
    return path.read_bytes()


def directory(code: str) -> list[zipfile.ZipInfo]:
    # ZipFile treats the suffix as a prefixed zip. In this release even ZIP64
    # packages have a complete 32-bit directory. Read that shorter footer.
    length = 65536
    suffix = transfer(code=code, span=f"-{length}", limit=length, path=CACHE_DIR / (code + ".index"))
    assert suffix[-22:-18] == b"PK\x05\x06"
    if suffix[-42:-38] == b"PK\x06\x07":
        end = suffix.rindex(b"PK\x06\x06")
        assert struct.unpack_from("<QQ", suffix, end + 40) == struct.unpack_from("<II", suffix, -10)
        suffix = suffix[:end] + suffix[-22:]
    size, start = struct.unpack_from("<II", suffix, -10)
    base = size + start + 22 - len(suffix)
    with zipfile.ZipFile(file=io.BytesIO(suffix)) as zf:
        members = zf.infolist()
    for member in members:
        member.header_offset += base
        if member.header_offset < 0:
            raise ValueError(f"{code}: invalid offset")
    return members


def read_member(*, item: zipfile.ZipInfo) -> bytes:
    name = item.filename.removeprefix("ReadMe_")
    code = name[:3]
    assert re.fullmatch(r"[A-Z]{3}_[0-9]{4}_\w+\.(gpkg|html)", name)
    start = item.header_offset
    expected = item.compress_size
    cap = expected + 768
    raw = transfer(
        code=code, span=f"{start}-{start + cap - 1}", limit=cap,
        path=CACHE_DIR / (item.filename + ".member"),
    )
    assert raw[:4] == b"PK\x03\x04" and item.compress_type == zipfile.ZIP_DEFLATED
    name_size, extra_size = struct.unpack_from("<HH", raw, 26)
    assert raw[30:30 + name_size] == item.filename.encode("utf-8")
    offset = 30 + name_size + extra_size
    data = zlib.decompress(raw[offset:offset + expected], wbits=-15)
    assert len(data) == item.file_size and zlib.crc32(data) == item.CRC
    if name.endswith(".gpkg"):
        assert data.startswith(b"SQLite format 3\x00")
    return data


PREFER = {
    # Use broader, interpretable units. Avoid partial or malaria-only surveys
    # where a recent census or general household survey exists.
    "ABW": "2010_REDT_Regions",
    "ARG": "2022_REDM_Provinces",
    "BOL": "2024_NSO_Departamento",
    "BRA": "2022_USCB_S_States_FederalDistrict",
    "BRN": "2021_GPW_Mukim",
    "BWA": "2011_USCB_S_Districts_Towns_Cities",
    "CHL": "2024_REDM_Regions",
    "CMR": "2018_DHS7_Admin1TwoCities",
    "COL": "2018_REDM_Departments",
    "ECU": "2010_REDM_Provinces",
    "GHA": "2021_USCB_S_Regions",
    "GIN": "2018_DHS7_RegionsZone",
    "GTM": "2018_USCB_S_Departamentos",
    "IDN": "2020_USCB_S_Provinces",
    "IRN": "2011_IPUMS_Province",
    "KGZ": "2022_USCB_S_Oblasts_Gorods",
    "KOR": "2020_NSO_Division",
    "LBR": "2019_DHS7_Counties",
    "LBY": "2006_USCB_G_Muhafazat",
    "MAR": "2014_IPUMS_Region",
    "MEX": "2020_IPUMS_State",
    "MMR": "2014_USCB_S_States_Regions_UnionTerritory",
    "MUS": "2011_IPUMS_District",
    "MWI": "2018_USCB_S_Districts_CityCouncils",
    "MYS": "2000_IPUMS_State",
    "NER": "2012_DHS6_Departments",
    "NIC": "2005_REDT_Muncipalities",
    "NPL": "2021_USCB_S_Districts",
    "OMN": "2020_GPW_Governorate",
    "PAK": "2017_USCB_S_Districts",
    "PAN": "2023_REDT_Provinces",
    "PER": "2017_REDM_Departments",
    "PRY": "2022_REDT_Departments",
    "PYF": "2022_GPW_Subdivision",
    "RWA": "2022_USCB_S_Districts",
    "SOM": "2006_MICS3_Regions",
    "TGO": "2017_MICS6_Regions",
    "UGA": "2016_DHS7_Districts",
    "URY": "2011_REDM_Departments",
    "VCT": "2012_USCB_G_CensusDivisions",
    "VEN": "2001_IPUMS_State",
    "VNM": "2019_USCB_S_Provinces_Municipalities",
    "ZAF": "2022_USCB_S_Provinces",
}


def selection(code: str) -> list[zipfile.ZipInfo]:
    members = [item for item in directory(code) if item.filename.endswith(".gpkg")]
    recent = max(int(item.filename[4:8]) for item in members)
    candidates = [
        item for item in members if (
            item.filename[4:-5] == PREFER[code] if code in PREFER
            else item.filename[4:8] == str(recent)
        )
    ]
    assert len(candidates) == 1, (code, [item.filename for item in candidates])
    latest = candidates[0]
    key = re.sub(r"(DHS|MICS)\d", r"\1", latest.filename[8:])
    past = [
        item for item in members if item.filename < latest.filename and
        re.sub(r"(DHS|MICS)\d", r"\1", item.filename[8:]) == key
    ]
    # Test previous releases for exact boundary and code continuity. Keep
    # sampled profiles separate from census and register counts.
    if code == "IND":
        # Two 2015 records repeat the code and observations for Hamirpur.
        past = []
    elif "DHS" in key or "MICS" in key:
        past = [item for item in past if item.filename[4:8] >= "2000"][-1:]
    elif code in {"CAN", "GBR", "JPN", "KOR", "HKG", "LUX", "MAC"}:
        past = [item for item in past if int(item.filename[4:8]) % 5 == 0 or item == past[0]]
    elif code in {"AUS", "NZL"}:
        past = [item for item in past if item.filename[4:8] == {"AUS": "2011", "NZL": "2014"}[code]]
    elif code == "CHL":
        past = past[-1:]
    else:
        past = past[-3:]
    return [latest, *past]


def verify_release() -> None:
    digest = hashlib.sha256()
    for code in countries():
        directory(code)
        digest.update((CACHE_DIR / (code + ".index")).read_bytes())
    assert digest.hexdigest() == "ab4ce5d78e471800026852f5586e15cfee749b009c25ccc8dc9a04be35b4f29f"


def obtain(item: zipfile.ZipInfo) -> bool:
    try:
        read_member(item=item)
        return True
    except (subprocess.CalledProcessError, AssertionError, zlib.error) as error:
        print(item.filename, "failed to download", error, flush=True)
        return False


if __name__ == "__main__":
    verify_release()
    selected = [
        item for code in countries() if code not in EXCLUDED | DIRECT
        for item in selection(code)
    ]
    selected.sort(key=lambda item: item.compress_size)
    with ThreadPoolExecutor(max_workers=3) as executor:
        n = sum(executor.map(obtain, selected))
        assert n == len(selected), f"Downloaded only {n} of {len(selected)}"
