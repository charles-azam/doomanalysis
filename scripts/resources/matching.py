# /// script
# requires-python = ">=3.13"
# dependencies = ["pymupdf"]
# ///
"""Replay the buyer-side accounting, without rerunning the optimization.

Riepin & Brown, Energy Strategy Reviews 54, 101488 (2024). Data and article
CC BY 4.0. Original study and configuration are checked independently.
"""

import csv
import io
import re
from math import isclose, isfinite
from pathlib import Path
from zipfile import ZipFile

import pymupdf
from sources import DEST, source, write

FILES = {
    "firm-247.zip": "https://zenodo.org/records/12819516/files/all_results.zip?download=1",
    "firm-247-journal.pdf": "https://api-depositonce.tu-berlin.de/server/api/core/bitstreams/c5cdc686-6a8b-4a2d-9dd9-5ce1fca2190e/content",
    "firm-247-config": "https://raw.githubusercontent.com/Irieo/247-procurement-paper/9bec5ed9b7a3c04952393fb84634803f80c5e965/config.yaml",
    "firm-247-summary": "https://raw.githubusercontent.com/Irieo/247-procurement-paper/9bec5ed9b7a3c04952393fb84634803f80c5e965/scripts/summarise_network.py",
    "firm-247-solve": "https://raw.githubusercontent.com/Irieo/247-procurement-paper/9bec5ed9b7a3c04952393fb84634803f80c5e965/scripts/solve_network.py",
}
DIGESTS = {
    "firm-247.zip": "df3a1ce9c01ede94d59b3a554d1dcd86cb6c8c6ad2c7f5a00ef928cefcf87d0f",
    "firm-247-journal.pdf": "7e2ff9a8c4bdde91fbae1e6e0817a3c3ee4ec5328d999eaa3eb1d33866970c16",
    "firm-247-solve": "7609cb977ad5f5749acd6cbd1d38a2c0204eee7548a23f1419ac4421b8d6d22f",
    "firm-247-summary": "8a5a079a1d3accbe64afe83ffaee87f2e839291cb490ee16230b7038c9e97e01",
    "firm-247-config": "851d899a1deeb22f35c5878b20d5d92caaebc9ebed408a11496859101801814a",
}
# The generic advanced firm plant is called adv_geothermal in the code.
# The paper uses it for a high-capital-cost resource such as nuclear or geothermal.
POWER = ("onwind", "solar", "battery_discharger", "H2_Fuel_Cell", "allam_ccs", "adv_geothermal")
COSTS = (
    ("onwind",),
    ("solar",),
    ("battery_inverter", "battery_storage"),
    ("hydrogen_electrolysis", "hydrogen_fuel_cell", "hydrogen_storage"),
    ("allam_ccs",),
    ("adv_geothermal",),
    ("grid",),
)
POLICIES = ["ref", "res100", "cfe80", "cfe85", "cfe90", "cfe95", "cfe98", "cfe99", "cfe100"]
LOAD = {"IE": 2200, "DK": 2240, "DE": 38410, "PL": 11140}


def raw(*, name: str) -> Path:
    return source(name=name, url=FILES[name], digest=DIGESTS[name])


def check_model() -> None:
    with pymupdf.open(raw(name="firm-247-journal.pdf")) as paper:
        pages = [" ".join(page.get_text().split()) for page in paper]
    for excerpt in ("2920 snapshots", "3-hourly average", "zone DK1", "20%", "salt caverns", "Allam cycle"):
        assert excerpt in pages[2]
    config = raw(name="firm-247-config").read_text()
    assert 'profile_shape: "baseload"' in config
    for area, load in LOAD.items():
        assert f"  {area}: {load}." in config
    solve = raw(name="firm-247-solve").read_text()
    assert "shape_base = [1 / 24] * 24" in solve
    summary = raw(name="firm-247-summary").read_text()
    assert 'results["ci_average cost"] = results["ci_total_cost"] / results["ci_demand_total"]' in summary


def account(*, data: dict[str, float], mw: float, policy: str, palette: str) -> dict[str, object]:
    assert all(isfinite(x) for x in data.values())
    demand = data["ci_demand_total"]
    assert abs(demand - mw * 8760) < 1e-8
    local = data["ci_fraction_clean_used_local"]
    grid = data["ci_fraction_clean_used_grid"]
    coverage = data["ci_fraction_clean_used"]
    assert isclose(local + grid, coverage) and -1e-5 <= coverage <= 1.00001
    assert isclose(data["ci_clean_used_total"] / demand, coverage)
    assert data["ci_fraction_clean_excess"] < 0.20001
    if policy.startswith("cfe"):
        assert coverage >= float(policy[3:]) / 100 - 1e-6
    power = [data.get("ci_cap_" + k, 0.0) for k in POWER]
    if palette == "p1":
        assert power[3:] == [0, 0, 0]
    elif palette == "p2":
        assert power[4:] == [0, 0]
    costs = [sum(data.get("ci_cost_" + k, 0.0) for k in parts) / demand for parts in COSTS]
    assert min(costs + power) >= 0.0
    gross = data["ci_average cost"]
    revenue = data["ci_average_revenue"]
    assert isclose(sum(costs), gross) and isclose(gross * demand, data["ci_total_cost"])
    assert isclose(revenue * demand, data["ci_revenue_grid"]) and revenue >= 0.0
    return {
        "gross": round(gross, 6),
        "revenue": round(revenue, 6),
        "local": round(local, 8),
        "grid": round(grid, 8),
        "euros": [round(v, 6) for v in costs],
        "capacity": [round(v, 5) for v in power],
    }


def main() -> None:
    check_model()
    tables = []
    with ZipFile(raw(name="firm-247.zip")) as archive:
        for buyers in (10, 25):
            for year in (2025, 2030):
                for zone, base in LOAD.items():
                    power = base * buyers / 100
                    sheets = {}
                    for palette in ("p1", "p2", "p3"):
                        path = f"{buyers}/{year}/{zone}/{palette}/"
                        rows = csv.reader(
                            io.StringIO(archive.read("all_results/csvs/" + path + "summary.csv").decode())
                        )
                        assert next(rows) == ["", *POLICIES]
                        metrics = {
                            name: list(map(float, items)) for name, *items in rows if name.startswith("ci_")
                        }
                        assert all(len(items) == len(POLICIES) for items in metrics.values())
                        cases = []
                        for i, policy in enumerate(POLICIES):
                            data = {name: values[i] for name, values in metrics.items()}
                            # Reconcile the release's redundant single-scenario YAML and wide CSV.
                            yaml = archive.read("all_results/summaries/" + path + policy + ".yaml").decode()
                            fields = {
                                k: float(v)
                                for k, v in re.findall(r"^(ci_[\w ]+): (\S+)$", yaml, re.MULTILINE)
                            }
                            assert data == fields
                            cases.append(account(data=data, mw=power, policy=policy, palette=palette))
                        sheets[palette] = cases
                    tables.append(
                        {"zone": zone, "year": year, "buyers": buyers, "mw": power, "cases": sheets}
                    )
    write(path=DEST / "matching.json", data={"tables": tables, "policies": POLICIES, "sources": FILES})


if __name__ == "__main__":
    main()
