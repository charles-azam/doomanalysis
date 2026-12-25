# The engine started in the past

Written by `scripts/century/replay.ts`. A typical miss is the average distance between the middle of the runs and what happened.
The formula is a logistic regression on income, population, years of conflict in the last 20 and liberal democracy (`scripts/century/rival.py`). The formula is fitted in two ways: one year at a time, with the chance held to the end, and on whole spans as long as the test that end by the start. From 1980 the second has nothing to learn from: the record holds no earlier span of 45 years. On every score the engine meets the better of the two. Six more versions were tried. Against the best of all versions, chosen after the fact, the engine’s chances are closer beyond luck from 1980, no closer from 1990 and 2000. From 2000 the best version scores 0.130 and the engine 0.132, where 0 is perfect.
A new conflict is a year with 25 battle deaths or more after a year without. Income and carbon are compared as logarithms: a miss of 0.4 is a factor of 1.5.
The typical pace: the middle country’s yearly change over the 20 years before the start (10 where the record is shorter). The pace of its peers: a straight line through all countries, from where each stood 20 years before the start to how fast it moved since, stepped forward each year. The range of both: how far each country’s own change lay from the forecast, growing with the square root of time (for the typical pace of democracy, from no change). They read nothing after the start.
Three more simple forecasts are each made for one quantity. For people the ages of the start go on (“its people grow older”). For income every country grows by the average since 1870. For warming the world emits as much carbon every year as at the start, and carbon warms it as the engine has it (IPCC 2021). The last two get what the engine reads from outside the record about where incomes and warming go.
The United Nations worked from the figures of their day. Their projection is moved to today’s figure for the start: people and child deaths by the ratio they expected, births and years of life by the difference (`un-then.json`, `un-2000.json`).
The simple rule for the first three years is made of every stretch of three years within the 25 before the start.
CRPS is the average distance between a range and what happened, less half the average distance inside the range. For a single figure it is the typical miss. Lower is better. Level: less than 3% better.

Not in this test: AI, technologies, hazards, traded goods, the country files. It runs 25 to 45 years, the futures 75.

## Wins and losses

Middles, against the best of the simple forecasts. The engine beats every simple forecast 10 times out of 21 and loses 9. “Nothing changes” beats it on liberal democracy (1990, 2000). “The typical pace” beats it on child deaths (1980, 2000). “The pace of its peers” beats it on life expectancy (1980, 1990), carbon per person (1990, 2000) and liberal democracy (1980). It is level on income per person (2000) and child deaths (1990). The three starts overlap, and the rules were chosen after these scores were seen.

On income no lead of the engine is beyond luck. At every start it reads one number that the other simple forecasts do not get, the average growth of the world since 1870. Beside a forecast that gives every country that average, the engine is closer from two of three starts and level from one. Beside the others alone it is closer from three of three starts. Beside every country at the engine’s own pace of the world it is closer from two of three starts and further off from one: that is what its rules for single countries add.

Whole ranges, against the better of the two simple forecasts with a range. The engine wins 13 times out of 21 and loses 8: life expectancy (1980), child deaths (1980, 1990, 2000), carbon per person (1990, 2000) and liberal democracy (1980, 1990).

On the world’s totals the simple forecasts are added up over countries and set against the engine’s middle, 33 times. Closer than the engine: “the trend goes on” in 8, “the typical pace” in 8 of 21, “the pace of its peers” in 8 of 21, “nothing changes” in 3, “the average since 1870” in 2 of 3, “its people grow older” in 0 of 3 and “as much carbon as at the start” in 0 of 3. The engine is closer than each of them in 15. “The trend goes on” is closer on income from two of three starts. “The pace of its peers” is closer on life expectancy from two of three starts. “The pace of its peers” is closer on births from two of three starts. “The typical pace” is closer on child deaths from all three starts. “Nothing changes” is closer on democracy from two of three starts.

Conflicts and wars are set against a count that goes on as over the 20 years before the start, and countries in conflict against the number at the start. The engine is closer 9 times out of 15, the simple count 5. Coups are left out: the rule that sets their level was kept after seeing these totals.

New conflicts among the first countries named, engine / formula. The page leads with as many as really happened.

| Countries named | From 1980 | From 1990 | From 2000 |
| --- | --- | --- | --- |
| 10 | 8 / 8 | 7 / 5 | 9 / 7 |
| 20 | 16 / 12 | 13 / 12 | 15 / 12 |
| 25 | 21 / 15 | 16 / 17 | 18 / 14 |
| 30 | 23 / 19 | 20 / 21 | 21 / 18 |
| 35 | 27 / 24 | 24 / 23 | 22 / 20 |
| 40 | 32 / 26 | 27 / 27 | 23 / 23 |
| 50 | 38 / 33 | 30 / 32 | 24 / 26 |
| As many as happened | 39 / 35 of 52 | 24 / 24 of 36 | 21 / 19 of 33 |

## What the corrections do

The engine uses the wider ranges and no shift. The wider ranges take the share of countries inside from 72% to 84% and change the typical miss by +1.4%. What each shift adds to the miss of what it shifts, over 5 starts, and without the start it helps most: growth +5.7% and +6.8%, carbon 0.0% and 0.0%, child deaths +3.2% and +4.0%, births +5.5% and +6.3%, life expectancy +1.0% and +1.4%, new conflicts +1.3% and +2.6% and conflicts that become wars +3.3% and +3.9%. A shift would have to take 3% off without that start. None does.

| Started in 1990, 250 runs each | Income per person (log) | Life expectancy (years) | Child deaths (log) | Births per woman (births) | Population (log) | Carbon per person (log) | Liberal democracy (of 1) | New conflicts (Brier) | Wars (Brier) | Violence: totals of the world inside, of 7 | The rest: totals of the world inside, of 11 | People in 2023 (billion) | Income per person in 2025 ($) | Life expectancy in 2023 (years) | Births per woman in 2023 (births) | Child deaths in 2023 (in 1,000 births) | Carbon dioxide in 2025 (billion tonnes) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nothing learned from the past | 0.406 | 2.946 | 0.364 | 0.402 | 0.157 | 0.549 | 0.130 | 0.167 | 0.134 | 4 | 8 | 8.407 | 18520 | 73.14 | 2.37 | 42.93 | 36.67 |
| Wider ranges, as the engine runs | 0.411 | 2.891 | 0.362 | 0.399 | 0.158 | 0.571 | 0.135 | 0.167 | 0.135 | 6 | 9 | 8.364 | 18690 | 72.66 | 2.373 | 44.93 | 36.38 |
| Wider ranges and all seven shifts | 0.453 | 2.945 | 0.365 | 0.401 | 0.158 | 0.575 | 0.136 | 0.165 | 0.144 | 6 | 10 | 8.337 | 16240 | 72.68 | 2.34 | 45.67 | 33.96 |
| Wider ranges and the shift of growth | 0.450 | 2.868 | 0.363 | 0.399 | 0.158 | 0.574 | 0.136 | 0.170 | 0.137 | 6 | 10 | 8.356 | 16230 | 72.52 | 2.372 | 45.07 | 34.02 |
| of carbon | 0.411 | 2.891 | 0.362 | 0.399 | 0.158 | 0.571 | 0.135 | 0.167 | 0.135 | 6 | 9 | 8.364 | 18690 | 72.66 | 2.373 | 44.93 | 36.38 |
| of child deaths | 0.411 | 2.888 | 0.363 | 0.399 | 0.158 | 0.571 | 0.135 | 0.167 | 0.135 | 6 | 9 | 8.366 | 18690 | 72.64 | 2.374 | 45.44 | 36.39 |
| of births | 0.410 | 2.892 | 0.362 | 0.402 | 0.158 | 0.571 | 0.135 | 0.167 | 0.135 | 6 | 10 | 8.333 | 18730 | 72.66 | 2.34 | 45 | 36.26 |
| of life expectancy | 0.411 | 2.954 | 0.361 | 0.400 | 0.158 | 0.571 | 0.135 | 0.167 | 0.135 | 6 | 10 | 8.377 | 18680 | 72.85 | 2.372 | 44.69 | 36.43 |
| of new conflicts | 0.410 | 2.891 | 0.362 | 0.400 | 0.158 | 0.571 | 0.135 | 0.163 | 0.133 | 6 | 9 | 8.364 | 18700 | 72.66 | 2.373 | 44.93 | 36.37 |
| of conflicts that become wars | 0.415 | 2.909 | 0.364 | 0.400 | 0.159 | 0.573 | 0.135 | 0.167 | 0.145 | 6 | 9 | 8.363 | 18680 | 72.64 | 2.372 | 45.14 | 36.37 |
| What happened | – | – | – | – | – | – | – | – | – | – | – | 8.084 | 21880 | 73.41 | 2.183 | 36.26 | 37.73 |

| Started in 2000, 250 runs each | Income per person (log) | Life expectancy (years) | Child deaths (log) | Births per woman (births) | Population (log) | Carbon per person (log) | Liberal democracy (of 1) | New conflicts (Brier) | Wars (Brier) | Violence: totals of the world inside, of 7 | The rest: totals of the world inside, of 11 | People in 2023 (billion) | Income per person in 2025 ($) | Life expectancy in 2023 (years) | Births per woman in 2023 (births) | Child deaths in 2023 (in 1,000 births) | Carbon dioxide in 2025 (billion tonnes) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nothing learned from the past | 0.372 | 2.059 | 0.302 | 0.377 | 0.097 | 0.442 | 0.092 | 0.131 | 0.081 | 5 | 10 | 8 | 17970 | 72.47 | 2.246 | 42.73 | 33.28 |
| Wider ranges, as the engine runs | 0.380 | 2.056 | 0.304 | 0.383 | 0.100 | 0.465 | 0.096 | 0.131 | 0.081 | 5 | 10 | 7.992 | 18190 | 72.15 | 2.255 | 43.62 | 33.17 |
| Wider ranges and all seven shifts | 0.390 | 2.054 | 0.304 | 0.417 | 0.102 | 0.467 | 0.096 | 0.139 | 0.085 | 4 | 10 | 7.933 | 17800 | 72.2 | 2.164 | 43.63 | 32.52 |
| Wider ranges and the shift of growth | 0.389 | 2.056 | 0.304 | 0.383 | 0.100 | 0.467 | 0.096 | 0.131 | 0.081 | 5 | 10 | 7.992 | 17750 | 72.15 | 2.255 | 43.62 | 32.77 |
| of carbon | 0.380 | 2.056 | 0.304 | 0.383 | 0.100 | 0.465 | 0.096 | 0.131 | 0.081 | 5 | 10 | 7.992 | 18190 | 72.15 | 2.255 | 43.62 | 33.17 |
| of child deaths | 0.380 | 2.055 | 0.304 | 0.383 | 0.100 | 0.465 | 0.096 | 0.131 | 0.081 | 5 | 10 | 7.992 | 18190 | 72.16 | 2.254 | 43.33 | 33.17 |
| of births | 0.380 | 2.055 | 0.304 | 0.417 | 0.103 | 0.465 | 0.096 | 0.131 | 0.081 | 5 | 10 | 7.932 | 18240 | 72.16 | 2.164 | 43.86 | 32.93 |
| of life expectancy | 0.380 | 2.056 | 0.304 | 0.383 | 0.100 | 0.465 | 0.096 | 0.131 | 0.081 | 5 | 10 | 7.994 | 18200 | 72.2 | 2.255 | 43.62 | 33.18 |
| of new conflicts | 0.381 | 2.054 | 0.305 | 0.383 | 0.100 | 0.466 | 0.096 | 0.139 | 0.085 | 4 | 10 | 7.992 | 18150 | 72.15 | 2.255 | 43.64 | 33.17 |
| of conflicts that become wars | 0.381 | 2.057 | 0.304 | 0.383 | 0.100 | 0.465 | 0.096 | 0.131 | 0.081 | 5 | 10 | 7.992 | 18180 | 72.16 | 2.255 | 43.62 | 33.18 |
| What happened | – | – | – | – | – | – | – | – | – | – | – | 8.084 | 21880 | 73.41 | 2.183 | 36.26 | 37.73 |

