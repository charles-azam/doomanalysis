# The engine started in the past

Written by `scripts/century/replay.ts`. A typical miss is the average distance between the middle of the runs and what happened.
The formula is a logistic regression on income, population, years of conflict in the last 20 and liberal democracy (`scripts/century/rival.py`). The formula is fitted in two ways: one year at a time, with the chance held to the end, and on whole spans as long as the test that end by the start. From 1980 the second has nothing to learn from: the record holds no earlier span of 45 years. On every score the engine meets the better of the two. Six more versions were tried. Against the best of all versions, chosen after the fact, the engine’s chances are closer beyond luck from 1980, no closer from 1990 and 2000. From 2000 the best version scores 0.130 and the engine 0.131, where 0 is perfect.
A new conflict is a year with 25 battle deaths or more after a year without. Income and carbon are compared as logarithms: a miss of 0.4 is a factor of 1.5.
The typical pace: the middle country’s yearly change over the 20 years before the start (10 where the record is shorter). The pace of its peers: a straight line through all countries, from where each stood 20 years before the start to how fast it moved since, stepped forward each year. The range of both: how far each country’s own change lay from the forecast, growing with the square root of time (for the typical pace of democracy, from no change). They read nothing after the start.
Three more simple forecasts are each made for one quantity. For people the ages of the start go on (“its people grow older”). For income every country grows by the average since 1870. For warming the world emits as much carbon every year as at the start, and carbon warms it as the engine has it (IPCC 2021). The last two get what the engine reads from outside the record about where incomes and warming go.
The United Nations worked from the figures of their day. Their projection is moved to today’s figure for the start: people and child deaths by the ratio they expected, births and years of life by the difference (`un-then.json`, `un-2000.json`).
The simple rule for the first three years is made of every stretch of three years within the 25 before the start.
CRPS is the average distance between a range and what happened, less half the average distance inside the range. For a single figure it is the typical miss. Lower is better. Level: less than 3% better.

Not in this test: AI, technologies, hazards, traded goods, the country files. It runs 25 to 45 years, the futures 75.

## Wins and losses

Middles, against the best of the simple forecasts. The engine beats every simple forecast 9 times out of 21 and loses 10. “Nothing changes” beats it on liberal democracy (1990, 2000). “The typical pace” beats it on child deaths (1980, 2000). “The pace of its peers” beats it on life expectancy (1980, 1990), carbon per person (1990, 2000) and liberal democracy (1980). “The average since 1870” beats it on income per person (2000). It is level on income per person (1980) and child deaths (1990). The three starts overlap, and the rules were chosen after these scores were seen.

On income no lead of the engine is beyond luck. At every start it reads one number that the other simple forecasts do not get, the average growth of the world since 1870. Beside a forecast that gives every country that average, the engine is closer from one of three starts, level from one and further off from one. Beside the others alone it is closer from three of three starts. Beside every country at the engine’s own pace of the world it is closer from two of three starts and further off from one: that is what its rules for single countries add.

Whole ranges, against the better of the two simple forecasts with a range. The engine wins 13 times out of 21 and loses 8: life expectancy (1980), child deaths (1980, 1990, 2000), carbon per person (1990, 2000) and liberal democracy (1980, 1990).

On the world’s totals the simple forecasts are added up over countries and set against the engine’s middle, 33 times. Closer than the engine: “the trend goes on” in 8, “the typical pace” in 8 of 21, “the pace of its peers” in 8 of 21, “nothing changes” in 3, “the average since 1870” in 2 of 3, “its people grow older” in 0 of 3 and “as much carbon as at the start” in 0 of 3. The engine is closer than each of them in 15. “The trend goes on” is closer on income from two of three starts. “The pace of its peers” is closer on life expectancy from two of three starts. “The pace of its peers” is closer on births from two of three starts. “The typical pace” is closer on child deaths from all three starts. “Nothing changes” is closer on democracy from two of three starts.

Conflicts and wars are set against a count that goes on as over the 20 years before the start, and countries in conflict against the number at the start. The engine is closer 9 times out of 15, the simple count 5. Coups are left out: the rule that sets their level was kept after seeing these totals.

New conflicts among the first countries named, engine / formula. The page leads with as many as really happened.

| Countries named | From 1980 | From 1990 | From 2000 |
| --- | --- | --- | --- |
| 10 | 8 / 8 | 7 / 5 | 8 / 7 |
| 20 | 16 / 12 | 13 / 12 | 15 / 12 |
| 25 | 21 / 15 | 16 / 17 | 18 / 14 |
| 30 | 23 / 19 | 20 / 21 | 20 / 18 |
| 35 | 27 / 24 | 24 / 23 | 22 / 20 |
| 40 | 32 / 26 | 28 / 27 | 23 / 23 |
| 50 | 38 / 33 | 30 / 32 | 24 / 26 |
| As many as happened | 39 / 35 of 52 | 25 / 24 of 36 | 21 / 19 of 33 |

## What the corrections do

The engine uses the wider ranges and no shift. The wider ranges take the share of countries inside from 72% to 84% and change the typical miss by +1.3%. What each shift adds to the miss of what it shifts, over 5 starts, and without the start it helps most: growth +6.1% and +7.1%, carbon 0.0% and 0.0%, child deaths +3.1% and +4.0%, births +5.5% and +6.3%, life expectancy +1.0% and +1.4%, new conflicts +1.6% and +2.7% and conflicts that become wars +3.5% and +4.1%. A shift would have to take 3% off without that start. None does.

| Started in 1990, 250 runs each | Income per person (log) | Life expectancy (years) | Child deaths (log) | Births per woman (births) | Population (log) | Carbon per person (log) | Liberal democracy (of 1) | New conflicts (Brier) | Wars (Brier) | Violence: totals of the world inside, of 7 | The rest: totals of the world inside, of 11 | People in 2023 (billion) | Income per person in 2025 ($) | Life expectancy in 2023 (years) | Births per woman in 2023 (births) | Child deaths in 2023 (in 1,000 births) | Carbon dioxide in 2025 (billion tonnes) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nothing learned from the past | 0.405 | 2.949 | 0.365 | 0.403 | 0.157 | 0.551 | 0.130 | 0.164 | 0.132 | 4 | 8 | 8.407 | 18380 | 73.13 | 2.369 | 43.07 | 36.41 |
| Wider ranges, as the engine runs | 0.410 | 2.904 | 0.364 | 0.400 | 0.158 | 0.572 | 0.135 | 0.164 | 0.133 | 6 | 10 | 8.368 | 18610 | 72.69 | 2.373 | 45.05 | 36.36 |
| Wider ranges and all seven shifts | 0.456 | 2.942 | 0.365 | 0.401 | 0.158 | 0.575 | 0.135 | 0.164 | 0.143 | 5 | 10 | 8.338 | 15840 | 72.71 | 2.339 | 45.61 | 33.64 |
| Wider ranges and the shift of growth | 0.453 | 2.872 | 0.363 | 0.400 | 0.158 | 0.574 | 0.135 | 0.167 | 0.135 | 5 | 10 | 8.358 | 15810 | 72.54 | 2.372 | 44.94 | 33.71 |
| of carbon | 0.410 | 2.904 | 0.364 | 0.400 | 0.158 | 0.572 | 0.135 | 0.164 | 0.133 | 6 | 10 | 8.368 | 18610 | 72.69 | 2.373 | 45.05 | 36.36 |
| of child deaths | 0.410 | 2.902 | 0.365 | 0.400 | 0.158 | 0.572 | 0.135 | 0.164 | 0.133 | 6 | 9 | 8.369 | 18610 | 72.68 | 2.374 | 45.42 | 36.36 |
| of births | 0.410 | 2.905 | 0.364 | 0.402 | 0.158 | 0.572 | 0.135 | 0.164 | 0.133 | 6 | 10 | 8.333 | 18650 | 72.69 | 2.34 | 45.11 | 36.25 |
| of life expectancy | 0.410 | 2.970 | 0.362 | 0.400 | 0.158 | 0.571 | 0.135 | 0.164 | 0.133 | 6 | 10 | 8.382 | 18610 | 72.9 | 2.372 | 44.82 | 36.4 |
| of new conflicts | 0.410 | 2.908 | 0.364 | 0.400 | 0.158 | 0.572 | 0.135 | 0.162 | 0.131 | 6 | 10 | 8.368 | 18620 | 72.69 | 2.373 | 45.03 | 36.36 |
| of conflicts that become wars | 0.413 | 2.918 | 0.366 | 0.400 | 0.158 | 0.574 | 0.135 | 0.165 | 0.143 | 5 | 10 | 8.364 | 18600 | 72.68 | 2.372 | 45.49 | 36.32 |
| What happened | – | – | – | – | – | – | – | – | – | – | – | 8.084 | 21880 | 73.41 | 2.183 | 36.26 | 37.73 |

