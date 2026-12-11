"""Offline loader checks, then release checks on every published series."""

import csv
from io import BytesIO, StringIO
import json
from pathlib import Path
from zipfile import ZipFile

import pytest

from doom_pipeline.atlas import RELEASE, ROOT, load, metadata, points, verify
from doom_pipeline.atlas_catalog import Indicator, catalogue

POP = Indicator(group="people", id="population", name="Population", unit="people", code="SP.POP.TOTL")


def fixture_archive() -> BytesIO:
    data = BytesIO()
    with ZipFile(data, mode="w") as archive:
        series = StringIO()
        csv.writer(series).writerows([
            ["Series Code", "Indicator Name", "Long definition", "Source", "License Type", "Limitations and exceptions", "Aggregation method"],
            [POP.code, "Population, total", "test definition", "test provider", "CC BY-4.0", "test caveat", "sum"],
        ])
        archive.writestr("WDISeries.csv", series.getvalue())
        archive.writestr("WDICountry.csv", "Country Code,Short Name,Region,2-alpha code\nEGY,Egypt,Africa,EG\nWLD,World,,1W\nEUU,EU,,EU\n")
        archive.writestr("WDICSV.csv",
            "Country Code,Indicator Code,1989,1990,1991,1992,1993\n"
            "EGY,SP.POP.TOTL,6,0,,8,9\nEUU,SP.POP.TOTL,7,15,,16,17\n"
            "WLD,SP.POP.TOTL,12,25,,28,30\nEGY,OTHER,11,12,13,14,15\n")
    return data


def test_source_fields_and_missing_values() -> None:
    with ZipFile(fixture_archive()) as archive:
        indicators, countries = load(archive=archive, specs=[POP])
    assert list(countries) == ["EGY", "WLD"]
    assert countries["EGY"].series == {"population": [(1990, 0), (1992, 8), (1993, 9)]}
    assert countries["WLD"].series["population"][-1] == (1993, 30)
    assert indicators[0]["provider"] == "test provider"
    assert indicators[0]["definition"] == "test definition"
    assert indicators[0]["limitations"] == "test caveat"


def test_rejects_bad_inputs(tmp_path: Path) -> None:
    with pytest.raises(ValueError, match="license"):
        metadata(spec=POP, raw={"License Type": "unknown"})
    with pytest.raises(ValueError, match="Nonfinite"):
        points(row={"1990": "NaN"}, years=[1990])
    with ZipFile(fixture_archive()) as archive, pytest.raises(ValueError, match="Duplicate"):
        load(archive=archive, specs=[POP, POP])
    path = tmp_path / "altered.zip"
    path.write_bytes(b"changed")
    with pytest.raises(ValueError, match="SHA-256"):
        verify(path=path)


def test_published_vintage() -> None:
    data = json.loads((ROOT / "src/data/atlas/series.json").read_text(encoding="utf-8"))
    assert data["release"] == RELEASE
    assert [(i["id"], i["code"], i["name"], i["unit"], i["group"]) for i in data["indicators"]] == [
        (s.id, s.code, s.name, s.unit, s.group) for s in catalogue()
    ]
    assert all(i["license"] == RELEASE["license"] and i["provider"] and i["definition"] for i in data["indicators"])
    countries = data["countries"]
    assert "HIC" not in countries
    assert data["richWorldConsumption"][-1] == [2024, 31531.904187776818]
    assert len(countries) == 218 and "EUU" not in countries
    assert countries["WLD"]["series"]["population"][-1] == [2025, 8215424893]
    assert countries["EGY"]["series"]["population"][-1] == [2025, 118365995]
    assert countries["FRA"]["series"]["gdp_growth"][-1] == [2025, 0.8409499554795872]
    selected = {i.id for i in catalogue()}
    assert selected == {key for c in countries.values() for key in c["series"]}
    for country in countries.values():
        assert country["name"] and country["region"] and country["series"]
        for sequence in country["series"].values():
            years = [year for year, value in sequence]
            assert years == sorted(set(years))
            assert 1990 <= years[0] <= years[-1] <= 2025
