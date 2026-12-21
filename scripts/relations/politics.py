# /// script
# requires-python = ">=3.13"
# dependencies = ["pyreadr==0.5.9", "pandas==3.1.2"]
# ///
"""uv run scripts/relations/politics.py [--refresh]

V-Dem 16, V-Party 2 (separate CC BY-SA 4.0 adaptations), ParlGov 2024
(CC0) and the OECD Government at a Glance 2025 trust tables. The different
party coding systems, dates, surveys and expert ratings remain separate.
"""
import csv
import hashlib
import sqlite3
from collections import defaultdict
from datetime import date
from pathlib import Path
from typing import TypedDict

import pandas as pd
import pyreadr

from common import COUNTRIES, download, save

RELEASE = "f4dd26922e658442524dfd954bf14f7ebe622d5d"
BASE = f"https://raw.githubusercontent.com/vdeminstitute/vdemdata/{RELEASE}/data/"
SURVEY = "https://sdmx.oecd.org/public/rest/data/OECD.GOV.GIP,DSD_GOV_INT@DF_GOV_TDG_2025,1.0/?format=csvfilewithlabels"
PARL = "https://dataverse.harvard.edu/api/access/datafile/10437086"
CHECKS = {
    "vdem.RData": "39b412d39a061c18f20c98e4ad4d6355b05a0441df31be4ee9aec420dc3d95ea",
    "vparty.RData": "a4bde75e84c01ddfe5fc1fe8b32a87df2c13158eb658769f8a4ceb8f3ca5b964",
    "parlgov-stable.db": "b5f19c475198dc255d38468bbe8cb3febdc30688f4a349ee4d400beb48d60e46",
}
INDICES = {
    "elections": "v2x_polyarchy",
    "integrity": "v2xel_frefair",
    "courts": "v2x_jucon",
    "legislature": "v2xlg_legcon",
    "expression": "v2x_freexp_altinf",
    "association": "v2x_frassoc_thick",
    "law": "v2x_rule",
    "corruption": "v2x_corr",
    "access": "v2xeg_eqaccess",
    "gender": "v2x_gender",
    "liberties": "v2x_civlib",
    "polarization": "v2cacamps_osp",
}
QUESTIONS = {
    ("NG", "HMH"): "government", ("NG", "L"): "low", ("NG", "NEU"): "neutral", ("NG", "DK"): "unsure",
    ("LE", "HMH"): "parliament", ("CS", "HMH"): "service", ("CL", "HMH"): "justice", ("LG", "HMH"): "local",
    ("PE_EXT", "CON"): "voice", ("PE_INT", "CON"): "confidence",
    ("POL", "LIK"): "responsive", ("DAT", "LIK"): "data",
}

# Start joint series after breakups, reunifications and the 1949 China split.
# The separate Palestinian source units are never mapped as a national score.
START = {
    "CZE": 1993, "SVK": 1993, "DEU": 1991, "RUS": 1992, "SRB": 2007, "YEM": 1991,
    "VNM": 1976, "CHN": 1950, "TWN": 1950, "TZA": 1965,
}


class Profile(TypedDict):
    cabinets: list[dict[str, object]]
    parlgov: list[dict[str, object]]
    vparty: list[dict[str, object]]
    units: dict[str, dict[int, str]]


def checked(*, name: str, url: str) -> Path:
    path = download(name=name, url=url)
    assert hashlib.sha256(path.read_bytes()).hexdigest() == CHECKS[name]
    return path


def include(*, country: str, year: int) -> bool:
    return country in COUNTRIES and year >= START.get(country, 1946)


def expert(*, profiles: dict[str, Profile]) -> None:
    file = checked(name="vdem.RData", url=BASE + "vdem.RData")
    columns = ["country_text_id", "year", "histname"] + [
        key + suffix for key in INDICES.values() for suffix in ("", "_codelow", "_codehigh")
    ]
    # The source has thousands of columns. Keep one bounded batch in memory.
    output: dict[str, dict[str, dict[int, tuple[float, float, float]]]] = {k: {} for k in INDICES}
    total = 0
    for start in range(0, 40_000, 4_000):
        batch = pyreadr.read_r(path=str(file), row_offset=start, row_limit=4_000)["vdem"]
        total += len(batch)
        for row in batch[columns].itertuples(index=False, name=None):
            country, year, unit = str(row[0]), int(row[1]), str(row[2])
            if not include(country=country, year=year) and not (country == "PSG" and year >= 1946):
                continue
            assert year <= 2025 and unit and unit != "nan"
            place = "PSE" if country == "PSG" else country
            profiles[place]["units"].setdefault(country, {})[year] = unit
            for i, indicator in enumerate(INDICES):
                offset = 3 + 3 * i
                point, low, high = row[offset:offset + 3]
                if pd.isna(point):
                    assert pd.isna(low) and pd.isna(high)
                    continue
                assert 0 <= low <= point <= high <= (4 if indicator == "polarization" else 1)
                series = output[indicator].setdefault(country, {})
                assert year not in series
                series[year] = (float(point), float(low), float(high))
        size = len(batch)
        del batch
        if size < 4_000:
            break
    assert total == 28_092
    for key, series in output.items():
        national = [values for country, values in series.items() if country not in ("PSE", "PSG")]
        print(f"V-Dem {key} · {sum(len(s) for s in national):,} national observations, "
              f"{sum(2025 in s for s in national)} in 2025")
    save(name="expert", data=output)


