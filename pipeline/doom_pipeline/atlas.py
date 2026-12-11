"""Generate the atlas from a single verified World Development Indicators vintage."""

import argparse
import csv
from collections.abc import Iterator
from dataclasses import asdict, dataclass
import hashlib
from io import TextIOWrapper
import json
import math
from pathlib import Path
import shutil
import urllib.request
from zipfile import ZipFile

from doom_pipeline.atlas_catalog import Indicator, catalogue

ROOT = Path(__file__).resolve().parents[2]
START_YEAR = 1990
RELEASE = {
    "date": "2026-11-16",  # upstream file Last-Modified, also reflected in the ZIP members
    "filename": "WDI_CSV.zip",
    "sha256": "abbe23673c4e33387e8a7bd02fe31ca26fff841377fa5ce855c18094b1ec52af",
    "url": "https://databankfiles.worldbank.org/public/ddpext_download/WDI_CSV.zip",
    "license": "CC BY 4.0",
    "terms": "https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets",
    "retrieved": "2026-12-11",
}

Point = tuple[int, float | int]


@dataclass
class Country:
    name: str
    iso2: str
    region: str
    series: dict[str, list[Point]]


def verify(*, path: Path) -> None:
    with path.open("rb") as stream:
        actual = hashlib.file_digest(stream, "sha256").hexdigest()
    if actual != RELEASE["sha256"]:
        raise ValueError(f"WDI SHA-256 {actual} differs from pinned release. Check the vintage, metadata and licenses before updating.")


def cache_release(*, path: Path) -> None:
    if path.exists():
        verify(path=path)
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".download")
    with urllib.request.urlopen(url=RELEASE["url"], timeout=180) as source, temporary.open("wb") as target:
        shutil.copyfileobj(fsrc=source, fdst=target)
    verify(path=temporary)
    temporary.replace(path)


def rows(*, archive: ZipFile, member: str) -> Iterator[dict[str, str]]:
    with TextIOWrapper(archive.open(member), encoding="utf-8-sig", newline="") as file:
        yield from csv.DictReader(file)


def metadata(*, spec: Indicator, raw: dict[str, str]) -> dict[str, str]:
    if raw["License Type"] not in {"CC BY-4.0", "CC BY 4.0"}:
        raise ValueError(f"Unreviewed license for {spec.code}")
    if not raw["Long definition"].strip() or not raw["Source"].strip() or raw["Series Code"] != spec.code:
        raise ValueError(f"Invalid source metadata for {spec.code}")
    return {
        **asdict(spec),
        "definition": raw["Long definition"].strip(),
        "source": "World Bank · World Development Indicators",
        "provider": raw["Source"].strip(),
        "url": f"https://data.worldbank.org/indicator/{spec.code}",
        "license": RELEASE["license"],
        "originalName": raw["Indicator Name"],
        "limitations": raw["Limitations and exceptions"].strip(),
        "aggregation": raw["Aggregation method"].strip(),
    }


def points(*, row: dict[str, str], years: list[int]) -> list[Point]:
    result: list[Point] = []
    for year in years:
        text = row[str(year)].strip()
        if not text:
            continue
        value = float(text)
        if not math.isfinite(value):
            raise ValueError(f"Nonfinite observation in {year}")
        result.append((year, int(value) if value.is_integer() else value))
    return result


def read_countries(*, archive: ZipFile) -> dict[str, Country]:
    # The country metadata marks aggregates with an empty region. WLD alone is retained as a benchmark.
    result: dict[str, Country] = {}
    for row in rows(archive=archive, member="WDICountry.csv"):
        key = row["Country Code"]
        if not row["Region"] and key != "WLD":
            continue
        if key in result or len(key) != 3:
            raise ValueError(f"Invalid or duplicate country code {key}")
        result[key] = Country(name=row["Short Name"], iso2=row["2-alpha code"], region=row["Region"] or "World", series={})
    return result


def load(*, archive: ZipFile, specs: list[Indicator]) -> tuple[list[dict[str, str]], dict[str, Country]]:
    by_code = {item.code: item.id for item in specs}
    if len(specs) != len(by_code) or len(set(by_code.values())) != len(specs):
        raise ValueError("Duplicate series code or id")
    sources = {row["Series Code"]: row for row in rows(archive=archive, member="WDISeries.csv")}
    indicators = [metadata(spec=spec, raw=sources[spec.code]) for spec in specs]
    countries = read_countries(archive=archive)
    seen: set[tuple[str, str]] = set()
    years: list[int] = []
    for row in rows(archive=archive, member="WDICSV.csv"):
        identifier = by_code.get(row["Indicator Code"])
        key = row["Country Code"]
        if identifier is None or key not in countries:
            continue
        if not years:
            years = sorted(int(k) for k in row if k.isdigit() and int(k) >= START_YEAR)
        if (key, identifier) in seen:
            raise ValueError(f"Duplicate row for {key} {identifier}")
        seen.add((key, identifier))
        history = points(row=row, years=years)
        if history:
            countries[key].series[identifier] = history
    missing = set(by_code.values()) - {key for country in countries.values() for key in country.series}
    if missing or "WLD" not in countries or not countries["WLD"].series:
        raise ValueError(f"Check global reference or unpopulated series {missing}")
    return indicators, countries


def rich_world_consumption(*, archive: ZipFile) -> list[Point]:
    # Keep this reference series out of every country denominator, including forecast tests.
    for row in rows(archive=archive, member="WDICSV.csv"):
        if row["Country Code"] == "HIC" and row["Indicator Code"] == "NE.CON.PCAP.PP.KD":
            return points(row=row, years=sorted(int(k) for k in row if k.isdigit() and int(k) >= START_YEAR))
    raise ValueError("Missing high-income consumption benchmark")


def generate(*, path: Path, output: Path) -> None:
    cache_release(path=path)
    with ZipFile(path) as archive:
        indicators, countries = load(archive=archive, specs=catalogue())
        benchmark = rich_world_consumption(archive=archive)
    payload = {
        "release": RELEASE, "indicators": indicators,
        "countries": {code: asdict(country) for code, country in countries.items()},
        "richWorldConsumption": benchmark,
    }
    output.parent.mkdir(exist_ok=True, parents=True)
    temp = output.with_suffix(".tmp")
    with temp.open("w", encoding="utf-8") as file:
        json.dump(obj=payload, fp=file, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
        file.write("\n")
    temp.replace(output)
    count = sum(len(series) for country in countries.values() for series in country.series.values())
    print(f"{len(countries) - 1} economies + world, {len(indicators)} indicators, {count:,} annual observations")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, required=True, help="Local WDI_CSV.zip. If absent, download and verify before use.")
    parser.add_argument("--output", type=Path, default=ROOT / "src/data/atlas/series.json")
    args = parser.parse_args()
    generate(path=args.archive, output=args.output)


if __name__ == "__main__":
    main()