## Started in 1980, 1000 runs

| Quantity | Year | Countries | Engine, typical miss | Nothing changes | Trend goes on | Typical pace | Pace of its peers | Made for this quantity | Best | Engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 2025 | 177 | 0.526 | 0.775 | 0.917 | 0.707 | 0.735 | 0.543, “the average since 1870” | engine | wins |
| Life expectancy (years) | 2023 | 177 | 3.516 | 12.040 | 9.156 | 6.303 | 3.344 | – | “the pace of its peers” | loses |
| Child deaths (log) | 2023 | 177 | 0.453 | 1.502 | 0.721 | 0.427 | 0.651 | – | “the typical pace” | loses |
| Births per woman (births) | 2023 | 177 | 0.498 | 2.152 | 1.744 | 1.158 | 0.997 | – | engine | wins |
| Population (log) | 2023 | 177 | 0.213 | 0.722 | 0.395 | 0.480 | 0.434 | 0.312, “its people grow older” | engine | wins |
| Carbon per person (log) | 2025 | 170 | 0.705 | 0.752 | 2.167 | 1.603 | 1.345 | – | engine | wins |
| Liberal democracy (of 1) | 2025 | 177 | 0.196 | 0.174 | 0.226 | 0.164 | 0.157 | – | “the pace of its peers” | loses |

| Whole range | Miss (CRPS): engine | Typical pace | Pace of its peers | Engine | Truth inside the 80% range: engine | Typical pace | Pace of its peers | Engine with the widths of 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 0.379 | 0.507 | 0.528 | wins | 84% | 72% | 69% | 86% |
| Life expectancy (years) | 2.607 | 4.133 | 2.464 | loses | 51% | 71% | 87% | 55% |
| Child deaths (log) | 0.329 | 0.288 | 0.470 | loses | 66% | 88% | 49% | 71% |
| Births per woman (births) | 0.365 | 0.728 | 0.684 | wins | 60% | 88% | 90% | 67% |
| Population (log) | 0.161 | 0.349 | 0.318 | wins | 54% | 53% | 54% | 71% |
| Carbon per person (log) | 0.510 | 1.250 | 0.870 | wins | 67% | 24% | 54% | 69% |
| Liberal democracy (of 1) | 0.157 | 0.126 | 0.122 | loses | 50% | 71% | 72% | 55% |

| Fighting inside countries | Countries | Happened | Engine expected | Formula expected | AUC engine | AUC formula | AUC record of 20 years | AUC poorest first | As many named as happened: engine | Formula | Record | Poorest | Brier engine | Brier formula | Brier, true rate for all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A new conflict in a state at peace | 122 | 52 | 61.3 | 71.2 | 0.873 | 0.784 | 0.575 | 0.771 | 39 of 52 | 35 | 32 | 32 | 0.151 | 0.208 | 0.245 |
| The same, with countries that were not states yet | 150 | 64 | 68.9 | 88.0 | 0.837 | 0.780 | 0.560 | 0.755 | 45 of 64 | 43 | 39 | 39 | 0.167 | 0.212 | 0.245 |
| Any year of civil war, all states | 149 | 41 | 59.0 | – | 0.867 | – | 0.694 | 0.687 | 27 of 41 | – | 26 | 17 | 0.146 | – | 0.200 |

| The engine’s lead over the better formula, 19 regions drawn again 4000 times | Fitted on | Lead | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- |
| Share of the conflicts among as many countries named | one year at a time | 0.077 | -0.020 to 0.171 | 7.4 in 100 | no |
| AUC | one year at a time | 0.089 | 0.024 to 0.147 | 0.4 in 100 | yes |
| Brier | one year at a time | 0.057 | 0.030 to 0.090 | 0.0 in 100 | yes |

| Every version of the formula | Expected | AUC | As many named as happened | Brier | The engine’s lead in Brier | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| one year at a time | 71.2 | 0.784 | 35 | 0.208 | 0.057 | 0.030 to 0.090 | 0.0 in 100 | yes |
| tried: windows of 5 years | 69.2 | 0.784 | – | 0.206 | 0.055 | 0.030 to 0.082 | 0.0 in 100 | yes |
| tried: windows of 10 years | 69.1 | 0.790 | – | 0.203 | 0.051 | 0.027 to 0.078 | 0.0 in 100 | yes |
| tried: windows of 20 years | 67.4 | 0.799 | – | 0.196 | 0.044 | 0.020 to 0.070 | 0.0 in 100 | yes |

| Chance given | Countries | Average chance | Happened |
| --- | --- | --- | --- |
| 0%–15% | 15 | 7% | 0 (0%) |
| 15%–30% | 21 | 21% | 0 (0%) |
| 30%–50% | 26 | 36% | 9 (35%) |
| 50%–70% | 20 | 61% | 11 (55%) |
| 70%–100% | 40 | 85% | 32 (80%) |
| All | 122 | 61.3 countries expected | 52 countries |

| World total | In 1980 | Happened | Engine, middle | 80% range | Inside | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total | As often as in the 20 years before | United Nations of 1980, moved to today’s figure for that year | As printed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflicts inside countries | – | 191 | 166 | 112–255 | yes | – | – | – | – | – | 162 | – | – |
| Countries where a conflict began or came back | – | 80 | 89 | 67–110 | yes | – | – | – | – | – | – | – | – |
| Countries with a conflict inside in 2025 | 27 | 33 | 37 | 22–54 | yes | – | – | – | – | – | 27 | – | – |
| Years of civil war (all countries added up) | – | 381 | 427 | 228–771 | yes | – | – | – | – | – | 249.8 | – | – |
| Coups tried | – | 174 | 274 | 180–438 | no | – | – | – | – | – | 407.3 | – | – |
| New fights between two states | – | 42 | 55 | 39–77 | yes | – | – | – | – | – | 65.25 | – | – |
| New wars between two states, 1,000 killed in a year | – | 10 | 28 | 19–42 | no | – | – | – | – | – | 31.5 | – | – |
| People in 2023 (billion) | 4.443 | 8.084 | 8.443 | 8.021–8.874 | yes | 4.443 | 11.18 | 12.02 | 7.498 | 8.964, “its people grow older” | – | 8.065 | 8.045 |
| Income per person in 2025 ($) | 10330 | 21880 | 21940 | 13280–36830 | yes | 10330 | 49960 | 30980 | 36050 | 19940, “the average since 1870” | – | – | – |
| Life expectancy in 2023 (years) | 62.19 | 73.41 | 71.18 | 69.95–72.48 | no | 62.19 | 88.59 | 78.34 | 72.37 | – | – | 74.42 | 70.53 |
| Births per woman in 2023 (births) | 3.815 | 2.183 | 2.545 | 2.3–2.839 | no | 3.815 | 2.529 | 2.417 | 2.266 | – | – | – | – |
| Child deaths in 2023 (in 1,000 births) | 120.9 | 36.26 | 45.01 | 34.31–59.04 | yes | 120.9 | 68.94 | 35.21 | 27.14 | – | – | – | – |
| Liberal democracy in 2025, average of all countries (of 1) | 0.2288 | 0.3732 | 0.2255 | 0.209–0.2413 | no | 0.2288 | 0.2976 | 0.249 | 0.2914 | – | – | – | – |
| Carbon dioxide in 2025 (billion tonnes) | – | 37.73 | 32.14 | 17.88–52.37 | yes | 18.77 | over 100,000 | 309.3 | 100.3 | – | – | – | – |
| World energy in 2024 (exajoules) | 280.8 | 636.3 | 655.5 | 473.3–913.3 | yes | 280.8 | 1572 | – | – | – | – | – | – |
| World oil in 2024 (exajoules) | 128 | 199.1 | 149.4 | 99.81–227.4 | yes | 128 | 942.8 | – | – | – | – | – | – |
| Clean share of power in 2025 (%) | 30.5 | 42.61 | 50.58 | 25.15–77.25 | yes | 30.5 | 66.5 | – | – | – | – | – | – |
| Warming since 1850 to 1900 in 2025 (°C) | 0.45 | 1.37 | 1.223 | 0.8723–1.631 | yes | 0.45 | 1.125 | – | – | 1.025, “as much carbon as at the start” | – | – | – |

