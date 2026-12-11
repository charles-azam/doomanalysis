# How often does dietary energy supply fall sharply?

## Source and rebuild

FAO. 2026. [FAOSTAT, Food Balances (2010–)](https://www.fao.org/faostat/en/#data/FBS). [Released 23 November 2026](https://www.fao.org/statistics/highlights-archive/highlights-detail/food-balance-sheets-2010-2024/en), accessed 11 December 2026. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [FAO handbook](https://www.fao.org/4/X9892E/X9892e02.htm) distinguishes the average supply available to households from actual intake.

From the repository root with Node dependencies installed, use the same archive directory as the physical balances.

```sh
(cd pipeline && uv run python -m doom_pipeline.supply_history --cache "${ATLAS_CACHE:-${TMPDIR:-/tmp}/doom-atlas}/atlas-balances")
node --experimental-strip-types --test tests/supply-test.test.ts
```

The importer uses the [normalized ZIP](https://bulks-faostat.fao.org/production/FoodBalanceSheets_E_All_Data_%28Normalized%29.zip) and the SHA-256 pin in `pipeline/doom_pipeline/balances.py`. A changed input stops the run. The sorted output in `src/data/atlas/supply-history.json` reproduced byte for byte with SHA-256 `1fd4fb3b951c1fb955d5c95fccba60792226866ec4f179a4d4d505eebcdcdc0b`.

Filter item 2901 (Grand Total), element 664 (food supply) in kcal/person/day for 2010–2024. Retain the published grand total with its status. Every included observation bears flag E, estimated. Missing values and flags L or M remain absent. A conflicting unit, duplicate, nonpositive value or unknown flag on a retained row fails the import.

Match M49 codes to ISO countries and territories. Exclude aggregates, including World and combined China. Keep mainland China, Hong Kong, Macao and Taiwan as separate FAO areas. The 184 areas have at least one estimate in the period. There are 181 in 2024. Cuba, Nicaragua and the Democratic People's Republic of Korea have earlier data only. The test checks every 2024 figure against the atlas dietary balance.

## Definition and observations

The threshold was selected before examining annual changes. A drop occurs when the current estimate is at most 95% of the previous year's estimate. The cutoff defines a reproducible relative decline, with no nutritional threshold implied. The released figures are exact to hundredths of a kcal or coarser. Compare integers in hundredths by testing 100 × current ≤ 95 × prior, and calculate the displayed percentage separately as 100 × (current − prior) / prior. Never bridge a gap. Each available country-year counts once, irrespective of population.

The archive contains 2,673 estimates and 2,489 adjacent pairs. There were 31 drops in 19 areas. The largest was Sudan, 2,647.99 to 2,246.13 in 2022–2023. A change in the balance cannot identify its cause or individual food consumption. A trade stress scenario is separate from this observed series.

## Retrospective test

Use one revised release and a moving cutoff. For each target year T from 2018 to 2024, require the five annual changes ending T−3. For 2018, that is the 2011–2015 changes using 2010–2015 levels. The lag mimics a December T−1 calculation when the latest available year is two years behind the release date. The 2026 release ends in 2024. Historical publication calendars and revisions may differ. The window and lag are design choices. No live forecast is issued.

Fit the following benchmarks before inspecting outcomes for T.

* Pooled frequency divides drops by all training pairs across places with complete histories. Include the place being evaluated.
* Local frequency divides the place's own training drops by five.
* Persistence repeats the event indicator in T−3.
* Always no event gives zero. This benchmark shows how rarely the event occurs.

Resolve against the T−1 to T change. Missing either endpoint leaves the case unscored and preserves the training denominator. The Brier score averages (benchmark − event indicator)² over identical scored cases. The always-zero score equals the event frequency. The page includes matched cases as a CSV and annual totals.

Of 1,225 eligible cases, 1,217 have outcomes. Just 15 meet the threshold. Pooled error was 0.01218, always-zero 0.01233, local 0.01420 and persistence 0.02383. Ten events occurred among 1,156 cases with no prior drop in the window. Three occurred among 39 with one earlier drop and two among 22 with two earlier drops. Few events, shared shocks, overlapping training windows and the single revised vintage limit inference. The replay does not establish future performance.
