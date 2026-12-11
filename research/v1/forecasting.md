# Forecast register

## Will annual real GDP per person fall in 2027?

The frozen 11 December 2026 register is [forecast-2027.json](../../src/data/atlas/forecast-2027.json). The rule, vintage, raw counts and unrounded probabilities travel together. The [calculation](../../src/atlas/forecast.ts) and [fixture and release tests](../../tests/forecast.test.ts) operate offline. Run `node --experimental-strip-types --test tests/forecast.test.ts` at the repository root to reproduce it. Never update this register when the source changes. Keep the input series at the commit that first published the register.

**Resolution.** Read [WDI NY.GDP.PCAP.KD.ZG](https://data.worldbank.org/indicator/NY.GDP.PCAP.KD.ZG) for the applicable economy and year label 2027 in the first WDI bulk release with a modification date on or after 1 December 2028. Score 1 for a strictly negative source value, 0 otherwise. Record the release, digest and unrounded source value. Mark absent figures unresolved, with no imputation or substitute series. Later revisions leave this resolution unchanged. A fall in per-person output can coexist with rising aggregate output.

**Forecast.** For target year T, training data span T−16 to T−2 inclusive. The year in progress at issue is excluded. Require all 15 observations for each economy. Exclude WLD. Let L be the number of declines in the economy divided by 15. Let P be the total number of declines across eligible economies divided by the total number of observations. The probability is (L + P) / 2. This fixed, untuned weighting reduces extreme local frequencies while keeping countries distinct. Fifteen years and equal weights are design choices. The rule ignores new information about current conditions and cannot time shared shocks.

**Replay.** For each target from 2006 through 2025, determine eligibility and P using only the training window. Score after fitting, allowing unavailable target-year observations to be missing without affecting anyone else's forecast. Report the mean squared probability error (Brier score) on matched cases for the blend, both components and the persistence benchmark. Persistence assigns 1 if growth fell below zero in T−2, otherwise 0. Every scored economy-year has equal weight. Calibration groups predictions in ten-percentage-point intervals including the lower bound and excluding the upper, except that 100% belongs to the final interval. Empty intervals are hidden. The site provides both the complete register and matched replay cases for download.

**Limits.** This replay uses one revised vintage from 16 November 2026. Restricting observations by year cannot remove revisions, changes in borders or reporting delays. It is not a real-time test. Economies share shocks and adjacent years have heavily overlapping training data. The number of records overstates the number of independent tests. Past differences in error do not establish superiority on future releases. The prospective 2027 register is separate from the historical replay. It will take multiple future years to assess live performance.

## Audit of the initial release

- 185 of 217 economies have complete 2011–2025 panels. The pooled rate is 678 declines in 2,775 observations. The high-income benchmark and world aggregate never enter these counts.
- 3,929 historical predictions yielded 3,894 outcomes across 207 economies. Of these, 999 were declines.
- The blend had a Brier score of 0.1908 compared with 0.1947 pooled, 0.2019 local and 0.3377 persistence. It improved on the pooled benchmark in 14 of 20 years.
- The largest annual miss came in 2020. The mean forecast was 22.8% and 178 of 201 economies recorded a decline (88.6%). The 10–20% band was also too optimistic across the replay. Its mean prediction was 15.3% and the observed frequency was 21.9%.
