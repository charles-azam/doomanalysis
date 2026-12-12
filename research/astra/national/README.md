# National P(doom) · 12 December 2026

[Explore a country](https://doomanalysis.com/p-doom/nations/?country=FRA) · [Download the record](https://doomanalysis.com/national.json) · [Question and evidence](packet.json) · [Instructions](assignment.md)

## What counts

For each of 217 countries and territories, take the mean of the five annual estimates of period life expectancy at birth for both sexes in 2020–2024. Subtract ten years. Count a hit if life expectancy is at or below that threshold for five consecutive years wholly within 2027–2050. The last possible start is 2046. A later recovery still counts. France’s mean is about 82.49 years, giving a threshold near 72.49. The test uses unrounded values.

The Central African Republic has [unexplained swings in its WDI series](../../v1/life.md). The 2022 reading of 18.818 years lowers its threshold. We preserve the published series and flag it beside the estimate.

This definition misses short disasters and local harm hidden by national averages. Pandemic years can lower the baseline. A change of government, loss of statehood or extinction alone cannot resolve the question. The [global study](../README.md) has its own endpoint.

## Evidence and judgments

The [World Bank series](https://data.worldbank.org/indicator/SP.DYN.LE00.IN) comes from World Development Indicators, 16 November 2026, retrieved 11 December under [CC BY 4.0](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets). Values may include estimates and interpolations. The packet supplies the five baseline values and up to eight other indicators per place, each with its latest available year in 2020–2025. Null means missing in that period. A quotation by English Wikipedia contributors from [COVID-19 pandemic](https://en.wikipedia.org/w/index.php?oldid=1389717828) ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)) supplies shared context only.

Three fresh Codex sessions received the same packet. The launch settings specified GPT-6.3 Astra with high reasoning effort. All reported seeing project instructions with prior judgments. The replies [A](A.psv), [B](B.psv) and [C](C.psv) share a model and context. Each row gives the place, percentage, one selected indicator and a model assumption. Use the middle percentage only when all three answers are valid. Keep abstentions and failures without replacement. The spread measures disagreement. Calibration is unknown. The films supply no evidence.

## Historical comparison and future evaluation

The [test](../../../src/chronicle/threshold.ts) uses [revised annual estimates](history.json) from 1960–2024. For each baseline ending in 1964–1998, skip two years and test the following 24. Require all five baseline and 24 target years. Count each eligible place and baseline once. Of 7,559 windows, 64 met the condition across just six places. Adjacent windows can count the same episode. These counts cannot establish a country ranking.

Use the first WDI release dated on or after 1 January 2053. Keep the original thresholds. Require all 24 comparable annual values for the same territory, otherwise report the place as unresolved. Compare forecasts with a constant probability of 64/7,559 on the same resolved places. Average the squared difference between probability on a 0–1 scale and outcome (one for a hit, zero otherwise), weighting places equally. Report omissions and account for shared shocks when interpreting errors.

## Reproduction

From the repository root, use this release’s atlas snapshot, Node 24 after `npm ci`, Python 3.13 and the verified WDI archive from the [atlas refresh](../../../README.md#reproduce-the-inputs). The importer verifies the archive digest in the packet’s source record. A newer archive will fail the check. The quotation check uses the local revision cache or retrieves missing revisions.

```sh
archive="$HOME/.cache/doom-atlas/doom-WDI_CSV.zip"
(cd pipeline && uv run python -m doom_pipeline.national_history --archive "$archive") | cmp - research/astra/national/history.json
node --experimental-strip-types research/astra/national/packet.ts | cmp - research/astra/national/packet.json
node --experimental-strip-types research/astra/edition-one/check.ts
npm test
```

The [assignment](assignment.md) records the input SHA-256. Replay the stored replies to reproduce the medians. A new model run or revised input belongs in a separate study.

## Later checks and the 2050 horizon

[Historical comparisons](evaluation.md), [contemporary evidence about historical episodes](episodes.md) and [the World Bank and UN cross-check](sources.md) accompany the original answers without changing them. The 2050 film contains the first 24 years of the archived scripts. Its countries, routes and events carry no probability weights.

For the age calculation on the homepage use the two cached UN WPP 2024 archives from the population rebuild. Within the medium projection, sum only five-year age bands wholly born by July 2026, and divide by the world population projected for the same July. By July 2050 the first full band starts at age 25. This gives a lower bound within the projection. It excludes younger people already born and says nothing about their later positions or influence.

```sh
(cd pipeline && uv run python -m doom_pipeline.cohorts --cache "$HOME/.cache/doom-atlas" --output /tmp/doom-cohorts.json)
cmp /tmp/doom-cohorts.json research/astra/national/cohorts.json
```
