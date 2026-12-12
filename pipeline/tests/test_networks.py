import pytest

from doom_pipeline.networks import dollars


def test_values() -> None:
    assert dollars(value="0.001") == 1
    assert dollars(value="100.15000000001") == 100150
    for invalid in ("0", "-1", "3.0005", "NA"):
        with pytest.raises(ValueError):
            dollars(value=invalid)