| Started in 2000, 250 runs each | Income per person (log) | Life expectancy (years) | Child deaths (log) | Births per woman (births) | Population (log) | Carbon per person (log) | Liberal democracy (of 1) | New conflicts (Brier) | Wars (Brier) | Violence: totals of the world inside, of 7 | The rest: totals of the world inside, of 11 | People in 2023 (billion) | Income per person in 2025 ($) | Life expectancy in 2023 (years) | Births per woman in 2023 (births) | Child deaths in 2023 (in 1,000 births) | Carbon dioxide in 2025 (billion tonnes) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nothing learned from the past | 0.376 | 2.067 | 0.302 | 0.376 | 0.097 | 0.447 | 0.092 | 0.131 | 0.081 | 5 | 10 | 7.999 | 17900 | 72.47 | 2.246 | 42.94 | 33.42 |
| Wider ranges, as the engine runs | 0.383 | 2.055 | 0.304 | 0.382 | 0.100 | 0.468 | 0.097 | 0.131 | 0.081 | 5 | 10 | 7.993 | 18020 | 72.16 | 2.254 | 43.95 | 33.21 |
| Wider ranges and all seven shifts | 0.392 | 2.051 | 0.303 | 0.417 | 0.102 | 0.471 | 0.097 | 0.137 | 0.086 | 3 | 10 | 7.934 | 17800 | 72.2 | 2.163 | 43.7 | 32.67 |
| Wider ranges and the shift of growth | 0.389 | 2.054 | 0.304 | 0.382 | 0.100 | 0.469 | 0.097 | 0.132 | 0.081 | 5 | 10 | 7.993 | 17750 | 72.15 | 2.255 | 43.95 | 32.92 |
| of carbon | 0.383 | 2.055 | 0.304 | 0.382 | 0.100 | 0.468 | 0.097 | 0.131 | 0.081 | 5 | 10 | 7.993 | 18020 | 72.16 | 2.254 | 43.95 | 33.21 |
| of child deaths | 0.383 | 2.055 | 0.303 | 0.382 | 0.100 | 0.468 | 0.097 | 0.131 | 0.081 | 5 | 10 | 7.993 | 18020 | 72.16 | 2.254 | 43.58 | 33.21 |
| of births | 0.382 | 2.054 | 0.304 | 0.417 | 0.102 | 0.468 | 0.097 | 0.131 | 0.081 | 5 | 10 | 7.932 | 18060 | 72.16 | 2.164 | 44.07 | 32.96 |
| of life expectancy | 0.383 | 2.055 | 0.303 | 0.382 | 0.100 | 0.468 | 0.097 | 0.131 | 0.081 | 5 | 10 | 7.994 | 18020 | 72.19 | 2.254 | 43.93 | 33.22 |
| of new conflicts | 0.385 | 2.051 | 0.304 | 0.382 | 0.100 | 0.470 | 0.097 | 0.137 | 0.085 | 4 | 10 | 7.993 | 18030 | 72.16 | 2.254 | 43.92 | 33.18 |
| of conflicts that become wars | 0.384 | 2.054 | 0.304 | 0.382 | 0.100 | 0.468 | 0.097 | 0.131 | 0.082 | 5 | 10 | 7.992 | 18020 | 72.16 | 2.254 | 43.89 | 33.21 |
| What happened | – | – | – | – | – | – | – | – | – | – | – | 8.084 | 21880 | 73.41 | 2.183 | 36.26 | 37.73 |

## Started in 1980, 1000 runs

| Quantity | Year | Countries | Engine, typical miss | Nothing changes | Trend goes on | Typical pace | Pace of its peers | Made for this quantity | Best | Engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 2025 | 177 | 0.529 | 0.775 | 0.917 | 0.707 | 0.735 | 0.543, “the average since 1870” | engine | level |
| Life expectancy (years) | 2023 | 177 | 3.504 | 12.040 | 9.156 | 6.303 | 3.344 | – | “the pace of its peers” | loses |
| Child deaths (log) | 2023 | 177 | 0.449 | 1.502 | 0.721 | 0.427 | 0.651 | – | “the typical pace” | loses |
| Births per woman (births) | 2023 | 177 | 0.498 | 2.152 | 1.744 | 1.158 | 0.997 | – | engine | wins |
| Population (log) | 2023 | 177 | 0.213 | 0.722 | 0.395 | 0.480 | 0.434 | 0.312, “its people grow older” | engine | wins |
| Carbon per person (log) | 2025 | 170 | 0.723 | 0.752 | 2.167 | 1.603 | 1.345 | – | engine | wins |
| Liberal democracy (of 1) | 2025 | 177 | 0.195 | 0.174 | 0.226 | 0.164 | 0.157 | – | “the pace of its peers” | loses |

| Whole range | Miss (CRPS): engine | Typical pace | Pace of its peers | Engine | Truth inside the 80% range: engine | Typical pace | Pace of its peers | Engine with the widths of 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 0.378 | 0.507 | 0.528 | wins | 80% | 72% | 69% | 84% |
| Life expectancy (years) | 2.604 | 4.133 | 2.464 | loses | 49% | 71% | 87% | 55% |
| Child deaths (log) | 0.327 | 0.288 | 0.470 | loses | 65% | 88% | 49% | 71% |
| Births per woman (births) | 0.366 | 0.728 | 0.684 | wins | 59% | 88% | 90% | 67% |
| Population (log) | 0.160 | 0.349 | 0.318 | wins | 56% | 53% | 54% | 72% |
| Carbon per person (log) | 0.525 | 1.250 | 0.870 | wins | 62% | 24% | 54% | 64% |
| Liberal democracy (of 1) | 0.157 | 0.126 | 0.122 | loses | 49% | 71% | 72% | 55% |

| Fighting inside countries | Countries | Happened | Engine expected | Formula expected | AUC engine | AUC formula | AUC record of 20 years | AUC poorest first | As many named as happened: engine | Formula | Record | Poorest | Brier engine | Brier formula | Brier, true rate for all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A new conflict in a state at peace | 122 | 52 | 60.8 | 71.2 | 0.874 | 0.784 | 0.575 | 0.771 | 39 of 52 | 35 | 32 | 32 | 0.150 | 0.208 | 0.245 |
| The same, with countries that were not states yet | 150 | 64 | 68.2 | 88.0 | 0.837 | 0.780 | 0.560 | 0.755 | 45 of 64 | 43 | 39 | 39 | 0.166 | 0.212 | 0.245 |
| Any year of civil war, all states | 149 | 41 | 58.9 | – | 0.870 | – | 0.694 | 0.687 | 27 of 41 | – | 26 | 17 | 0.144 | – | 0.200 |

| The engine’s lead over the better formula, 19 regions drawn again 4000 times | Fitted on | Lead | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- |
| Share of the conflicts among as many countries named | one year at a time | 0.077 | 0.000 to 0.175 | 5.9 in 100 | no |
| AUC | one year at a time | 0.090 | 0.022 to 0.149 | 0.4 in 100 | yes |
| Brier | one year at a time | 0.058 | 0.032 to 0.092 | 0.0 in 100 | yes |

| Every version of the formula | Expected | AUC | As many named as happened | Brier | The engine’s lead in Brier | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| one year at a time | 71.2 | 0.784 | 35 | 0.208 | 0.058 | 0.032 to 0.092 | 0.0 in 100 | yes |
| tried: windows of 5 years | 69.2 | 0.784 | – | 0.206 | 0.056 | 0.031 to 0.084 | 0.0 in 100 | yes |
| tried: windows of 10 years | 69.1 | 0.790 | – | 0.203 | 0.053 | 0.029 to 0.080 | 0.0 in 100 | yes |
| tried: windows of 20 years | 67.4 | 0.799 | – | 0.196 | 0.045 | 0.022 to 0.071 | 0.0 in 100 | yes |

| Chance given | Countries | Average chance | Happened |
| --- | --- | --- | --- |
| 0%–15% | 15 | 7% | 0 (0%) |
| 15%–30% | 23 | 21% | 0 (0%) |
| 30%–50% | 25 | 37% | 10 (40%) |
| 50%–70% | 20 | 61% | 11 (55%) |
| 70%–100% | 39 | 86% | 31 (79%) |
| All | 122 | 60.8 countries expected | 52 countries |