| The world year by year | Years | Inside the 80% range | Record below it | Record above it | Average miss: engine | Nothing changes | After 3 years: record; engine | After 5 years: record; engine | After 10 years: record; engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside | 45 | 43 | 2 | 0 | 5.49 | 3.82 | 27; 29 (24–35) | 27; 30 (24–37) | 35; 32 (24–41) |
| The same, among the states of 1980 | 45 | 40 | 5 | 0 | 5.73 | 3.31 | 27; 29 (23–34) | 27; 29 (23–36) | 35; 31 (23–40) |
| Countries with a civil war | 45 | 45 | 0 | 0 | 2.76 | 2.29 | 12; 9 (5–13) | 11; 9 (5–14) | 12; 9 (4–16) |
| People (billion) | 43 | 33 | 0 | 10 | 0.111 | 1.89 | 4.693; 4.686 (4.682–4.69), outside | 4.864; 4.851 (4.842–4.861), outside | 5.323; 5.282 (5.251–5.314), outside |
| Income per person ($) | 45 | 36 | 9 | 0 | 771 | 4230 | 10240; 10800 (10460–11130), outside | 10600; 11140 (10630–11590), outside | 11320; 12020 (11130–12910) |
| Life expectancy (years) | 43 | 22 | 0 | 21 | 0.939 | 6.05 | 63.16; 62.95 (62.72–63.16) | 63.76; 63.47 (63.14–63.8) | 65.15; 64.75 (64.2–65.32) |
| Births per woman (births) | 43 | 11 | 30 | 2 | 0.246 | 0.934 | 3.683; 3.655 (3.584–3.716) | 3.619; 3.568 (3.468–3.665) | 3.384; 3.413 (3.258–3.56) |
| Child deaths (in 1,000 births) | 43 | 43 | 0 | 0 | 4.91 | 47.6 | 114.2; 112.7 (109.9–115.6) | 109.1; 107.3 (103.3–111.5) | 96.82; 94.9 (87.83–102.2) |
| Carbon dioxide (billion tonnes) | 45 | 39 | 6 | 0 | 2.22 | 9 | 18.42; 19.92 (19.42–20.44), outside | 19.66; 20.66 (19.91–21.48), outside | 22.2; 22.52 (20.89–24.36) |
| World energy (exajoules) | 44 | 39 | 5 | 0 | 15.7 | 160 | 283; 300.6 (293.6–307.8), outside | 303.6; 314 (303.9–324.8), outside | 345.1; 348.4 (329.3–372.5) |
| World oil (exajoules) | 44 | 36 | 8 | 0 | 16.6 | 32.8 | 119.2; 132.9 (129.6–136.2), outside | 121.3; 135.9 (131.2–140.9), outside | 136.5; 142.3 (133.2–153.3) |
| Clean share of power (%) | 45 | 39 | 4 | 2 | 9.01 | 7.16 | 0; 31.23 (29.66–32.98), outside | 35.88; 32.07 (29.44–35.04), outside | 35.79; 34.21 (28.88–40.44) |
| Liberal democracy, average of all countries (of 1) | 45 | 0 | 0 | 45 | 0.137 | 0.132 | 0.2342; 0.2265 (0.2225–0.2305), outside | 0.2446; 0.2255 (0.2201–0.2309), outside | 0.3158; 0.2237 (0.2164–0.2309), outside |
| Warming since 1850 to 1900 (°C) | 45 | 40 | 0 | 5 | 0.0732 | 0.439 | 0.51; 0.49 (0.4719–0.5083), outside | 0.55; 0.5178 (0.4871–0.5492), outside | 0.65; 0.5899 (0.5277–0.6551) |

| The first three years, 1981 to 1983 | Happened | Engine, middle | 80% range | Inside | Miss (CRPS) | Simple rule, middle | 80% range | Inside | Miss (CRPS) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside, 1st year | 28 | 27 | 24 to 31 | yes | 0.659 | 28 | 25 to 32 | yes | 0.510 |
| The same, 2nd year | 31 | 28 | 24 to 33 | yes | 1.62 | 29 | 25 to 33 | yes | 1.25 |
| The same, 3rd year | 27 | 29 | 24 to 35 | yes | 1.36 | 29 | 25 to 34 | yes | 1.52 |
| New conflicts | 11 | 12 | 7 to 18 | yes | 1.08 | 11 | 7 to 15 | yes | 0.516 |
| Coup attempts | 20 | 28 | 20 to 36 | yes | 5.03 | 27 | 23 to 33 | no | 5.25 |
| New famines of 100,000 deaths | 2 | 1 | 0 to 2 | yes | 0.799 | 0 | 0 to 4 | yes | 0.915 |
| New fights between states | 3 | 3 | 1 to 6 | yes | 0.394 | 4 | 2 to 6 | yes | 0.804 |
| New wars between states | 0 | 2 | 0 to 4 | yes | 1.11 | 2 | 1 to 4 | no | 1.40 |
| Growth of the world, % a year | 1.544 | 3.272 | 2.191 to 4.273 | no | 1.26 | 4.888 | 3.123 to 5.56 | no | 2.56 |
| Carbon dioxide, % more than at the start | -1.87 | 6.143 | 3.479 to 8.916 | no | 6.80 | 13.97 | 5.753 to 17.84 | no | 11.9 |

| How long fighting inside countries lasts | Happened | Engine |
| --- | --- | --- |
| Conflicts over within their first year | 38% | 26% |
| Countries at war that still are three years later | 57% | 54% |

Moved to the engine’s own number of conflicts, the formula scores 0.0408 worse than the engine (Brier). The rest of the lead above is the level, not the ranking.

| Two states that came to fight | Year | Chance given | Rank among all pairs |
| --- | --- | --- | --- |
| IND-PAK | 1984 | 86% | 2 |
| CHN-VNM | 1983 | 84% | 3 |
| ISR-SYR | 2025 | 76% | 6 |
| CHN-IND | 2020 | 68% | 7 |
| KHM-THA | 2011 | 62% | 9 |
| AFG-PAK | 2024 | 8% | 23 |
| ERI-ETH | 1998 | 7% | 29 |
| ARG-GBR | 1982 | 6% | 94 |
| NGA-TCD | 1983 | 6% | 96 |
| LBY-TCD | 1987 | 6% | 101 |
| SDN-SSD | 2012 | 6% | 103 |
| IRQ-KWT | 1990 | 5% | 121 |
| BFA-MLI | 1985 | 5% | 143 |
| LAO-THA | 1986 | 5% | 175 |
| CMR-NGA | 1996 | 5% | 186 |
| GEO-RUS | 2008 | 4% | 191 |
| RUS-UKR | 2014 | 4% | 205 |
| DJI-ERI | 2008 | 4% | 214 |
| KGZ-TJK | 2021 | 4% | 212 |
| ARM-AZE | 1991 | 3% | 276 |
| IRQ-USA | 2003 | 3% | 327 |
| ECU-PER | 1995 | 2% | 382 |
| AFG-USA | 2001 | 2% | 385 |
| USA-YEM | 2024 | 1% | 427 |
| PAN-USA | 1989 | 0% | 698 |
| IRN-ISR | 2018 | 0% | never |
| ISR-YEM | 2025 | 0% | never |

Of the 27 likeliest pairs, 6 fought. Of the 27 pairs that had fought most by then, each fight counting less the longer ago it began, 5 did. The squared misses over all pairs add up to 25.7 for the engine, 34.1 for that count taken as a forecast and 27 for “nobody fights”.

Rebels took power in a country 19 times up to 2024, 15.9 times expected (80% range 9 to 24).

Famines of 100,000 deaths or more up to 2023: 17 began, 14.1 expected (80% range 9 to 20). They killed 5.1 million, against 11.1 million expected. Of the 12 likeliest countries, 4 had one. Of the 12 poorest, 4 did.

| A famine began in | Year | Deaths | Chance given | Rank |
| --- | --- | --- | --- | --- |
| MOZ | 1981 | 300000 | 52% | 5 |
| ETH | 1983 | 800000 | 63% | 3 |
| SDN | 1984 | 240000 | 21% | 19 |
| SDN | 1988 | 250000 | 21% | 19 |
| SOM | 1991 | 240000 | 36% | 8 |
| SDN | 1992 | 225000 | 21% | 19 |
| PRK | 1995 | 330000 | 7% | 45 |
| COD | 1998 | 290000 | 18% | 21 |
| SDN | 2003 | 200000 | 21% | 19 |
| UGA | 2003 | 100000 | 43% | 7 |
| SOM | 2011 | 258000 | 36% | 8 |
| SYR | 2012 | 268000 | 3% | 56 |
| SSD | 2014 | 193000 | 15% | 26 |
| NGA | 2016 | 340000 | 8% | 39 |
| YEM | 2016 | 223000 | 11% | 32 |
| CAF | 2020 | 553000 | 7% | 43 |
| ETH | 2021 | 336000 | 63% | 3 |

Given under 50%, and one came: Trinidad and Tobago 1990 (32%); Lebanon 1982, war (33%); Serbia 1991, war (33%); Suriname 1987 (33%); Lesotho 1998 (36%); Comoros 1989 (40%); Panama 1989 (41%); Romania 1989 (44%); Haiti 1989, war (45%).

Given over 50%, and none came: Brazil (94%); Malawi (93%); Bolivia (87%); Vietnam (86%); Zambia (81%); Madagascar (80%); Saudi Arabia (80%); Zimbabwe (79%); Ecuador (70%); Honduras (68%); Argentina (67%); Taiwan (65%); Bhutan (59%); Chile (55%); Mongolia (54%); Poland (54%); Guyana (51%).

Not scored, because they were not states yet: South Sudan (58%, 2011, war); Uzbekistan (54%, 1999); Kazakhstan (45%, nothing); Tajikistan (44%, 1992, war); Azerbaijan (40%, 1993); Eritrea (38%, 1997); Turkmenistan (36%, nothing); Timor-Leste (36%, nothing); Palestine (33%, 1994, war); Kyrgyz Republic (33%, nothing); Ukraine (31%, 2014); Kosovo (30%, nothing); Namibia (29%, nothing); Armenia (29%, nothing); Georgia (25%, 1991, war); Bosnia and Herzegovina (22%, 1992, war); North Macedonia (22%, 2001); Moldova (20%, 1992); Belarus (20%, nothing); Belize (16%, nothing); Slovakia (16%, nothing); Croatia (14%, 1992, war); Lithuania (12%, nothing); Latvia (12%, nothing); Estonia (11%, nothing); Brunei Darussalam (11%, nothing); Slovenia (9%, nothing); Montenegro (9%, nothing).

