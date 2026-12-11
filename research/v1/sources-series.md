# Historical observations

The December 2026 atlas uses the [World Development Indicators bulk file](https://databankfiles.worldbank.org/public/ddpext_download/WDI_CSV.zip), modified 16 November 2026, retrieved 11 December 2026. SHA-256 `abbe23673c4e33387e8a7bd02fe31ca26fff841377fa5ce855c18094b1ec52af`. The [World Bank dataset terms](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets) and each series' own license apply. Only indicators marked [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) in WDISeries.csv enter the atlas. Credit the World Bank, World Development Indicators, and the original providers listed for the relevant series. The atlas selects years and economies, shortens chart labels and units, and reformats the data. The World Bank and contributors do not endorse the site.

## Replication

From `pipeline/`, run:

```sh
uv run python -m doom_pipeline.atlas --archive /private/tmp/doom-WDI_CSV.zip
uv run pytest tests/test_atlas.py
```

The loader fetches a missing archive, verifies its digest and reuses a local copy. Preserve the archive for offline builds. The upstream URL is mutable. A new release will fail verification. Review its file dates, license fields, entity definitions, series definitions and methodology before changing the release record and tests. A clone can still use the published observations without downloading a newer vintage. Retain the prior data and forecast snapshot when issuing a revised forecast.

## Scope

- 217 economies identified by a nonempty region in WDICountry.csv plus the publisher’s world aggregate WLD. This includes territories. WDI codes and national statistical boundaries can differ from other suppliers. Regional and income aggregates are excluded.
- The abundance calculation uses a separate [high-income consumption benchmark](https://data.worldbank.org/indicator/NE.CON.PCAP.PP.KD?locations=XD) in 2021 international dollars, WDI code NE.CON.PCAP.PP.KD for HIC. Its 35 annual observations through 2024 are outside all country counts, charts of world totals and forecast calculations.
- 182 selected indicators across 16 groups and 906,896 observations, including WLD. Available annual data run from 1990 through 2025. All charts use WDI year labels, including where the underlying statistics refer to a fiscal year or multiyear estimate.
- WDICSV.csv values are parsed as numbers. Blanks stay absent, zeros and negative values survive. Nothing is filled, smoothed or extrapolated. Annual series can be sparse. A missing observation carries no information about the underlying value. The WLD aggregate uses each indicator’s publisher-defined method.
- WDISeries.csv supplies the exact source name, definition, provider, aggregation method, limitations and license. Consult the release's WDIfootnote.csv, WDIcountry-series.csv and WDIseries-time.csv for additional individual-cell and methodology notes. The atlas does not reproduce those notes.
- Some data are estimates or perceptions. Reporting revisions, survey differences, income versus consumption, government coverage, time-lags and changes to borders can affect comparisons. Monetary current dollars, PPP and real growth series answer different questions. Net energy imports can be negative, and the water stress ratio can exceed 100%.
- `debt` is central government debt. It cannot replace a general government debt statistic. `imports` and `exports` are national accounts aggregates including services. Product trade totals measure merchandise on different reporting conventions. Neither identifies how much of domestic consumption would vanish if imports stopped.
- The data covers 1990–2025 as revised in one release. Historical forecast replays mask later observation years. They cannot reconstruct information that was available in each prior release.
