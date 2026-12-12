# Do rival elites help predict political mobilization?

## Design fixed before comparing errors

The unit is one place in one target calendar year. Use 1989–2025 with the territorial cuts in [conflict.md](conflict.md). The primary question asks whether V-Dem classifies anti-system movement activity as high or very high (published ordinal category 3 or 4) in year Y. This can include peaceful activity. A separate exercise asks whether a campaign seeking regime change starts in Y in Major Episodes of Contention (MEC). Failure to find a campaign in the record cannot establish no activity.

* For the primary historical exercise test Y = 2006–2025, refitting each year. Train from target year 1993 through Y−2, using revised V-Dem v16. Compare the same eligible places across models. Separately reconstruct 2022–25 with actual archived V-Dem releases from spring Y−1, scored against the first release carrying Y. Do not mix newer latent estimates into training or fill gaps from later releases.
* Origins require three consecutive activity estimates through Y−2, plus contemporaneous mobilization, political polarization and equality of power across social groups. Use expert shares identifying regime opponents in the governing party and among business elites from Y−3. The extra year is intentional. In the archived v12 and v15 files neither opposition series has eligible latest-year observations. Each variable needs five or more experts.
* Compare exact persistence, the training sample event rate, the empirical transition frequency for the latest activity category, ridge logistic regression on three successive activity model estimates, the same history with elite opposition shares, history with the three other indicators and all eight predictors. Evaluate adding elite variables to the social model as the primary incremental comparison. Use the same penalty of one on squared standardized slopes divided by two in all fits. Estimate scale, location and coefficients on training rows alone. No interactions, pooled country-years with equal weights, no hyperparameter search. Average squared probability error (Brier) is primary. Compare predicted and realized proportions by fixed bands.
* Refit with a three-year gap after the last training label, using only training outcomes through Y−5. Test on cases with all three observed input years below 3. Check actual threshold crossings separately from continued high ratings, including a descriptive restriction where the intervening year Y−1 was also below 3. This last filter uses hindsight and cannot define a live forecast sample. No named episode ID exists in V-Dem.
* Check independently recorded MEC starts in 2006–2018 (last year available). Fit against this different outcome using previous three years of recorded start indicators as additional history, on the same origin schedule. Also test real GDP per capita growth and all-items CPI inflation for Y−2 on a separate complete-case V-Dem sample. Use the inverse hyperbolic sine of the annual percentage changes to limit leverage from extreme inflation, no winsorization. No historical vintages for these economic inputs.
* For uncertainty compare paired loss differences clustered separately by place and adjacent two-year target blocks. Treat the archive as four separate annual checks, too short to estimate common-year uncertainty precisely. Do not issue a forward elite-based forecast unless the full model beats the social model and history in both revisions and archived releases with improvement clear across clusters and the held-out low-activity sample.

## Why these variables

