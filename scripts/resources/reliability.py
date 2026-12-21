# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""RTE éCO2mix definitive half-hour observations. Keep only complete, continuous weeks."""

import csv
from calendar import isleap
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from sources import DEST, source, write

BASE = "https://odre.opendatasoft.com/api/explore/v2.1/catalog/datasets/eco2mix-national-cons-def"
PARAMETERS = "/exports/csv?select=perimetre,nature,date,heure,date_heure,consommation,eolien,solaire,nucleaire,hydraulique,pompage,ech_physiques&where=date%20like%20%27{year}-%25%27&timezone=UTC&order_by=date%2Cheure"
DIGESTS = {
    "fr-2012.csv": "1d0eaa2c9f30da0d1614c10425cec2c0641ce988d72de07b830354742d33abd0",
    "fr-2013.csv": "66ef656f2e98fe040cbad244c73cf9d476a5d8226ed145b500243c2060142f4f",
    "fr-2014.csv": "dd7e644175f544b49e4c24517526e0882996677707cef6778db5bacae110e265",
    "fr-2015.csv": "cce5f95c55f4915d8eeb7967cb852f3a47e4289938103e9258d6d5af230b3931",
    "fr-2016.csv": "ceae656e20e3bf5985e7fbb6afe556104ffa08926b533943b36e689c4e2b7ce5",
    "fr-2017.csv": "7d09fedd2c6790e0846575cc9babff809a7e2bb23b1720dc421cedd0830ebd3d",
    "fr-2018.csv": "5e012fe1541d9b68f5a10c3fed672f4f43fc429d57fef89d28b17a09761dc50c",
    "fr-2019.csv": "1b081015eb6f057483b350cd15cac39dae5ef22788b54a07fa29be7bc591cca2",
    "fr-2020.csv": "3748b4ea84511d0495edad11e9874f3ddc57ff66131ef735116417104cb19d6a",
    "fr-2021.csv": "8a75c998e5ebda45eabbae06e4f919b6e88fe1bcc6b44bea7d29f9bd4483c77f",
    "fr-2022.csv": "389e6e8b7b23a41de8e1004589e68413f69943f210660eba446139734a4b45dc",
    "fr-2023.csv": "ed0b10cf44e3424551a4e71fec5a4a46e907dca009f77cf1dcff3bc9bd85ad36",
    "fr-2024.csv": "523b198778016e48f461ac50fcfe98a63f1759d842d690ceb711a9ce7f982096",
    "fr-2025.csv": "0eda013a31b624f9482ab29d5c250fb82a05d72d2c787d7bfd8ebb9d694d0f28",
}
MEASURES = {
    "load": "consommation",
    "wind": "eolien",
    "solar": "solaire",
    "hydro": "hydraulique",
    "nuclear": "nucleaire",
    "pump": "pompage",
    "exchange": "ech_physiques",
}
Profile = dict[str, list[int]]
WEEK = 336


def extract(*, year: int, path: Path) -> Profile:
    values: Profile = {key: [] for key in MEASURES}
    values["exclude"] = []
    start = datetime(year=year, month=1, day=1)
    paris = ZoneInfo(key="Europe/Paris")
    with path.open(encoding="utf-8-sig", newline="") as file:
        for index, row in enumerate(csv.DictReader(file, delimiter=";")):
            local = start + timedelta(minutes=15 * index)
            assert row["nature"] == "Données définitives" and row["perimetre"] == "France"
            assert row["date"] == local.strftime("%Y-%m-%d") and row["heure"] == local.strftime("%H:%M")
            if index % 2:
                assert not row["consommation"]
                continue
            # RTE provides 48 wall-clock slots every day, including clock changes.
            # Exclude the whole transition day from candidate weeks. Keep the 48 published
            # observations in annual totals to avoid inventing a missing autumn hour.
            if local.hour == 0 and local.minute == 0:
                before = local.replace(tzinfo=paris)
                if before.utcoffset() != (before + timedelta(days=1)).utcoffset():
                    values["exclude"].append(index // 2)
            for key, source_key in MEASURES.items():
                values[key].append(int(row[source_key]))
    assert len(values["load"]) == (365 + isleap(year)) * 48 and len(values["exclude"]) == 2
    return values


def compare(*, profile: Profile) -> dict[str, int | float]:
    load = profile["load"]
    solar = profile["solar"]
    wind = profile["wind"]
    demand = sum(load)
    supply = sum(solar) + sum(wind)
    # Integer cross-multiplication keeps ties at the first qualifying half hour.
    gap = [
        demand_mw * supply - (wind_mw + solar_mw) * demand
        for demand_mw, wind_mw, solar_mw in zip(load, wind, solar, strict=True)
    ]
    rolling = sum(gap[:WEEK])
    worst = rolling
    start = 0
    for i in range(1, len(gap) - WEEK + 1):
        rolling += gap[i + WEEK - 1] - gap[i - 1]
        if rolling > worst and not any(i < j + 48 and i + WEEK > j for j in profile["exclude"]):
            worst = rolling
            start = i
    period = slice(start, start + WEEK)
    week = sum(load[period])
    n = sum(wind[period]) + sum(solar[period])
    assert week * supply - n * demand == worst
    return {"start": start, "demand": demand, "renewable": supply, "week": week, "observed": n}


def main() -> None:
    profiles: dict[int, Profile] = {}
    summary: dict[int, dict[str, int | float]] = {}
    for year in range(2012, 2026):
        name = f"fr-{year}.csv"
        data = source(name=name, url=BASE + PARAMETERS.format(year=year), digest=DIGESTS[name])
        profiles[year] = extract(year=year, path=data)
        summary[year] = compare(profile=profiles[year])
        a = summary[year]
        print(
            year,
            datetime(year, 1, 1) + timedelta(minutes=30 * a["start"]),
            round((a["week"] - a["observed"] * a["demand"] / a["renewable"]) / 2e6, 2),
            "TWh",
        )
    write(path=DEST / "reliability.json.gz", data=profiles)
    write(path=DEST / "low-weeks.json", data=summary)


if __name__ == "__main__":
    main()