| World total | In 1980 | Happened | Engine, middle | 80% range | Inside | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total | As often as in the 20 years before | United Nations of 1980, moved to today’s figure for that year | As printed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflicts inside countries | – | 191 | 167 | 111–254 | yes | – | – | – | – | – | 162 | – | – |
| Countries where a conflict began or came back | – | 80 | 88 | 66–110 | yes | – | – | – | – | – | – | – | – |
| Countries with a conflict inside in 2025 | 27 | 33 | 36 | 22–54 | yes | – | – | – | – | – | 27 | – | – |
| Years of civil war (all countries added up) | – | 381 | 430 | 224–787 | yes | – | – | – | – | – | 249.8 | – | – |
| Coups tried | – | 174 | 277 | 179–444 | no | – | – | – | – | – | 407.3 | – | – |
| New fights between two states | – | 42 | 55 | 38–76 | yes | – | – | – | – | – | 65.25 | – | – |
| New wars between two states, 1,000 killed in a year | – | 10 | 28 | 19–42 | no | – | – | – | – | – | 31.5 | – | – |
| People in 2023 (billion) | 4.443 | 8.084 | 8.445 | 8.025–8.871 | yes | 4.443 | 11.18 | 12.02 | 7.498 | 8.964, “its people grow older” | – | 8.065 | 8.045 |
| Income per person in 2025 ($) | 10330 | 21880 | 21380 | 12630–35370 | yes | 10330 | 49960 | 30980 | 36050 | 19940, “the average since 1870” | – | – | – |
| Life expectancy in 2023 (years) | 62.19 | 73.41 | 71.2 | 69.95–72.44 | no | 62.19 | 88.59 | 78.34 | 72.37 | – | – | 74.42 | 70.53 |
| Births per woman in 2023 (births) | 3.815 | 2.183 | 2.547 | 2.3–2.839 | no | 3.815 | 2.529 | 2.417 | 2.266 | – | – | – | – |
| Child deaths in 2023 (in 1,000 births) | 120.9 | 36.26 | 45.68 | 34.74–60.08 | yes | 120.9 | 68.94 | 35.21 | 27.14 | – | – | – | – |
| Liberal democracy in 2025, average of all countries (of 1) | 0.2288 | 0.3732 | 0.2261 | 0.2098–0.2419 | no | 0.2288 | 0.2976 | 0.249 | 0.2914 | – | – | – | – |
| Carbon dioxide in 2025 (billion tonnes) | – | 37.73 | 32.11 | 17.9–51.83 | yes | 18.77 | over 100,000 | 309.3 | 100.3 | – | – | – | – |
| World energy in 2024 (exajoules) | 280.8 | 636.3 | 651.9 | 465.9–895 | yes | 280.8 | 1572 | – | – | – | – | – | – |
| World oil in 2024 (exajoules) | 128 | 199.1 | 148.1 | 99.89–221.6 | yes | 128 | 942.8 | – | – | – | – | – | – |
| Clean share of power in 2025 (%) | 30.5 | 42.61 | 50.58 | 25.15–77.25 | yes | 30.5 | 66.5 | – | – | – | – | – | – |
| Warming since 1850 to 1900 in 2025 (°C) | 0.45 | 1.37 | 1.219 | 0.867–1.618 | yes | 0.45 | 1.125 | – | – | 1.025, “as much carbon as at the start” | – | – | – |

| The world year by year | Years | Inside the 80% range | Record below it | Record above it | Average miss: engine | Nothing changes | After 3 years: record; engine | After 5 years: record; engine | After 10 years: record; engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside | 45 | 43 | 2 | 0 | 5.38 | 3.82 | 27; 29 (24–35) | 27; 30 (24–37) | 35; 32 (23–41) |
| The same, among the states of 1980 | 45 | 40 | 5 | 0 | 5.6 | 3.31 | 27; 28 (24–34) | 27; 29 (23–36) | 35; 31 (23–40) |
| Countries with a civil war | 45 | 45 | 0 | 0 | 2.8 | 2.29 | 12; 9 (5–13) | 11; 9 (5–14) | 12; 9 (5–16) |
| People (billion) | 43 | 33 | 0 | 10 | 0.111 | 1.89 | 4.693; 4.686 (4.682–4.69), outside | 4.864; 4.851 (4.842–4.861), outside | 5.323; 5.282 (5.251–5.314), outside |
| Income per person ($) | 45 | 37 | 8 | 0 | 626 | 4230 | 10240; 10800 (10460–11130), outside | 10600; 11130 (10630–11580), outside | 11320; 11970 (11090–12850) |
| Life expectancy (years) | 43 | 22 | 0 | 21 | 0.936 | 6.05 | 63.16; 62.95 (62.72–63.16) | 63.76; 63.47 (63.14–63.8) | 65.15; 64.76 (64.2–65.32) |
| Births per woman (births) | 43 | 11 | 30 | 2 | 0.246 | 0.934 | 3.683; 3.655 (3.584–3.716) | 3.619; 3.568 (3.468–3.666) | 3.384; 3.413 (3.258–3.56) |
| Child deaths (in 1,000 births) | 43 | 43 | 0 | 0 | 5.08 | 47.6 | 114.2; 112.7 (110–115.6) | 109.1; 107.3 (103.4–111.7) | 96.82; 95.09 (88.04–102.3) |
| Carbon dioxide (billion tonnes) | 45 | 39 | 6 | 0 | 2.26 | 9 | 18.42; 19.93 (19.44–20.44), outside | 19.66; 20.68 (19.94–21.47), outside | 22.2; 22.5 (20.89–24.27) |
| World energy (exajoules) | 44 | 39 | 5 | 0 | 14.1 | 160 | 283; 300.8 (293.8–307.7), outside | 303.6; 314.2 (304.3–324.5), outside | 345.1; 348.4 (329.5–371.5) |
| World oil (exajoules) | 44 | 36 | 8 | 0 | 17.2 | 32.8 | 119.2; 133 (129.8–136.3), outside | 121.3; 135.9 (131.2–140.8), outside | 136.5; 142.3 (133.4–152.9) |
| Clean share of power (%) | 45 | 39 | 4 | 2 | 9.01 | 7.16 | 0; 31.23 (29.66–32.98), outside | 35.88; 32.07 (29.44–35.04), outside | 35.79; 34.21 (28.88–40.44) |
| Liberal democracy, average of all countries (of 1) | 45 | 0 | 0 | 45 | 0.136 | 0.132 | 0.2342; 0.2267 (0.223–0.2306), outside | 0.2446; 0.2259 (0.2206–0.2311), outside | 0.3158; 0.2241 (0.2171–0.2309), outside |
| Warming since 1850 to 1900 (°C) | 45 | 40 | 0 | 5 | 0.0738 | 0.439 | 0.51; 0.4901 (0.4718–0.5084), outside | 0.55; 0.5178 (0.4871–0.5491), outside | 0.65; 0.5899 (0.5278–0.6551) |

| The first three years, 1981 to 1983 | Happened | Engine, middle | 80% range | Inside | Miss (CRPS) | Simple rule, middle | 80% range | Inside | Miss (CRPS) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside, 1st year | 28 | 28 | 24 to 31 | yes | 0.629 | 28 | 25 to 32 | yes | 0.510 |
| The same, 2nd year | 31 | 28 | 24 to 33 | yes | 1.64 | 29 | 25 to 33 | yes | 1.25 |
| The same, 3rd year | 27 | 29 | 24 to 35 | yes | 1.30 | 29 | 25 to 34 | yes | 1.52 |
| New conflicts | 11 | 12 | 7 to 18 | yes | 1.08 | 11 | 7 to 15 | yes | 0.516 |
| Coup attempts | 20 | 27 | 19 to 35 | yes | 4.34 | 27 | 23 to 33 | no | 5.25 |
| New famines of 100,000 deaths | 2 | 1 | 0 to 2 | yes | 0.799 | 0 | 0 to 4 | yes | 0.915 |
| New fights between states | 3 | 3 | 1 to 6 | yes | 0.397 | 4 | 2 to 6 | yes | 0.804 |
| New wars between states | 0 | 2 | 0 to 4 | yes | 1.11 | 2 | 1 to 4 | no | 1.40 |
| Growth of the world, % a year | 1.544 | 3.259 | 2.178 to 4.268 | no | 1.26 | 4.888 | 3.123 to 5.56 | no | 2.56 |
| Carbon dioxide, % more than at the start | -1.87 | 6.207 | 3.591 to 8.964 | no | 6.89 | 13.97 | 5.753 to 17.84 | no | 11.9 |

| How long fighting inside countries lasts | Happened | Engine |
| --- | --- | --- |
| Conflicts over within their first year | 38% | 26% |
| Countries at war that still are three years later | 57% | 55% |

Moved to the engine’s own number of conflicts, the formula scores 0.0415 worse than the engine (Brier). The rest of the lead above is the level, not the ranking.

| Two states that came to fight | Year | Chance given | Rank among all pairs |
| --- | --- | --- | --- |
| IND-PAK | 1984 | 86% | 2 |
| CHN-VNM | 1983 | 84% | 3 |
| ISR-SYR | 2025 | 76% | 6 |
| CHN-IND | 2020 | 67% | 7 |
| KHM-THA | 2011 | 62% | 9 |
| AFG-PAK | 2024 | 8% | 26 |
| ERI-ETH | 1998 | 8% | 27 |
| NGA-TCD | 1983 | 6% | 84 |
| LBY-TCD | 1987 | 6% | 91 |
| SDN-SSD | 2012 | 6% | 92 |
| ARG-GBR | 1982 | 5% | 123 |
| IRQ-KWT | 1990 | 5% | 122 |
| BFA-MLI | 1985 | 5% | 137 |
| LAO-THA | 1986 | 5% | 149 |
| GEO-RUS | 2008 | 5% | 187 |
| RUS-UKR | 2014 | 4% | 195 |
| CMR-NGA | 1996 | 4% | 202 |
| DJI-ERI | 2008 | 4% | 213 |
| KGZ-TJK | 2021 | 4% | 208 |
| ARM-AZE | 1991 | 3% | 276 |
| IRQ-USA | 2003 | 3% | 319 |
| AFG-USA | 2001 | 2% | 380 |
| ECU-PER | 1995 | 2% | 383 |
| USA-YEM | 2024 | 1% | 431 |
| PAN-USA | 1989 | 0% | 689 |
| IRN-ISR | 2018 | 0% | never |
| ISR-YEM | 2025 | 0% | never |

Of the 27 likeliest pairs, 7 fought. Of the 27 pairs that had fought most by then, each fight counting less the longer ago it began, 5 did. The squared misses over all pairs add up to 25.7 for the engine, 34.1 for that count taken as a forecast and 27 for “nobody fights”.

Rebels took power in a country 19 times up to 2024, 16.4 times expected (80% range 9 to 24).