def survey() -> None:
    records: dict[str, dict[int, dict[str, float]]] = {}
    file = download(name="oecd-trust.csv", url=SURVEY)
    with file.open(encoding="utf-8-sig", newline="") as contents:
        for row in csv.DictReader(contents):
            code = row["REF_AREA"]
            if code == "OECD_REP":
                continue
            question = QUESTIONS.get((row["MEASURE"].removeprefix("TRUST_"), row["SCALE"]))
            if question is None:
                continue
            assert code in COUNTRIES and row["UNIT_MEASURE"] == "PT_RESP" and row["UNIT_MULT"] == "0"
            year, value = int(row["TIME_PERIOD"]), float(row["OBS_VALUE"])
            assert year in (2021, 2023) and 0 <= value <= 100
            entry = records.setdefault(code, {}).setdefault(year, {})
            assert question not in entry
            entry[question] = value
    for key in ("government", "parliament", "justice", "local", "service", "voice", "confidence", "responsive", "data"):
        print(f"OECD {key} · " + " / ".join(
            str(sum(key in s.get(y, {}) for s in records.values())) for y in (2021, 2023)))
    for place, waves in records.items():
        for year, wave in waves.items():
            if "government" in wave:
                assert abs(100 - sum(wave[k] for k in ("government", "low", "neutral", "unsure"))) < 0.21, (place, year)
    save(name="trust", data=records)


def integer(value: float | None) -> int | None:
    if pd.isna(value):
        return None
    assert value is not None and value % 1 == 0
    return int(value)


def vparty(*, profiles: dict[str, Profile]) -> None:
    file = checked(name="vparty.RData", url=BASE + "vparty.RData")
    columns = [
        "country_text_id", "historical_date", "year", "v2paid", "v2paenname", "v2pashname",
        "v2pavote", "v2panumbseat", "v2patotalseat", "v2pagovsup", "v2paallian", "v2panaallian",
    ]
    source = pyreadr.read_r(path=str(file))["vparty"][columns]
    assert len(source) == 11_898
    grouped: dict[tuple[str, str], list[dict[str, object]]] = defaultdict(list)
    for code, dt, year, key, name, short, vote, seats, total, support, role, bloc in source.itertuples(index=False, name=None):
        assert isinstance(dt, date) and dt.year == year
        if not include(country=code, year=int(year)) or code == "PSE":
            continue
        if pd.isna(vote) and pd.isna(seats) and pd.isna(support):
            continue
        assert pd.isna(vote) or 0 <= vote <= 100
        assert pd.isna(seats) or 0 <= seats <= total
        assert pd.isna(support) or support in range(5)
        entry = {
            "key": int(key), "name": name, "short": None if pd.isna(short) else short,
            "vote": None if pd.isna(vote) else float(vote),
            "seats": integer(seats), "total": integer(total), "support": integer(support),
            "alliance": integer(role), "bloc": None if pd.isna(bloc) else bloc,
        }
        grouped[code, dt.isoformat()].append({k: v for k, v in entry.items() if v is not None})
    for code, dt in sorted(grouped, reverse=True):
        actors = grouped[code, dt]
        assert len({r["key"] for r in actors}) == len(actors)
        profiles[code]["vparty"].append({"date": dt, "rows": actors})
    print(f"V-Party · {len(grouped)} elections, {sum(map(len, grouped.values()))} party results, "
          f"{sum(bool(p['vparty']) for p in profiles.values())} atlas places")


def parlgov(*, profiles: dict[str, Profile]) -> None:
    path = checked(name="parlgov-stable.db", url=PARL)
    connection = sqlite3.connect(database=f"file:{path}?mode=ro", uri=True)
    connection.row_factory = sqlite3.Row
    elections: dict[int, list[dict[str, object]]] = {}
    for row in connection.execute("""
        SELECT * FROM view_election WHERE election_type = 'parliament'
        ORDER BY election_date DESC, election_id, seats DESC, party_id
    """):
        code = row["country_name_short"]
        if not include(country=code, year=int(row["election_date"][:4])):
            continue
        key = row["election_id"]
        if key not in elections:
            elections[key] = []
            profiles[code]["parlgov"].append({"key": key, "date": row["election_date"], "rows": elections[key]})
        item = {
            "key": row["party_id"], "name": row["party_name_english"] or row["party_name"], "short": row["party_name_short"],
            "vote": row["vote_share"], "seats": row["seats"], "total": row["seats_total"],
        }
        elections[key].append({k: v for k, v in item.items() if v is not None})
    cabinets: dict[int, list[dict[str, object]]] = {}
    for row in connection.execute("""
        SELECT * FROM view_cabinet WHERE cabinet_party = 1
        ORDER BY start_date DESC, cabinet_id, prime_minister DESC, seats DESC, party_id
    """):
        code = row["country_name_short"]
        if not include(country=code, year=int(row["start_date"][:4])):
            continue
        key = row["cabinet_id"]
        if key not in cabinets:
            cabinets[key] = []
            profiles[code]["cabinets"].append({
                "date": row["start_date"], "key": key, "name": row["cabinet_name"], "caretaker": bool(row["caretaker"]),
                "rows": cabinets[key],
            })
        cabinets[key].append({
            "key": row["party_id"], "name": row["party_name_english"] or row["party_name"],
            "short": row["party_name_short"], "pm": bool(row["prime_minister"]),
        })
    connection.close()
    print(f"ParlGov · {len(elections)} elections, {sum(map(len, elections.values()))} party results, "
          f"{len(cabinets)} cabinet records, {sum(bool(p['cabinets']) for p in profiles.values())} atlas places")


def main() -> None:
    profiles = {key: Profile(cabinets=[], parlgov=[], vparty=[], units={}) for key in COUNTRIES}
    survey()
    parlgov(profiles=profiles)
    vparty(profiles=profiles)
    expert(profiles=profiles)
    save(name="governments", data=profiles)


if __name__ == "__main__":
    main()