[Turchin and Korotayev (2020)](https://doi.org/10.1371/journal.pone.0237458) examine long-run pressures involving competition among elites, popular living standards and the state’s finances. [Georgescu (2023)](https://doi.org/10.1371/journal.pone.0287912) disputes the US empirical basis for several links, including the link between elite overproduction and instability. There is no comparable count of aspirants divided by elite positions or measure of a fiscal crisis here. These regressions address a much narrower question. They cannot validate cycles of historical instability, test a causal mechanism or determine whether a group will revolt.

[Behind the Throne](https://www.cambridge.org/core/journals/british-journal-of-political-science/article/behind-the-throne-regime-support-coalitions-around-the-world-17892020/78CF182DF4E35529FCCA8231EF46D06C) explains the difference between regime support and backing a particular government. V-Dem’s opposition question covers actors seeking to replace the rules for choosing or retaining leaders, with the capacity to do so under favorable conditions. Dissent can be dormant. Selection does not establish a split within an elite, a specific defection, collective action or the number of people dissenting. [Reuter and Szakonyi’s candidate-level study](https://www.cambridge.org/core/journals/american-political-science-review/article/elite-defection-under-autocracy-evidence-from-russia/E1E472FF1EE7FD0E4747C35B890D8F14) illustrates the different data needed for a direct defection measure.

## Data and reproduction

Run from the repository root with the [World Bank bulk data](sources-series.md) already built.

```sh
uv run pipeline/doom_pipeline/society.py --cache /tmp/atlas-society
node --experimental-strip-types --test tests/society.test.ts
```

The standalone Python 3.13 script loads each pinned V-Dem R object through pyreadr and Polars. It verifies all raw SHA-256 digests, including cached inputs. A clean download and cached reruns produced the same `src/data/atlas/society.json`, SHA-256 `090ff920d5d6fe99227793b3a5e0fc0433a71cc9b026069f893041d7e1bbbdd2`. Each panel uses the saved field order after the year. Only v16 carries the additional display fields. Earlier snapshots are for fitting and verification. Current values never fill an archive gap. Freeze the archive, model, date and held-out comparisons before testing any later version. This is a retrospective design, not an external preregistration.

### V-Dem

Coppedge et al., [V-Dem Country-Year Dataset](https://www.v-dem.net/data/the-v-dem-dataset/), [releases](https://www.v-dem.net/en/data/archive/previous-data/v-dem-dataset/), Varieties of Democracy Project, University of Gothenburg, accessed 12 December 2026. See [v11.1 codebook](https://www.v-dem.net/static/website/img/refs/codebookv111.pdf), [v16 codebook](https://www.v-dem.net/documents/70/codebook_v16.pdf), sections 1.4–1.5, 3.5.1.11, 3.11.1.7, 3.13.1.2 and 3.15.1–2. See [full v16 attribution and Pemstein et al. (2026)](conflict.md#attribution-and-reuse) for the Bayesian measurement model. Data releases are pinned to the Institute’s R repository.

| Target | Inputs known by | Last input year | Outcome release |
| --- | --- | --- | --- |
| 2022 | [v11.1 · April 2021](https://github.com/vdeminstitute/vdemdata/tree/cbaa6d59d74ff2e6f3f3efff8597ee9fbe9e2ae2) | 2020 | [v13 · March 2023](https://github.com/vdeminstitute/vdemdata/tree/8b8fd298a5352e57bac113cdcf1ca9c616958c3d) |
| 2023 | [v12 · March 2022](https://github.com/vdeminstitute/vdemdata/tree/cf87496460cd6eff8ef534b9d7f39e20dc558d23) | 2021 | [v14 · March 2024](https://github.com/vdeminstitute/vdemdata/tree/93f2c195505274842dfabd966447ef8c41340328) |
| 2024 | [v13 · March 2023](https://github.com/vdeminstitute/vdemdata/tree/8b8fd298a5352e57bac113cdcf1ca9c616958c3d) | 2022 | [v15 · March 2025](https://github.com/vdeminstitute/vdemdata/tree/c7836967c508fd463ad4ef866529933938e30cb0) |
| 2025 | [v14 · March 2024](https://github.com/vdeminstitute/vdemdata/tree/93f2c195505274842dfabd966447ef8c41340328) | 2023 | [v16 · March 2026](https://github.com/vdeminstitute/vdemdata/tree/f4dd26922e658442524dfd954bf14f7ebe622d5d) |

| CSV field | V-Dem field | Interpretation |
| --- | --- | --- |
| activity | v2csantimv_ord | Last ordinal category in the year. Values 0–4 run from minimal to very high. Domestic movements seek fundamental change beyond ordinary electoral competition. They may be peaceful or armed. |
| low, high, n | v2csantimv_ord_codelow, _codehigh, v2csantimv_nr | 70% ordinal highest posterior density interval and number of coders |
| level | v2csantimv | Continuous model estimate for the same concept. The fitted activity lags use this version. |
| party, business, opponents | v2regoppgroups_2, _3, _nr | Average expert response shares for elites of the parties controlling the executive and for business elites, plus coder count. Multiple responses allowed. |
| mobilization | v2cagenmob | Size and frequency of political mobilization of all kinds, including government rallies |
| power | v2pepwrsoc | Higher values indicate more equal power across social groups |
| polarization | v2cacamps | Higher values indicate more antagonism between political camps in social life |

Continuous model estimates have their own standardized scales. V-Dem uses day-weighted annual means for these variables and the group shares, so a group share multiplied by the number of experts need not be an integer. It is not a fraction of elites. The descriptive split at 0.5 is a comparison of annual response shares. Models retain continuous values. The last three fields have accompanying coder counts in the CSV. Use each estimate only when its own count reaches five. The prepared v16 file contains 5,596 annual ratings and 5,035 observations of both elite shares. The corresponding 2025 counts are 120 and 101. We retain all 217 atlas places in the download, even where nothing matches.

### Campaigns and economic data

Erica Chenoweth and Sooyeon Kang, [Major Episodes of Contention v3](https://doi.org/10.7910/DVN/JQWQNW), Harvard Dataverse, 6 June 2026. [Article](https://doi.org/10.1093/jopres/xjaf008), [codebook](https://dataverse.harvard.edu/api/access/datafile/11543083), [data](https://dataverse.harvard.edu/api/access/datafile/13992597), accessed 12 December 2026. MEC is a separately assembled campaign inventory from 1955–2018. It identifies coordinated episodes with more than 1,000 participants and sustained action over more than one week using press and prior research sources. We use its classifications as supplied, including contested cases. News coverage and retrospective coding may miss episodes or change their dating. Both V-Dem and MEC may reflect the same news.

Retain category 4 with regchange = 1 and count each country by beginning year (byear), regardless of eventual outcome, duration or violence. Requiring both fields excludes a contradictory category 2 record (ID 1701). Keep ID and campaign title for inspection. Use the reviewed territorial cuts and ID crosswalk in the conflict importer, mapping MEC’s 679 to Yemen and 955 to Tonga. The published history starts in 1989. We retain 217 campaign records. For an eligible matched location-year through 2018, zero means no qualifying listed start. There is no extrapolation after 2018. The analysis does not measure success, the unseating of a leader or a count of revolutions. Its occurrence threshold is different from V-Dem’s.

Economic comparisons use [WDI real GDP growth per capita](https://data.worldbank.org/indicator/NY.GDP.PCAP.KD.ZG), compiled from national accounts, and [consumer inflation](https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG) from IMF International Financial Statistics. Both are national annual percentage changes. GDP per capita need not move with wages and all-items CPI may differ from food inflation. These variables cannot recover changes in real earnings or living costs for a particular household. The atlas WDI snapshot begins in 1990 and reports the publisher’s own economic units. Territorial restrictions for political measures are applied before joining these series.

### Estimator and audit

For the unpenalized transition baseline, divide prior high outcomes by eligible prior observations with the same last category, falling back to the pooled rate for a previously unseen category. For MEC the transition conditions on the most recent listed start indicator. Persistence repeats the last binary indicator. For fitted models center each feature and divide by its training population standard deviation, taking scale one for constants. Minimize summed binary negative log likelihood plus half the squared length of the standardized coefficient vector, excluding the intercept. Newton updates use a Cholesky solve, stopping when every change is below 10⁻⁹. No target-year outcome affects model choice, standardization or fitting inside a replay. The code errors on nonconvergence or training without both classes.

The fitted model uses the continuous activity estimates. For MEC the three corresponding annual start flags enter every fitted specification too. Unresolved target labels stay blank and are not scored. A posterior band crossing the rating cutoff does not reassign the published point category. For the primary comparison 208 of 2,750 outcome bands cross that boundary. Score disjoint probability bands with left endpoints included, right endpoints excluded except 100%.

For each matched case let d be the squared error of the baseline less that of the richer rule and D its mean over N cases. In each cluster sum d−D to obtain S. The reported normal range is D ± 1.96 × sqrt[G/(G−1) × sum(S²)] / N over G clusters. Use countries and consecutive two-year target blocks separately. The last campaign block has one year. These descriptive intervals condition on fitted predictions. They do not jointly address common shocks, repeated places, serial dependence across blocks, few periods, predictor uncertainty, attrition, uncertain outcomes or specification search. Suppress the two-block interval for the archive.

The [CSV](https://doomanalysis.com/society.csv) contains annual observations in history rows, then each test and every eligible prediction. History rows use observation year. Test rows use target year. Blank input columns belong to another record type or represent unobserved values. Input and label releases refer to the pinned V-Dem versions, with 11 denoting 11.1 and MEC3 denoting the campaign inventory. Fields ending y2, y3 and y4 identify observations two, three and four years before target. Test activity columns use the continuous level, while latest_category supplies the transition group. The economic inputs in test rows are transformed. The history rows retain original growth and prices. The publisher IDs in mec_start_ids are pipe-separated, with none meaning no qualifying record in the matched period.

## Findings and checks

| Test | Observed events / scored | Unresolved | History | History + social | History + social + elite |
| --- | ---: | ---: | ---: | ---: | ---: |
| Revised | 252 / 2,750 | 51 | 0.04521 | 0.04665 | 0.04677 |
| Archived | 26 / 334 | 33 | 0.03928 | 0.04208 | 0.04307 |
| Lower input ratings, purged | 63 / 2,441 | 46 | 0.02276 | 0.02443 | 0.02460 |
| MEC | 92 / 1,762 | 0 | 0.04934 | 0.04911 | 0.04901 |
| Matched economic inputs | 246 / 2,603 | 44 | 0.04553 | 0.04715 | 0.04729 |

The full political model did not beat the simple transition rule on the main test (0.04119 for transitions). Adding elite response shares to the social model increased mean squared error by 0.000116 there. The country-clustered range for the reduction is −0.00266 to +0.00243. Adding economic data on matched cases produced 0.04663, a small improvement over 0.04729 with a country-clustered interval for the difference spanning zero. The apparent improvement for MEC is also uncertain. Only 34 high outcomes occurred among 2,403 observations in the lower-rating exercise where the intervening year was confirmed lower too. There is no reliable forward estimate of new revolts here. The conditions for issuing elite-based predictions were not met.

A separate NumPy calculation recreated the main training panels and fitted the three central Brier scores to within 10⁻¹². Tests vary later observations and labels while holding forecasts fixed. The largest adjacent changes were checked against raw observations, including Albania’s 0 to 4 activity change in 1989–90, the Russian governing-party share from 0.6 to 0.1 in 1999–2000, Bolivian business opposition from 0.429 to 1 in 2020–21 and Hong Kong’s mobilization estimate from 3.951 to −0.86 in 2019–20. None of those changes identifies its cause.

## Reuse

V-Dem data are [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). MEC is [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Both WDI indicators are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The Doom Analysis extract, linked series, charts and test data are distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Original data remain under their publishers’ terms.
