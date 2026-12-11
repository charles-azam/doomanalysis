# Trade scenarios and domestic stress audit

11 December 2026 · Independent review of the Python shipment importer, both TypeScript calculators, the React scenario display, the country stress section and the two Astro pages. Findings refer to the implementation inspected before any resulting corrections. No source code or generated data changed in this audit. No browser or deployment checks were run.

## Material source concern

**The first crude exporter is sensitive to one extreme observation.** [CEPII BACI HS22 v202601](https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS22_V202601.zip) reports 151,659,782.201 tonnes of crude oils from the UAE to Thailand in 2024, valued at 14,749,293.229 thousand USD. Dividing dollars by tonnes gives $97.25/t. All other UAE crude routes with both fields together give $624.25/t. The Thailand route alone accounts for 48.7% of reported UAE tonnes. As a sensitivity check only, leaving it out puts the UAE sixth instead of first. This changes the interpretation of case 433 and the exporter ranking. In 2022 and 2023 the same pair implied $815.73/t and $64.12/t, respectively.

Other extreme values occur in milled rice. Singapore to Indonesia rose from 2,757.814 t in 2023 to 170,944 t in 2024 as implied unit value fell from $395.07 to $8.08/t. India to the Central African Republic went from $632.07 to $20.84/t. The source rows and units were reproduced directly. These are unit-value diagnostics, not transaction prices or proof of error. The data cannot establish a replacement quantity. Flag these cases directly in the lab, identify quantities as provisional statistical estimates and avoid inferring genuine capacity from apparent volume. Preserve the source rows and record any future correction separately.

## Extraction and scope

Rehashed the cached archive against the digest in the shipment snapshot. Read the country dictionary and 2024 CSV independently, comparing every selected row by product, exporter and importer with decimal quantities. All 13,262 rows matched, including 171 missing weights. No leftover or repeated routes. The archive Readme defines q in metric tonnes and v in thousands of USD. Full product definitions matched the [UN HS 2022 dictionary](https://comtradeapi.un.org/files/v1/app/reference/H6.json). These are gross cross-border shipments and may count re-exports more than once. Weights below sum only rows with a quantity.

| HS6 | Scope | Routes | Missing weights | Tonnes |
|---|---|---:|---:|---:|
| 100630 | Semi- or wholly milled rice | 3,989 | 16 | 44,404,969.305 |
| 100590 | Maize excluding seed | 2,494 | 39 | 184,038,015.581 |
| 100199 | Wheat and meslin excluding durum wheat and seed | 1,565 | 24 | 171,725,236.413 |
| 120190 | Soybeans excluding seed | 1,737 | 21 | 172,008,389.269 |
| 100390 | Barley excluding seed | 1,135 | 17 | 39,108,779.616 |
| 100290 | Rye excluding seed | 361 | 3 | 1,469,328.005 |
| 270900 | Crude petroleum and crude oils from bituminous minerals | 1,243 | 44 | 2,397,001,197.045 |
| 270112 | Non-agglomerated bituminous coal | 738 | 7 | 890,937,008.673 |

The product selector abbreviates five non-seed codes and the precise labels appear below the importer table. Show the complete scope beside the selected code to avoid reading the shock as covering every product form. Keep this exercise separate from broader FAO commodity balances. Missing weights can matter locally even if the global value share is small. Argentina, Ghana and Kazakhstan have no usable crude import quantity despite reported trade rows. The display excludes them from selectable importers and marks them in the table.

## Allocation and display

Recomputed 576 cases over 5,760 annual frames and 946,800 buyer-years. For each alternative route, independently calculated the lower of the buyer's proportional request and half the baseline volume times the response fraction. Summed by supplier, applied the common rationing fraction capped at 10% of its baseline exports times response, and regrouped by buyer. Checked annual shock timing, buyer totals, direct losses, replacements, gaps, exporter caps and global mass balance. The largest absolute buyer difference was below 0.00000002 tonnes. Eight origins per code have map coordinates. For case 1 in 2029 the model loses 7,579,723.238 t, replaces 2,316,777.737 t and leaves 5,262,945.500 t unfilled, before display rounding.

The cap and timing choices are assumptions. The allocation has one round and does not redirect an unfilled request to another supplier with unused capacity. It never creates new routes or propagates shortages through suppliers' input needs. No inference about adaptation, domestic availability or future probabilities follows.

Two display issues deserve correction. For case 4 in 2030, Uzbekistan loses 211.4865 t and receives 211.48649999999998 t. Floating residue yields a positive percentage label alongside a zero map colour and rounded zero tonnes. Use a small relative tolerance consistently. With no replacement selected, the stage can still announce full response capacity. Identify the stage as belonging to the expansion comparison or tailor it to the selected response.

## Domestic balances

Recomputed all 2,069 eligible country-food rows, including 180 wheat rows. Imports fall by 30% and only positive additions to stocks can be deferred. The third case replaces half the original loss, then defers stock additions only up to the remainder. Egypt's 2024 wheat supply is 18,571 thousand tonnes. The three gaps are 4,029, 1,482 and zero thousand tonnes. Production alone falls by 943.7 thousand tonnes in the separate 10% case. Two rows lack a stock change and 199 lack production. Their dependent cells remain absent. Fourteen rows exceed 100% in at least one of the import-only or production-only cases. The infeasibility warning is important.

The 124 comparable 2025 gas balances yield 81 matched electricity examples. Denmark's lost imports exceed annual consumption at 123.6%, so the electricity step is correctly withheld. Egypt loses 6.10946 billion m³, about 10.1% of consumption. Applying this proportion to 184.428 TWh of gas generation gives a loss of 18.6283 TWh, about 7.75% of demand. These are fixed-commitment, proportional-rationing calculations. They cannot establish outages. The source vintages, geography and balance conventions are documented in [physical flows](../sources-balances.md) and [trade](../sources-trade.md).
