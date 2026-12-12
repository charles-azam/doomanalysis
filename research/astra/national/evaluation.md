# What the health threshold misses

The [issued question](packet.json) concerns a sustained loss of period life expectancy at birth for both sexes combined. The measure applies one year's mortality rates at each age over a lifetime. It says little about the safety, legal rights or income of a particular woman. A severe crisis can fail the test. The answer cannot be treated as the chance of any catastrophe, loss of government or human extinction.

## Same records, different rules

The [World Bank indicator SP.DYN.LE00.IN](https://data.worldbank.org/indicator/SP.DYN.LE00.IN) comes from the World Development Indicators release dated 16 November 2026, retrieved 11 December under [CC BY 4.0](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets). See the [annual series](history.json), [provenance](README.md) and [known source anomalies](../../v1/life.md). The series include estimates and can include interpolation and subsequent revisions.

For each place, average five consecutive years ending in a year from 1964 through 1998. Skip two years. Over the next 24 years, find the longest uninterrupted run at or below that mean minus the specified fall. Equality counts. Require all five baseline and 24 outcome readings even if a hit is already visible. All scenarios use the same 7,559 complete windows out of 7,595 possible place and baseline pairs. Each window contributes at most one hit per rule.

| Minimum fall in years | Consecutive years required | Windows meeting the rule | Distinct places |
| ---: | ---: | ---: | ---: |
| 5 | 5 | 204 | 14 |
| **10** | **5** | **64** | **6** |
| 15 | 5 | 11 | 2 |
| 10 | 1 | 273 | 20 |
| 10 | 10 | 37 | 3 |

The bold row is the original question. Other rows are descriptive sensitivity checks added after the forecasts. Changing the outcome would require new judgments.

## Repeatability of the map

The [three sessions](assignment.md) used the same model and packet. Read each place’s percentages from [A](A.psv), [B](B.psv) and [C](C.psv), keeping only complete triples. Run B gave a strictly lower percentage than both A and C for 216 of the 217 places. All three answered 12% for West Bank and Gaza. The published median therefore equals the lower of A and C everywhere. This pattern can arise from a difference in the scale of the judgments. The experiment cannot tell which session is more accurate.

Apply the [published colours](../../../src/chronicle/bands.ts) to each answer separately. The lower limits in percent are 0, 0.5, 1, 2, 5 and 10, with equality assigned to the band starting at that value. Count a place once whenever any two colours differ. This happens in 173 of 217 places. For example, France gets 0.85%, 0.45% and 0.85%. Small changes near a boundary can change a colour. The result depends on the chosen bands. The spread between sessions cannot measure shared errors.

## Why 64 hits do not mean 64 independent crises

Adjacent windows share 23 of 24 outcome years and four of five baseline years. One place can pass under several baselines. The table keeps only the earliest qualifying five-year run per place. Ties use the earliest baseline. These are dates in the revised series. They do not establish when a crisis began or what caused it.

| Place | Baseline | Earliest qualifying run | Windows meeting the rule |
| --- | --- | --- | ---: |
| Timor-Leste | 1966–70 | 1975–79 | 3 |
| Zambia | 1975–79 | 1995–99 | 2 |
| Zimbabwe | 1980–84 | 1996–2000 | 18 |
| Botswana | 1980–84 | 1998–2002 | 6 |
| Eswatini | 1982–86 | 1998–2002 | 17 |
| Lesotho | 1982–86 | 2000–04 | 18 |

Five of six places first meet the rule in runs starting between 1995 and 2000. Places can share shocks. A confidence interval assuming independent trials would hide both sources of dependence. Two disjoint comparisons illustrate the sample problem. The earliest window, a 1960–64 baseline and 1967–90 outcomes, has zero hits in 215 places. The latest, a 1994–98 baseline and 2001–24 outcomes, has one hit in 217. No third fully disjoint 31-year interval fits in 1960–2024.

The [historical references](../../../src/chronicle/episodes.ts) describe the period around each qualifying run and the two examples below. Their observation dates, populations and measures vary. A cohort in one region cannot represent an entire country. These sources provide context only. They neither determine the WDI outcome nor enter the estimates.

## Severe declines excluded

Fourteen places cross the ten-year cutoff in at least one year without ever meeting the five-year requirement. For each of these, select the complete window with the largest fall from its own baseline to its lowest annual estimate. Ties use the earlier baseline. These examples show the deepest fall and a case that misses by one year.

* Rwanda’s 1983–87 mean was 51.4528 years. Its 1994 estimate was 12.158, a fall of 39.2948. In 1990–2013 the longest run at or below 41.4528 lasted one year.
* Cambodia’s 1965–69 mean was 45.2318 years. Its 1977 estimate was 11.295, a fall of 33.9368. In 1972–95 the longest run at or below 35.2318 lasted four years.

These figures describe national period estimates. They do not describe the lifespan of a surviving individual. The extra digits make the comparison reproducible and say nothing about measurement uncertainty.

## The baseline also matters

After inspecting the series, we divided the windows at a five-year mean life expectancy of 65 years. This exploratory split uses unrounded means. It is separate from the published ten-year decline rule.

| Five-year starting mean | Complete historical windows | Windows meeting the rule | Places in 2020–24 |
| --- | ---: | ---: | ---: |
| Below 65 years | 3,975 | 64 | 31 |
| At least 65 years | 3,584 | 0 | 186 |

Today 186 of 217 places start in a range where the historical test found no qualifying runs. The historical column repeats places across overlapping windows. The 2020–24 column counts each place once. The lack of precedents limits what the sample can tell us about these places. It cannot establish zero future risk or a protective effect of reaching 65.

Subtract ten years from each place’s 2015–19 mean and compare that cutoff with the one from 2020–24. All 217 places have both means. The issued cutoff is lower in 79 places, including 11 where it is at least one year lower. A lower cutoff requires a worse mortality schedule to trigger the rule. This comparison cannot attribute the difference to the pandemic. Both the cutoff and issued judgments remain fixed.

## One retrospective benchmark

Choose the latest complete target period, 2001–24. Use outcomes ending by 1998 to construct the pooled reference. Nine overlapping baseline years from 1964 to 1972 provide 1,938 complete windows. The three hits all cover Timor-Leste’s 1975–79 run. The same constant 3/1,938 applies to all 217 places in the later test. Only Lesotho qualifies in that test, starting in 2004 under its 1994–98 baseline.

A Brier score averages squared errors on the probability scale from zero to one. With one hit, the score for a constant probability p is ((1 − p)² + 216p²) / 217. Lower is better.

| Reference | Brier score |
| --- | ---: |
| No hits anywhere | 0.0046083 |
| Pooled historical rate from completed windows | 0.0045964 |

The scores are almost identical. A constant forecast of zero scores well because the event is rare, yet misses the single hit. The pooled reference cannot distinguish any two places. No target year enters training, but all inputs come from a later revised release and historical publication delays are unknown. This is a retrospective rule comparison. It gives no evidence that the 2026 model judgments are calibrated. The [2030s and 2040s outcomes](README.md#historical-comparison-and-future-evaluation) remain unobserved, with the original benchmark 64/7,559 reserved for their evaluation.

## Reproduce

From the repository root, follow the [input verification steps](README.md#reproduction), then run

```sh
node --experimental-strip-types --test tests/evaluation.test.ts
node --experimental-strip-types --input-type=module -e "import {evaluation} from './src/chronicle/evaluation.ts'; console.log(JSON.stringify(evaluation, null, 2))"
node --experimental-strip-types --input-type=module -e "import {repeatability} from './src/chronicle/evaluation.ts'; import {nations} from './src/chronicle/national.ts'; console.log(repeatability({ places: nations }))"
```

The [historical checks](../../../src/chronicle/evaluation.ts) use only the frozen annual data and threshold parameters. A separate function compares the three model answers. [Tests](../../../tests/evaluation.test.ts) cover every historical origin, future-data isolation, missing years, exact equality, overlapping runs, extreme misses, baseline groups, benchmark arithmetic, colour boundaries and incomplete replies.

## Female life expectancy

[World Bank WDI, female life expectancy at birth](https://data.worldbank.org/indicator/SP.DYN.LE00.FE.IN) uses the same November 2026 archive as the original study. For each place and baseline year where both series meet all 29 data requirements, compute the event separately with each series’ own baseline. This is a retrospective check across all income groups. It was added after the forecast was issued. The combined series includes women and is statistically related to the female series.

| Combined series | Female series meets the rule | Female series misses the rule |
| --- | ---: | ---: |
| Meets the rule | 61 | 3 |
| Misses the rule | 11 | 7,484 |

The 7,559 paired windows contain 72 female and 64 combined hits. Overlap means a single mortality crisis can count repeatedly. Namibia contributes three female-only windows. Timor-Leste contributes all three combined-only windows. These figures are included in [the public calculations](https://doomanalysis.com/evaluation.json) with [the UN cross-check](sources.md) and [historical sources](episodes.md).

Use the same verified archive as in the [reproduction steps](README.md#reproduction).

```sh
(cd pipeline && uv run python -m doom_pipeline.national_history --female --archive "$archive") | cmp - research/astra/national/female.json
node --experimental-strip-types --test tests/female.test.ts
```

## Forecast totals versus historical counts

Compare [the expected number of cases](https://doomanalysis.com/p-doom/nations/#benchmark) on a common sample of 215 places. Israel and the Palestinian territories have incomplete series for the earliest windows, so the comparison excludes both from all periods and model totals. Counts in the 35 historical periods sum to 64 and peak at four. The historical mean is 64 ÷ 35, about 1.83 places.

For each run, sum the percentages over those same places and divide by 100. This uses linearity of expectation and needs no assumption of independence. The results are 4.86 places for A, 3.06 for B and 4.93 for C. Summing the country medians gives 4.75. This compares historical counts to the implications of subjective probabilities. Clustered shocks and overlapping windows preclude interpreting the rows as independent trials. No global risk or forecast calibration follows from these calculations.
