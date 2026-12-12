from math import isclose

import pytest

from doom_pipeline.corridors import equivalent


def test_equivalence() -> None:
    for code, expected in (("100620", 87.5), ("100610", 70), ("100630", 100), ("190219", 136.8),
                           ("110100", 136.8), ("100199", 100), ("100590", 100)):
        assert isclose(equivalent(hs=code, weight="100") or 0, expected)
        assert equivalent(hs=code, weight="0") == 0
        assert equivalent(hs=code, weight="NA") is None
        assert equivalent(hs=code, weight="") is None
    for invalid in ("-1", "nan", "inf"):
        with pytest.raises(ValueError):
            equivalent(hs="100630", weight=invalid)
