from pathlib import Path

import pytest

from doom_pipeline.replacement import ARCHIVE, Panel, archive_path, extract


def read(*, rows: list[bytes]) -> Panel:
    return extract(rows=rows, year=2015, codes={b"1": "AAA", b"2": "BBB", b"3": "CCC"})


def test_weights_in_kg_and_values_in_dollars_preserve_reported_zeroes_and_gaps() -> None:
    result = read(rows=[
        b"2015,2,1,100630,1.001,0.49999999999999994",
        b"2015,1,3,100630,2.4,NA",
        b"2015,1,2,100630,10,0",
        b"2015,1,2,100111,1,2",
    ])
    assert result["100630"] == [
        ("AAA", "BBB", 0, 10000),
        ("AAA", "CCC", None, 2400),
        ("BBB", "AAA", 500, 1001),
    ]
    assert len(result) == 8
    assert "100111" not in result


@pytest.mark.parametrize("line", [
    b"2014,2,3,100630,2,0.4",
    b"2015,2,2,100630,2,0.4",
    b"2015,2,3,100630,0,0.4",
    b"2015,2,3,100630,2,-1",
    b"2015,2,3,100630,2,0.0007",
    b"2015,1,2,100630,2,3",
])
def test_bad_row_or_repeat_fails(line: bytes) -> None:
    with pytest.raises(ValueError):
        read(rows=[b"2015,1,2,100630,1,5", line])


def test_archive_pin(tmp_path: Path) -> None:
    (tmp_path / ARCHIVE).write_bytes(b"unexpected archive")
    with pytest.raises(ValueError, match="differs"):
        archive_path(cache=tmp_path)