| Rank | Country | Chance of a new conflict | What came |
| --- | --- | --- | --- |
| 1 | DR Congo | 100% | 1996, war |
| 2 | Sudan | 98% | 1983, war |
| 3 | Nepal | 98% | 1996, war |
| 4 | Nigeria | 97% | 2004, war |
| 5 | Pakistan | 97% | 1990, war |
| 6 | Niger | 95% | 1991 |
| 7 | Burundi | 94% | 1991, war |
| 8 | Brazil | 94% | nothing |
| 9 | Malawi | 93% | nothing |
| 10 | Kenya | 92% | 1982 |
| 11 | Tanzania | 92% | 2020 |
| 12 | Türkiye | 92% | 1984, war |
| 13 | Algeria | 91% | 1991, war |
| 14 | Egypt | 91% | 1993 |
| 15 | Peru | 89% | 1982, war |
| 16 | Central African Republic | 89% | 2001 |
| 17 | Ghana | 89% | 1981 |
| 18 | Bolivia | 87% | nothing |
| 19 | Rwanda | 86% | 1990, war |
| 20 | Vietnam | 86% | nothing |
| 21 | China | 86% | 2008 |
| 22 | Mali | 85% | 1990, war |
| 23 | Mexico | 85% | 1994 |
| 24 | Guinea-Bissau | 83% | 1998 |
| 25 | Cote d'Ivoire | 83% | 2002 |
| 26 | Sierra Leone | 82% | 1991, war |
| 27 | Zambia | 81% | nothing |
| 28 | Madagascar | 80% | nothing |
| 29 | Togo | 80% | 1986 |
| 30 | Saudi Arabia | 80% | nothing |
| 31 | Zimbabwe | 79% | nothing |
| 32 | Cameroon | 78% | 1984 |
| 33 | Laos | 78% | 1989 |
| 34 | Senegal | 77% | 1990 |
| 35 | Benin | 73% | 2022 |
| 36 | Nicaragua | 73% | 1982, war |
| 37 | Mauritania | 73% | 2010 |
| 38 | Guinea | 72% | 2000 |
| 39 | Russia | 72% | 1990, war |
| 40 | Sri Lanka | 71% | 1984, war |

## Started in 1990, 1000 runs

| Quantity | Year | Countries | Engine, typical miss | Nothing changes | Trend goes on | Typical pace | Pace of its peers | Made for this quantity | Best | Engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 2025 | 177 | 0.407 | 0.671 | 0.648 | 0.431 | 0.462 | 0.427, “the average since 1870” | engine | wins |
| Life expectancy (years) | 2023 | 177 | 2.887 | 9.199 | 6.867 | 4.238 | 2.871 | – | “the pace of its peers” | loses |
| Child deaths (log) | 2023 | 177 | 0.360 | 1.144 | 0.608 | 0.362 | 0.530 | – | engine | level |
| Births per woman (births) | 2023 | 177 | 0.403 | 1.585 | 1.098 | 0.726 | 0.623 | – | engine | wins |
| Population (log) | 2023 | 177 | 0.157 | 0.534 | 0.290 | 0.389 | 0.352 | 0.215, “its people grow older” | engine | wins |
| Carbon per person (log) | 2025 | 172 | 0.562 | 0.663 | 1.060 | 0.669 | 0.542 | – | “the pace of its peers” | loses |
| Liberal democracy (of 1) | 2025 | 177 | 0.133 | 0.116 | 0.189 | 0.123 | 0.145 | – | “nothing changes” | loses |

| Whole range | Miss (CRPS): engine | Typical pace | Pace of its peers | Engine | Truth inside the 80% range: engine | Typical pace | Pace of its peers | Engine with the widths of 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 0.298 | 0.324 | 0.330 | wins | 89% | 76% | 76% | 89% |
| Life expectancy (years) | 2.017 | 3.011 | 2.131 | wins | 86% | 84% | 90% | 80% |
| Child deaths (log) | 0.255 | 0.249 | 0.381 | loses | 90% | 84% | 56% | 87% |
| Births per woman (births) | 0.294 | 0.481 | 0.429 | wins | 76% | 83% | 93% | 72% |
| Population (log) | 0.116 | 0.268 | 0.253 | wins | 71% | 62% | 64% | 73% |
| Carbon per person (log) | 0.396 | 0.481 | 0.388 | loses | 82% | 74% | 83% | 72% |
| Liberal democracy (of 1) | 0.092 | 0.090 | 0.089 | loses | 88% | 78% | 73% | 77% |

| Fighting inside countries | Countries | Happened | Engine expected | Formula expected | AUC engine | AUC formula | AUC record of 20 years | AUC poorest first | As many named as happened: engine | Formula | Record | Poorest | Brier engine | Brier formula | Brier, true rate for all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A new conflict in a state at peace | 117 | 36 | 55.8 | 48.7 | 0.862 | 0.870 | 0.616 | 0.793 | 24 of 36 | 24 | 19 | 21 | 0.168 | 0.168 | 0.213 |
| The same, with countries that were not states yet | 142 | 48 | 64.3 | 59.7 | 0.811 | 0.857 | 0.577 | 0.771 | 31 of 48 | 35 | 26 | 30 | 0.179 | 0.173 | 0.224 |
| Any year of civil war, all states | 152 | 35 | 56.6 | – | 0.887 | – | 0.731 | 0.756 | 22 of 35 | – | 21 | 15 | 0.136 | – | 0.177 |

| The engine’s lead over the better formula, 19 regions drawn again 4000 times | Fitted on | Lead | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- |
| Share of the conflicts among as many countries named | one year at a time | 0.000 | -0.135 to 0.109 | 60.4 in 100 | no |
| AUC | one year at a time | -0.007 | -0.083 to 0.043 | 56.0 in 100 | no |
| Brier | the whole span at once | 0.001 | -0.044 to 0.041 | 48.4 in 100 | no |

| Every version of the formula | Expected | AUC | As many named as happened | Brier | The engine’s lead in Brier | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| one year at a time | 58.3 | 0.870 | 24 | 0.181 | 0.013 | -0.016 to 0.039 | 17.2 in 100 | no |
| the whole span at once | 48.7 | 0.855 | 22 | 0.168 | 0.001 | -0.044 to 0.041 | 48.4 in 100 | no |
| tried: windows of 5 years | 54.2 | 0.870 | – | 0.171 | 0.003 | -0.031 to 0.031 | 41.0 in 100 | no |
| tried: windows of 10 years | 54.9 | 0.868 | – | 0.175 | 0.007 | -0.026 to 0.036 | 31.0 in 100 | no |
| tried: windows of 20 years | 53.9 | 0.865 | – | 0.174 | 0.007 | -0.028 to 0.037 | 32.4 in 100 | no |
| tried: the whole span, with places not yet states | 39.6 | 0.849 | – | 0.159 | -0.009 | -0.058 to 0.034 | 65.7 in 100 | no |
| tried: the whole span, with countries already fighting | 45.6 | 0.859 | – | 0.155 | -0.012 | -0.059 to 0.030 | 69.7 in 100 | no |

| Chance given | Countries | Average chance | Happened |
| --- | --- | --- | --- |
| 0%–15% | 18 | 9% | 0 (0%) |
| 15%–30% | 22 | 22% | 0 (0%) |
| 30%–50% | 23 | 39% | 4 (17%) |
| 50%–70% | 20 | 59% | 8 (40%) |
| 70%–100% | 34 | 84% | 24 (71%) |
| All | 117 | 55.8 countries expected | 36 countries |

| World total | In 1990 | Happened | Engine, middle | 80% range | Inside | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total | As often as in the 20 years before | United Nations of 1990, moved to today’s figure for that year | As printed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflicts inside countries | – | 153 | 140 | 100–196 | yes | – | – | – | – | – | 134.8 | – | – |
| Countries where a conflict began or came back | – | 71 | 83 | 67–104 | yes | – | – | – | – | – | – | – | – |
| Countries with a conflict inside in 2025 | 35 | 33 | 45 | 32–61 | yes | – | – | – | – | – | 35 | – | – |
| Years of civil war (all countries added up) | – | 267 | 500 | 324–746 | no | – | – | – | – | – | 308 | – | – |
| Coups tried | – | 111 | 158 | 102–237 | yes | – | – | – | – | – | 264.3 | – | – |
| New fights between two states | – | 30 | 42 | 21–89 | yes | – | – | – | – | – | 45.5 | – | – |
| New wars between two states, 1,000 killed in a year | – | 8 | 16 | 7–36 | yes | – | – | – | – | – | 15.75 | – | – |
| People in 2023 (billion) | 5.323 | 8.084 | 8.357 | 8.065–8.679 | yes | 5.323 | 10.39 | 11.03 | 8.169 | 8.487, “its people grow older” | – | 8.379 | 8.339 |
| Income per person in 2025 ($) | 11320 | 21880 | 18720 | 12200–28050 | yes | 11320 | 23170 | 17770 | 15920 | 18740, “the average since 1870” | – | – | – |
| Life expectancy in 2023 (years) | 65.15 | 73.41 | 72.69 | 71.1–74.19 | yes | 65.15 | 78.2 | 75.34 | 72.86 | – | – | – | – |
| Births per woman in 2023 (births) | 3.384 | 2.183 | 2.37 | 2.152–2.613 | yes | 3.384 | 1.927 | 1.931 | 2.124 | – | – | – | – |
| Child deaths in 2023 (in 1,000 births) | 96.82 | 36.26 | 44.53 | 34.77–57.94 | yes | 96.82 | 70.02 | 34.87 | 30.12 | – | – | – | – |
| Liberal democracy in 2025, average of all countries (of 1) | 0.3158 | 0.3732 | 0.3331 | 0.2862–0.385 | yes | 0.3158 | 0.4479 | 0.3998 | 0.466 | – | – | – | – |
| Carbon dioxide in 2025 (billion tonnes) | – | 37.73 | 35.9 | 28.31–45.45 | yes | 22.2 | 90.4 | 75.28 | 42.2 | – | – | – | – |
| World energy in 2024 (exajoules) | 345.1 | 636.3 | 607.4 | 498.2–726.1 | yes | 345.1 | 831 | – | – | – | – | – | – |
| World oil in 2024 (exajoules) | 136.5 | 199.1 | 177.1 | 143.6–219.7 | yes | 136.5 | 247.9 | – | – | – | – | – | – |
| Clean share of power in 2025 (%) | 35.79 | 42.61 | 41.86 | 32.88–52.93 | yes | 35.79 | 58.21 | – | – | – | – | – | – |
| Warming since 1850 to 1900 in 2025 (°C) | 0.65 | 1.37 | 1.302 | 1.018–1.614 | yes | 0.65 | 1.263 | – | – | 1.166, “as much carbon as at the start” | – | – | – |