Famines of 100,000 deaths or more up to 2023: 17 began, 14.6 expected (80% range 9 to 20). They killed 5.1 million, against 11.5 million expected. Of the 12 likeliest countries, 4 had one. Of the 12 poorest, 4 did.

| A famine began in | Year | Deaths | Chance given | Rank |
| --- | --- | --- | --- | --- |
| MOZ | 1981 | 300000 | 53% | 5 |
| ETH | 1983 | 800000 | 63% | 3 |
| SDN | 1984 | 240000 | 24% | 17 |
| SDN | 1988 | 250000 | 24% | 17 |
| SOM | 1991 | 240000 | 37% | 8 |
| SDN | 1992 | 225000 | 24% | 17 |
| PRK | 1995 | 330000 | 7% | 46 |
| COD | 1998 | 290000 | 19% | 21 |
| SDN | 2003 | 200000 | 24% | 17 |
| UGA | 2003 | 100000 | 44% | 7 |
| SOM | 2011 | 258000 | 37% | 8 |
| SYR | 2012 | 268000 | 3% | 58 |
| SSD | 2014 | 193000 | 16% | 26 |
| NGA | 2016 | 340000 | 10% | 37 |
| YEM | 2016 | 223000 | 12% | 33 |
| CAF | 2020 | 553000 | 8% | 42 |
| ETH | 2021 | 336000 | 63% | 3 |

Given under 50%, and one came: Trinidad and Tobago 1990 (31%); Suriname 1987 (32%); Serbia 1991, war (32%); Lebanon 1982, war (33%); Lesotho 1998 (36%); Comoros 1989 (40%); Panama 1989 (40%); Romania 1989 (43%); Haiti 1989, war (44%); Paraguay 1989 (49%).

Given over 50%, and none came: Brazil (93%); Malawi (93%); Bolivia (86%); Vietnam (86%); Zambia (81%); Saudi Arabia (80%); Madagascar (79%); Zimbabwe (78%); Ecuador (68%); Honduras (67%); Argentina (65%); Taiwan (64%); Bhutan (58%); Chile (53%); Poland (53%); Mongolia (52%); Guyana (52%).

Not scored, because they were not states yet: South Sudan (58%, 2011, war); Uzbekistan (54%, 1999); Kazakhstan (44%, nothing); Tajikistan (44%, 1992, war); Azerbaijan (40%, 1993); Eritrea (37%, 1997); Timor-Leste (35%, nothing); Turkmenistan (35%, nothing); Kyrgyz Republic (33%, nothing); Palestine (33%, 1994, war); Ukraine (30%, 2014); Kosovo (29%, nothing); Namibia (28%, nothing); Armenia (28%, nothing); Georgia (24%, 1991, war); North Macedonia (22%, 2001); Bosnia and Herzegovina (21%, 1992, war); Moldova (20%, 1992); Belarus (19%, nothing); Belize (15%, nothing); Slovakia (15%, nothing); Croatia (13%, 1992, war); Brunei Darussalam (11%, nothing); Lithuania (11%, nothing); Estonia (11%, nothing); Latvia (11%, nothing); Slovenia (9%, nothing); Montenegro (9%, nothing).

| Rank | Country | Chance of a new conflict | What came |
| --- | --- | --- | --- |
| 1 | DR Congo | 100% | 1996, war |
| 2 | Sudan | 99% | 1983, war |
| 3 | Nigeria | 98% | 2004, war |
| 4 | Nepal | 97% | 1996, war |
| 5 | Pakistan | 97% | 1990, war |
| 6 | Niger | 96% | 1991 |
| 7 | Burundi | 95% | 1991, war |
| 8 | Brazil | 93% | nothing |
| 9 | Malawi | 93% | nothing |
| 10 | Kenya | 92% | 1982 |
| 11 | Algeria | 92% | 1991, war |
| 12 | Tanzania | 91% | 2020 |
| 13 | Türkiye | 91% | 1984, war |
| 14 | Egypt | 90% | 1993 |
| 15 | Peru | 89% | 1982, war |
| 16 | Central African Republic | 88% | 2001 |
| 17 | Ghana | 88% | 1981 |
| 18 | Rwanda | 86% | 1990, war |
| 19 | Bolivia | 86% | nothing |
| 20 | Vietnam | 86% | nothing |
| 21 | China | 85% | 2008 |
| 22 | Mali | 85% | 1990, war |
| 23 | Mexico | 84% | 1994 |
| 24 | Guinea-Bissau | 84% | 1998 |
| 25 | Cote d'Ivoire | 82% | 2002 |
| 26 | Sierra Leone | 82% | 1991, war |
| 27 | Zambia | 81% | nothing |
| 28 | Saudi Arabia | 80% | nothing |
| 29 | Togo | 80% | 1986 |
| 30 | Madagascar | 79% | nothing |
| 31 | Zimbabwe | 78% | nothing |
| 32 | Nicaragua | 78% | 1982, war |
| 33 | Cameroon | 77% | 1984 |
| 34 | Senegal | 77% | 1990 |
| 35 | Laos | 77% | 1989 |
| 36 | Benin | 72% | 2022 |
| 37 | Mauritania | 71% | 2010 |
| 38 | Russia | 71% | 1990, war |
| 39 | Guinea | 71% | 2000 |
| 40 | Libya | 68% | 2011, war |

## Started in 1990, 1000 runs

| Quantity | Year | Countries | Engine, typical miss | Nothing changes | Trend goes on | Typical pace | Pace of its peers | Made for this quantity | Best | Engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 2025 | 177 | 0.407 | 0.671 | 0.648 | 0.431 | 0.462 | 0.427, “the average since 1870” | engine | wins |
| Life expectancy (years) | 2023 | 177 | 2.894 | 9.199 | 6.867 | 4.238 | 2.871 | – | “the pace of its peers” | loses |
| Child deaths (log) | 2023 | 177 | 0.360 | 1.144 | 0.608 | 0.362 | 0.530 | – | engine | level |
| Births per woman (births) | 2023 | 177 | 0.404 | 1.585 | 1.098 | 0.726 | 0.623 | – | engine | wins |
| Population (log) | 2023 | 177 | 0.157 | 0.534 | 0.290 | 0.389 | 0.352 | 0.215, “its people grow older” | engine | wins |
| Carbon per person (log) | 2025 | 172 | 0.563 | 0.663 | 1.060 | 0.669 | 0.542 | – | “the pace of its peers” | loses |
| Liberal democracy (of 1) | 2025 | 177 | 0.133 | 0.116 | 0.189 | 0.123 | 0.145 | – | “nothing changes” | loses |

| Whole range | Miss (CRPS): engine | Typical pace | Pace of its peers | Engine | Truth inside the 80% range: engine | Typical pace | Pace of its peers | Engine with the widths of 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 0.297 | 0.324 | 0.330 | wins | 88% | 76% | 76% | 89% |
| Life expectancy (years) | 2.023 | 3.011 | 2.131 | wins | 86% | 84% | 90% | 80% |
| Child deaths (log) | 0.255 | 0.249 | 0.381 | loses | 91% | 84% | 56% | 88% |
| Births per woman (births) | 0.294 | 0.481 | 0.429 | wins | 76% | 83% | 93% | 72% |
| Population (log) | 0.116 | 0.268 | 0.253 | wins | 71% | 62% | 64% | 73% |
| Carbon per person (log) | 0.398 | 0.481 | 0.388 | loses | 79% | 74% | 83% | 69% |
| Liberal democracy (of 1) | 0.092 | 0.090 | 0.089 | loses | 88% | 78% | 73% | 79% |

| Fighting inside countries | Countries | Happened | Engine expected | Formula expected | AUC engine | AUC formula | AUC record of 20 years | AUC poorest first | As many named as happened: engine | Formula | Record | Poorest | Brier engine | Brier formula | Brier, true rate for all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A new conflict in a state at peace | 117 | 36 | 55.3 | 48.7 | 0.864 | 0.870 | 0.616 | 0.793 | 25 of 36 | 24 | 19 | 21 | 0.165 | 0.168 | 0.213 |
| The same, with countries that were not states yet | 142 | 48 | 63.7 | 59.7 | 0.813 | 0.857 | 0.577 | 0.771 | 31 of 48 | 35 | 26 | 30 | 0.177 | 0.173 | 0.224 |
| Any year of civil war, all states | 152 | 35 | 56.6 | – | 0.889 | – | 0.731 | 0.756 | 22 of 35 | – | 21 | 15 | 0.135 | – | 0.177 |

| The engine’s lead over the better formula, 19 regions drawn again 4000 times | Fitted on | Lead | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- |
| Share of the conflicts among as many countries named | one year at a time | 0.028 | -0.132 to 0.118 | 56.5 in 100 | no |
| AUC | one year at a time | -0.006 | -0.081 to 0.044 | 53.9 in 100 | no |
| Brier | the whole span at once | 0.003 | -0.040 to 0.042 | 43.9 in 100 | no |

