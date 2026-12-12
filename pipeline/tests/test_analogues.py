import pytest

from doom_pipeline.analogues import Exports, totals


def read(*, rows: list[bytes]) -> Exports:
    return totals(
        rows=rows,
        year=2023,
        codes={b"1": "AAA", b"2": "BBB", b"3": "CCC"},
        products={b"020711", b"020712", b"100111", b"010121"},
    )


def test_nominal_values_aggregate_by_exporter_across_destinations_and_hs6() -> None:
    result = read(rows=[
        b"2023,1,2,020711,0.49999999999999994,NA",
        b"2023,1,3,020712,0.005,2",
        b"2023,2,1,020711,1,NA",
        b"2023,3,2,100111,5,NA",
        b"2023,1,3,010121,12,10",
    ])
    assert result["0207"] == {"AAA": 505, "BBB": 1000}
    assert result["1001"] == {"CCC": 5000}
    assert result["8542"] == {}
    assert "0101" not in result


@pytest.mark.parametrize("line", [
    b"2022,1,2,020711,1,1",
    b"2023,1,1,020711,1,1",
    b"2023,1,2,020713,1,1",
    b"2023,1,2,020711,0,1",
    b"2023,1,2,020711,0.0007,1",
])
def test_bad_row_rejected(line: bytes) -> None:
    with pytest.raises(ValueError):
        read(rows=[line])
