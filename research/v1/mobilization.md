# A fixed benchmark for V-Dem’s 2027 activity ratings

On 12 December 2026 we froze 120 estimates for the final 2027 ordinal rating of anti-system movement activity. The question concerns the rating for each eligible place. Movements can be peaceful and already active. A high rating cannot establish a revolt, a new episode, violence or regime change.

The [earlier study](society.md) had already compared transition frequencies and several regressions on a different, more restrictive sample. Its elite predictors did not clear its criteria. This exercise uses only the activity series and has no elite component. Before comparing errors on this sample, the publication rule was to retain the empirical transition if it beat both the overall rate and repeat status in average squared error on both panels. We specified the history regression as a competitor. This internal choice was informed by the earlier study. The backtests are retrospective. Only the fixed 2027 register can be evaluated prospectively.

## Sources and eligible cases

Use the [V-Dem archives and pinned commits](society.md#data-and-reproduction), Coppedge et al., [Country-Year v16](https://doi.org/10.23696/vdemds26), [codebook](https://www.v-dem.net/documents/70/codebook_v16.pdf), and [Pemstein et al. measurement model and attribution](conflict.md#attribution-and-reuse). Retrieved 12 December 2026. Data, transformed records, forecasts and adapted graphics are under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The society importer verifies six releases and their content hashes. Use its geographic concordance and first comparable years. Missing territories, coders and observations stay missing.

For target year Y take the three consecutive annual ordinal values (v2csantimv_ord) and continuous estimates (v2csantimv) in Y−4 through Y−2 from one input release. Use at least five experts (v2csantimv_nr) in each. The ordinal outcome in Y needs five experts too. Its last annual category of 3 or 4 counts as one, categories 0 to 2 count as zero. There is no condition on the intervening year. The continuous series uses the publisher's within-year aggregation. Ordinal intervals shown for 2025 are V-Dem's 70% measurement intervals. They do not measure forecast uncertainty.

For each eligible place-year use the latest ordinal category c. Within the input release, count eligible earlier target years 1993 through Y−2 with known outcomes and with category c two years earlier. Divide the number of high outcomes by this count. Fall back to the overall rate only for an unseen category. Compare with the training event rate, the binary high status repeated with certainty, and logistic regression on three continuous activity lags (latest first), centered and scaled using the training rows, intercept free, penalty half the sum of squared slopes. Each place-year has equal weight. Eligibility is fixed before checking target availability. The 2027 fit has 473 high outcomes among 4,900 cases. Of 217 atlas places, 120 have the required 2023–25 data. No eligible place started at category 4. We give every place in the same category the same benchmark. The four registered rates use 1/1,655, 19/1,914, 83/837 and 310/412. One event cannot establish a precise low tail probability.

## What happened in the checks

Average squared probability error on identical resolved cases is the Brier score. Each year is fitted independently. The archival test uses 2022 through 2025, with v11.1, v12, v13 and v14 respectively as input and v13 through v16 as first outcome releases. The longer revised panel uses v16 for both inputs and labels, which allows later expert information to affect earlier measurements. Results overlap.

| Cases | High / scored | Unresolved | Transition | Overall | Repeat | History |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2006–25 revised | 313 / 3,198 | 78 | 0.04032 | 0.08833 | 0.04659 | 0.04159 |
| 2022–25 archived | 39 / 470 | 79 | 0.05319 | 0.07652 | 0.06809 | 0.04493 |
| Revised on the 470 scored archive cases | 38 / 470 | — | 0.03994 | 0.07456 | 0.05106 | 0.03512 |
| Archived starting below 3 | 17 / 433 | 74 | 0.03437 | 0.04190 | 0.03926 | 0.03174 |

The simple rule cleared both baseline comparisons. The history regression was better in **every archived year** and on the same recent cases after revision. The small advantage of transitions over history in the long panel is smaller than one place-clustered standard error. We keep the original benchmark and all comparison forecasts, without claiming superiority. Revisions changed 69 of 470 starting categories and three binary outcomes. On archived cases starting at 3 the forecast averaged 76.3%, compared with 17 high outcomes among 31. At category 4 there were only six scored cases in four places. These figures are unsuitable for ranking places.

The page shows reliability by starting category and by probability bands with edges 0, 1, 5, 20, 50, 80 and 100 percent, left inclusive with the final endpoint included. For paired error differences d use the comparison loss minus transition loss. Within each of G clusters sum d minus the sample mean to get S. The estimated standard error is sqrt(G / (G−1) × sum(S²)) / N. Group separately by place and adjacent pairs of years beginning in 2006. Neither captures all dependence, common shocks or repeated movements. Four archive years are too few to report a time-based error estimate. For missing-label sensitivity compute d at zero and one for each unresolved case. Add the smaller values to observed losses for the lower bound and larger for the upper, dividing by all eligible cases. These are worst-case bounds on the **difference**, with forecasts fixed. The archived advantage over the overall rate can reverse. The history model still beats transitions on that panel under every assignment.

## Reproduce the issue

Run from the root with Node 24. Rebuilding the source extract is optional when using the checked-in snapshots.

```sh
uv run pipeline/doom_pipeline/society.py --cache /tmp/atlas-society
node --experimental-strip-types scripts/mobilization.ts check
node --experimental-strip-types --test tests/mobilization.test.ts
```

[CSV](https://doomanalysis.com/mobilization.csv) records marked input provide each release's qualifying annual data with the exact source commit. Version 11 means 11.1. Only v16 has separate coder counts and interval fields. Use year as the observation year for inputs and target year for revised, archive and issued rows. Category and level suffixes y2, y3 and y4 indicate lags. The n_train and n_high columns cover the full training sample. Prior and prior_high restrict to the same latest category. The four p columns are unrounded. An empty event means unobserved, unresolved or pending.

The [register](https://doomanalysis.com/mobilization.json) is served byte for byte from src/data/atlas/mobilization-2027.json. SHA-256 is `0a2e6fac7b1a9e17a151f81f8b2bbafa9496b4e39a48a36d0d870b77f59d42bf`, including the trailing newline. Its internal digest covers JSON.stringify of the v16 activity-only panel. The issuance file was generated once from JSON.stringify(issue()) plus a newline, using exclusive creation. The check command regenerates in memory and compares every value, allowing 1e−12 for numeric differences in regression fitting. The locked file itself is hash checked with no tolerance. Future refreshes must preserve the register.

## Resolution in the first v18 release

Use the first official v18 Country-Year release containing 2027. Record the original commit, release date, URL and SHA-256 before scoring. Verify that definitions, units and country codes still match. If the expected version or construct changes, suspend scoring and document the incompatibility. No substitution of later editions or revisions. The resolution script validates file integrity against the supplied checksum, calendar horizon and schema. An operator must still authenticate the source release. Use the Institute's original vdem.RData and an unused CSV output path.

```sh
uv run pipeline/doom_pipeline/mobilization.py --source "$VDEM_RDATA" --sha256 "$VDEM_SHA256" --version 18 --out /tmp/mobilization-2027.csv
node --experimental-strip-types scripts/mobilization.ts score 18 /tmp/mobilization-2027.csv
```

The scorer consumes only the locked roster and probabilities for scoring. Unmatched, absent, under-five and missing ratings remain unresolved. It rejects duplicate keys, invalid categories, wrong years and empty tests. Preserve the output JSON, outcome file and release metadata alongside the original register. Publish the primary Brier score, the other three scores on the same cases, calibration, counts and unresolved list. Never replace the original forecasts with a refit.

The extractor also supports a historical rehearsal using version 16 with the pinned v16 source. On the cached release it produced 179 latest-year source rows, SHA-256 `bcb194ada884007e9d779e89f6ddf236dbca498923bad72ef0a0de891fdcc404`. The filtered ratings matched all 120 eligible atlas observations for 2025. The prospective scorer rejects version 16. Synthetic 2027 fixtures check its behavior independently.