| Every version of the formula | Expected | AUC | As many named as happened | Brier | The engine’s lead in Brier | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| one year at a time | 58.3 | 0.870 | 24 | 0.181 | 0.015 | -0.013 to 0.040 | 13.0 in 100 | no |
| the whole span at once | 48.7 | 0.855 | 22 | 0.168 | 0.003 | -0.040 to 0.042 | 43.9 in 100 | no |
| tried: windows of 5 years | 54.2 | 0.870 | – | 0.171 | 0.005 | -0.027 to 0.032 | 35.6 in 100 | no |
| tried: windows of 10 years | 54.9 | 0.868 | – | 0.175 | 0.010 | -0.023 to 0.037 | 25.3 in 100 | no |
| tried: windows of 20 years | 53.9 | 0.865 | – | 0.174 | 0.009 | -0.025 to 0.038 | 26.7 in 100 | no |
| tried: the whole span, with places not yet states | 39.6 | 0.849 | – | 0.159 | -0.007 | -0.054 to 0.035 | 62.4 in 100 | no |
| tried: the whole span, with countries already fighting | 45.6 | 0.859 | – | 0.155 | -0.010 | -0.056 to 0.031 | 67.0 in 100 | no |

| Chance given | Countries | Average chance | Happened |
| --- | --- | --- | --- |
| 0%–15% | 18 | 9% | 0 (0%) |
| 15%–30% | 22 | 22% | 0 (0%) |
| 30%–50% | 22 | 38% | 4 (18%) |
| 50%–70% | 23 | 59% | 10 (43%) |
| 70%–100% | 32 | 84% | 22 (69%) |
| All | 117 | 55.3 countries expected | 36 countries |

| World total | In 1990 | Happened | Engine, middle | 80% range | Inside | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total | As often as in the 20 years before | United Nations of 1990, moved to today’s figure for that year | As printed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflicts inside countries | – | 153 | 140 | 101–195 | yes | – | – | – | – | – | 134.8 | – | – |
| Countries where a conflict began or came back | – | 71 | 83 | 66–103 | yes | – | – | – | – | – | – | – | – |
| Countries with a conflict inside in 2025 | 35 | 33 | 45 | 32–61 | yes | – | – | – | – | – | 35 | – | – |
| Years of civil war (all countries added up) | – | 267 | 501 | 329–755 | no | – | – | – | – | – | 308 | – | – |
| Coups tried | – | 111 | 158 | 105–235 | yes | – | – | – | – | – | 264.3 | – | – |
| New fights between two states | – | 30 | 43 | 21–89 | yes | – | – | – | – | – | 45.5 | – | – |
| New wars between two states, 1,000 killed in a year | – | 8 | 16 | 7–36 | yes | – | – | – | – | – | 15.75 | – | – |
| People in 2023 (billion) | 5.323 | 8.084 | 8.358 | 8.068–8.681 | yes | 5.323 | 10.39 | 11.03 | 8.169 | 8.487, “its people grow older” | – | 8.379 | 8.339 |
| Income per person in 2025 ($) | 11320 | 21880 | 18560 | 12060–27580 | yes | 11320 | 23170 | 17770 | 15920 | 18740, “the average since 1870” | – | – | – |
| Life expectancy in 2023 (years) | 65.15 | 73.41 | 72.72 | 71.15–74.22 | yes | 65.15 | 78.2 | 75.34 | 72.86 | – | – | – | – |
| Births per woman in 2023 (births) | 3.384 | 2.183 | 2.371 | 2.151–2.614 | yes | 3.384 | 1.927 | 1.931 | 2.124 | – | – | – | – |
| Child deaths in 2023 (in 1,000 births) | 96.82 | 36.26 | 44.68 | 34.82–58.11 | yes | 96.82 | 70.02 | 34.87 | 30.12 | – | – | – | – |
| Liberal democracy in 2025, average of all countries (of 1) | 0.3158 | 0.3732 | 0.3335 | 0.2872–0.3843 | yes | 0.3158 | 0.4479 | 0.3998 | 0.466 | – | – | – | – |
| Carbon dioxide in 2025 (billion tonnes) | – | 37.73 | 35.89 | 28.21–45.46 | yes | 22.2 | 90.4 | 75.28 | 42.2 | – | – | – | – |
| World energy in 2024 (exajoules) | 345.1 | 636.3 | 605 | 497.1–726 | yes | 345.1 | 831 | – | – | – | – | – | – |
| World oil in 2024 (exajoules) | 136.5 | 199.1 | 176.7 | 143.6–219.4 | yes | 136.5 | 247.9 | – | – | – | – | – | – |
| Clean share of power in 2025 (%) | 35.79 | 42.61 | 41.9 | 32.89–52.9 | yes | 35.79 | 58.21 | – | – | – | – | – | – |
| Warming since 1850 to 1900 in 2025 (°C) | 0.65 | 1.37 | 1.301 | 1.017–1.612 | yes | 0.65 | 1.263 | – | – | 1.166, “as much carbon as at the start” | – | – | – |

| The world year by year | Years | Inside the 80% range | Record below it | Record above it | Average miss: engine | Nothing changes | After 3 years: record; engine | After 5 years: record; engine | After 10 years: record; engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside | 35 | 12 | 23 | 0 | 12.2 | 5.83 | 33; 36 (31–42) | 31; 37 (31–44) | 28; 39 (32–48), outside |
| The same, among the states of 1990 | 35 | 10 | 25 | 0 | 12.5 | 7.74 | 28; 35 (30–41), outside | 26; 36 (30–42), outside | 25; 38 (31–46), outside |
| Countries with a civil war | 35 | 17 | 18 | 0 | 6.69 | 4.43 | 7; 12 (8–17), outside | 9; 13 (9–18) | 11; 14 (8–20) |
| People (billion) | 33 | 9 | 24 | 0 | 0.139 | 1.44 | 5.586; 5.605 (5.6–5.61), outside | 5.753; 5.795 (5.783–5.807), outside | 6.166; 6.262 (6.222–6.302), outside |
| Income per person ($) | 35 | 32 | 3 | 0 | 1310 | 4350 | 11160; 11680 (11230–12190), outside | 11460; 11990 (11290–12710) | 12780; 12750 (11480–14120) |
| Life expectancy (years) | 33 | 33 | 0 | 0 | 0.422 | 4.39 | 65.77; 65.95 (65.68–66.2) | 66.21; 66.49 (66.1–66.86) | 67.66; 67.77 (67–68.5) |
| Births per woman (births) | 33 | 20 | 13 | 0 | 0.145 | 0.721 | 3.056; 3.261 (3.194–3.327), outside | 2.951; 3.18 (3.077–3.278), outside | 2.807; 2.994 (2.838–3.153), outside |
| Child deaths (in 1,000 births) | 33 | 26 | 0 | 7 | 5.78 | 33.9 | 93.72; 89.41 (87–92.04), outside | 90.19; 84.69 (81.23–88.78), outside | 78.16; 74.92 (68.49–81.54) |
| Carbon dioxide (billion tonnes) | 35 | 26 | 9 | 0 | 1.56 | 7.75 | 22.19; 23.38 (22.92–23.96), outside | 22.91; 24.18 (23.46–25.03), outside | 24.69; 26.12 (24.67–27.73) |
| World energy (exajoules) | 34 | 27 | 7 | 0 | 17.4 | 134 | 352.4; 365.3 (358.4–373.4), outside | 364.7; 379.2 (368.1–391.6), outside | 397.5; 414.2 (392.9–436.7) |
| World oil (exajoules) | 34 | 32 | 2 | 0 | 9.15 | 32.2 | 137.7; 141.4 (138.6–144.8), outside | 142.8; 144.6 (140.5–149.6) | 154.9; 151.8 (143.6–160.9) |
| Clean share of power (%) | 35 | 19 | 14 | 2 | 3.77 | 2.17 | 37.05; 36.08 (35.3–36.97), outside | 37.08; 36.46 (35.15–37.9) | 35.34; 37.39 (34.76–40.34) |
| Liberal democracy, average of all countries (of 1) | 35 | 2 | 0 | 33 | 0.0695 | 0.0756 | 0.359; 0.3158 (0.3057–0.3268), outside | 0.368; 0.3162 (0.3016–0.3323), outside | 0.3847; 0.3167 (0.2943–0.3443), outside |
| Warming since 1850 to 1900 (°C) | 35 | 35 | 0 | 0 | 0.0214 | 0.332 | 0.695; 0.6958 (0.6752–0.7165) | 0.725; 0.7274 (0.6927–0.7624) | 0.8; 0.8104 (0.739–0.8822) |

| The first three years, 1991 to 1993 | Happened | Engine, middle | 80% range | Inside | Miss (CRPS) | Simple rule, middle | 80% range | Inside | Miss (CRPS) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside, 1st year | 37 | 35 | 31 to 38 | yes | 1.47 | 36 | 32 to 40 | yes | 0.807 |
| The same, 2nd year | 36 | 35 | 31 to 40 | yes | 0.933 | 36 | 33 to 41 | yes | 0.696 |
| The same, 3rd year | 33 | 36 | 31 to 42 | yes | 1.65 | 36 | 33 to 41 | yes | 2.21 |
| New conflicts | 21 | 13 | 8 to 19 | no | 5.23 | 11 | 6 to 13 | no | 9.24 |
| Coup attempts | 21 | 18 | 12 to 25 | yes | 1.67 | 23 | 18 to 29 | yes | 1.46 |
| New famines of 100,000 deaths | 2 | 1 | 0 to 3 | yes | 0.468 | 1 | 0 to 3 | yes | 0.549 |
| New fights between states | 1 | 4 | 1 to 7 | yes | 1.74 | 4 | 3 to 5 | no | 2.39 |
| New wars between states | 1 | 1 | 0 to 3 | yes | 0.294 | 1 | 0 to 3 | yes | 0.205 |
| Growth of the world, % a year | 1.126 | 2.785 | 1.454 to 4.179 | no | 1.15 | 3.481 | 2.286 to 5.093 | no | 1.86 |
| Carbon dioxide, % more than at the start | -0.05586 | 5.276 | 3.191 to 7.931 | no | 4.45 | 8.586 | -0.5724 to 16.08 | yes | 6.00 |

