"""Reproduce the WDI vintage used for the 12 December national experiment."""
import argparse
import json
from pathlib import Path
from zipfile import ZipFile

from doom_pipeline.atlas import cache_release, points, read_countries, rows


def extract(*, path: Path, code: str = "SP.DYN.LE00.IN") -> dict[str, dict[int, float]]:
    cache_release(path=path)
    with ZipFile(path) as archive:
        places = set(read_countries(archive=archive)) - {"WLD"}
        history: dict[str, dict[int, float]] = {}
        for row in rows(archive=archive, member="WDICSV.csv"):
            iso = row["Country Code"]
            if iso not in places or row["Indicator Code"] != code:
                continue
            if iso in history:
                raise ValueError(f"Duplicated record for {iso}")
            history[iso] = dict(points(row=row, years=list(range(1960, 2025))))
        if history.keys() != places or len(places) != 217:
            raise ValueError("Check geographic coverage")
        return history


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", required=True, type=Path)
    parser.add_argument("--female", action="store_true", help="Extract the female series for a separate historical check")
    args = parser.parse_args()
    code = "SP.DYN.LE00.FE.IN" if args.female else "SP.DYN.LE00.IN"
    print(json.dumps(extract(path=args.archive, code=code), allow_nan=False, sort_keys=True, separators=(",", ":")))


if __name__ == "__main__":
    main()
