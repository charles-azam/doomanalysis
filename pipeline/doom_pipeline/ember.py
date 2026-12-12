"""Annual, reconciled electricity accounts from the same Ember snapshot as the country pages."""
import argparse
import json
from pathlib import Path

from doom_pipeline.balances import Atlas, DOWNLOADS, ROOT, RETRIEVED, cached, electricity

OUTPUT = ROOT / "src/data/atlas/electricity-history.json"
EMBER = next(source for source in DOWNLOADS if source.file == "electricity.csv")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--out", type=Path, default=OUTPUT)
    args = parser.parse_args()
    # Keep the same geography as the energy importer, including territories outside WDI.
    iso: list[list[str]] = json.loads((ROOT / "node_modules/i18n-iso-countries/codes.json").read_bytes())
    codes = {row[1] for row in iso} | {"XKX", "WLD"}
    path = cached(directory=args.cache, source=EMBER)
    history = electricity(path=path, atlas=Atlas(), codes=codes)
    if not {"FRA", "CHN", "USA", "WLD"} <= history.keys():
        raise ValueError("Check the annual coverage of the electricity accounts")
    result = {"source": vars(EMBER), "retrieved": RETRIEVED, "history": history}
    args.out.write_text(json.dumps(result, sort_keys=True, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n")
    print(f"{len(history)} areas with {sum(map(len, history.values()))} country or world years")


if __name__ == "__main__":
    main()