| How long fighting inside countries lasts | Happened | Engine |
| --- | --- | --- |
| Conflicts over within their first year | 34% | 33% |
| Countries at war that still are three years later | 53% | 58% |

Moved to the engine’s own number of conflicts, the formula scores 0.0162 worse than the engine (Brier). The rest of the lead above is the level, not the ranking.

| Two states that came to fight | Year | Chance given | Rank among all pairs |
| --- | --- | --- | --- |
| IND-PAK | 1994 | 75% | 1 |
| ISR-SYR | 2025 | 17% | 11 |
| KHM-THA | 2011 | 16% | 12 |
| CHN-IND | 2020 | 14% | 18 |
| ERI-ETH | 1998 | 13% | 24 |
| SDN-SSD | 2012 | 13% | 26 |
| AFG-PAK | 2024 | 12% | 42 |
| CMR-NGA | 1996 | 10% | 96 |
| DJI-ERI | 2008 | 9% | 123 |
| GEO-RUS | 2008 | 8% | 160 |
| KGZ-TJK | 2021 | 8% | 178 |
| RUS-UKR | 2014 | 7% | 197 |
| ARM-AZE | 1991 | 5% | 257 |
| ECU-PER | 1995 | 3% | 299 |
| IRQ-USA | 2003 | 2% | 344 |
| AFG-USA | 2001 | 1% | 364 |
| USA-YEM | 2024 | 1% | 473 |
| IRN-ISR | 2018 | 0% | never |
| ISR-YEM | 2025 | 0% | never |

Of the 19 likeliest pairs, 4 fought. Of the 19 pairs that had fought most by then, each fight counting less the longer ago it began, 4 did. The squared misses over all pairs add up to 18.6 for the engine, 26.6 for that count taken as a forecast and 19 for “nobody fights”.

Rebels took power in a country 16 times up to 2024, 11.7 times expected (80% range 7 to 17).

Famines of 100,000 deaths or more up to 2023: 13 began, 15.1 expected (80% range 9 to 21). They killed 3.6 million, against 9.0 million expected. Of the 11 likeliest countries, 3 had one. Of the 11 poorest, 3 did.

| A famine began in | Year | Deaths | Chance given | Rank |
| --- | --- | --- | --- | --- |
| SOM | 1991 | 240000 | 48% | 6 |
| SDN | 1992 | 225000 | 28% | 13 |
| PRK | 1995 | 330000 | 7% | 45 |
| COD | 1998 | 290000 | 23% | 18 |
| SDN | 2003 | 200000 | 28% | 13 |
| UGA | 2003 | 100000 | 52% | 5 |
| SOM | 2011 | 258000 | 48% | 6 |
| SYR | 2012 | 268000 | 4% | 58 |
| SSD | 2014 | 193000 | 15% | 28 |
| NGA | 2016 | 340000 | 15% | 27 |
| YEM | 2016 | 223000 | 12% | 32 |
| CAF | 2020 | 553000 | 8% | 41 |
| ETH | 2021 | 336000 | 76% | 1 |

Given under 50%, and one came: Serbia 1991, war (30%); Spain 1991 (30%); Tunisia 2013 (48%); Lesotho 1998 (49%).

Given over 50%, and none came: Morocco (94%); South Africa (93%); Malawi (91%); Zambia (88%); Ghana (87%); Madagascar (84%); Bolivia (81%); Vietnam (80%); Brazil (78%); Zimbabwe (76%); Gambia (69%); Honduras (65%); Bhutan (61%); Ecuador (61%); Paraguay (60%); Argentina (58%); Namibia (57%); Mongolia (57%); Equatorial Guinea (56%); Romania (53%); Panama (52%); Dominican Republic (52%); Saudi Arabia (50%).

Not scored, because they were not states yet: South Sudan (67%, 2011, war); Uzbekistan (59%, 1999); Tajikistan (56%, 1992, war); Eritrea (50%, 1997); Timor-Leste (48%, nothing); Palestine (45%, 1994, war); Azerbaijan (45%, 1993); Turkmenistan (43%, nothing); Kazakhstan (43%, nothing); Kyrgyz Republic (41%, nothing); Kosovo (38%, nothing); Armenia (35%, nothing); Georgia (31%, 1991, war); Bosnia and Herzegovina (29%, 1992, war); Ukraine (28%, 2014); North Macedonia (27%, 2001); Moldova (26%, 1992); Belarus (25%, nothing); Croatia (18%, 1992, war); Latvia (16%, nothing); Slovakia (16%, nothing); Montenegro (16%, nothing); Lithuania (14%, nothing); Slovenia (14%, nothing); Estonia (13%, nothing).

| Rank | Country | Chance of a new conflict | What came |
| --- | --- | --- | --- |
| 1 | Nigeria | 97% | 2004, war |
| 2 | DR Congo | 96% | 1996, war |
| 3 | Morocco | 94% | nothing |
| 4 | Niger | 93% | 1991 |
| 5 | South Africa | 93% | nothing |
| 6 | Nepal | 92% | 1996, war |
| 7 | Malawi | 91% | nothing |
| 8 | Tanzania | 91% | 2020 |
| 9 | Kenya | 91% | 2015 |
| 10 | Yemen | 90% | 1994, war |
| 11 | Zambia | 88% | nothing |
| 12 | Ghana | 87% | nothing |
| 13 | Guinea | 86% | 2000 |
| 14 | Cameroon | 85% | 2015 |
| 15 | Sierra Leone | 84% | 1991, war |
| 16 | Cote d'Ivoire | 84% | 2002 |
| 17 | Central African Republic | 84% | 2001 |
| 18 | Madagascar | 84% | nothing |
| 19 | Burundi | 82% | 1991, war |
| 20 | Bolivia | 81% | nothing |
| 21 | Vietnam | 80% | nothing |
| 22 | Egypt | 79% | 1993 |
| 23 | Burkina Faso | 79% | 2018, war |
| 24 | Syria | 79% | 2011, war |
| 25 | Brazil | 78% | nothing |
| 26 | Togo | 78% | 2022 |
| 27 | China | 78% | 2008 |
| 28 | Benin | 77% | 2022 |
| 29 | Zimbabwe | 76% | nothing |
| 30 | Mexico | 73% | 1994 |
| 31 | Algeria | 73% | 1991, war |
| 32 | Mauritania | 71% | 2010 |
| 33 | Haiti | 70% | 1991, war |
| 34 | Thailand | 69% | 2003 |
| 35 | Gambia | 69% | nothing |
| 36 | Congo Republic | 68% | 1993, war |
| 37 | Honduras | 65% | nothing |
| 38 | Jordan | 63% | 2016 |
| 39 | Comoros | 62% | 1997 |
| 40 | Guinea-Bissau | 62% | 1998 |

## Started in 2000, 1000 runs

| Quantity | Year | Countries | Engine, typical miss | Nothing changes | Trend goes on | Typical pace | Pace of its peers | Made for this quantity | Best | Engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 2025 | 177 | 0.382 | 0.557 | 0.633 | 0.440 | 0.456 | 0.380, “the average since 1870” | “the average since 1870” | loses |
| Life expectancy (years) | 2023 | 177 | 2.058 | 6.918 | 5.088 | 3.016 | 2.785 | – | engine | wins |
| Child deaths (log) | 2023 | 177 | 0.300 | 0.805 | 0.477 | 0.298 | 0.373 | – | “the typical pace” | loses |
| Births per woman (births) | 2023 | 177 | 0.387 | 0.922 | 0.812 | 0.594 | 0.434 | – | engine | wins |
| Population (log) | 2023 | 177 | 0.100 | 0.361 | 0.155 | 0.263 | 0.245 | 0.129, “its people grow older” | engine | wins |
| Carbon per person (log) | 2025 | 176 | 0.457 | 0.525 | 0.784 | 0.511 | 0.412 | – | “the pace of its peers” | loses |
| Liberal democracy (of 1) | 2025 | 177 | 0.095 | 0.093 | 0.208 | 0.144 | 0.153 | – | “nothing changes” | loses |

| Whole range | Miss (CRPS): engine | Typical pace | Pace of its peers | Engine | Truth inside the 80% range: engine | Typical pace | Pace of its peers | Engine with the widths of 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 0.272 | 0.323 | 0.326 | wins | 85% | 79% | 77% | 89% |
| Life expectancy (years) | 1.626 | 2.224 | 1.912 | wins | 93% | 86% | 86% | 85% |
| Child deaths (log) | 0.219 | 0.214 | 0.273 | loses | 84% | 80% | 63% | 76% |
| Births per woman (births) | 0.287 | 0.419 | 0.300 | wins | 77% | 75% | 97% | 72% |
| Population (log) | 0.073 | 0.175 | 0.172 | wins | 84% | 71% | 71% | 75% |
| Carbon per person (log) | 0.329 | 0.361 | 0.293 | loses | 82% | 84% | 89% | 74% |
| Liberal democracy (of 1) | 0.075 | 0.112 | 0.096 | wins | 95% | 45% | 75% | 90% |

