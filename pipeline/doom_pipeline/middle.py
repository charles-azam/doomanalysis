"""UNICEF survey observations by national household wealth fifth. No imputed values."""

import argparse
import csv
from dataclasses import asdict, dataclass
import hashlib
import json
from pathlib import Path
import urllib.request

from doom_pipeline.atlas import ROOT

HOST = "https://sdmx.data.unicef.org/ws/public/sdmxapi/rest/data/UNICEF,"
SPEC = {
    "cm": ("PT_CM", "PT_F_20-24_MRD_U18", "Y20T24", "92367ee9d561474588018527f2e48cc00b3ac161a1b45a3f759acf5b3b5f9270"),
    "fgm": ("PT_FGM", "PT_F_15-49_FGM", "Y15T49", "502afa8ea67b956e886172a9d534e8ab264c1265f832d2aa2e989273b3c390d4"),
    "birth": ("MNCH", "MNCH_SAB", "Y15T49", "a1765a9c3b425318942cf306ad54cceeaf9e99a49c0894181fdc2aa5b13dc82b"),
}
TOTALS = (
    "SEX", "RESIDENCE", "EDUCATION_LEVEL", "MOTHER_EDUCATION", "AGE_AT_BIRTH", "SCHOOL_ED_LEVEL",
    "RELIGIOUS_GROUP", "ETHNIC_GROUP", "PROJ_SCENARIO", "CH_MARRIAGE_STATUS", "MARITAL_STATUS",
    "FGM_PRACTITIONER", "FGM_TYPE", "AGE_FGM", "MTH_FGM_STATUS",
)


@dataclass
class Entry:
    year: int
    source: str
    status: str
    note: str
    values: list[float | None]
    middleSample: int | None = None


def observation(*, row: dict[str, str]) -> float | None:
    if row["OBS_STATUS"] == "U":
        return None
    if row["OBS_STATUS"] not in ("RP", "RA") or row["UNIT_MEASURE"] != "PCNT" or row["OBS_CONF"] not in ("", "F"):
        raise ValueError(f"Check status or units for {row['REF_AREA']}")
    value = float(row["OBS_VALUE"])
    if not 0 <= value <= 100:
        raise ValueError("Invalid percentage")
    return value


def extract(*, cache: Path, key: str, places: set[str]) -> dict[str, Entry]:
    flow, code, age, digest = SPEC[key]
    path = cache / f"women-sdmx-{key}.csv"
    if not path.exists():
        url = f"{HOST}{flow},1.0/.{code}.?format=csv&labels=both"
        with urllib.request.urlopen(url=url, timeout=90) as response:
            path.write_bytes(response.read())
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Changed UNICEF source {key}. Review the downloaded CSV before a new release.")
    surveys: dict[tuple[str, int, str], Entry] = {}
    with path.open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            iso, part = row["REF_AREA"], row["WEALTH_QUINTILE"]
            if iso not in places or part not in ("Q1", "Q2", "Q3", "Q4", "Q5"):
                continue
            if row["AGE"] != age or row["INDICATOR"] != code or row["TIME_PERIOD_METHOD"] != "EOF":
                raise ValueError(f"Check age and period for {iso}")
            if any(row.get(dim, "_T") != "_T" for dim in TOTALS):
                continue
            year = int(row["TIME_PERIOD"])
            source = row.get("Data Source", row["DATA_SOURCE"])
            # Two spellings in Malawi and Zambia differ only by capitalization.
            # Coalesce only if the quintile values are identical.
            group = (iso, year, source.casefold())
            flags = [row["OBS_FOOTNOTE"], row["SERIES_FOOTNOTE"]]
            if row.get("SOWC_FLAG_B") and not any(flags):
                flags.append(row["SOWC flag B"])
            item = surveys.setdefault(group, Entry(year=year, source=source, status=row["Observation Status"],
                                                  note=" ".join(filter(None, flags)), values=[None] * 5))
            idx = int(part[1]) - 1
            value = observation(row=row)
            if value is None:
                continue
            if item.values[idx] is not None and item.values[idx] != value:
                raise ValueError(f"Conflicting duplicate {group}")
            item.values[idx] = value
            if idx == 2:
                if sample := row.get("UNWGTD_SAMPL_SIZE"):
                    item.middleSample = int(sample)
                item.status = row["Observation Status"]
                item.note = " ".join(filter(None, flags))
    results: dict[str, Entry] = {}
    for (iso, year, _), item in surveys.items():
        if item.values[2] is None:
            continue
        if iso in results and results[iso].year == year:
            raise ValueError(f"Ambiguous record for {iso}")
        if iso not in results or year > results[iso].year:
            results[iso] = item
    return results


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ROOT / "src/data/atlas/middle.json")
    args = parser.parse_args()
    args.cache.mkdir(exist_ok=True, parents=True)
    places = set(json.loads((ROOT / "src/data/atlas/series.json").read_text())["countries"]) - {"WLD"}
    data = {}
    for key, (flow, code, age, digest) in SPEC.items():
        rows = extract(cache=args.cache, key=key, places=places)
        data[key] = {"url": f"{HOST}{flow},1.0/.{code}.?format=csv&labels=both", "code": code, "age": age,
                     "sha256": digest, "countries": {iso: asdict(item) for iso, item in sorted(rows.items())}}
    release = {"publisher": "UNICEF Data Warehouse", "retrieved": "2026-12-12",
               "terms": "https://data.unicef.org/open-data/", "series": data}
    args.output.write_text(json.dumps(release, ensure_ascii=False, allow_nan=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