| The world year by year | Years | Inside the 80% range | Record below it | Record above it | Average miss: engine | Nothing changes | After 3 years: record; engine | After 5 years: record; engine | After 10 years: record; engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside | 35 | 12 | 23 | 0 | 12.2 | 5.83 | 33; 36 (31–42) | 31; 37 (31–44) | 28; 39 (32–48), outside |
| The same, among the states of 1990 | 35 | 10 | 25 | 0 | 12.6 | 7.74 | 28; 35 (30–41), outside | 26; 36 (30–43), outside | 25; 38 (31–46), outside |
| Countries with a civil war | 35 | 17 | 18 | 0 | 6.69 | 4.43 | 7; 13 (8–17), outside | 9; 13 (9–18) | 11; 14 (8–20) |
| People (billion) | 33 | 9 | 24 | 0 | 0.139 | 1.44 | 5.586; 5.605 (5.6–5.61), outside | 5.753; 5.795 (5.783–5.807), outside | 6.166; 6.262 (6.222–6.301), outside |
| Income per person ($) | 35 | 32 | 3 | 0 | 1240 | 4350 | 11160; 11690 (11230–12190), outside | 11460; 11980 (11290–12720) | 12780; 12780 (11470–14170) |
| Life expectancy (years) | 33 | 33 | 0 | 0 | 0.429 | 4.39 | 65.77; 65.95 (65.68–66.2) | 66.21; 66.48 (66.09–66.86) | 67.66; 67.77 (66.99–68.51) |
| Births per woman (births) | 33 | 20 | 13 | 0 | 0.145 | 0.721 | 3.056; 3.261 (3.194–3.327), outside | 2.951; 3.18 (3.077–3.278), outside | 2.807; 2.994 (2.838–3.153), outside |
| Child deaths (in 1,000 births) | 33 | 26 | 0 | 7 | 5.73 | 33.9 | 93.72; 89.42 (87.02–92.04), outside | 90.19; 84.7 (81.22–88.81), outside | 78.16; 74.94 (68.44–81.59) |
| Carbon dioxide (billion tonnes) | 35 | 26 | 9 | 0 | 1.55 | 7.75 | 22.19; 23.38 (22.9–23.97), outside | 22.91; 24.19 (23.46–25.04), outside | 24.69; 26.16 (24.66–27.77) |
| World energy (exajoules) | 34 | 28 | 6 | 0 | 17 | 134 | 352.4; 365.3 (358.3–373.4), outside | 364.7; 379.3 (368.2–391.6), outside | 397.5; 414.3 (392.9–437.6) |
| World oil (exajoules) | 34 | 32 | 2 | 0 | 8.96 | 32.2 | 137.7; 141.4 (138.6–144.8), outside | 142.8; 144.7 (140.4–149.7) | 154.9; 151.9 (143.7–161.1) |
| Clean share of power (%) | 35 | 19 | 14 | 2 | 3.75 | 2.17 | 37.05; 36.08 (35.3–36.97), outside | 37.08; 36.46 (35.14–37.89) | 35.34; 37.41 (34.78–40.35) |
| Liberal democracy, average of all countries (of 1) | 35 | 2 | 0 | 33 | 0.0698 | 0.0756 | 0.359; 0.3157 (0.3057–0.3264), outside | 0.368; 0.3159 (0.3011–0.3319), outside | 0.3847; 0.3167 (0.2941–0.3437), outside |
| Warming since 1850 to 1900 (°C) | 35 | 35 | 0 | 0 | 0.0212 | 0.332 | 0.695; 0.6958 (0.6752–0.7165) | 0.725; 0.7274 (0.6927–0.7623) | 0.8; 0.8105 (0.739–0.8821) |

| The first three years, 1991 to 1993 | Happened | Engine, middle | 80% range | Inside | Miss (CRPS) | Simple rule, middle | 80% range | Inside | Miss (CRPS) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside, 1st year | 37 | 35 | 31 to 39 | yes | 1.29 | 36 | 32 to 40 | yes | 0.807 |
| The same, 2nd year | 36 | 35 | 31 to 41 | yes | 0.919 | 36 | 33 to 41 | yes | 0.696 |
| The same, 3rd year | 33 | 36 | 31 to 42 | yes | 1.75 | 36 | 33 to 41 | yes | 2.21 |
| New conflicts | 21 | 14 | 8 to 20 | no | 4.92 | 11 | 6 to 13 | no | 9.24 |
| Coup attempts | 21 | 19 | 13 to 26 | yes | 1.48 | 23 | 18 to 29 | yes | 1.46 |
| New famines of 100,000 deaths | 2 | 1 | 0 to 3 | yes | 0.466 | 1 | 0 to 3 | yes | 0.549 |
| New fights between states | 1 | 4 | 1 to 6 | yes | 1.73 | 4 | 3 to 5 | no | 2.39 |
| New wars between states | 1 | 1 | 0 to 3 | yes | 0.293 | 1 | 0 to 3 | yes | 0.205 |
| Growth of the world, % a year | 1.126 | 2.811 | 1.456 to 4.195 | no | 1.15 | 3.481 | 2.286 to 5.093 | no | 1.86 |
| Carbon dioxide, % more than at the start | -0.05586 | 5.301 | 3.144 to 7.935 | no | 4.46 | 8.586 | -0.5724 to 16.08 | yes | 6.00 |

| How long fighting inside countries lasts | Happened | Engine |
| --- | --- | --- |
| Conflicts over within their first year | 34% | 33% |
| Countries at war that still are three years later | 53% | 58% |

Moved to the engine’s own number of conflicts, the formula scores 0.0152 worse than the engine (Brier). The rest of the lead above is the level, not the ranking.

| Two states that came to fight | Year | Chance given | Rank among all pairs |
| --- | --- | --- | --- |
| IND-PAK | 1994 | 75% | 1 |
| ISR-SYR | 2025 | 17% | 11 |
| KHM-THA | 2011 | 16% | 12 |
| CHN-IND | 2020 | 13% | 22 |
| ERI-ETH | 1998 | 13% | 24 |
| SDN-SSD | 2012 | 13% | 25 |
| AFG-PAK | 2024 | 12% | 40 |
| CMR-NGA | 1996 | 10% | 102 |
| DJI-ERI | 2008 | 9% | 120 |
| GEO-RUS | 2008 | 8% | 159 |
| KGZ-TJK | 2021 | 7% | 200 |
| RUS-UKR | 2014 | 7% | 209 |
| ARM-AZE | 1991 | 5% | 258 |
| ECU-PER | 1995 | 3% | 292 |
| IRQ-USA | 2003 | 2% | 339 |
| AFG-USA | 2001 | 1% | 381 |
| USA-YEM | 2024 | 1% | 474 |
| IRN-ISR | 2018 | 0% | never |
| ISR-YEM | 2025 | 0% | never |

Of the 19 likeliest pairs, 3 fought. Of the 19 pairs that had fought most by then, each fight counting less the longer ago it began, 4 did. The squared misses over all pairs add up to 18.6 for the engine, 26.6 for that count taken as a forecast and 19 for “nobody fights”.

Rebels took power in a country 16 times up to 2024, 11.5 times expected (80% range 7 to 17).

Famines of 100,000 deaths or more up to 2023: 13 began, 14.9 expected (80% range 9 to 21). They killed 3.6 million, against 8.9 million expected. Of the 11 likeliest countries, 3 had one. Of the 11 poorest, 3 did.

| A famine began in | Year | Deaths | Chance given | Rank |
| --- | --- | --- | --- | --- |
| SOM | 1991 | 240000 | 48% | 6 |
| SDN | 1992 | 225000 | 28% | 12 |
| PRK | 1995 | 330000 | 7% | 45 |
| COD | 1998 | 290000 | 22% | 18 |
| SDN | 2003 | 200000 | 28% | 12 |
| UGA | 2003 | 100000 | 52% | 5 |
| SOM | 2011 | 258000 | 48% | 6 |
| SYR | 2012 | 268000 | 3% | 60 |
| SSD | 2014 | 193000 | 14% | 28 |
| NGA | 2016 | 340000 | 15% | 27 |
| YEM | 2016 | 223000 | 12% | 32 |
| CAF | 2020 | 553000 | 8% | 41 |
| ETH | 2021 | 336000 | 76% | 1 |

Given under 50%, and one came: Serbia 1991, war (30%); Spain 1991 (31%); Tunisia 2013 (48%); Lesotho 1998 (50%).

Given over 50%, and none came: Morocco (95%); South Africa (94%); Malawi (91%); Zambia (88%); Ghana (87%); Madagascar (84%); Bolivia (82%); Vietnam (81%); Brazil (80%); Zimbabwe (77%); Gambia (69%); Honduras (68%); Bhutan (62%); Ecuador (62%); Paraguay (61%); Mongolia (59%); Namibia (58%); Argentina (57%); Equatorial Guinea (56%); Dominican Republic (53%); Romania (53%); Panama (51%).

Not scored, because they were not states yet: South Sudan (67%, 2011, war); Uzbekistan (60%, 1999); Tajikistan (56%, 1992, war); Eritrea (51%, 1997); Timor-Leste (49%, nothing); Palestine (45%, 1994, war); Azerbaijan (45%, 1993); Kazakhstan (44%, nothing); Turkmenistan (44%, nothing); Kyrgyz Republic (41%, nothing); Kosovo (38%, nothing); Armenia (35%, nothing); Georgia (30%, 1991, war); Bosnia and Herzegovina (30%, 1992, war); Ukraine (29%, 2014); North Macedonia (27%, 2001); Moldova (26%, 1992); Belarus (26%, nothing); Croatia (17%, 1992, war); Latvia (17%, nothing); Slovakia (17%, nothing); Montenegro (16%, nothing); Lithuania (15%, nothing); Estonia (14%, nothing); Slovenia (13%, nothing).

