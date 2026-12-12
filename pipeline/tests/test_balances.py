import json
from pathlib import Path
from typing import TypedDict

import pytest

from doom_pipeline.balances import Atlas, OUTPUT, Reading, Snapshot, Term, cached, check_food, electricity, net_trade, water


class System(TypedDict):
    id: str
    terms: list[Term]


class File(TypedDict):
    systems: list[System]
    countries: dict[str, dict[str, Reading]]
    worldPrimaryTJ: dict[str, float]


def test_import_ratios_are_signed_and_do_not_fill_missing_flows() -> None:
    exported = {"imports": 20.0, "exports": 60.0, "supply": 100.0}
    net_trade(values=exported, denominator="supply")
    assert exported["netShare"] == -40
    imported = {"imports": 200.0, "exports": 50.0, "supply": 100.0}
    net_trade(values=imported, denominator="supply")
    assert imported["netShare"] == 150
    missing = {"imports": 9.0, "supply": 8.0}
    net_trade(values=missing, denominator="supply")
    assert "netImports" not in missing and "netShare" not in missing
    zero = {"imports": 0.0, "exports": 0.0, "supply": 0.0}
    net_trade(values=zero, denominator="supply")
    assert zero["netImports"] == 0 and "netShare" not in zero
    small = {"imports": 0.00121953, "exports": 0.0, "consumption": 0.00121953}
    net_trade(values=small, denominator="consumption")
    assert small["netShare"] == 100


def test_stocks_are_subtracted_and_excess_discrepancies_fail() -> None:
    data = {"production": 25.0, "imports": 0.0, "exports": 5.0, "stocks": -8.0, "supply": 28.0}
    check_food(values=data)
    with pytest.raises(ValueError, match="reconciliation"):
        check_food(values={**data, "supply": 12.0})


def test_ember_keeps_most_recent_year_with_generation_and_demand(tmp_path: Path) -> None:
    path = tmp_path / "example.csv"
    header = "Area,ISO 3 code,Year,Electricity source,Generation (TWh),Capacity (GW),Emissions intensity (gCO2e/kWh)\n"
    sample = ("Example,AAA,2025,Total generation,32,,\nExample,AAA,2024,Total generation,20,,\n"
              "Example,AAA,2024,Demand,16,,\nExample,AAA,2024,Net imports,-4,,\n")
    path.write_text(header + sample)
    atlas = Atlas()
    history = electricity(path=path, atlas=atlas, codes={"AAA"})
    assert len(history["AAA"]) == 1
    assert history["AAA"][0] == atlas.countries["AAA"]["electricity"]
    row = atlas.countries["AAA"]["electricity"]
    assert row["year"] == 2024
    assert row["values"]["netShare"] == -25
    assert "capacity" not in row["values"]
    path.write_text(header + sample + "Example,AAA,2025,Demand,32,,\nExample,AAA,2025,Net imports,0,,\n")
    full = electricity(path=path, atlas=Atlas(), codes={"AAA"})
    assert [r["year"] for r in full["AAA"]] == [2024, 2025]
    assert full["AAA"][1]["values"]["netImports"] == 0
    path.write_text(header + sample.replace("imports,-4", "imports,4"))
    with pytest.raises(ValueError, match="reconcile"):
        electricity(path=path, atlas=Atlas(), codes={"AAA"})


def test_water_preserves_missing_and_flags_inconsistent_shares(tmp_path: Path) -> None:
    path = tmp_path / "water.json"
    values = {"FWTL.K3": 2.0, "FWAG.ZS": 50.0, "FWDM.ZS": 20.0, "FWIN.ZS": 45.0, "INTR.K3": None}
    rows = [{"countryiso3code": "AAA", "date": "2023", "indicator": {"id": "ER.H2O." + k}, "value": v}
            for k, v in values.items()]
    path.write_text(json.dumps([{"pages": 1, "total": len(rows)}, rows]))
    atlas = Atlas()
    water(path=path, atlas=atlas, codes={"AAA"})
    result = atlas.countries["AAA"]["water"]
    assert result["values"]["agricultureShare"] == 50
    assert "agriculture" not in result["values"]
    assert result["flags"]
    assert "internal" not in result["values"]


def test_cache_fails_closed_on_changed_data(tmp_path: Path) -> None:
    (tmp_path / "mock.csv").write_text("different")
    snap = Snapshot(file="mock.csv", url="", release="2024", sha256="wrong")
    with pytest.raises(ValueError, match="Checksum"):
        cached(directory=tmp_path, source=snap)


def test_published_balance_values() -> None:
    file: File = json.loads(OUTPUT.read_bytes())
    systems = {s["id"]: s for s in file["systems"]}
    assert len(systems) == len(file["systems"]) >= 100
    assert len(file["countries"]) >= 200
    for iso, place in file["countries"].items():
        for key, row in place.items():
            terms = systems[key]["terms"]
            assert row["values"].keys() <= {t["id"] for t in terms}
            assert row.get("status", {}).keys() <= row["values"].keys()
            if "supply" in row["values"]:
                check_food(values=row["values"])
            if iso == "WLD":
                assert "netShare" not in row["values"]
    egypt = file["countries"]["EGY"]
    france = file["countries"]["FRA"]
    assert egypt["wheat"]["values"]["supply"] == 9437 + 13430 - 1749 - 2547
    assert egypt["wheat"]["values"]["netShare"] == pytest.approx((13430 - 1749) / 18571 * 100)
    assert egypt["wheat"]["status"]["production"] == "I"
    assert egypt["water"]["values"]["agriculture"] == pytest.approx(61.35)
    brunei = file["countries"]["BRN"]["water"]
    assert brunei["values"]["domesticShare"] > 100 and "domestic" not in brunei["values"]
    assert brunei["flags"]
    assert file["countries"]["HTI"]["gas"]["values"]["netShare"] == 100
    vietnam = file["countries"]["VNM"]["fbs-2520"]
    assert vietnam["values"]["supply"] < 0 and "netShare" not in vietnam["values"]
    assert "negative apparent supply" in vietnam["flags"][-1]
    sri_lanka = file["countries"]["LKA"]["oil"]
    assert sri_lanka["values"]["production"] == sri_lanka["values"]["refining"] < 0
    assert france["electricity"]["values"]["demand"] == pytest.approx(574.372 - 93.8)
    assert france["gas"]["values"]["netImports"] == pytest.approx(45.3805707439 - 15.9692311358)
    assert file["worldPrimaryTJ"]["2024"] == file["countries"]["WLD"]["primary"]["values"]["consumption"]
