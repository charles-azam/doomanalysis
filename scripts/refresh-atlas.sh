#!/bin/sh
# Regenerate the statistical snapshots. Forecast registers are deliberately separate.
set -eu
cache=${ATLAS_CACHE:-${TMPDIR:-/tmp}/doom-atlas}
mkdir -p "$cache"
cache=$(cd "$cache" && pwd)
cd "$(dirname "$0")/../pipeline"
uv run python -m doom_pipeline.atlas --archive "$cache/doom-WDI_CSV.zip"
uv run python -m doom_pipeline.trade --cache "$cache/doom-trade"
uv run python -m doom_pipeline.networks --cache "$cache/doom-trade"
uv run python -m doom_pipeline.corridors --cache "$cache/doom-trade"
uv run python -m doom_pipeline.analogues --cache "$cache/doom-trade"
uv run python -m doom_pipeline.scenarios --cache "$cache/doom-trade"
uv run python -m doom_pipeline.balances --cache "$cache/atlas-balances"
uv run python -m doom_pipeline.ember --cache "$cache/atlas-balances"
uv run python -m doom_pipeline.supply_history --cache "$cache/atlas-balances"
uv run doom_pipeline/conflict.py --cache "$cache/atlas-conflict"
uv run doom_pipeline/struggles.py --cache "$cache/atlas-conflict"
uv run doom_pipeline/disputes.py --cache "$cache/atlas-disputes"
uv run python -m doom_pipeline.population --cache "$cache/atlas-balances"
uv run python -m doom_pipeline.debt --cache "$cache/doom-debt"
uv run python -m doom_pipeline.reserves --cache "$cache/atlas-reserves"
uv run python -m doom_pipeline.replacement --cache "$cache/doom-trade"
uv run doom_pipeline/society.py --cache "$cache/society"
uv run python -m doom_pipeline.power --cache "$cache/atlas-balances"
uv run python -m doom_pipeline.aspirants --cache "$cache/atlas-aspirants"