| Rank | Country | Chance of a new conflict | What came |
| --- | --- | --- | --- |
| 1 | Nigeria | 98% | 2004, war |
| 2 | DR Congo | 96% | 1996, war |
| 3 | Morocco | 95% | nothing |
| 4 | South Africa | 94% | nothing |
| 5 | Niger | 93% | 1991 |
| 6 | Nepal | 92% | 1996, war |
| 7 | Tanzania | 92% | 2020 |
| 8 | Malawi | 91% | nothing |
| 9 | Yemen | 91% | 1994, war |
| 10 | Kenya | 91% | 2015 |
| 11 | Zambia | 88% | nothing |
| 12 | Ghana | 87% | nothing |
| 13 | Guinea | 87% | 2000 |
| 14 | Sierra Leone | 86% | 1991, war |
| 15 | Central African Republic | 85% | 2001 |
| 16 | Cote d'Ivoire | 84% | 2002 |
| 17 | Cameroon | 84% | 2015 |
| 18 | Madagascar | 84% | nothing |
| 19 | Bolivia | 82% | nothing |
| 20 | Burundi | 82% | 1991, war |
| 21 | Vietnam | 81% | nothing |
| 22 | Burkina Faso | 81% | 2018, war |
| 23 | Egypt | 80% | 1993 |
| 24 | Brazil | 80% | nothing |
| 25 | Togo | 79% | 2022 |
| 26 | Syria | 79% | 2011, war |
| 27 | Benin | 78% | 2022 |
| 28 | China | 77% | 2008 |
| 29 | Zimbabwe | 77% | nothing |
| 30 | Mexico | 74% | 1994 |
| 31 | Thailand | 72% | 2003 |
| 32 | Mauritania | 72% | 2010 |
| 33 | Algeria | 71% | 1991, war |
| 34 | Haiti | 71% | 1991, war |
| 35 | Gambia | 69% | nothing |
| 36 | Honduras | 68% | nothing |
| 37 | Congo Republic | 68% | 1993, war |
| 38 | Jordan | 63% | 2016 |
| 39 | Comoros | 63% | 1997 |
| 40 | Bhutan | 62% | nothing |

## Started in 2000, 1000 runs

| Quantity | Year | Countries | Engine, typical miss | Nothing changes | Trend goes on | Typical pace | Pace of its peers | Made for this quantity | Best | Engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 2025 | 177 | 0.378 | 0.557 | 0.633 | 0.440 | 0.456 | 0.380, “the average since 1870” | engine | level |
| Life expectancy (years) | 2023 | 177 | 2.056 | 6.918 | 5.088 | 3.016 | 2.785 | – | engine | wins |
| Child deaths (log) | 2023 | 177 | 0.300 | 0.805 | 0.477 | 0.298 | 0.373 | – | “the typical pace” | loses |
| Births per woman (births) | 2023 | 177 | 0.388 | 0.922 | 0.812 | 0.594 | 0.434 | – | engine | wins |
| Population (log) | 2023 | 177 | 0.100 | 0.361 | 0.155 | 0.263 | 0.245 | 0.129, “its people grow older” | engine | wins |
| Carbon per person (log) | 2025 | 176 | 0.454 | 0.525 | 0.784 | 0.511 | 0.412 | – | “the pace of its peers” | loses |
| Liberal democracy (of 1) | 2025 | 177 | 0.095 | 0.093 | 0.208 | 0.144 | 0.153 | – | “nothing changes” | loses |

| Whole range | Miss (CRPS): engine | Typical pace | Pace of its peers | Engine | Truth inside the 80% range: engine | Typical pace | Pace of its peers | Engine with the widths of 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 0.270 | 0.323 | 0.326 | wins | 86% | 79% | 77% | 90% |
| Life expectancy (years) | 1.626 | 2.224 | 1.912 | wins | 92% | 86% | 86% | 85% |
| Child deaths (log) | 0.219 | 0.214 | 0.273 | loses | 84% | 80% | 63% | 76% |
| Births per woman (births) | 0.287 | 0.419 | 0.300 | wins | 77% | 75% | 97% | 72% |
| Population (log) | 0.073 | 0.175 | 0.172 | wins | 84% | 71% | 71% | 75% |
| Carbon per person (log) | 0.327 | 0.361 | 0.293 | loses | 83% | 84% | 89% | 75% |
| Liberal democracy (of 1) | 0.075 | 0.112 | 0.096 | wins | 95% | 45% | 75% | 91% |

| Against the United Nations of 2000, by country | Countries | Engine, typical miss | United Nations |
| --- | --- | --- | --- |
| Life expectancy (years) | 171 | 2.093 | 2.474 |
| Births per woman (births) | 171 | 0.385 | 0.456 |
| Child deaths (log) | 171 | 0.300 | 0.371 |
| Population (log) | 171 | 0.102 | 0.124 |

| Fighting inside countries | Countries | Happened | Engine expected | Formula expected | AUC engine | AUC formula | AUC record of 20 years | AUC poorest first | As many named as happened: engine | Formula | Record | Poorest | Brier engine | Brier formula | Brier, true rate for all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A new conflict in a state at peace | 145 | 33 | 51.2 | 52.5 | 0.881 | 0.869 | 0.692 | 0.802 | 21 of 33 | 19 | 14 | 17 | 0.132 | 0.144 | 0.176 |
| The same, with countries that were not states yet | 149 | 34 | 52.3 | 54.0 | 0.882 | 0.873 | 0.686 | 0.801 | 22 of 34 | 20 | 15 | 17 | 0.131 | 0.143 | 0.176 |
| Any year of civil war, all states | 172 | 29 | 40.4 | – | 0.922 | – | 0.818 | 0.783 | 20 of 29 | – | 18 | 13 | 0.080 | – | 0.140 |

| The engine’s lead over the better formula, 20 regions drawn again 4000 times | Fitted on | Lead | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- |
| Share of the conflicts among as many countries named | one year at a time | 0.061 | -0.087 to 0.273 | 33.9 in 100 | no |
| AUC | one year at a time | 0.012 | -0.046 to 0.066 | 37.3 in 100 | no |
| Brier | the whole span at once | 0.012 | -0.019 to 0.039 | 21.1 in 100 | no |

| Every version of the formula | Expected | AUC | As many named as happened | Brier | The engine’s lead in Brier | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| one year at a time | 62.3 | 0.869 | 19 | 0.163 | 0.032 | 0.005 to 0.059 | 1.3 in 100 | yes |
| the whole span at once | 52.5 | 0.861 | 17 | 0.144 | 0.012 | -0.019 to 0.039 | 21.1 in 100 | no |
| tried: windows of 5 years | 57.0 | 0.871 | – | 0.150 | 0.018 | -0.011 to 0.045 | 10.6 in 100 | no |
| tried: windows of 10 years | 57.3 | 0.862 | – | 0.155 | 0.024 | -0.008 to 0.052 | 6.3 in 100 | no |
| tried: windows of 20 years | 56.1 | 0.849 | – | 0.158 | 0.026 | -0.007 to 0.056 | 5.7 in 100 | no |
| tried: the whole span, from 1950 | 54.1 | 0.850 | – | 0.153 | 0.021 | -0.011 to 0.050 | 9.6 in 100 | no |
| tried: the whole span, with places not yet states | 50.4 | 0.862 | – | 0.142 | 0.010 | -0.024 to 0.039 | 26.4 in 100 | no |
| tried: the whole span, with countries already fighting | 46.6 | 0.905 | – | 0.130 | -0.002 | -0.031 to 0.026 | 56.0 in 100 | no |

| Chance given | Countries | Average chance | Happened |
| --- | --- | --- | --- |
| 0%–15% | 51 | 8% | 0 (0%) |
| 15%–30% | 23 | 21% | 2 (9%) |
| 30%–50% | 28 | 40% | 7 (25%) |
| 50%–70% | 18 | 61% | 6 (33%) |
| 70%–100% | 25 | 81% | 18 (72%) |
| All | 145 | 51.2 countries expected | 33 countries |

| World total | In 2000 | Happened | Engine, middle | 80% range | Inside | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total | As often as in the 20 years before | United Nations of 2000, moved to today’s figure for that year | As printed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflicts inside countries | – | 95 | 124 | 87–174 | yes | – | – | – | – | – | 120 | – | – |
| Countries where a conflict began or came back | – | 53 | 68 | 54–84 | no | – | – | – | – | – | – | – | – |
| Countries with a conflict inside in 2025 | 28 | 33 | 30 | 21–42 | yes | – | – | – | – | – | 28 | – | – |
| Years of civil war (all countries added up) | – | 167 | 226 | 150–320 | yes | – | – | – | – | – | 267.5 | – | – |
| Coups tried | – | 57 | 96 | 67–136 | no | – | – | – | – | – | 146.3 | – | – |
| New fights between two states | – | 23 | 25 | 12–46 | yes | – | – | – | – | – | 23.75 | – | – |
| New wars between two states, 1,000 killed in a year | – | 6 | 7 | 2–14 | yes | – | – | – | – | – | 5 | – | – |
| People in 2023 (billion) | 6.166 | 8.084 | 7.987 | 7.703–8.238 | yes | 6.166 | 9.336 | 9.647 | 8.433 | 7.961, “its people grow older” | – | 7.936 | 7.796 |
| Income per person in 2025 ($) | 12780 | 21880 | 17760 | 12990–23880 | yes | 12780 | 22730 | 15200 | 14080 | 18420, “the average since 1870” | – | – | – |
| Life expectancy in 2023 (years) | 67.66 | 73.41 | 72.13 | 70.28–73.53 | yes | 67.66 | 74.35 | 73.12 | 71.99 | – | – | 73.54 | 71.37 |
| Births per woman in 2023 (births) | 2.807 | 2.183 | 2.235 | 1.939–2.639 | yes | 2.807 | 1.834 | 1.717 | 1.974 | – | – | 2.447 | 2.389 |
| Child deaths in 2023 (in 1,000 births) | 78.16 | 36.26 | 43.79 | 35.41–54.32 | yes | 78.16 | 59.33 | 39.14 | 36.11 | – | – | 45.59 | 48.22 |
| Liberal democracy in 2025, average of all countries (of 1) | 0.3847 | 0.3732 | 0.3942 | 0.2706–0.5174 | yes | 0.3847 | 0.5219 | 0.481 | 0.5054 | – | – | – | – |
| Carbon dioxide in 2025 (billion tonnes) | – | 37.73 | 33.06 | 26.48–40.56 | yes | 24.69 | 50.09 | 42.94 | 30.35 | – | – | – | – |
| World energy in 2024 (exajoules) | 397.5 | 636.3 | 530.7 | 438.3–633.4 | no | 397.5 | 603.2 | – | – | – | – | – | – |
| World oil in 2024 (exajoules) | 154.9 | 199.1 | 174.8 | 141.2–213 | yes | 154.9 | 194.7 | – | – | – | – | – | – |
| Clean share of power in 2025 (%) | 35.34 | 42.61 | 33.93 | 26.44–43.59 | yes | 35.34 | 41.39 | – | – | – | – | – | – |
| Warming since 1850 to 1900 in 2025 (°C) | 0.8 | 1.37 | 1.266 | 1.059–1.492 | yes | 0.8 | 1.238 | – | – | 1.206, “as much carbon as at the start” | – | – | – |