| Against the United Nations of 2000, by country | Countries | Engine, typical miss | United Nations |
| --- | --- | --- | --- |
| Life expectancy (years) | 171 | 2.094 | 2.474 |
| Births per woman (births) | 171 | 0.385 | 0.456 |
| Child deaths (log) | 171 | 0.301 | 0.371 |
| Population (log) | 171 | 0.102 | 0.124 |

| Fighting inside countries | Countries | Happened | Engine expected | Formula expected | AUC engine | AUC formula | AUC record of 20 years | AUC poorest first | As many named as happened: engine | Formula | Record | Poorest | Brier engine | Brier formula | Brier, true rate for all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A new conflict in a state at peace | 145 | 33 | 50.9 | 52.5 | 0.880 | 0.869 | 0.692 | 0.802 | 21 of 33 | 19 | 14 | 17 | 0.131 | 0.144 | 0.176 |
| The same, with countries that were not states yet | 149 | 34 | 51.9 | 54.0 | 0.881 | 0.873 | 0.686 | 0.801 | 22 of 34 | 20 | 15 | 17 | 0.130 | 0.143 | 0.176 |
| Any year of civil war, all states | 172 | 29 | 40.5 | – | 0.923 | – | 0.818 | 0.783 | 20 of 29 | – | 18 | 13 | 0.080 | – | 0.140 |

| The engine’s lead over the better formula, 20 regions drawn again 4000 times | Fitted on | Lead | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- |
| Share of the conflicts among as many countries named | one year at a time | 0.061 | -0.094 to 0.269 | 37.6 in 100 | no |
| AUC | one year at a time | 0.011 | -0.044 to 0.062 | 39.0 in 100 | no |
| Brier | the whole span at once | 0.013 | -0.018 to 0.039 | 19.7 in 100 | no |

| Every version of the formula | Expected | AUC | As many named as happened | Brier | The engine’s lead in Brier | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| one year at a time | 62.3 | 0.869 | 19 | 0.163 | 0.032 | 0.006 to 0.060 | 1.2 in 100 | yes |
| the whole span at once | 52.5 | 0.861 | 17 | 0.144 | 0.013 | -0.018 to 0.039 | 19.7 in 100 | no |
| tried: windows of 5 years | 57.0 | 0.871 | – | 0.150 | 0.019 | -0.010 to 0.045 | 10.0 in 100 | no |
| tried: windows of 10 years | 57.3 | 0.862 | – | 0.155 | 0.024 | -0.007 to 0.053 | 5.8 in 100 | no |
| tried: windows of 20 years | 56.1 | 0.849 | – | 0.158 | 0.026 | -0.006 to 0.056 | 5.1 in 100 | no |
| tried: the whole span, from 1950 | 54.1 | 0.850 | – | 0.153 | 0.022 | -0.011 to 0.050 | 9.0 in 100 | no |
| tried: the whole span, with places not yet states | 50.4 | 0.862 | – | 0.142 | 0.011 | -0.023 to 0.040 | 25.2 in 100 | no |
| tried: the whole span, with countries already fighting | 46.6 | 0.905 | – | 0.130 | -0.002 | -0.030 to 0.025 | 55.2 in 100 | no |

| Chance given | Countries | Average chance | Happened |
| --- | --- | --- | --- |
| 0%–15% | 52 | 8% | 0 (0%) |
| 15%–30% | 22 | 22% | 2 (9%) |
| 30%–50% | 28 | 39% | 7 (25%) |
| 50%–70% | 19 | 61% | 7 (37%) |
| 70%–100% | 24 | 81% | 17 (71%) |
| All | 145 | 50.9 countries expected | 33 countries |

| World total | In 2000 | Happened | Engine, middle | 80% range | Inside | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total | As often as in the 20 years before | United Nations of 2000, moved to today’s figure for that year | As printed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflicts inside countries | – | 95 | 125 | 87–173 | yes | – | – | – | – | – | 120 | – | – |
| Countries where a conflict began or came back | – | 53 | 68 | 53–84 | yes | – | – | – | – | – | – | – | – |
| Countries with a conflict inside in 2025 | 28 | 33 | 30 | 21–42 | yes | – | – | – | – | – | 28 | – | – |
| Years of civil war (all countries added up) | – | 167 | 225 | 147–321 | yes | – | – | – | – | – | 267.5 | – | – |
| Coups tried | – | 57 | 98 | 67–140 | no | – | – | – | – | – | 146.3 | – | – |
| New fights between two states | – | 23 | 25 | 12–46 | yes | – | – | – | – | – | 23.75 | – | – |
| New wars between two states, 1,000 killed in a year | – | 6 | 7 | 3–14 | yes | – | – | – | – | – | 5 | – | – |
| People in 2023 (billion) | 6.166 | 8.084 | 7.987 | 7.704–8.239 | yes | 6.166 | 9.336 | 9.647 | 8.433 | 7.961, “its people grow older” | – | 7.936 | 7.796 |
| Income per person in 2025 ($) | 12780 | 21880 | 17690 | 12970–23890 | yes | 12780 | 22730 | 15200 | 14080 | 18420, “the average since 1870” | – | – | – |
| Life expectancy in 2023 (years) | 67.66 | 73.41 | 72.13 | 70.3–73.53 | yes | 67.66 | 74.35 | 73.12 | 71.99 | – | – | 73.54 | 71.37 |
| Births per woman in 2023 (births) | 2.807 | 2.183 | 2.235 | 1.939–2.639 | yes | 2.807 | 1.834 | 1.717 | 1.974 | – | – | 2.447 | 2.389 |
| Child deaths in 2023 (in 1,000 births) | 78.16 | 36.26 | 43.95 | 35.56–54.68 | yes | 78.16 | 59.33 | 39.14 | 36.11 | – | – | 45.59 | 48.22 |
| Liberal democracy in 2025, average of all countries (of 1) | 0.3847 | 0.3732 | 0.3923 | 0.27–0.5171 | yes | 0.3847 | 0.5219 | 0.481 | 0.5054 | – | – | – | – |
| Carbon dioxide in 2025 (billion tonnes) | – | 37.73 | 33.11 | 26.5–40.74 | yes | 24.69 | 50.09 | 42.94 | 30.35 | – | – | – | – |
| World energy in 2024 (exajoules) | 397.5 | 636.3 | 530.5 | 437.9–632.8 | no | 397.5 | 603.2 | – | – | – | – | – | – |
| World oil in 2024 (exajoules) | 154.9 | 199.1 | 174.6 | 141.1–212.8 | yes | 154.9 | 194.7 | – | – | – | – | – | – |
| Clean share of power in 2025 (%) | 35.34 | 42.61 | 33.88 | 26.41–43.66 | yes | 35.34 | 41.39 | – | – | – | – | – | – |
| Warming since 1850 to 1900 in 2025 (°C) | 0.8 | 1.37 | 1.265 | 1.058–1.493 | yes | 0.8 | 1.238 | – | – | 1.206, “as much carbon as at the start” | – | – | – |

| The world year by year | Years | Inside the 80% range | Record below it | Record above it | Average miss: engine | Nothing changes | After 3 years: record; engine | After 5 years: record; engine | After 10 years: record; engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside | 25 | 22 | 3 | 0 | 3.56 | 3.8 | 23; 29 (24–34), outside | 22; 29 (24–35), outside | 24; 30 (24–38) |
| The same, among the states of 2000 | 25 | 20 | 5 | 0 | 3.84 | 3.68 | 22; 28 (24–33), outside | 21; 29 (23–34), outside | 23; 30 (23–37) |
| Countries with a civil war | 25 | 22 | 3 | 0 | 2.56 | 4.32 | 5; 8 (5–12) | 5; 9 (5–12) | 4; 9 (5–14), outside |
| People (billion) | 23 | 23 | 0 | 0 | 0.0451 | 1.02 | 6.414; 6.415 (6.406–6.422) | 6.58; 6.581 (6.558–6.599) | 7.015; 6.993 (6.919–7.056) |
| Income per person ($) | 25 | 22 | 0 | 3 | 2030 | 4430 | 13400; 13270 (12730–13830) | 14380; 13610 (12790–14560) | 16060; 14530 (12940–16280) |
| Life expectancy (years) | 23 | 12 | 0 | 11 | 0.828 | 3.23 | 68.52; 68.34 (68.02–68.65) | 69.12; 68.77 (68.27–69.28) | 70.69; 69.8 (68.87–70.63), outside |
| Births per woman (births) | 23 | 23 | 0 | 0 | 0.0631 | 0.271 | 2.712; 2.716 (2.599–2.806) | 2.68; 2.659 (2.488–2.793) | 2.621; 2.535 (2.262–2.754) |
| Child deaths (in 1,000 births) | 23 | 5 | 18 | 0 | 6.69 | 26.4 | 70.13; 72.41 (70.17–74.89), outside | 64.84; 68.75 (65.45–72.4), outside | 52.99; 60.38 (54.96–66.78), outside |
| Carbon dioxide (billion tonnes) | 25 | 12 | 0 | 13 | 3.33 | 7.97 | 26.79; 25.84 (25.13–26.63), outside | 28.67; 26.57 (25.46–27.89), outside | 32.22; 28.47 (26.05–30.96), outside |
| World energy (exajoules) | 24 | 7 | 0 | 17 | 55.7 | 128 | 424.3; 415.7 (404.3–427.2) | 460.6; 427.7 (410.6–446.2), outside | 509.8; 457.3 (422.7–493.9), outside |
| World oil (exajoules) | 24 | 22 | 0 | 2 | 11.2 | 23.7 | 160.6; 158.7 (154.4–163.8) | 169.3; 161 (154.3–169.2), outside | 173.5; 166.7 (152.6–181.4) |
| Clean share of power (%) | 25 | 20 | 5 | 0 | 2.58 | 2.59 | 33.09; 35.1 (34.02–36.25), outside | 33.13; 34.93 (33.2–36.82), outside | 32.54; 34.64 (31.3–38.36) |
| Liberal democracy, average of all countries (of 1) | 25 | 25 | 0 | 0 | 0.018 | 0.0188 | 0.3999; 0.3859 (0.3563–0.4139) | 0.4041; 0.3856 (0.3409–0.4279) | 0.4124; 0.3851 (0.3146–0.457) |
| Warming since 1850 to 1900 (°C) | 25 | 25 | 0 | 0 | 0.0478 | 0.282 | 0.86; 0.8503 (0.8276–0.8731) | 0.9; 0.8846 (0.8465–0.923) | 1; 0.9739 (0.8961–1.054) |

