import json
from pathlib import Path

import pytest

from doom_pipeline.trade import YEAR, aggregate, archive_path, publish

CODES = {"1": ("AAA", "North"), "2": ("BBB", "East"), "3": ("CCC", "West")}
PRODUCTS = {"010121", "100111", "100119"}


def test_bilateral_flows_are_counted_once_and_rolled_up_by_chapter(tmp_path: Path) -> None:
    year = str(YEAR)
    rows = [
        [year, "1", "2", "100111", "1.5", "NA"],
        [year, "1", "2", "100119", "0.49999999999999994", "2.0"],
        [year, "2", "1", "010121", "1.001", "4"],
        [year, "3", "2", "100119", "2", "NA"],
    ]
    bilateral, selected, names, count = aggregate(rows=rows, codes=CODES, products=PRODUCTS)
    publish(bilateral=bilateral, selected=selected, names=names, count=count, output=tmp_path)
    index = json.loads((tmp_path / "trade.json").read_text())
    assert index["total"] == 5001
    assert index["essentials"]["total"] == 4000
    assert index["essentials"]["countries"]["BBB"]["imports"]["products"] == [["1001", 4000, "AAA", 2000]]
    assert (index["flows"], index["rows"]) == (3, 4)
    assert sorted(index["products"]) == ["01", "10"]
    assert index["countries"]["BBB"]["imports"] == {
        "total": 4000,
        "partners": [["AAA", 2000], ["CCC", 2000]],
        "products": [["10", 4000, "AAA", 2000]],
    }
    assert index["countries"]["BBB"]["exports"]["products"] == [["01", 1001, "AAA", 1001]]
    assert json.loads((tmp_path / "trade" / "BBB.json").read_text())["imports"]["10"] == [
        ["AAA", 2000], ["CCC", 2000]
    ]


@pytest.mark.parametrize(
    "change",
    [
        {0: "2020"},
        {2: "1"},
        {3: "100100"},
        {4: "-1"},
        {4: "0.0007"},
    ],
)
def test_invalid_date_domestic_flow_product_or_amount_is_rejected(change: dict[int, str]) -> None:
    row = [str(YEAR), "1", "2", "100111", "1.5", "NA"]
    for index, value in change.items():
        row[index] = value
    with pytest.raises(ValueError):
        aggregate(rows=[row], codes=CODES, products=PRODUCTS)


def test_wrong_release_fails_closed(tmp_path: Path) -> None:
    (tmp_path / "BACI_HS22_V202601.zip").write_bytes(b"not the reviewed release")
    with pytest.raises(ValueError, match="differs"):
        archive_path(cache=tmp_path)


@pytest.mark.parametrize("digits", [2, 4])
def test_country_detail_agrees_with_totals_and_other_end_of_every_trade(digits: int) -> None:
    directory = Path(__file__).resolve().parents[2] / "src/data/atlas"
    index = json.loads((directory / "trade.json").read_text())
    assert (index["year"], index["rows"], index["flows"]) == (2024, 11250411, 869911)
    assert index["total"] == 22944492970774
    assert len(index["countries"]) == 226
    assert index["countries"]["FRA"]["imports"]["total"] == 745646808838
    assert index["essentials"]["total"] == 7125908366841
    assert index["essentials"]["flows"] == 135818
    assert ["1001", 5203513316, "RUS", 3057344485] in index["essentials"]["countries"]["EGY"]["imports"]["products"]
    assert len(index["products"]) == 96
    assert index["names"]["CIV"] == "Côte d'Ivoire"
    assert index["names"]["BEL"] == "Belgium"
    assert index["countries"]["EGY"]["imports"]["partners"][0] == ["CHN", 16701805729]
    panel = index if digits == 2 else index["essentials"]
    assert len(panel["products"]) == (96 if digits == 2 else 38)
    # Remove matching imports from the export ledger to catch missing or asymmetric rows.
    ledger: dict[tuple[str, str, str], int] = {}
    for direction in ("exports", "imports"):
        total = 0
        for country, sides in panel["countries"].items():
            detail = json.loads((directory / "trade" / f"{country}.json").read_text())[direction]
            summary = sides[direction]
            assert {k for k in detail if len(k) == digits} == {row[0] for row in summary["products"]}
            if digits == 4:
                # The sum of selected headings cannot exceed the parent chapter for any partner.
                available = {k: dict(v) for k, v in detail.items() if len(k) == 2}
                for heading, partners in detail.items():
                    if len(heading) == 4:
                        for partner, usd in partners:
                            available[heading[:2]][partner] -= usd
                            assert available[heading[:2]][partner] >= 0
            partner_totals: dict[str, int] = {}
            for chapter, amount, leader, value in summary["products"]:
                rows = detail[chapter]
                assert chapter in panel["products"]
                assert sum(row[1] for row in rows) == amount
                assert rows[0] == [leader, value]
                assert rows == sorted(rows, key=lambda row: (-row[1], row[0]))
                for partner, usd in rows:
                    assert partner != country and partner in index["names"]
                    assert isinstance(usd, int) and usd > 0
                    partner_totals[partner] = partner_totals.get(partner, 0) + usd
                    if direction == "exports":
                        ledger[country, partner, chapter] = usd
                    else:
                        assert ledger.pop((partner, country, chapter)) == usd
            assert partner_totals == dict(summary["partners"])
            assert sum(partner_totals.values()) == summary["total"]
            total += summary["total"]
        assert total == panel["total"]
        if direction == "exports":
            assert len(ledger) == panel["flows"]
    assert ledger == {}