| The world year by year | Years | Inside the 80% range | Record below it | Record above it | Average miss: engine | Nothing changes | After 3 years: record; engine | After 5 years: record; engine | After 10 years: record; engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside | 25 | 22 | 3 | 0 | 3.6 | 3.8 | 23; 29 (24–34), outside | 22; 29 (24–35), outside | 24; 30 (24–37) |
| The same, among the states of 2000 | 25 | 19 | 6 | 0 | 3.92 | 3.68 | 22; 29 (24–33), outside | 21; 29 (24–35), outside | 23; 30 (24–37), outside |
| Countries with a civil war | 25 | 23 | 2 | 0 | 2.6 | 4.32 | 5; 9 (5–12) | 5; 9 (5–12) | 4; 9 (5–14), outside |
| People (billion) | 23 | 23 | 0 | 0 | 0.0451 | 1.02 | 6.414; 6.415 (6.406–6.422) | 6.58; 6.581 (6.558–6.599) | 7.015; 6.993 (6.918–7.056) |
| Income per person ($) | 25 | 22 | 0 | 3 | 2030 | 4430 | 13400; 13260 (12720–13820) | 14380; 13610 (12780–14540) | 16060; 14500 (12960–16250) |
| Life expectancy (years) | 23 | 12 | 0 | 11 | 0.833 | 3.23 | 68.52; 68.34 (68.02–68.65) | 69.12; 68.77 (68.26–69.28) | 70.69; 69.79 (68.86–70.62), outside |
| Births per woman (births) | 23 | 23 | 0 | 0 | 0.063 | 0.271 | 2.712; 2.716 (2.599–2.806) | 2.68; 2.659 (2.488–2.793) | 2.621; 2.535 (2.262–2.755) |
| Child deaths (in 1,000 births) | 23 | 5 | 18 | 0 | 6.58 | 26.4 | 70.13; 72.39 (70.2–74.87), outside | 64.84; 68.74 (65.5–72.4), outside | 52.99; 60.36 (54.91–66.67), outside |
| Carbon dioxide (billion tonnes) | 25 | 12 | 0 | 13 | 3.35 | 7.97 | 26.79; 25.81 (25.1–26.62), outside | 28.67; 26.55 (25.42–27.86), outside | 32.22; 28.42 (26.02–30.92), outside |
| World energy (exajoules) | 24 | 7 | 0 | 17 | 56 | 128 | 424.3; 415.4 (404.1–426.9) | 460.6; 427.2 (410–445.8), outside | 509.8; 457 (422.6–493.3), outside |
| World oil (exajoules) | 24 | 22 | 0 | 2 | 11.3 | 23.7 | 160.6; 158.6 (154.3–163.6) | 169.3; 160.8 (154.1–169), outside | 173.5; 166.5 (152.6–181.4) |
| Clean share of power (%) | 25 | 19 | 6 | 0 | 2.58 | 2.59 | 33.09; 35.1 (34.03–36.26), outside | 33.13; 34.95 (33.2–36.82), outside | 32.54; 34.63 (31.29–38.41) |
| Liberal democracy, average of all countries (of 1) | 25 | 25 | 0 | 0 | 0.0184 | 0.0188 | 0.3999; 0.3854 (0.3561–0.4132) | 0.4041; 0.3857 (0.3406–0.4277) | 0.4124; 0.385 (0.3135–0.4568) |
| Warming since 1850 to 1900 (°C) | 25 | 25 | 0 | 0 | 0.0478 | 0.282 | 0.86; 0.8503 (0.8276–0.8731) | 0.9; 0.8845 (0.8465–0.9229) | 1; 0.9737 (0.8959–1.053) |

| The first three years, 2001 to 2003 | Happened | Engine, middle | 80% range | Inside | Miss (CRPS) | Simple rule, middle | 80% range | Inside | Miss (CRPS) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside, 1st year | 27 | 28 | 25 to 32 | yes | 0.937 | 28 | 24 to 31 | yes | 0.663 |
| The same, 2nd year | 23 | 29 | 24 to 33 | no | 3.97 | 28 | 24 to 32 | no | 3.70 |
| The same, 3rd year | 23 | 29 | 24 to 34 | no | 3.96 | 29 | 24 to 33 | no | 3.73 |
| New conflicts | 9 | 16 | 11 to 22 | no | 4.79 | 13 | 6 to 21 | yes | 2.58 |
| Coup attempts | 8 | 14 | 9 to 20 | no | 4.40 | 19 | 13 to 23 | no | 7.87 |
| New famines of 100,000 deaths | 2 | 1 | 0 to 2 | yes | 0.727 | 1 | 0 to 2 | yes | 0.628 |
| New fights between states | 2 | 3 | 1 to 5 | yes | 0.425 | 4 | 1 to 5 | yes | 0.870 |
| New wars between states | 2 | 0 | 0 to 2 | yes | 0.971 | 1 | 0 to 2 | yes | 0.759 |
| Growth of the world, % a year | 2.912 | 2.543 | 1.163 to 3.969 | yes | 0.297 | 3.075 | 1.485 to 3.507 | yes | 0.217 |
| Carbon dioxide, % more than at the start | 8.469 | 4.537 | 1.685 to 7.803 | no | 2.63 | 5.754 | -1.197 to 8.7 | yes | 1.85 |

| How long fighting inside countries lasts | Happened | Engine |
| --- | --- | --- |
| Conflicts over within their first year | 37% | 44% |
| Countries at war that still are three years later | 57% | 48% |

Moved to the engine’s own number of conflicts, the formula scores 0.0100 worse than the engine (Brier). The rest of the lead above is the level, not the ranking.

| Two states that came to fight | Year | Chance given | Rank among all pairs |
| --- | --- | --- | --- |
| IND-PAK | 2013 | 86% | 1 |
| ARM-AZE | 2005 | 32% | 2 |
| ERI-ETH | 2016 | 19% | 3 |
| SDN-SSD | 2012 | 10% | 14 |
| AFG-PAK | 2024 | 9% | 27 |
| ISR-SYR | 2025 | 8% | 58 |
| DJI-ERI | 2008 | 7% | 79 |
| CHN-IND | 2020 | 7% | 90 |
| GEO-RUS | 2008 | 6% | 143 |
| KGZ-TJK | 2021 | 5% | 149 |
| KHM-THA | 2011 | 5% | 165 |
| RUS-UKR | 2014 | 4% | 218 |
| AFG-USA | 2001 | 2% | 277 |
| IRQ-USA | 2003 | 2% | 280 |
| USA-YEM | 2024 | 1% | 361 |
| IRN-ISR | 2018 | 0% | never |
| ISR-YEM | 2025 | 0% | never |

Of the 17 likeliest pairs, 4 fought. Of the 17 pairs that had fought most by then, each fight counting less the longer ago it began, 3 did. The squared misses over all pairs add up to 14.9 for the engine, 17.4 for that count taken as a forecast and 17 for “nobody fights”.

Rebels took power in a country 8 times up to 2024, 9.8 times expected (80% range 6 to 15).

Famines of 100,000 deaths or more up to 2023: 9 began, 7.3 expected (80% range 4 to 11). They killed 2.5 million, against 3.6 million expected. Of the 9 likeliest countries, 2 had one. Of the 9 poorest, 2 did.

| A famine began in | Year | Deaths | Chance given | Rank |
| --- | --- | --- | --- | --- |
| SDN | 2003 | 200000 | 13% | 16 |
| UGA | 2003 | 100000 | 24% | 9 |
| SOM | 2011 | 258000 | 23% | 10 |
| SYR | 2012 | 268000 | 1% | 61 |
| SSD | 2014 | 193000 | 4% | 41 |
| NGA | 2016 | 340000 | 7% | 30 |
| YEM | 2016 | 223000 | 4% | 45 |
| CAF | 2020 | 553000 | 6% | 33 |
| ETH | 2021 | 336000 | 50% | 1 |

Given under 50%, and one came: North Macedonia 2001 (19%); Tunisia 2013 (22%); Ukraine 2014 (31%); Malaysia 2013 (35%); Georgia 2004 (35%); Libya 2011, war (38%); Jordan 2016 (38%); Haiti 2004, war (43%); Thailand 2003 (44%).

Given over 50%, and none came: Zambia (85%); Guinea-Bissau (82%); Malawi (81%); Cambodia (78%); Madagascar (74%); Ghana (72%); Comoros (71%); Zimbabwe (69%); Papua New Guinea (68%); Laos (65%); Morocco (65%); Djibouti (64%); South Africa (63%); Guatemala (61%); Bolivia (58%); Mexico (57%); Azerbaijan (55%); Brazil (55%); Vietnam (52%).

Not scored, because they were not states yet: Palestine (58%, 2001, war); South Sudan (50%, 2011, war); Timor-Leste (28%, nothing); Kosovo (17%, nothing); Montenegro (8%, nothing).

| Rank | Country | Chance of a new conflict | What came |
| --- | --- | --- | --- |
| 1 | Pakistan | 97% | 2004, war |
| 2 | Niger | 92% | 2007 |
| 3 | Nigeria | 91% | 2004, war |
| 4 | Mozambique | 91% | 2013 |
| 5 | Peru | 87% | 2007 |
| 6 | Mali | 87% | 2007, war |
| 7 | Bangladesh | 86% | 2005 |
| 8 | Tanzania | 86% | 2020 |
| 9 | Zambia | 85% | nothing |
| 10 | Cote d'Ivoire | 84% | 2002 |
| 11 | Kenya | 83% | 2015 |
| 12 | Guinea-Bissau | 82% | nothing |
| 13 | Malawi | 81% | nothing |
| 14 | Eritrea | 80% | 2003 |
| 15 | Iraq | 79% | 2004, war |
| 16 | Cameroon | 79% | 2015 |
| 17 | Cambodia | 78% | nothing |
| 18 | Central African Republic | 76% | 2001 |
| 19 | Egypt | 75% | 2014 |
| 20 | Madagascar | 74% | nothing |
| 21 | Benin | 73% | 2022 |
| 22 | Congo Republic | 72% | 2002 |
| 23 | Ghana | 72% | nothing |
| 24 | Comoros | 71% | nothing |
| 25 | Somalia | 71% | 2001, war |
| 26 | Yemen | 70% | 2008, war |
| 27 | Zimbabwe | 69% | nothing |
| 28 | Papua New Guinea | 68% | nothing |
| 29 | Togo | 67% | 2022 |
| 30 | Burkina Faso | 65% | 2018, war |
| 31 | Laos | 65% | nothing |
| 32 | Morocco | 65% | nothing |
| 33 | Djibouti | 64% | nothing |
| 34 | Mauritania | 64% | 2010 |
| 35 | South Africa | 63% | nothing |
| 36 | Guatemala | 61% | nothing |
| 37 | Bolivia | 58% | nothing |
| 38 | China | 57% | 2008 |
| 39 | Mexico | 57% | nothing |
| 40 | Azerbaijan | 55% | nothing |