| The first three years, 2001 to 2003 | Happened | Engine, middle | 80% range | Inside | Miss (CRPS) | Simple rule, middle | 80% range | Inside | Miss (CRPS) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside, 1st year | 27 | 28 | 25 to 32 | yes | 0.949 | 28 | 24 to 31 | yes | 0.663 |
| The same, 2nd year | 23 | 29 | 24 to 33 | no | 3.92 | 28 | 24 to 32 | no | 3.70 |
| The same, 3rd year | 23 | 29 | 24 to 34 | no | 3.91 | 29 | 24 to 33 | no | 3.73 |
| New conflicts | 9 | 16 | 11 to 22 | no | 4.69 | 13 | 6 to 21 | yes | 2.58 |
| Coup attempts | 8 | 14 | 9 to 20 | no | 4.02 | 19 | 13 to 23 | no | 7.87 |
| New famines of 100,000 deaths | 2 | 1 | 0 to 2 | yes | 0.729 | 1 | 0 to 2 | yes | 0.628 |
| New fights between states | 2 | 3 | 1 to 5 | yes | 0.423 | 4 | 1 to 5 | yes | 0.870 |
| New wars between states | 2 | 0 | 0 to 2 | yes | 0.964 | 1 | 0 to 2 | yes | 0.759 |
| Growth of the world, % a year | 2.912 | 2.566 | 1.189 to 3.978 | yes | 0.288 | 3.075 | 1.485 to 3.507 | yes | 0.217 |
| Carbon dioxide, % more than at the start | 8.469 | 4.629 | 1.798 to 7.889 | no | 2.58 | 5.754 | -1.197 to 8.7 | yes | 1.85 |

| How long fighting inside countries lasts | Happened | Engine |
| --- | --- | --- |
| Conflicts over within their first year | 37% | 44% |
| Countries at war that still are three years later | 57% | 48% |

Moved to the engine’s own number of conflicts, the formula scores 0.0098 worse than the engine (Brier). The rest of the lead above is the level, not the ranking.

| Two states that came to fight | Year | Chance given | Rank among all pairs |
| --- | --- | --- | --- |
| IND-PAK | 2013 | 87% | 1 |
| ARM-AZE | 2005 | 32% | 2 |
| ERI-ETH | 2016 | 19% | 3 |
| SDN-SSD | 2012 | 10% | 13 |
| AFG-PAK | 2024 | 9% | 34 |
| ISR-SYR | 2025 | 8% | 57 |
| DJI-ERI | 2008 | 7% | 91 |
| CHN-IND | 2020 | 7% | 90 |
| GEO-RUS | 2008 | 6% | 146 |
| KGZ-TJK | 2021 | 5% | 154 |
| KHM-THA | 2011 | 5% | 169 |
| RUS-UKR | 2014 | 4% | 212 |
| AFG-USA | 2001 | 2% | 279 |
| IRQ-USA | 2003 | 2% | 274 |
| USA-YEM | 2024 | 1% | 361 |
| IRN-ISR | 2018 | 0% | never |
| ISR-YEM | 2025 | 0% | never |

Of the 17 likeliest pairs, 4 fought. Of the 17 pairs that had fought most by then, each fight counting less the longer ago it began, 3 did. The squared misses over all pairs add up to 14.9 for the engine, 17.4 for that count taken as a forecast and 17 for “nobody fights”.

Rebels took power in a country 8 times up to 2024, 9.9 times expected (80% range 6 to 15).

Famines of 100,000 deaths or more up to 2023: 9 began, 7.4 expected (80% range 4 to 11). They killed 2.5 million, against 3.7 million expected. Of the 9 likeliest countries, 2 had one. Of the 9 poorest, 2 did.

| A famine began in | Year | Deaths | Chance given | Rank |
| --- | --- | --- | --- | --- |
| SDN | 2003 | 200000 | 13% | 18 |
| UGA | 2003 | 100000 | 25% | 9 |
| SOM | 2011 | 258000 | 23% | 10 |
| SYR | 2012 | 268000 | 1% | 60 |
| SSD | 2014 | 193000 | 4% | 41 |
| NGA | 2016 | 340000 | 7% | 29 |
| YEM | 2016 | 223000 | 4% | 45 |
| CAF | 2020 | 553000 | 6% | 33 |
| ETH | 2021 | 336000 | 50% | 1 |

Given under 50%, and one came: North Macedonia 2001 (19%); Tunisia 2013 (22%); Ukraine 2014 (32%); Malaysia 2013 (34%); Georgia 2004 (35%); Libya 2011, war (38%); Jordan 2016 (38%); Haiti 2004, war (41%); Thailand 2003 (44%).

Given over 50%, and none came: Guinea-Bissau (85%); Zambia (84%); Malawi (81%); Cambodia (78%); Madagascar (73%); Ghana (71%); Comoros (70%); Zimbabwe (69%); Papua New Guinea (69%); Laos (64%); Morocco (64%); Djibouti (63%); South Africa (62%); Guatemala (58%); Bolivia (57%); Mexico (56%); Azerbaijan (55%); Brazil (54%); Vietnam (52%).

Not scored, because they were not states yet: Palestine (61%, 2001, war); South Sudan (50%, 2011, war); Timor-Leste (27%, nothing); Kosovo (17%, nothing); Montenegro (7%, nothing).

| Rank | Country | Chance of a new conflict | What came |
| --- | --- | --- | --- |
| 1 | Pakistan | 96% | 2004, war |
| 2 | Niger | 92% | 2007 |
| 3 | Nigeria | 91% | 2004, war |
| 4 | Mozambique | 90% | 2013 |
| 5 | Mali | 87% | 2007, war |
| 6 | Peru | 86% | 2007 |
| 7 | Guinea-Bissau | 85% | nothing |
| 8 | Tanzania | 85% | 2020 |
| 9 | Zambia | 84% | nothing |
| 10 | Cote d'Ivoire | 84% | 2002 |
| 11 | Bangladesh | 84% | 2005 |
| 12 | Kenya | 83% | 2015 |
| 13 | Malawi | 81% | nothing |
| 14 | Eritrea | 81% | 2003 |
| 15 | Iraq | 79% | 2004, war |
| 16 | Cameroon | 79% | 2015 |
| 17 | Cambodia | 78% | nothing |
| 18 | Egypt | 74% | 2014 |
| 19 | Central African Republic | 74% | 2001 |
| 20 | Madagascar | 73% | nothing |
| 21 | Congo Republic | 72% | 2002 |
| 22 | Benin | 72% | 2022 |
| 23 | Ghana | 71% | nothing |
| 24 | Comoros | 70% | nothing |
| 25 | Somalia | 70% | 2001, war |
| 26 | Zimbabwe | 69% | nothing |
| 27 | Yemen | 69% | 2008, war |
| 28 | Papua New Guinea | 69% | nothing |
| 29 | Togo | 67% | 2022 |
| 30 | Laos | 64% | nothing |
| 31 | Morocco | 64% | nothing |
| 32 | Burkina Faso | 63% | 2018, war |
| 33 | Djibouti | 63% | nothing |
| 34 | Mauritania | 63% | 2010 |
| 35 | South Africa | 62% | nothing |
| 36 | Guatemala | 58% | nothing |
| 37 | Bolivia | 57% | nothing |
| 38 | Mexico | 56% | nothing |
| 39 | Azerbaijan | 55% | nothing |
| 40 | China | 55% | 2008 |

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
- The level of growth in the futures is set by hand. No past start has this, and it moves the result. The rule fitted on the past gives 1.19% growth a year in the middle of a separate set of futures, those that draw the year of AI and where it does not explode. Each century takes one of five published sources, from 1.37% to 2.04%. We raised it to 1.44% with them. That adds $12,000 to their middle income in 2100: $65,000 a person, not $53,000. The setting: +0.43 points a year from 2032 to 2040, +0.73 from 2041 to 2050, +0.50 and +0.26 in the next two decades and +0.15 from 2071 on, on average over the sources. Without that the middle income of 2100 where AI does not explode would be $53,000, not $66,000.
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
