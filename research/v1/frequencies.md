# How often in one year?

[Historical rates](https://doomanalysis.com/frequencies/) · [Annual inputs and test cases](https://doomanalysis.com/frequencies.csv) · [Calculation](../../src/atlas/frequencies.ts) · [Tests](../../tests/frequencies.test.ts)

Count one case per country or territory per observed target year from 2011 through 2024. This is the full window of changes in the FAO release, also covered by the other sources. Keep each publisher's geography separate. Exclude aggregates, never bridge gaps, and give each valid observation the same weight. Annual samples differ. The overall share divides total events by total cases, so years with more observations carry more weight. A pooled historical frequency describes this sample alone. It cannot supply the likelihood of an individual future, identify a cause, or support multiplying frequencies across events.

## Source boundaries

All three sources were retrieved 11 December 2026. Preserve the releases used for this historical comparison. Review revisions as a new exercise. The linked registers give raw archive pins, exclusions, original providers and rebuild commands.

* [World Development Indicators](sources-series.md), World Bank, 16 November 2026, CC BY 4.0. Use the 217 atlas economies with data for the relevant comparisons. WDI year labels can cover fiscal years and individual estimate flags are unavailable. Mortality estimates can reflect smoothing or interpolation.
* [FAOSTAT Food Balances](supply-test.md), FAO, 23 November 2026, CC BY 4.0. Use all 184 FAO areas with at least one estimate. Preserve separate China reporting areas. Grand Total, element 664, gives dietary energy available before household waste.
* [UCDP Organized Violence Country-Year 26.1](conflict.md), CC BY-SA 4.0. Use the atlas territorial series with its boundary exclusions. Count the best estimate of deaths in intrastate state-based fighting at the site of violence. Keep interstate, non-state and one-sided violence outside this definition. The adapted CSV is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

The thresholds define changes readers can check, without assigning a welfare grade. Use round changes in the reported units. Retain the atlas food cutoff in both directions and the [conflict test](conflict-test.md) threshold in both directions. Neither cutoff diagnoses famine, war onset or resolution. For percentage changes divide by a positive earlier value. Cross-multiply in tenths for under-five mortality and hundredths for dietary energy, and compare electricity shares in tenths of a percentage point. Recheck the release precision before changing data.

| Key | Series and one-year definition | Events / cases |
| --- | --- | ---: |
| growth | NY.GDP.PCAP.KD.ZG, published annual real growth per person ≥5% | 498 / 2,923 |
| contraction | Same series ≤−5% | 201 / 2,923 |
| inflation | FP.CPI.TOTL.ZG, published annual CPI inflation ≥10% | 315 / 2,584 |
| power | EG.ELC.ACCS.ZS, population with electricity access rises ≥3 percentage points, including all starting shares | 234 / 3,010 |
| mortality | SH.DYN.MORT, under-five mortality per 1,000 live births falls ≥5% | 395 / 2,744 |
| lifeGain | SP.DYN.LE00.IN, period life expectancy at birth rises ≥1 year | 245 / 3,038 |
| lifeDrop | Same series falls ≥1 year | 163 / 3,038 |
| foodGain | FAO kcal/person/day rises ≥5% | 31 / 2,489 |
| foodDrop | Same series falls ≥5% | 31 / 2,489 |
| fighting | UCDP deaths ≥25 among prior values below 25 | 52 / 2,281 |
| easing | UCDP deaths below 25 among prior values ≥25 | 41 / 417 |

## Retrospective evaluation

For each target T from 2018 through 2024, hold out the entire year. Assume the revised history through T−1 was available at that year end. This ignores real release delays and future revisions. The first seven years supply the initial training window. Expand the window each year. Use all earlier observed cases, including places without later outcomes. The pooled benchmark requires at least one earlier case. The local benchmark uses the place's own earlier frequency with the same minimum and pooled fallback. Repeat requires a previous event indicator, hence a T−1 annual rate or both T−2 and T−1 levels for changes. For crossings, repeat the T−1 side of the death threshold, always predicting no crossing.

Require repeat eligibility before scoring any rule. Resolve against the event in T. Leave unresolved estimates in the download. Brier error is the average squared difference between each rule's estimate and the binary outcome, on identical observed cases within each event. Group pooled estimates into bands beginning at 0, 2, 5, 10 and 20 percent, including the lower bound and ending with 100% in the final band. Compare the mean estimates with observed proportions. Show all occupied bands and all annual errors. The [separate food replay](supply-test.md) assumes a reporting lag and uses a fixed window, yielding a different evaluation sample.

The annual range shows dispersion over time. A second range recomputes (total events − events in year Y) / (total cases − cases in year Y) for each omitted year Y, then takes the minimum and maximum. These sensitivity checks have no confidence level. Countries can experience simultaneous shocks, annual histories overlap, and missing observations in crises can bias rates. In 2020 alone 103 of 210 observed places crossed the contraction cutoff. Seven test years provide few distinct episodes.

## Release checks

Run `node --experimental-strip-types --test tests/frequencies.test.ts` from the repository root. The static build uses the committed inputs alone. In the CSV each key names one definition above. Series codes use the atlas identifiers. Prior and current values preserve source units, including already calculated annual percentages for output and inflation. Blank outcomes mean missing data or the wrong initial side of a threshold. Blank estimates mean training years or missing benchmark inputs.

The largest output gain was Libya in 2012 and the largest fall was Macao in 2020. Check Zimbabwe's 2020 inflation and Afghanistan's 2015–16 electricity jump against the pinned values when refreshing. Central African Republic has the largest life expectancy swings and a fall in the under-five rate from 424.6 to 92.6 per 1,000 in 2022–23. The [life expectancy audit](life.md) flags the exceptional values. Retain them without attributing a cause. Sri Lanka in 2015 and Sudan in 2023 have the largest dietary gains and losses. Azerbaijan in 2020 and Libya in 2012 have the largest absolute changes among upward and downward death crossings.