## What could carry later knowledge

Found in the checks of 23 December 2026 and corrected:

- How energy answers income, the healthiest line and the slowing of child deaths near zero were fitted on years up to 2025. Each start now fits them on the years before it. Found by an outside check. With what was known at the time, energy and carbon come out higher from 1980 to 1995, and the score for length of life from 1980 gets worse. Income gets better from every start, for other reasons.
- The world’s carbon after 2025 came from an account of energy that no past start used. All seven now run on that account, with the power shares and trends of their own years. Found by an outside check. Energy, oil, the clean share of power and warming are scored beside carbon.
- The income record held breaks that looked like growth: Honduras at 14% a year for ten years. They are mended where three records agree. Found by an outside check. data.md lists every country and year.
- No simple forecast knew that countries low on a scale climb it faster. “The pace of its peers” does, and comes closer than the engine on several quantities. Found by an outside check. A straight line fitted on the 20 years before each start, with nothing later.
- The United Nations’ projections of 2000 were held against figures revised since, a start they never had. Both sides are now judged by the change they expected. Found by an outside check. They counted 6.06 billion people in 2000, 6.17 in today’s count. Judged on the printed figures the engine had come closer on all four totals.
- World totals were scored in their last year only. A range can hold the end and miss most of the way there, so every year is now counted. Found by an outside check. The guide and the reports print the years inside, below and above the range, and the state after 3, 5 and 10 years.
- Half of the steady error of earlier starts was added to later ones. Tried start by start, that made most misses larger, so it is gone. The ranges stay wider. Found by an outside check. The table under “What the corrections do” holds every correction tried. The start of 2025 keeps one, which sets the growth of the world.
- The engine was compared with rivals too weak to test it: past conflict alone, poverty alone. It now meets a formula fitted on four facts, and another simple forecast, the typical pace. Found by an outside check. Both rivals know only the years before each start.
- The formula was fitted one year at a time and its chance held to the end, so it expected far too many conflicts. It is now also fitted on whole spans, and the engine meets the better of the two. The engine’s chances lay closer to what came than the formula’s from all seven starts, but beyond luck only from 1980, 1985 and 2005; from 1980 and 1985, where only the weaker way could be fitted. Found by two outside checks. From 2000, the first way expects 62 countries and the second 52, where 33 came.
- The simple forecasts were scored country by country only. Added up for the world, they often come closer than the engine. Found by an outside check. Section 15 of the guide has the table.
- Lives in the world came out too short from every start up to 2005. The pace of health came from the middle country, which left out China and India. Its level now comes from the average person. Found by outside checks. Section 11 of the guide gives the evidence on the years before each start and the scores with both rules.
- The average democracy of the world was never scored. It is now among the totals and the yearly paths, and its wave has a slow part read off the record. Found by an outside check. In ten years the average moves about twice as far on the record since 1960 as it did in the futures.
- On people the engine met only forecasts that do not know how old a population is. It now meets one that does. Found by an outside check. The people of the start grow older, with births, lives and child deaths at the pace of the peers and moves as before the start.
- The engine’s ranges met no rival that has a range. They now meet the typical pace with the range the past gave it. Found by an outside check.
- The page led with the first 20 countries, the cut that flatters the engine most. It now names as many as really had a new conflict. Found by an outside check. The other cuts are in the table above.
- Later starts were announced as a blind test. They end in 2025 too, so they share outcomes with the starts already seen, and the page now says so. Found by an outside check.
- Colonies and parts of larger states counted as countries at peace when the rates were fitted. Only years as a state count now. Found by an outside check. 2,236 of the 8,850 country-years before 2000 are left out (Correlates of War list of states). Three of them had a conflict.
- Battle deaths were drawn from the record up to 2025. They now stop at the start, or in 1998 for a start before 1999. The record begins in 1989, so an earlier start borrows its first ten years.
- Deaths and births by age came from United Nations projections for 2024 to 2100. Each start now measures them on the years before it. The life tables behind people.json start in 2024. For a past start, scripts/century/start.py reads death rates off the size of each age group five years later. From 2000 the engine now expects 7.99 billion people in 2023; 8.08 came.
- Births, deaths and people were compared in 2025, which the United Nations has only projected. They are now compared in 2023, the last year it measured. It compared one forecast with another.
- Gaps in income and democracy were filled from later years. Every start now reads a record cut at its own year. Bahrain ran in 2000 with its democracy score of 2002, Kosovo with its income of 2008; in 1980 and 1990 also Germany, Yemen and Vietnam, now read under their older names.
- Countries born later were ranked for conflict, South Sudan among them. They still run, but no longer count. They are listed under each start, and the scores with them are in each table.
- Each country’s temperature was that of 2015 to 2024. It is now that of the ten years before the start. It hardly moves any typical miss.
- Births settled at one level typed by hand. Each start, that of 2025 among them, now reads its level off the twenty to forty years before it. Found by an outside check. The rate at which births fall, lives lengthen and carbon grows was fitted on single years as well. It is now the rate that takes countries from where they stood twenty years before a start to where they stood at it (scripts/century/fit.py).
- A start took the pace of the thirty years before it for the pace of the world to come. From 1980, after the fastest growth on record, world income came out more than twice too high. Half of the weight now goes to the average since 1870. Chosen on the years 1870 to 1979 of 31 countries alone (scripts/century/long_run.py). The rule also let every country speed up as lives grew longer everywhere; it now compares countries with each other.
- How often ended conflicts return was set by hand on the years from 1990. Each start now counts the endings before it. Found by an outside check. The old numbers made the scores worse: from 1990 and 2000 they put more countries in conflict.
- World income and carbon compared 177 simulated countries with the fewer that have a record. Both sides now count the same ones. A mistake of counting, not later knowledge. Fights between two states had no record beside them and now do.

Still there:

- Only the choice among versions is blind. The rules were written, and the engine in use picked, after its scores on these years were seen. Its inputs, the strength of each fitted rate and the size of its shocks were settled on 23 December 2026 with the scores of 1980, 1990 and 2000 in view. With one strength for every rate, the order of countries from 2000 was as good, as measured before the last corrections.
- The level of growth in the futures is set by hand. No past start has this, and it moves the result. The rule fitted on the past gives 1.46% growth a year in the middle of the futures where AI does not explode. Each century takes one of five published sources, from 1.37% to 2.04%. We raised it to 1.74% with them. That adds $15,000 to their middle income in 2100: $80,000 a person, not $65,000. The setting: +0.43 points a year from 2032 to 2040, +0.73 from 2041 to 2050, +0.50 and +0.26 in the next two decades and +0.15 from 2071 on, on average over the sources. Without that the middle income of 2100 where AI does not explode would be $65,000, not $80,000.
- Every start ends in 2025. The starts share most of their years and outcomes, so all of them together count for little more than one test. This holds for the starts of 1985, 1995, 2005 and 2010 as well.
- How incomes, health, births and carbon move was rebuilt on 24 December 2026, with the scores of all seven starts in view. No start has a blind test of these rules. Every version tried is listed with its score in section 13 of the guide. Child deaths follow the pace of the average person’s country; life expectancy keeps its level only. Births and life expectancy take half of each year’s change from the simple forecast that had come closest before the start, “the pace of its peers”. That was added after the scores were seen. A start also learns the width of its ranges from the starts at least ten years before it, stopped in its own first year (scripts/century/tune.ts). Nothing later enters them.
- The spread of democracy around 1990 was not seen. From 1980 and 1985 the engine expected the average country at 0.23 and 0.24 in 2025, on a scale of liberal democracy from 0 to 1, and 0.37 came. From 1985 it expected 5 of the 140 countries under 0.5 to pass that mark, and 54 did. No rule fitted on the years before could know it, and no range held it.
- From 1980 to 1990 births in the world come out too high, and from 1980 and 1985 child deaths fall too fast on the way. The range misses most years on the way from 1980 and 1985, which had no earlier start to learn its width from. In the 1990s births fell fast in large countries at once: from 2.5 to 1.6 for each woman in China, from 4.9 to 2.0 in Iran and from 4.5 to 3.3 in Bangladesh.
- The past is read as it is measured today. Incomes, births, democracy scores and battle deaths have been revised or coded since. World Bank incomes in 2021 prices, the United Nations revision of 2024, V-Dem, UCDP and the Ethnic Power Relations groups. The simple forecasts and the formula read the same figures.
- Some constants rest on events after a start: the richest country with a famine (Nigeria in 2016), when an invader brings down a government (Afghanistan in 2001, Iraq in 2003), and how much a nuclear bomb on each side calms. The line of income only binds above $8,600 a person. An invader brings down a government in about one ended fight in thirteen.
- A few constants come from studies published after 2000: how many flee, what heat costs, how uncertain long-run growth is. And the sizes of wars between states. From 2000, setting every published number at the high end of its range raises the typical miss of income by several per cent and hardly moves the rest. The low end moves none of them.
- How fast the richest fall back, 3.5 points a year for each step of e above the frontier, was judged on all years to 2025. The past starts run with it. From 1980 and 1985 it takes about a quarter off the typical income miss of the countries richer than the United States. From 2010 it adds to it. Over all countries it hardly shows.
- That poor countries close their gap in energy, and rich ones do not, was read on all years to 2024. Only the pace is fitted on the years before each start. The cut lies at $25,000 a person. The fits of the earlier starts show a pull on the rich as well.
- The record of battle deaths begins in 1989. The starts of 1980 and 1990 borrow the years up to 1998. They set how many die and flee once a conflict runs, not whether one begins.
- The map is today’s: 177 countries, with neighbours measured on a present-day map. Natural Earth, 1:50 million. Two states count as near within 240 kilometres. Countries under 300,000 people in 2025 are left out.
- The war with al-Qaeda is left out. The record files it as a conflict inside the United States from 2001. UCDP places it there because one side is the government of the United States. It was removed from the record before any score. Counted, it would be one more conflict that the engine gave less than even odds.
- AI, technologies, hazards, traded goods and the country files are never used here, because they know what came later. This test says nothing about them, nor about years beyond the 45th. Nor are the lists of dates.
