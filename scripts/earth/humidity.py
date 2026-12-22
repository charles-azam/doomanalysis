# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy", "netCDF4"]
# ///
"""Publish observed Met Office HadISDH land and extreme indices as monthly slices.
The latest provisional release replaces its input network. Retain the complete
1973-2024 release, its monthly station counts and the source quality information.
"""

import json
from hashlib import file_digest
from pathlib import Path

import netCDF4 as nc
import numpy as np
from numpy.typing import NDArray

from source import packed, fetch, publish

LAND = "4.6.1.2024f"
EXTREME = "1.2.0.2024f"
BASE = "https://www.metoffice.gov.uk/hadobs/hadisdh/data/HadISDH."
END = "_FLATgridHOM5by5_anoms9120.nc"
KEYS = {
    "rh": ("landRH", "rh"),
    "q": ("landq", "q"),
    "temp": ("landT", "t"),
    "tw": ("landTw", "tw"),
    "peak": ("extremesTwX", "tw_max"),
    "hot": ("extremesTX35", "t_max_ex35"),
    **{f"wet{v}": (f"extremesTwX{v}", f"tw_max_ex{v}") for v in range(25, 36, 2)},
}
MISSING = 65535
MONTHS = 624
type Matrix = NDArray[np.float64]
type Selection = NDArray[np.bool_]
type Grid = NDArray[np.uint16]


def encode(
    *,
    values: Matrix,
    keep: Selection,
    scale: int = 100,
    offset: int = 10000,
    percent: bool = False,
) -> Grid:
    chosen = values[keep]
    assert np.isfinite(chosen).all()
    if percent:
        assert chosen.min() >= 0 and chosen.max() <= 100
    data = np.rint(chosen * scale) + offset
    assert data.min() >= 0 and data.max() < 60000
    if percent:
        data[(chosen > 0) & (data == offset)] = 60001
    result = np.full(values.shape, MISSING, dtype="<u2")
    result[keep] = data
    return result[:, ::-1, :]


def read(*, code: str, checks: dict[str, str]) -> tuple[dict[str, str | int], Grid]:
    stem, field = KEYS[code]
    extreme = stem.startswith("extremes")
    version = EXTREME if extreme else LAND
    url = BASE + stem + "." + version + END
    name = "had" + stem + "24.nc"
    path = fetch(name=name, url=url)
    with path.open(mode="rb") as stream:
        assert file_digest(stream, "sha256").hexdigest() == checks[name], name
    with nc.Dataset(filename=path, mode="r") as f:
        assert f.Version == version
        assert "Open Government Licence" in f.Licence
        np.testing.assert_array_equal(f["longitude"][:], np.arange(-177.5, 180, 5))
        np.testing.assert_array_equal(f["latitude"][:], np.arange(-87.5, 90, 5))
        for i, date in enumerate(
            nc.num2date(times=f["time"][:], units=f["time"].units)
        ):
            assert (date.year, date.month) == (1973 + i // 12, 1 + i % 12)

        def band(*, key: str) -> Matrix:
            return f[key][:].astype(np.float64).filled(np.nan)

        actual = band(key=field + "_abs")
        reference = band(key=field + "_clims")
        stations = band(key="actual_n_stations")
        quality = band(key="HQscore" if extreme else field + "_combinederr")
        valid = np.isfinite(actual)
        assert actual.shape == (MONTHS, 36, 72) and reference.shape == (12, 36, 72)
        assert np.array_equal(valid, stations > 0)
        assert np.isfinite(quality[valid]).all() and (quality[valid] >= 0).all()
        assert np.equal(stations[valid], np.rint(stations[valid])).all()
        if extreme:
            assert np.equal(quality[valid], np.rint(quality[valid])).all()
        keep = valid & (quality < 7) if extreme else valid
        percent = f[field + "_abs"].units in ("%", "%rh")
        values = encode(values=actual, keep=keep, percent=percent)
        archive = np.concatenate(
            [
                values,
                encode(values=stations, keep=valid, scale=1, offset=0),
                encode(
                    values=quality, keep=valid, scale=1 if extreme else 100, offset=0
                ),
                encode(values=reference, keep=np.isfinite(reference), percent=percent),
            ]
        )
        assert archive.shape == (3 * MONTHS + 12, 36, 72)
        packed(path="humidity/" + code + ".bin", values=archive)
        summary: dict[str, str | int] = dict(
            url=url,
            variable=field,
            version=version,
            received=int(valid.sum()),
            published=int(keep.sum()),
            cells=int(keep.any(axis=0).sum()),
        )
        print(code, summary["received"], summary["published"], summary["cells"])
        return summary, values


def main() -> None:
    checks: dict[str, str] = json.loads(
        Path(__file__).with_name("humidity-manifest.json").read_text()
    )
    assert len(checks) == len(KEYS)
    summary = {}
    previous = None
    for code in KEYS:
        info, values = read(code=code, checks=checks)
        summary[code] = info
        if not code.startswith("wet"):
            continue
        if previous is not None:
            np.testing.assert_array_equal(previous == MISSING, values == MISSING)
            assert np.all(previous >= values) and np.all(values != 60001)
        previous = values
    publish(path="humidity/index.json", data=summary)


if __name__ == "__main__":
    main()
