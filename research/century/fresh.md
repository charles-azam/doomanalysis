# Other starts, the same outcomes

Written by `scripts/century/replay.ts`. A typical miss is the average distance between the middle of the runs and what happened.
Every start ends in 2025, so these share most of their years and outcomes with the starts of 1980, 1990 and 2000. They are no blind test. The last correction of the engine was made with these scores in view.
The formula is a logistic regression on income, population, years of conflict in the last 20 and liberal democracy (`scripts/century/rival.py`). The formula is fitted in two ways: one year at a time, with the chance held to the end, and on whole spans as long as the test that end by the start. From 1985 the second has nothing to learn from: the record holds no earlier span of 40 years. On every score the engine meets the better of the two. Six more versions were tried. Against the best of all versions, chosen after the fact, the engine’s chances are closer beyond luck from 1985, closer from 2005 and 2010, which could be luck, no closer from 1995. From 2010 the best version scores 0.104 and the engine 0.091, where 0 is perfect.
A new conflict is a year with 25 battle deaths or more after a year without. Income and carbon are compared as logarithms: a miss of 0.4 is a factor of 1.5.
The typical pace: the middle country’s yearly change over the 20 years before the start (10 where the record is shorter). The pace of its peers: a straight line through all countries, from where each stood 20 years before the start to how fast it moved since, stepped forward each year. The range of both: how far each country’s own change lay from the forecast, growing with the square root of time (for the typical pace of democracy, from no change). They read nothing after the start.
Three more simple forecasts are each made for one quantity. For people the ages of the start go on (“its people grow older”). For income every country grows by the average since 1870. For warming the world emits as much carbon every year as at the start, and carbon warms it as the engine has it (IPCC 2021). The last two get what the engine reads from outside the record about where incomes and warming go.
The United Nations worked from the figures of their day. Their projection is moved to today’s figure for the start: people and child deaths by the ratio they expected, births and years of life by the difference (`un-then.json`, `un-2000.json`).
The simple rule for the first three years is made of every stretch of three years within the 25 before the start.
CRPS is the average distance between a range and what happened, less half the average distance inside the range. For a single figure it is the typical miss. Lower is better. Level: less than 3% better.

Not in this test: AI, technologies, hazards, traded goods, the country files. It runs 15 to 40 years, the futures 75.

## Wins and losses

Middles, against the best of the simple forecasts. The engine beats every simple forecast 16 times out of 28 and loses 8. “The typical pace” beats it on child deaths (1995, 2005, 2010). “The pace of its peers” beats it on carbon per person (1995, 2005, 2010) and liberal democracy (1985). “The average since 1870” beats it on income per person (1995). It is level on life expectancy (1985) and liberal democracy (1995, 2005, 2010). The four starts overlap, and the rules were chosen after these scores were seen.

On income no lead of the engine is beyond luck. At every start it reads one number that the other simple forecasts do not get, the average growth of the world since 1870. Beside a forecast that gives every country that average, the engine is closer from three of four starts and further off from one. Beside the others alone it is closer from four of four starts. Beside every country at the engine’s own pace of the world it is closer from three of four starts and further off from one: that is what its rules for single countries add.

Whole ranges, against the better of the two simple forecasts with a range. The engine wins 20 times out of 28 and loses 7: child deaths (1995, 2005, 2010), carbon per person (1995, 2005, 2010) and liberal democracy (1985). It is level on child deaths (1985).

On the world’s totals the simple forecasts are added up over countries and set against the engine’s middle, 44 times. Closer than the engine: “the pace of its peers” in 12 of 28, “the trend goes on” in 10, “the typical pace” in 10 of 28, “nothing changes” in 7, “the average since 1870” in 3 of 4, “its people grow older” in 0 of 4 and “as much carbon as at the start” in 0 of 4. The engine is closer than each of them in 17. “The typical pace” is closer on income from three of four starts. “The typical pace” is closer on child deaths from all four starts. “Nothing changes” is closer on democracy from three of four starts. “Nothing changes” is closer on clean power from all four starts.

Conflicts and wars are set against a count that goes on as over the 20 years before the start, and countries in conflict against the number at the start. The engine is closer 8 times out of 20, the simple count 9. Coups are left out: the rule that sets their level was kept after seeing these totals.

New conflicts among the first countries named, engine / formula. The page leads with as many as really happened.

| Countries named | From 1985 | From 1995 | From 2005 | From 2010 |
| --- | --- | --- | --- | --- |
| 10 | 9 / 9 | 9 / 9 | 9 / 8 | 9 / 6 |
| 20 | 15 / 14 | 15 / 14 | 14 / 12 | 14 / 10 |
| 25 | 19 / 18 | 20 / 17 | 18 / 14 | 15 / 14 |
| 30 | 22 / 22 | 22 / 22 | 20 / 17 | 18 / 16 |
| 35 | 27 / 25 | 25 / 25 | 22 / 22 | 19 / 19 |
| 40 | 32 / 27 | 28 / 28 | 25 / 23 | 21 / 21 |
| 50 | 38 / 35 | 32 / 33 | 26 / 26 | 21 / 23 |
| As many as happened | 38 / 35 of 50 | 29 / 29 of 43 | 21 / 19 of 32 | 17 / 15 of 27 |

## What the corrections do

The engine uses the wider ranges and no shift. The wider ranges take the share of countries inside from 72% to 84% and change the typical miss by +1.4%. What each shift adds to the miss of what it shifts, over 5 starts, and without the start it helps most: growth +5.7% and +6.8%, carbon 0.0% and 0.0%, child deaths +3.2% and +4.0%, births +5.5% and +6.3%, life expectancy +1.0% and +1.4%, new conflicts +1.3% and +2.6% and conflicts that become wars +3.3% and +3.9%. A shift would have to take 3% off without that start. None does.

| Started in 1995, 250 runs each | Income per person (log) | Life expectancy (years) | Child deaths (log) | Births per woman (births) | Population (log) | Carbon per person (log) | Liberal democracy (of 1) | New conflicts (Brier) | Wars (Brier) | Violence: totals of the world inside, of 7 | The rest: totals of the world inside, of 11 | People in 2023 (billion) | Income per person in 2025 ($) | Life expectancy in 2023 (years) | Births per woman in 2023 (births) | Child deaths in 2023 (in 1,000 births) | Carbon dioxide in 2025 (billion tonnes) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nothing learned from the past | 0.441 | 2.260 | 0.355 | 0.400 | 0.121 | 0.473 | 0.104 | 0.147 | 0.103 | 5 | 9 | 7.981 | 17050 | 72.21 | 2.256 | 46.21 | 38.14 |
| Wider ranges, as the engine runs | 0.446 | 2.309 | 0.357 | 0.398 | 0.124 | 0.484 | 0.106 | 0.147 | 0.102 | 5 | 11 | 7.945 | 17190 | 71.8 | 2.257 | 46.67 | 38.11 |
| Wider ranges and all seven shifts | 0.503 | 2.313 | 0.360 | 0.440 | 0.128 | 0.481 | 0.107 | 0.152 | 0.112 | 4 | 10 | 7.847 | 15440 | 71.87 | 2.14 | 47.56 | 35.2 |
| Wider ranges and the shift of growth | 0.501 | 2.316 | 0.358 | 0.398 | 0.124 | 0.480 | 0.106 | 0.148 | 0.104 | 5 | 11 | 7.944 | 15400 | 71.76 | 2.257 | 46.62 | 35.61 |
| of carbon | 0.446 | 2.309 | 0.357 | 0.398 | 0.124 | 0.484 | 0.106 | 0.147 | 0.102 | 5 | 11 | 7.945 | 17190 | 71.8 | 2.257 | 46.67 | 38.11 |
| of child deaths | 0.446 | 2.309 | 0.359 | 0.398 | 0.124 | 0.484 | 0.106 | 0.147 | 0.102 | 5 | 10 | 7.945 | 17190 | 71.8 | 2.257 | 47.18 | 38.11 |
| of births | 0.444 | 2.309 | 0.357 | 0.441 | 0.127 | 0.484 | 0.106 | 0.147 | 0.102 | 5 | 10 | 7.844 | 17260 | 71.81 | 2.142 | 47.1 | 37.64 |
| of life expectancy | 0.446 | 2.302 | 0.357 | 0.398 | 0.123 | 0.484 | 0.106 | 0.147 | 0.102 | 5 | 11 | 7.952 | 17190 | 71.95 | 2.256 | 46.63 | 38.14 |
| of new conflicts | 0.447 | 2.314 | 0.357 | 0.398 | 0.123 | 0.484 | 0.106 | 0.150 | 0.105 | 5 | 11 | 7.945 | 17190 | 71.8 | 2.257 | 46.68 | 38.1 |
| of conflicts that become wars | 0.448 | 2.317 | 0.358 | 0.398 | 0.124 | 0.484 | 0.106 | 0.147 | 0.108 | 4 | 11 | 7.943 | 17170 | 71.8 | 2.256 | 46.73 | 38.12 |
| What happened | – | – | – | – | – | – | – | – | – | – | – | 8.084 | 21880 | 73.41 | 2.183 | 36.26 | 37.73 |

| Started in 2005, 250 runs each | Income per person (log) | Life expectancy (years) | Child deaths (log) | Births per woman (births) | Population (log) | Carbon per person (log) | Liberal democracy (of 1) | New conflicts (Brier) | Wars (Brier) | Violence: totals of the world inside, of 7 | The rest: totals of the world inside, of 11 | People in 2023 (billion) | Income per person in 2025 ($) | Life expectancy in 2023 (years) | Births per woman in 2023 (births) | Child deaths in 2023 (in 1,000 births) | Carbon dioxide in 2025 (billion tonnes) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nothing learned from the past | 0.288 | 1.672 | 0.251 | 0.322 | 0.067 | 0.403 | 0.081 | 0.106 | 0.087 | 6 | 10 | 8.01 | 18650 | 72.75 | 2.223 | 37.51 | 39.95 |
| Wider ranges, as the engine runs | 0.292 | 1.672 | 0.253 | 0.320 | 0.068 | 0.412 | 0.085 | 0.105 | 0.087 | 7 | 10 | 7.996 | 18810 | 72.51 | 2.233 | 38.09 | 39.92 |
| Wider ranges and all seven shifts | 0.293 | 1.673 | 0.262 | 0.335 | 0.070 | 0.412 | 0.085 | 0.107 | 0.087 | 7 | 10 | 7.971 | 18760 | 72.61 | 2.18 | 36.87 | 39.72 |
| Wider ranges and the shift of growth | 0.293 | 1.672 | 0.253 | 0.320 | 0.068 | 0.412 | 0.085 | 0.105 | 0.087 | 7 | 10 | 7.996 | 18740 | 72.51 | 2.233 | 38.09 | 39.83 |
| of carbon | 0.292 | 1.672 | 0.253 | 0.320 | 0.068 | 0.412 | 0.085 | 0.105 | 0.087 | 7 | 10 | 7.996 | 18810 | 72.51 | 2.233 | 38.09 | 39.92 |
| of child deaths | 0.291 | 1.672 | 0.262 | 0.320 | 0.068 | 0.412 | 0.085 | 0.105 | 0.087 | 6 | 10 | 7.996 | 18810 | 72.54 | 2.233 | 36.75 | 39.92 |
| of births | 0.291 | 1.672 | 0.253 | 0.335 | 0.070 | 0.412 | 0.085 | 0.105 | 0.087 | 6 | 10 | 7.968 | 18830 | 72.52 | 2.18 | 38.23 | 39.78 |
| of life expectancy | 0.292 | 1.676 | 0.253 | 0.320 | 0.068 | 0.412 | 0.085 | 0.105 | 0.087 | 7 | 10 | 7.999 | 18810 | 72.6 | 2.233 | 38.06 | 39.94 |
| of new conflicts | 0.292 | 1.674 | 0.253 | 0.320 | 0.068 | 0.412 | 0.085 | 0.107 | 0.087 | 7 | 10 | 7.996 | 18810 | 72.51 | 2.233 | 38.1 | 39.93 |
| of conflicts that become wars | 0.292 | 1.670 | 0.253 | 0.320 | 0.068 | 0.412 | 0.085 | 0.105 | 0.087 | 7 | 10 | 7.996 | 18810 | 72.52 | 2.233 | 38.09 | 39.92 |
| What happened | – | – | – | – | – | – | – | – | – | – | – | 8.084 | 21880 | 73.41 | 2.183 | 36.26 | 37.73 |

| Started in 2010, 250 runs each | Income per person (log) | Life expectancy (years) | Child deaths (log) | Births per woman (births) | Population (log) | Carbon per person (log) | Liberal democracy (of 1) | New conflicts (Brier) | Wars (Brier) | Violence: totals of the world inside, of 7 | The rest: totals of the world inside, of 11 | People in 2023 (billion) | Income per person in 2025 ($) | Life expectancy in 2023 (years) | Births per woman in 2023 (births) | Child deaths in 2023 (in 1,000 births) | Carbon dioxide in 2025 (billion tonnes) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nothing learned from the past | 0.230 | 1.406 | 0.222 | 0.223 | 0.044 | 0.322 | 0.076 | 0.090 | 0.061 | 6 | 10 | 8.114 | 19580 | 73.59 | 2.32 | 34.05 | 39.35 |
| Wider ranges, as the engine runs | 0.232 | 1.409 | 0.222 | 0.222 | 0.044 | 0.324 | 0.078 | 0.091 | 0.060 | 6 | 10 | 8.107 | 19560 | 73.58 | 2.311 | 34.23 | 39.24 |
| Wider ranges and all seven shifts | 0.228 | 1.456 | 0.260 | 0.222 | 0.044 | 0.329 | 0.078 | 0.092 | 0.060 | 5 | 10 | 8.112 | 20670 | 73.74 | 2.317 | 32.03 | 40.53 |
| Wider ranges and the shift of growth | 0.228 | 1.410 | 0.223 | 0.222 | 0.044 | 0.330 | 0.078 | 0.091 | 0.060 | 6 | 10 | 8.106 | 20670 | 73.59 | 2.31 | 34.23 | 40.5 |
| of carbon | 0.232 | 1.409 | 0.222 | 0.222 | 0.044 | 0.324 | 0.078 | 0.091 | 0.060 | 6 | 10 | 8.107 | 19560 | 73.58 | 2.311 | 34.23 | 39.24 |
| of child deaths | 0.232 | 1.408 | 0.259 | 0.222 | 0.044 | 0.324 | 0.078 | 0.091 | 0.060 | 6 | 10 | 8.106 | 19560 | 73.6 | 2.311 | 32.07 | 39.24 |
| of births | 0.232 | 1.409 | 0.222 | 0.222 | 0.044 | 0.324 | 0.078 | 0.091 | 0.060 | 6 | 10 | 8.109 | 19560 | 73.58 | 2.317 | 34.22 | 39.25 |
| of life expectancy | 0.232 | 1.455 | 0.222 | 0.222 | 0.044 | 0.324 | 0.078 | 0.091 | 0.060 | 6 | 10 | 8.11 | 19560 | 73.72 | 2.31 | 34.23 | 39.27 |
| of new conflicts | 0.232 | 1.408 | 0.222 | 0.222 | 0.044 | 0.324 | 0.078 | 0.091 | 0.060 | 6 | 10 | 8.107 | 19560 | 73.58 | 2.31 | 34.22 | 39.25 |
| of conflicts that become wars | 0.232 | 1.408 | 0.222 | 0.222 | 0.044 | 0.324 | 0.078 | 0.091 | 0.060 | 5 | 10 | 8.107 | 19570 | 73.58 | 2.311 | 34.21 | 39.24 |
| What happened | – | – | – | – | – | – | – | – | – | – | – | 8.084 | 21880 | 73.41 | 2.183 | 36.26 | 37.73 |

## Started in 1985, 1000 runs

| Quantity | Year | Countries | Engine, typical miss | Nothing changes | Trend goes on | Typical pace | Pace of its peers | Made for this quantity | Best | Engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 2025 | 177 | 0.446 | 0.732 | 0.692 | 0.522 | 0.483 | 0.487, “the average since 1870” | engine | wins |
| Life expectancy (years) | 2023 | 177 | 3.152 | 10.600 | 8.542 | 5.536 | 3.211 | – | engine | level |
| Child deaths (log) | 2023 | 177 | 0.389 | 1.322 | 0.698 | 0.402 | 0.582 | – | engine | wins |
| Births per woman (births) | 2023 | 177 | 0.447 | 1.887 | 1.391 | 0.801 | 0.780 | – | engine | wins |
| Population (log) | 2023 | 177 | 0.187 | 0.626 | 0.341 | 0.431 | 0.391 | 0.247, “its people grow older” | engine | wins |
| Carbon per person (log) | 2025 | 170 | 0.599 | 0.732 | 1.625 | 1.002 | 0.766 | – | engine | wins |
| Liberal democracy (of 1) | 2025 | 177 | 0.181 | 0.166 | 0.213 | 0.159 | 0.158 | – | “the pace of its peers” | loses |

| Whole range | Miss (CRPS): engine | Typical pace | Pace of its peers | Engine | Truth inside the 80% range: engine | Typical pace | Pace of its peers | Engine with the widths of 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 0.324 | 0.369 | 0.356 | wins | 90% | 74% | 75% | 88% |
| Life expectancy (years) | 2.242 | 3.685 | 2.381 | wins | 69% | 86% | 91% | 72% |
| Child deaths (log) | 0.271 | 0.273 | 0.420 | level | 80% | 87% | 57% | 87% |
| Births per woman (births) | 0.329 | 0.557 | 0.529 | wins | 64% | 86% | 94% | 68% |
| Population (log) | 0.143 | 0.307 | 0.284 | wins | 54% | 58% | 59% | 67% |
| Carbon per person (log) | 0.432 | 0.730 | 0.495 | wins | 71% | 51% | 82% | 73% |
| Liberal democracy (of 1) | 0.145 | 0.122 | 0.124 | loses | 50% | 73% | 66% | 60% |

| Fighting inside countries | Countries | Happened | Engine expected | Formula expected | AUC engine | AUC formula | AUC record of 20 years | AUC poorest first | As many named as happened: engine | Formula | Record | Poorest | Brier engine | Brier formula | Brier, true rate for all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A new conflict in a state at peace | 124 | 50 | 58.3 | 68.2 | 0.869 | 0.818 | 0.599 | 0.775 | 38 of 50 | 35 | 32 | 32 | 0.150 | 0.193 | 0.241 |
| The same, with countries that were not states yet | 150 | 62 | 65.3 | 82.7 | 0.825 | 0.808 | 0.577 | 0.755 | 43 of 62 | 42 | 40 | 39 | 0.169 | 0.198 | 0.242 |
| Any year of civil war, all states | 151 | 38 | 55.5 | – | 0.877 | – | 0.746 | 0.716 | 25 of 38 | – | 25 | 16 | 0.134 | – | 0.188 |

| The engine’s lead over the better formula, 19 regions drawn again 4000 times | Fitted on | Lead | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- |
| Share of the conflicts among as many countries named | one year at a time | 0.060 | -0.030 to 0.160 | 14.0 in 100 | no |
| AUC | one year at a time | 0.051 | 0.005 to 0.098 | 1.4 in 100 | yes |
| Brier | one year at a time | 0.043 | 0.018 to 0.074 | 0.1 in 100 | yes |

| Every version of the formula | Expected | AUC | As many named as happened | Brier | The engine’s lead in Brier | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| one year at a time | 68.2 | 0.818 | 35 | 0.193 | 0.043 | 0.018 to 0.074 | 0.1 in 100 | yes |
| tried: windows of 5 years | 67.0 | 0.814 | – | 0.191 | 0.041 | 0.013 to 0.073 | 0.2 in 100 | yes |
| tried: windows of 10 years | 66.4 | 0.814 | – | 0.191 | 0.041 | 0.012 to 0.071 | 0.2 in 100 | yes |
| tried: windows of 20 years | 66.2 | 0.828 | – | 0.185 | 0.035 | 0.009 to 0.063 | 0.5 in 100 | yes |

| Chance given | Countries | Average chance | Happened |
| --- | --- | --- | --- |
| 0%–15% | 17 | 8% | 0 (0%) |
| 15%–30% | 30 | 23% | 2 (7%) |
| 30%–50% | 25 | 41% | 10 (40%) |
| 50%–70% | 16 | 61% | 10 (63%) |
| 70%–100% | 36 | 83% | 28 (78%) |
| All | 124 | 58.3 countries expected | 50 countries |

| World total | In 1985 | Happened | Engine, middle | 80% range | Inside | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total | As often as in the 20 years before | United Nations of 1985, moved to today’s figure for that year | As printed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflicts inside countries | – | 176 | 129 | 89–184 | yes | – | – | – | – | – | 134 | – | – |
| Countries where a conflict began or came back | – | 77 | 81 | 61–103 | yes | – | – | – | – | – | – | – | – |
| Countries with a conflict inside in 2025 | 27 | 33 | 38 | 24–56 | yes | – | – | – | – | – | 27 | – | – |
| Years of civil war (all countries added up) | – | 324 | 487 | 272–829 | yes | – | – | – | – | – | 288 | – | – |
| Coups tried | – | 142 | 204 | 132–311 | yes | – | – | – | – | – | 332 | – | – |
| New fights between two states | – | 37 | 58 | 39–81 | no | – | – | – | – | – | 54 | – | – |
| New wars between two states, 1,000 killed in a year | – | 10 | 24 | 16–35 | no | – | – | – | – | – | 22 | – | – |
| People in 2023 (billion) | 4.864 | 8.084 | 8.384 | 8.071–8.703 | yes | 4.864 | 10.81 | 11.42 | 7.809 | 8.581, “its people grow older” | – | – | – |
| Income per person in 2025 ($) | 10600 | 21880 | 19140 | 11690–30690 | yes | 10600 | 28480 | 23300 | 21200 | 18850, “the average since 1870” | – | – | – |
| Life expectancy in 2023 (years) | 63.76 | 73.41 | 72.62 | 71.33–73.92 | yes | 63.76 | 80.82 | 77.14 | 72.81 | – | – | – | – |
| Births per woman in 2023 (births) | 3.619 | 2.183 | 2.383 | 2.174–2.608 | yes | 3.619 | 2.188 | 1.924 | 2.095 | – | – | – | – |
| Child deaths in 2023 (in 1,000 births) | 109.1 | 36.26 | 44.04 | 33.26–58.6 | yes | 109.1 | 77.78 | 36.98 | 30.06 | – | – | – | – |
| Liberal democracy in 2025, average of all countries (of 1) | 0.2446 | 0.3732 | 0.2426 | 0.2238–0.2636 | no | 0.2446 | 0.3024 | 0.2606 | 0.3151 | – | – | – | – |
| Carbon dioxide in 2025 (billion tonnes) | – | 37.73 | 36.55 | 23.12–53.05 | yes | 19.66 | over 100,000 | 140.2 | 50.2 | – | – | – | – |
| World energy in 2024 (exajoules) | 303.6 | 636.3 | 697.5 | 541.2–884.7 | yes | 303.6 | 1111 | – | – | – | – | – | – |
| World oil in 2024 (exajoules) | 121.3 | 199.1 | 171.9 | 122.4–238.6 | yes | 121.3 | 411.9 | – | – | – | – | – | – |
| Clean share of power in 2025 (%) | 35.88 | 42.61 | 49.8 | 30.45–71.7 | yes | 35.88 | 72.48 | – | – | – | – | – | – |
| Warming since 1850 to 1900 in 2025 (°C) | 0.55 | 1.37 | 1.276 | 0.9531–1.646 | yes | 0.55 | 1.2 | – | – | 1.083, “as much carbon as at the start” | – | – | – |

| The world year by year | Years | Inside the 80% range | Record below it | Record above it | Average miss: engine | Nothing changes | After 3 years: record; engine | After 5 years: record; engine | After 10 years: record; engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside | 40 | 33 | 7 | 0 | 6.33 | 4.13 | 26; 30 (26–35) | 35; 31 (26–37) | 31; 33 (26–43) |
| The same, among the states of 1985 | 40 | 33 | 7 | 0 | 6.75 | 3.55 | 26; 30 (25–34) | 35; 30 (25–36) | 26; 32 (25–42) |
| Countries with a civil war | 40 | 34 | 6 | 0 | 4.15 | 3.25 | 14; 11 (7–15) | 12; 11 (7–16) | 9; 12 (7–19) |
| People (billion) | 38 | 18 | 16 | 4 | 0.119 | 1.69 | 5.137; 5.131 (5.127–5.135), outside | 5.323; 5.313 (5.302–5.322), outside | 5.753; 5.775 (5.74–5.805) |
| Income per person ($) | 40 | 40 | 0 | 0 | 947 | 4470 | 11140; 10960 (10520–11460) | 11320; 11240 (10580–12000) | 11460; 11930 (10800–13330) |
| Life expectancy (years) | 38 | 38 | 0 | 0 | 0.399 | 5.15 | 64.71; 64.65 (64.44–64.85) | 65.15; 65.21 (64.9–65.49) | 66.21; 66.55 (66–67.1) |
| Births per woman (births) | 38 | 18 | 18 | 2 | 0.163 | 0.847 | 3.48; 3.478 (3.412–3.532) | 3.384; 3.389 (3.291–3.473) | 2.951; 3.207 (3.069–3.336), outside |
| Child deaths (in 1,000 births) | 38 | 38 | 0 | 0 | 5.17 | 41.1 | 101.5; 100.2 (97.34–103.3) | 96.82; 95.3 (91.19–99.56) | 90.19; 84.02 (77.31–91.56) |
| Carbon dioxide (billion tonnes) | 40 | 40 | 0 | 0 | 1.01 | 9.18 | 21.37; 20.97 (20.42–21.53) | 22.2; 21.85 (20.95–22.77) | 22.91; 24.04 (22.18–25.97) |
| World energy (exajoules) | 39 | 39 | 0 | 0 | 29.6 | 157 | 333.6; 326.9 (319.1–335) | 345.1; 343.2 (331.3–356.1) | 364.7; 384.2 (362.1–409.8) |
| World oil (exajoules) | 39 | 34 | 0 | 5 | 11.2 | 42.6 | 131.9; 127 (123.9–130.5), outside | 136.5; 130.8 (125.7–136.2), outside | 142.8; 139.4 (129.7–150.3) |
| Clean share of power (%) | 40 | 33 | 7 | 0 | 7.58 | 1.96 | 36.66; 36.7 (35.3–38.28) | 35.79; 37.4 (35.04–40.06) | 37.08; 39.21 (34.35–44.77) |
| Liberal democracy, average of all countries (of 1) | 40 | 0 | 0 | 40 | 0.135 | 0.131 | 0.2579; 0.2428 (0.2387–0.2473), outside | 0.3158; 0.242 (0.2365–0.248), outside | 0.368; 0.2407 (0.2321–0.2487), outside |
| Warming since 1850 to 1900 (°C) | 40 | 40 | 0 | 0 | 0.0451 | 0.386 | 0.61; 0.5917 (0.5727–0.6112) | 0.65; 0.6208 (0.5885–0.6538) | 0.725; 0.6969 (0.6315–0.7661) |

| The first three years, 1986 to 1988 | Happened | Engine, middle | 80% range | Inside | Miss (CRPS) | Simple rule, middle | 80% range | Inside | Miss (CRPS) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside, 1st year | 30 | 28 | 26 to 32 | yes | 0.905 | 28 | 25 to 31 | yes | 1.26 |
| The same, 2nd year | 30 | 29 | 25 to 34 | yes | 0.783 | 28 | 25 to 33 | yes | 1.08 |
| The same, 3rd year | 26 | 30 | 26 to 35 | yes | 2.42 | 28 | 25 to 34 | yes | 1.89 |
| New conflicts | 5 | 10 | 6 to 16 | no | 3.70 | 11 | 7 to 14 | no | 4.24 |
| Coup attempts | 17 | 22 | 15 to 29 | yes | 2.87 | 25 | 20 to 32 | no | 6.04 |
| New famines of 100,000 deaths | 1 | 1 | 0 to 3 | yes | 0.232 | 1 | 0 to 3 | yes | 0.277 |
| New fights between states | 4 | 4 | 2 to 6 | yes | 0.428 | 4 | 3 to 6 | yes | 0.209 |
| New wars between states | 1 | 1 | 0 to 3 | yes | 0.338 | 1 | 0 to 3 | yes | 0.292 |
| Growth of the world, % a year | 3.481 | 2.931 | 1.54 to 4.409 | yes | 0.364 | 4.761 | 2.286 to 5.512 | yes | 0.483 |
| Carbon dioxide, % more than at the start | 8.7 | 6.688 | 3.901 to 9.581 | yes | 1.19 | 9.834 | -0.5724 to 16.37 | yes | 1.77 |

| How long fighting inside countries lasts | Happened | Engine |
| --- | --- | --- |
| Conflicts over within their first year | 37% | 29% |
| Countries at war that still are three years later | 53% | 61% |

Moved to the engine’s own number of conflicts, the formula scores 0.0271 worse than the engine (Brier). The rest of the lead above is the level, not the ranking.

| Two states that came to fight | Year | Chance given | Rank among all pairs |
| --- | --- | --- | --- |
| CHN-VNM | 1986 | 79% | 1 |
| IND-PAK | 1987 | 76% | 3 |
| ISR-SYR | 2025 | 36% | 7 |
| KHM-THA | 2011 | 28% | 11 |
| CHN-IND | 2020 | 25% | 12 |
| ERI-ETH | 1998 | 13% | 21 |
| AFG-PAK | 2024 | 12% | 27 |
| SDN-SSD | 2012 | 11% | 55 |
| IRQ-KWT | 1990 | 10% | 106 |
| DJI-ERI | 2008 | 9% | 129 |
| CMR-NGA | 1996 | 9% | 134 |
| RUS-UKR | 2014 | 9% | 143 |
| KGZ-TJK | 2021 | 8% | 155 |
| LAO-THA | 1986 | 8% | 181 |
| LBY-TCD | 1987 | 8% | 189 |
| GEO-RUS | 2008 | 8% | 191 |
| ARM-AZE | 1991 | 6% | 259 |
| ECU-PER | 1995 | 3% | 371 |
| IRQ-USA | 2003 | 3% | 370 |
| AFG-USA | 2001 | 1% | 435 |
| USA-YEM | 2024 | 1% | 453 |
| PAN-USA | 1989 | 0% | 777 |
| IRN-ISR | 2018 | 0% | never |
| ISR-YEM | 2025 | 0% | never |

Of the 24 likeliest pairs, 6 fought. Of the 24 pairs that had fought most by then, each fight counting less the longer ago it began, 5 did. The squared misses over all pairs add up to 22.1 for the engine, 30.9 for that count taken as a forecast and 24 for “nobody fights”.

Rebels took power in a country 18 times up to 2024, 10.8 times expected (80% range 6 to 16).

Famines of 100,000 deaths or more up to 2023: 14 began, 17.5 expected (80% range 10 to 25). They killed 3.8 million, against 11.3 million expected. Of the 11 likeliest countries, 4 had one. Of the 11 poorest, 3 did.

| A famine began in | Year | Deaths | Chance given | Rank |
| --- | --- | --- | --- | --- |
| SDN | 1988 | 250000 | 35% | 10 |
| SOM | 1991 | 240000 | 42% | 8 |
| SDN | 1992 | 225000 | 35% | 10 |
| PRK | 1995 | 330000 | 6% | 46 |
| COD | 1998 | 290000 | 23% | 19 |
| SDN | 2003 | 200000 | 35% | 10 |
| UGA | 2003 | 100000 | 64% | 3 |
| SOM | 2011 | 258000 | 42% | 8 |
| SYR | 2012 | 268000 | 3% | 64 |
| SSD | 2014 | 193000 | 19% | 24 |
| NGA | 2016 | 340000 | 17% | 27 |
| YEM | 2016 | 223000 | 13% | 35 |
| CAF | 2020 | 553000 | 8% | 40 |
| ETH | 2021 | 336000 | 82% | 1 |

Given under 50%, and one came: Serbia 1991, war (25%); Suriname 1987 (29%); Trinidad and Tobago 1990 (35%); Lesotho 1998 (36%); Romania 1989 (36%); Panama 1989 (40%); Tunisia 2013 (41%); Comoros 1989 (42%); Haiti 1989, war (46%); Paraguay 1989 (48%); Djibouti 1991 (49%); Guinea-Bissau 1998 (50%).

Given over 50%, and none came: Malawi (89%); Brazil (88%); Ghana (86%); Bolivia (83%); Zambia (82%); Vietnam (81%); Zimbabwe (79%); Madagascar (78%); Honduras (66%); Ecuador (64%); Saudi Arabia (58%); Gambia (57%); Argentina (53%); Taiwan (53%).

Not scored, because they were not states yet: South Sudan (56%, 2011, war); Uzbekistan (54%, 1999); Tajikistan (45%, 1992, war); Eritrea (40%, 1997); Kazakhstan (39%, nothing); Palestine (38%, 1994, war); Turkmenistan (37%, nothing); Azerbaijan (36%, 1993); Timor-Leste (35%, nothing); Namibia (34%, nothing); Kyrgyz Republic (34%, nothing); Kosovo (28%, nothing); Ukraine (26%, 2014); Armenia (25%, nothing); Georgia (22%, 1991, war); North Macedonia (20%, 2001); Moldova (19%, 1992); Bosnia and Herzegovina (19%, 1992, war); Belarus (18%, nothing); Lithuania (14%, nothing); Slovakia (13%, nothing); Croatia (12%, 1992, war); Latvia (11%, nothing); Estonia (11%, nothing); Slovenia (10%, nothing); Montenegro (10%, nothing).

| Rank | Country | Chance of a new conflict | What came |
| --- | --- | --- | --- |
| 1 | Nigeria | 97% | 2004, war |
| 2 | DR Congo | 97% | 1996, war |
| 3 | Kenya | 94% | 2015 |
| 4 | Pakistan | 93% | 1990, war |
| 5 | Niger | 92% | 1991 |
| 6 | Nepal | 91% | 1996, war |
| 7 | Burundi | 90% | 1991, war |
| 8 | Tanzania | 90% | 2020 |
| 9 | Chad | 90% | 1986, war |
| 10 | Malawi | 89% | nothing |
| 11 | Brazil | 88% | nothing |
| 12 | Syria | 87% | 2011, war |
| 13 | Yemen | 87% | 1994, war |
| 14 | Ghana | 86% | nothing |
| 15 | Thailand | 83% | 2003 |
| 16 | Bolivia | 83% | nothing |
| 17 | Central African Republic | 82% | 2001 |
| 18 | Zambia | 82% | nothing |
| 19 | Rwanda | 82% | 1990, war |
| 20 | Egypt | 82% | 1993 |
| 21 | Algeria | 81% | 1991, war |
| 22 | Vietnam | 81% | nothing |
| 23 | Liberia | 80% | 1989, war |
| 24 | Mali | 80% | 1990, war |
| 25 | Cameroon | 80% | 2015 |
| 26 | Mexico | 80% | 1994 |
| 27 | Zimbabwe | 79% | nothing |
| 28 | Cote d'Ivoire | 78% | 2002 |
| 29 | Madagascar | 78% | nothing |
| 30 | China | 77% | 2008 |
| 31 | Senegal | 75% | 1990 |
| 32 | Sierra Leone | 74% | 1991, war |
| 33 | Togo | 73% | 1986 |
| 34 | Somalia | 72% | 1986, war |
| 35 | Guinea | 71% | 2000 |
| 36 | Laos | 71% | 1989 |
| 37 | Benin | 69% | 2022 |
| 38 | Congo Republic | 67% | 1993, war |
| 39 | Burkina Faso | 66% | 1987, war |
| 40 | Papua New Guinea | 66% | 1990 |

## Started in 1995, 1000 runs

| Quantity | Year | Countries | Engine, typical miss | Nothing changes | Trend goes on | Typical pace | Pace of its peers | Made for this quantity | Best | Engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 2025 | 177 | 0.444 | 0.684 | 0.788 | 0.578 | 0.589 | 0.438, “the average since 1870” | “the average since 1870” | loses |
| Life expectancy (years) | 2023 | 177 | 2.262 | 8.399 | 6.338 | 3.384 | 3.554 | – | engine | wins |
| Child deaths (log) | 2023 | 177 | 0.352 | 0.995 | 0.575 | 0.350 | 0.461 | – | “the typical pace” | loses |
| Births per woman (births) | 2023 | 177 | 0.407 | 1.203 | 0.947 | 0.632 | 0.506 | – | engine | wins |
| Population (log) | 2023 | 177 | 0.123 | 0.446 | 0.215 | 0.329 | 0.300 | 0.164, “its people grow older” | engine | wins |
| Carbon per person (log) | 2025 | 174 | 0.479 | 0.585 | 0.935 | 0.565 | 0.419 | – | “the pace of its peers” | loses |
| Liberal democracy (of 1) | 2025 | 177 | 0.106 | 0.106 | 0.234 | 0.175 | 0.176 | – | engine | level |

| Whole range | Miss (CRPS): engine | Typical pace | Pace of its peers | Engine | Truth inside the 80% range: engine | Typical pace | Pace of its peers | Engine with the widths of 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 0.317 | 0.407 | 0.411 | wins | 85% | 68% | 72% | 90% |
| Life expectancy (years) | 1.781 | 2.513 | 2.331 | wins | 92% | 88% | 85% | 84% |
| Child deaths (log) | 0.253 | 0.244 | 0.332 | loses | 86% | 80% | 62% | 82% |
| Births per woman (births) | 0.296 | 0.438 | 0.347 | wins | 73% | 75% | 94% | 71% |
| Population (log) | 0.091 | 0.221 | 0.213 | wins | 78% | 66% | 66% | 74% |
| Carbon per person (log) | 0.337 | 0.396 | 0.313 | loses | 84% | 85% | 94% | 79% |
| Liberal democracy (of 1) | 0.084 | 0.120 | 0.108 | wins | 93% | 51% | 69% | 85% |

| Fighting inside countries | Countries | Happened | Engine expected | Formula expected | AUC engine | AUC formula | AUC record of 20 years | AUC poorest first | As many named as happened: engine | Formula | Record | Poorest | Brier engine | Brier formula | Brier, true rate for all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A new conflict in a state at peace | 142 | 43 | 61.2 | 58.5 | 0.878 | 0.881 | 0.724 | 0.818 | 29 of 43 | 29 | 25 | 26 | 0.148 | 0.151 | 0.211 |
| The same, with countries that were not states yet | 146 | 44 | 62.6 | 61.0 | 0.881 | 0.882 | 0.720 | 0.815 | 30 of 44 | 30 | 26 | 27 | 0.147 | 0.155 | 0.210 |
| Any year of civil war, all states | 172 | 34 | 49.9 | – | 0.910 | – | 0.789 | 0.774 | 24 of 34 | – | 21 | 16 | 0.103 | – | 0.159 |

| The engine’s lead over the better formula, 20 regions drawn again 4000 times | Fitted on | Lead | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- |
| Share of the conflicts among as many countries named | one year at a time | 0.000 | -0.132 to 0.118 | 52.5 in 100 | no |
| AUC | one year at a time | -0.002 | -0.072 to 0.054 | 53.9 in 100 | no |
| Brier | the whole span at once | 0.003 | -0.043 to 0.046 | 43.3 in 100 | no |

| Every version of the formula | Expected | AUC | As many named as happened | Brier | The engine’s lead in Brier | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| one year at a time | 70.5 | 0.881 | 29 | 0.173 | 0.025 | -0.006 to 0.055 | 5.9 in 100 | no |
| the whole span at once | 58.5 | 0.878 | 28 | 0.151 | 0.003 | -0.043 to 0.046 | 43.3 in 100 | no |
| tried: windows of 5 years | 65.9 | 0.881 | – | 0.164 | 0.016 | -0.021 to 0.051 | 19.9 in 100 | no |
| tried: windows of 10 years | 64.0 | 0.881 | – | 0.161 | 0.013 | -0.025 to 0.049 | 25.1 in 100 | no |
| tried: windows of 20 years | 62.2 | 0.879 | – | 0.159 | 0.011 | -0.029 to 0.049 | 29.3 in 100 | no |
| tried: the whole span, from 1950 | 60.3 | 0.873 | – | 0.155 | 0.007 | -0.037 to 0.050 | 37.7 in 100 | no |
| tried: the whole span, with places not yet states | 52.8 | 0.889 | – | 0.141 | -0.007 | -0.046 to 0.030 | 63.8 in 100 | no |
| tried: the whole span, with countries already fighting | 58.2 | 0.875 | – | 0.153 | 0.005 | -0.042 to 0.049 | 40.3 in 100 | no |

| Chance given | Countries | Average chance | Happened |
| --- | --- | --- | --- |
| 0%–15% | 29 | 7% | 0 (0%) |
| 15%–30% | 31 | 21% | 2 (6%) |
| 30%–50% | 25 | 41% | 6 (24%) |
| 50%–70% | 22 | 58% | 10 (45%) |
| 70%–100% | 35 | 85% | 25 (71%) |
| All | 142 | 61.2 countries expected | 43 countries |

| World total | In 1995 | Happened | Engine, middle | 80% range | Inside | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total | As often as in the 20 years before | United Nations of 1995, moved to today’s figure for that year | As printed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflicts inside countries | – | 122 | 151 | 108–203 | yes | – | – | – | – | – | 129 | – | – |
| Countries where a conflict began or came back | – | 63 | 82 | 66–98 | no | – | – | – | – | – | – | – | – |
| Countries with a conflict inside in 2025 | 31 | 33 | 36 | 24–48 | yes | – | – | – | – | – | 31 | – | – |
| Years of civil war (all countries added up) | – | 219 | 296 | 191–426 | yes | – | – | – | – | – | 301.5 | – | – |
| Coups tried | – | 81 | 130 | 88–187 | no | – | – | – | – | – | 202.5 | – | – |
| New fights between two states | – | 27 | 32 | 17–66 | yes | – | – | – | – | – | 33 | – | – |
| New wars between two states, 1,000 killed in a year | – | 7 | 12 | 5–25 | yes | – | – | – | – | – | 9 | – | – |
| People in 2023 (billion) | 5.753 | 8.084 | 7.939 | 7.681–8.186 | yes | 5.753 | 9.84 | 10.36 | 8.402 | 7.921, “its people grow older” | – | – | – |
| Income per person in 2025 ($) | 11460 | 21880 | 17160 | 11740–24830 | yes | 11460 | 22680 | 13270 | 12410 | 17560, “the average since 1870” | – | – | – |
| Life expectancy in 2023 (years) | 66.21 | 73.41 | 71.81 | 69.69–73.51 | yes | 66.21 | 75.51 | 73.66 | 71.14 | – | – | – | – |
| Births per woman in 2023 (births) | 2.951 | 2.183 | 2.253 | 2.036–2.509 | yes | 2.951 | 1.843 | 1.768 | 1.939 | – | – | – | – |
| Child deaths in 2023 (in 1,000 births) | 90.19 | 36.26 | 47.71 | 36.15–61.09 | yes | 90.19 | 65.85 | 37.93 | 34.91 | – | – | – | – |
| Liberal democracy in 2025, average of all countries (of 1) | 0.368 | 0.3732 | 0.37 | 0.2762–0.4798 | yes | 0.368 | 0.5368 | 0.5058 | 0.5255 | – | – | – | – |
| Carbon dioxide in 2025 (billion tonnes) | – | 37.73 | 38.11 | 28.86–48.84 | yes | 22.91 | 64.48 | 51.71 | 30.05 | – | – | – | – |
| World energy in 2024 (exajoules) | 364.7 | 636.3 | 611.2 | 475.6–763.2 | yes | 364.7 | 661.8 | – | – | – | – | – | – |
| World oil in 2024 (exajoules) | 142.8 | 199.1 | 191.1 | 147.9–242 | yes | 142.8 | 195 | – | – | – | – | – | – |
| Clean share of power in 2025 (%) | 37.08 | 42.61 | 36.97 | 29.82–45.75 | yes | 37.08 | 50.24 | – | – | – | – | – | – |
| Warming since 1850 to 1900 in 2025 (°C) | 0.725 | 1.37 | 1.303 | 1.05–1.588 | yes | 0.725 | 1.25 | – | – | 1.182, “as much carbon as at the start” | – | – | – |

| The world year by year | Years | Inside the 80% range | Record below it | Record above it | Average miss: engine | Nothing changes | After 3 years: record; engine | After 5 years: record; engine | After 10 years: record; engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside | 30 | 19 | 11 | 0 | 5.73 | 3.83 | 30; 33 (28–38) | 28; 33 (27–39) | 22; 34 (27–42), outside |
| The same, among the states of 1995 | 30 | 18 | 12 | 0 | 6.53 | 3.77 | 30; 32 (28–37) | 27; 33 (27–38) | 21; 33 (26–42), outside |
| Countries with a civil war | 30 | 26 | 4 | 0 | 3 | 2.37 | 11; 9 (6–13) | 11; 9 (6–13) | 5; 10 (6–15), outside |
| People (billion) | 28 | 28 | 0 | 0 | 0.0606 | 1.22 | 6.001; 6.001 (5.996–6.007) | 6.166; 6.164 (6.151–6.177) | 6.58; 6.565 (6.519–6.612) |
| Income per person ($) | 30 | 28 | 0 | 2 | 2280 | 4920 | 12110; 11850 (11380–12400) | 12780; 12160 (11380–13020) | 14380; 12980 (11550–14610) |
| Life expectancy (years) | 28 | 21 | 0 | 7 | 0.901 | 4 | 67.08; 66.99 (66.65–67.32) | 67.66; 67.47 (66.91–67.97) | 69.12; 68.55 (67.44–69.5) |
| Births per woman (births) | 28 | 28 | 0 | 0 | 0.0663 | 0.361 | 2.832; 2.835 (2.762–2.904) | 2.807; 2.765 (2.664–2.871) | 2.68; 2.623 (2.461–2.794) |
| Child deaths (in 1,000 births) | 28 | 13 | 15 | 0 | 7.66 | 32.7 | 84.24; 83.55 (80.88–86.33) | 78.16; 79.47 (75.42–84.18) | 64.84; 70.43 (63.74–78.86) |
| Carbon dioxide (billion tonnes) | 30 | 30 | 0 | 0 | 0.982 | 8.29 | 23.58; 24.27 (23.57–25.05) | 24.69; 25.27 (24.03–26.47) | 28.66; 27.71 (25.4–30.17) |
| World energy (exajoules) | 29 | 29 | 0 | 0 | 16.4 | 136 | 381.1; 386.8 (376–399.1) | 397.5; 402.3 (384.1–421.9) | 460.6; 442.3 (407.6–481.6) |
| World oil (exajoules) | 29 | 28 | 0 | 1 | 4.87 | 31 | 150.4; 148.4 (144.2–153.1) | 154.9; 152.4 (145.3–159.5) | 169.3; 161.6 (148.5–175.8) |
| Clean share of power (%) | 30 | 14 | 16 | 0 | 2.83 | 3.03 | 35.81; 36.78 (36–37.68), outside | 35.34; 36.77 (35.44–38.29), outside | 33.13; 36.77 (34.17–39.75), outside |
| Liberal democracy, average of all countries (of 1) | 30 | 30 | 0 | 0 | 0.03 | 0.0297 | 0.3766; 0.3672 (0.3462–0.3898) | 0.3847; 0.367 (0.337–0.4003) | 0.4041; 0.366 (0.3161–0.4249) |
| Warming since 1850 to 1900 (°C) | 30 | 30 | 0 | 0 | 0.026 | 0.305 | 0.77; 0.7726 (0.7511–0.7938) | 0.8; 0.8059 (0.7695–0.8419) | 0.9; 0.8927 (0.818–0.9669) |

| The first three years, 1996 to 1998 | Happened | Engine, middle | 80% range | Inside | Miss (CRPS) | Simple rule, middle | 80% range | Inside | Miss (CRPS) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside, 1st year | 30 | 32 | 29 to 36 | yes | 1.39 | 32 | 27 to 36 | yes | 1.04 |
| The same, 2nd year | 29 | 32 | 28 to 37 | yes | 2.05 | 32 | 27 to 37 | yes | 1.81 |
| The same, 3rd year | 30 | 33 | 28 to 38 | yes | 1.57 | 34 | 29 to 38 | yes | 1.74 |
| New conflicts | 17 | 17 | 11 to 23 | yes | 1.06 | 11 | 6 to 21 | yes | 3.13 |
| Coup attempts | 10 | 16 | 11 to 22 | no | 4.20 | 22 | 17 to 29 | no | 9.12 |
| New famines of 100,000 deaths | 1 | 1 | 0 to 2 | yes | 0.248 | 1 | 0 to 3 | yes | 0.182 |
| New fights between states | 4 | 3 | 2 to 6 | yes | 0.467 | 4 | 2 to 5 | yes | 0.245 |
| New wars between states | 1 | 1 | 0 to 3 | yes | 0.219 | 1 | 0 to 3 | yes | 0.134 |
| Growth of the world, % a year | 3.231 | 2.51 | 1.145 to 4.039 | yes | 0.435 | 3.081 | 1.485 to 4.181 | yes | 0.235 |
| Carbon dioxide, % more than at the start | 2.892 | 5.913 | 2.864 to 9.338 | yes | 1.94 | 6.076 | -1.197 to 9.834 | yes | 2.07 |

| How long fighting inside countries lasts | Happened | Engine |
| --- | --- | --- |
| Conflicts over within their first year | 37% | 42% |
| Countries at war that still are three years later | 54% | 46% |

Moved to the engine’s own number of conflicts, the formula scores 0.0075 worse than the engine (Brier). The rest of the lead above is the level, not the ranking.

| Two states that came to fight | Year | Chance given | Rank among all pairs |
| --- | --- | --- | --- |
| IND-PAK | 1996 | 93% | 1 |
| ARM-AZE | 1997 | 27% | 2 |
| ERI-ETH | 1998 | 13% | 18 |
| AFG-PAK | 2024 | 12% | 22 |
| SDN-SSD | 2012 | 11% | 35 |
| CHN-IND | 2020 | 10% | 61 |
| ISR-SYR | 2025 | 9% | 89 |
| CMR-NGA | 1996 | 9% | 99 |
| DJI-ERI | 2008 | 9% | 108 |
| KHM-THA | 2011 | 8% | 125 |
| KGZ-TJK | 2021 | 8% | 129 |
| GEO-RUS | 2008 | 5% | 228 |
| RUS-UKR | 2014 | 5% | 238 |
| IRQ-USA | 2003 | 2% | 311 |
| AFG-USA | 2001 | 2% | 330 |
| USA-YEM | 2024 | 1% | 404 |
| IRN-ISR | 2018 | 0% | never |
| ISR-YEM | 2025 | 0% | never |

Of the 18 likeliest pairs, 3 fought. Of the 18 pairs that had fought most by then, each fight counting less the longer ago it began, 4 did. The squared misses over all pairs add up to 16.5 for the engine, 21.5 for that count taken as a forecast and 18 for “nobody fights”.

Rebels took power in a country 11 times up to 2024, 13.2 times expected (80% range 8 to 19).

Famines of 100,000 deaths or more up to 2023: 10 began, 9.0 expected (80% range 5 to 13). They killed 2.8 million, against 4.7 million expected. Of the 10 likeliest countries, 4 had one. Of the 10 poorest, 2 did.

| A famine began in | Year | Deaths | Chance given | Rank |
| --- | --- | --- | --- | --- |
| COD | 1998 | 290000 | 25% | 9 |
| SDN | 2003 | 200000 | 17% | 17 |
| UGA | 2003 | 100000 | 30% | 5 |
| SOM | 2011 | 258000 | 36% | 4 |
| SYR | 2012 | 268000 | 2% | 63 |
| SSD | 2014 | 193000 | 9% | 28 |
| NGA | 2016 | 340000 | 9% | 26 |
| YEM | 2016 | 223000 | 5% | 44 |
| CAF | 2020 | 553000 | 7% | 36 |
| ETH | 2021 | 336000 | 54% | 1 |

Given under 50%, and one came: United Kingdom 1998 (21%); North Macedonia 2001 (28%); Serbia 1998, war (36%); Tunisia 2013 (37%); Lesotho 1998 (42%); Malaysia 2013 (42%); Ukraine 2014 (45%); Georgia 2004 (47%).

Given over 50%, and none came: Malawi (92%); Zambia (90%); Madagascar (87%); Morocco (86%); Ghana (85%); Bolivia (76%); South Africa (76%); Zimbabwe (76%); Laos (73%); Brazil (72%); Vietnam (69%); Nicaragua (66%); Kazakhstan (61%); Honduras (60%); Venezuela (58%); Kyrgyz Republic (58%); El Salvador (57%); Turkmenistan (56%); Ecuador (56%); Namibia (55%); Mongolia (55%).

Not scored, because they were not states yet: Palestine (73%, 1996, war); South Sudan (61%, 2011, war); Timor-Leste (37%, nothing); Kosovo (28%, nothing); Montenegro (13%, nothing).

| Rank | Country | Chance of a new conflict | What came |
| --- | --- | --- | --- |
| 1 | Rwanda | 98% | 1996, war |
| 2 | Nigeria | 97% | 2004, war |
| 3 | Mozambique | 97% | 2013 |
| 4 | Bangladesh | 96% | 2005 |
| 5 | Chad | 96% | 1997, war |
| 6 | Mali | 95% | 2007, war |
| 7 | DR Congo | 94% | 1996, war |
| 8 | Tanzania | 94% | 2020 |
| 9 | Malawi | 92% | nothing |
| 10 | Kenya | 90% | 2015 |
| 11 | Zambia | 90% | nothing |
| 12 | Iran | 90% | 1996 |
| 13 | Indonesia | 89% | 1997 |
| 14 | Nepal | 88% | 1996, war |
| 15 | Cote d'Ivoire | 87% | 2002 |
| 16 | Madagascar | 87% | nothing |
| 17 | Morocco | 86% | nothing |
| 18 | Ghana | 85% | nothing |
| 19 | Guinea | 85% | 2000 |
| 20 | Yemen | 85% | 2008, war |
| 21 | Cameroon | 84% | 2015 |
| 22 | Benin | 84% | 2022 |
| 23 | Mexico | 81% | 1996 |
| 24 | Central African Republic | 79% | 2001 |
| 25 | Togo | 79% | 2022 |
| 26 | Bolivia | 76% | nothing |
| 27 | Burkina Faso | 76% | 2018, war |
| 28 | South Africa | 76% | nothing |
| 29 | Zimbabwe | 76% | nothing |
| 30 | Uzbekistan | 74% | 1999 |
| 31 | Congo Republic | 73% | 1997, war |
| 32 | Laos | 73% | nothing |
| 33 | Brazil | 72% | nothing |
| 34 | Mauritania | 70% | 2010 |
| 35 | China | 70% | 2008 |
| 36 | Vietnam | 69% | nothing |
| 37 | Syria | 66% | 2011, war |
| 38 | Nicaragua | 66% | nothing |
| 39 | Guinea-Bissau | 64% | 1998 |
| 40 | Liberia | 63% | 2000, war |

## Started in 2005, 1000 runs

| Quantity | Year | Countries | Engine, typical miss | Nothing changes | Trend goes on | Typical pace | Pace of its peers | Made for this quantity | Best | Engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 2025 | 177 | 0.290 | 0.437 | 0.428 | 0.318 | 0.311 | 0.318, “the average since 1870” | engine | wins |
| Life expectancy (years) | 2023 | 177 | 1.624 | 5.219 | 4.199 | 2.507 | 2.222 | – | engine | wins |
| Child deaths (log) | 2023 | 177 | 0.249 | 0.601 | 0.348 | 0.247 | 0.279 | – | “the typical pace” | loses |
| Births per woman (births) | 2023 | 177 | 0.324 | 0.706 | 0.723 | 0.527 | 0.346 | – | engine | wins |
| Population (log) | 2023 | 177 | 0.068 | 0.279 | 0.103 | 0.199 | 0.188 | 0.090, “its people grow older” | engine | wins |
| Carbon per person (log) | 2025 | 176 | 0.406 | 0.461 | 0.639 | 0.463 | 0.370 | – | “the pace of its peers” | loses |
| Liberal democracy (of 1) | 2025 | 177 | 0.084 | 0.084 | 0.191 | 0.132 | 0.146 | – | engine | level |

| Whole range | Miss (CRPS): engine | Typical pace | Pace of its peers | Engine | Truth inside the 80% range: engine | Typical pace | Pace of its peers | Engine with the widths of 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 0.213 | 0.233 | 0.231 | wins | 90% | 84% | 82% | 93% |
| Life expectancy (years) | 1.330 | 1.865 | 1.488 | wins | 94% | 87% | 89% | 86% |
| Child deaths (log) | 0.184 | 0.181 | 0.204 | loses | 84% | 78% | 68% | 77% |
| Births per woman (births) | 0.243 | 0.362 | 0.252 | wins | 76% | 84% | 95% | 74% |
| Population (log) | 0.053 | 0.133 | 0.132 | wins | 84% | 82% | 83% | 76% |
| Carbon per person (log) | 0.286 | 0.324 | 0.270 | loses | 77% | 82% | 91% | 76% |
| Liberal democracy (of 1) | 0.067 | 0.114 | 0.092 | wins | 94% | 41% | 79% | 89% |

| Fighting inside countries | Countries | Happened | Engine expected | Formula expected | AUC engine | AUC formula | AUC record of 20 years | AUC poorest first | As many named as happened: engine | Formula | Record | Poorest | Brier engine | Brier formula | Brier, true rate for all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A new conflict in a state at peace | 152 | 32 | 42.4 | 46.1 | 0.902 | 0.892 | 0.697 | 0.791 | 21 of 32 | 19 | 15 | 12 | 0.105 | 0.121 | 0.166 |
| The same, with countries that were not states yet | 155 | 33 | 43.0 | 46.9 | 0.901 | 0.893 | 0.689 | 0.793 | 21 of 33 | 20 | 15 | 13 | 0.105 | 0.121 | 0.168 |
| Any year of civil war, all states | 173 | 21 | 25.9 | – | 0.874 | – | 0.752 | 0.771 | 11 of 21 | – | 10 | 6 | 0.088 | – | 0.107 |

| The engine’s lead over the better formula, 20 regions drawn again 4000 times | Fitted on | Lead | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- |
| Share of the conflicts among as many countries named | one year at a time | 0.063 | -0.088 to 0.200 | 38.8 in 100 | no |
| AUC | one year at a time | 0.011 | -0.041 to 0.060 | 34.5 in 100 | no |
| Brier | the whole span at once | 0.016 | 0.000 to 0.032 | 2.5 in 100 | yes |

| Every version of the formula | Expected | AUC | As many named as happened | Brier | The engine’s lead in Brier | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| one year at a time | 54.4 | 0.892 | 19 | 0.130 | 0.025 | 0.008 to 0.045 | 0.2 in 100 | yes |
| the whole span at once | 46.1 | 0.885 | 18 | 0.121 | 0.016 | 0.000 to 0.032 | 2.5 in 100 | yes |
| tried: windows of 5 years | 48.6 | 0.894 | – | 0.122 | 0.017 | 0.001 to 0.033 | 2.1 in 100 | yes |
| tried: windows of 10 years | 47.5 | 0.894 | – | 0.121 | 0.016 | 0.000 to 0.031 | 2.4 in 100 | yes |
| tried: windows of 20 years | 47.4 | 0.881 | – | 0.123 | 0.019 | 0.002 to 0.035 | 1.4 in 100 | yes |
| tried: the whole span, from 1950 | 47.4 | 0.881 | – | 0.123 | 0.019 | 0.002 to 0.035 | 1.4 in 100 | yes |
| tried: the whole span, with places not yet states | 44.6 | 0.891 | – | 0.117 | 0.012 | -0.005 to 0.028 | 8.8 in 100 | no |
| tried: the whole span, with countries already fighting | 40.5 | 0.877 | – | 0.126 | 0.021 | 0.004 to 0.039 | 0.8 in 100 | yes |

| Chance given | Countries | Average chance | Happened |
| --- | --- | --- | --- |
| 0%–15% | 67 | 6% | 0 (0%) |
| 15%–30% | 30 | 24% | 6 (20%) |
| 30%–50% | 22 | 40% | 5 (23%) |
| 50%–70% | 21 | 59% | 11 (52%) |
| 70%–100% | 12 | 81% | 10 (83%) |
| All | 152 | 42.4 countries expected | 32 countries |

| World total | In 2005 | Happened | Engine, middle | 80% range | Inside | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total | As often as in the 20 years before | United Nations of 2005, moved to today’s figure for that year | As printed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflicts inside countries | – | 75 | 90 | 62–131 | yes | – | – | – | – | – | 101 | – | – |
| Countries where a conflict began or came back | – | 46 | 53 | 41–69 | yes | – | – | – | – | – | – | – | – |
| Countries with a conflict inside in 2025 | 22 | 33 | 22 | 14–32 | no | – | – | – | – | – | 22 | – | – |
| Years of civil war (all countries added up) | – | 136 | 114 | 74–171 | yes | – | – | – | – | – | 188 | – | – |
| Coups tried | – | 46 | 50 | 33–70 | yes | – | – | – | – | – | 96 | – | – |
| New fights between two states | – | 20 | 17 | 8–32 | yes | – | – | – | – | – | 17 | – | – |
| New wars between two states, 1,000 killed in a year | – | 4 | 5 | 2–11 | yes | – | – | – | – | – | 6 | – | – |
| People in 2023 (billion) | 6.58 | 8.084 | 7.999 | 7.811–8.202 | yes | 6.58 | 8.87 | 9.106 | 8.306 | 7.982, “its people grow older” | – | – | – |
| Income per person in 2025 ($) | 14380 | 21880 | 18760 | 14870–23700 | yes | 14380 | 23870 | 19340 | 18010 | 19440, “the average since 1870” | – | – | – |
| Life expectancy in 2023 (years) | 69.12 | 73.41 | 72.45 | 70.96–73.78 | yes | 69.12 | 74.31 | 73.69 | 72.35 | – | – | – | – |
| Births per woman in 2023 (births) | 2.68 | 2.183 | 2.228 | 1.954–2.567 | yes | 2.68 | 1.855 | 1.799 | 2.054 | – | – | – | – |
| Child deaths in 2023 (in 1,000 births) | 64.84 | 36.26 | 37.67 | 31.09–45.73 | yes | 64.84 | 47.84 | 37.32 | 33.99 | – | – | – | – |
| Liberal democracy in 2025, average of all countries (of 1) | 0.4041 | 0.3732 | 0.4083 | 0.3103–0.5199 | yes | 0.4041 | 0.5296 | 0.4811 | 0.5057 | – | – | – | – |
| Carbon dioxide in 2025 (billion tonnes) | – | 37.73 | 40.14 | 33.96–46.34 | yes | 28.67 | 55.89 | 52.21 | 37.11 | – | – | – | – |
| World energy in 2024 (exajoules) | 460.6 | 636.3 | 627.8 | 548.4–710.9 | yes | 460.6 | 684.4 | – | – | – | – | – | – |
| World oil in 2024 (exajoules) | 169.3 | 199.1 | 211 | 178.8–244.7 | yes | 169.3 | 232.4 | – | – | – | – | – | – |
| Clean share of power in 2025 (%) | 33.13 | 42.61 | 29.51 | 22.43–38.89 | no | 33.13 | 30.38 | – | – | – | – | – | – |
| Warming since 1850 to 1900 in 2025 (°C) | 0.9 | 1.37 | 1.332 | 1.143–1.538 | yes | 0.9 | 1.25 | – | – | 1.268, “as much carbon as at the start” | – | – | – |

| The world year by year | Years | Inside the 80% range | Record below it | Record above it | Average miss: engine | Nothing changes | After 3 years: record; engine | After 5 years: record; engine | After 10 years: record; engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside | 20 | 11 | 0 | 9 | 7.4 | 7.5 | 26; 22 (18–27) | 24; 23 (18–28) | 30; 22 (16–30) |
| The same, among the states of 2005 | 20 | 14 | 0 | 6 | 6.35 | 7.15 | 25; 22 (18–26) | 23; 22 (17–27) | 29; 22 (16–29) |
| Countries with a civil war | 20 | 20 | 0 | 0 | 1.6 | 2.1 | 5; 5 (3–8) | 4; 6 (3–9) | 8; 6 (3–10) |
| People (billion) | 18 | 18 | 0 | 0 | 0.0501 | 0.823 | 6.838; 6.831 (6.822–6.84) | 7.015; 6.999 (6.974–7.02) | 7.463; 7.406 (7.33–7.482) |
| Income per person ($) | 20 | 17 | 0 | 3 | 1540 | 3750 | 15760; 14960 (14360–15520), outside | 16060; 15370 (14440–16290) | 17900; 16450 (14650–18280) |
| Life expectancy (years) | 18 | 18 | 0 | 0 | 0.654 | 2.43 | 70.02; 69.81 (69.47–70.12) | 70.69; 70.22 (69.69–70.73) | 71.98; 71.14 (70.2–72.04) |
| Births per woman (births) | 18 | 18 | 0 | 0 | 0.0737 | 0.195 | 2.66; 2.595 (2.483–2.692) | 2.621; 2.537 (2.378–2.689) | 2.516; 2.411 (2.184–2.664) |
| Child deaths (in 1,000 births) | 18 | 16 | 2 | 0 | 2.54 | 18.2 | 57.09; 59.24 (57.04–61.39) | 52.99; 55.68 (52.68–58.8) | 44.43; 47.8 (42.66–53.24) |
| Carbon dioxide (billion tonnes) | 20 | 20 | 0 | 0 | 1.19 | 5.48 | 30.96; 30.44 (29.59–31.34) | 32.22; 31.66 (30.3–33.09) | 34.3; 34.57 (31.75–37.42) |
| World energy (exajoules) | 19 | 18 | 0 | 1 | 5.69 | 89.9 | 494; 488 (475.1–500.6) | 509.8; 506.5 (485.7–526.9) | 548.5; 551.5 (511.6–591.2) |
| World oil (exajoules) | 19 | 14 | 5 | 0 | 9.87 | 13.8 | 171.7; 176.9 (172–182.3), outside | 173.5; 182 (174.1–190.4), outside | 184.7; 193.5 (177.5–209.5) |
| Clean share of power (%) | 20 | 13 | 1 | 6 | 4.07 | 2.69 | 32.31; 32.54 (31.24–33.99) | 32.54; 32.14 (30.02–34.54) | 33.52; 31.26 (27.14–35.9) |
| Liberal democracy, average of all countries (of 1) | 20 | 20 | 0 | 0 | 0.0114 | 0.00987 | 0.4091; 0.4041 (0.3786–0.4317) | 0.4124; 0.404 (0.366–0.4432) | 0.4118; 0.4027 (0.3468–0.4724) |
| Warming since 1850 to 1900 (°C) | 20 | 20 | 0 | 0 | 0.0195 | 0.238 | 0.96; 0.9572 (0.9317–0.983) | 1; 0.9972 (0.9538–1.041) | 1.123; 1.103 (1.012–1.195) |

| The first three years, 2006 to 2008 | Happened | Engine, middle | 80% range | Inside | Miss (CRPS) | Simple rule, middle | 80% range | Inside | Miss (CRPS) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside, 1st year | 25 | 23 | 19 to 27 | yes | 1.25 | 21 | 18 to 25 | yes | 2.01 |
| The same, 2nd year | 24 | 22 | 19 to 27 | yes | 1.02 | 21 | 18 to 26 | yes | 1.62 |
| The same, 3rd year | 26 | 22 | 18 to 27 | yes | 2.05 | 21 | 17 to 25 | no | 3.29 |
| New conflicts | 11 | 14 | 10 to 21 | yes | 2.01 | 14 | 6 to 21 | yes | 1.58 |
| Coup attempts | 6 | 8 | 5 to 13 | yes | 1.45 | 17 | 8 to 22 | no | 6.68 |
| New famines of 100,000 deaths | 0 | 0 | 0 to 2 | yes | 0.224 | 1 | 0 to 2 | yes | 0.862 |
| New fights between states | 3 | 2 | 1 to 5 | yes | 0.498 | 3 | 1 to 4 | yes | 0.455 |
| New wars between states | 0 | 1 | 0 to 2 | yes | 0.277 | 1 | 0 to 1 | yes | 0.478 |
| Growth of the world, % a year | 4.34 | 2.566 | 1.226 to 3.794 | no | 1.26 | 3.148 | 1.544 to 3.507 | no | 0.995 |
| Carbon dioxide, % more than at the start | 8.015 | 6.177 | 3.237 to 9.355 | yes | 1.06 | 5.821 | -0.05586 to 8.7 | yes | 1.21 |

| How long fighting inside countries lasts | Happened | Engine |
| --- | --- | --- |
| Conflicts over within their first year | 33% | 52% |
| Countries at war that still are three years later | 66% | 43% |

Moved to the engine’s own number of conflicts, the formula scores 0.0129 worse than the engine (Brier). The rest of the lead above is the level, not the ranking.

| Two states that came to fight | Year | Chance given | Rank among all pairs |
| --- | --- | --- | --- |
| IND-PAK | 2013 | 51% | 1 |
| ARM-AZE | 2008 | 37% | 2 |
| ERI-ETH | 2016 | 16% | 3 |
| SDN-SSD | 2012 | 7% | 24 |
| ISR-SYR | 2025 | 7% | 23 |
| DJI-ERI | 2008 | 7% | 34 |
| AFG-PAK | 2024 | 6% | 43 |
| CHN-IND | 2020 | 6% | 75 |
| KHM-THA | 2011 | 4% | 133 |
| GEO-RUS | 2008 | 4% | 144 |
| KGZ-TJK | 2021 | 4% | 173 |
| RUS-UKR | 2014 | 4% | 180 |
| USA-YEM | 2024 | 1% | 355 |
| IRN-ISR | 2018 | 0% | never |
| ISR-YEM | 2025 | 0% | never |

Of the 15 likeliest pairs, 3 fought. Of the 15 pairs that had fought most by then, each fight counting less the longer ago it began, 3 did. The squared misses over all pairs add up to 13.0 for the engine, 14.6 for that count taken as a forecast and 15 for “nobody fights”.

Rebels took power in a country 6 times up to 2024, 6.5 times expected (80% range 3 to 10).

Famines of 100,000 deaths or more up to 2023: 7 began, 4.0 expected (80% range 2 to 7). They killed 2.2 million, against 1.8 million expected. Of the 7 likeliest countries, 2 had one. Of the 7 poorest, 2 did.

| A famine began in | Year | Deaths | Chance given | Rank |
| --- | --- | --- | --- | --- |
| SOM | 2011 | 258000 | 14% | 7 |
| SYR | 2012 | 268000 | 1% | 59 |
| SSD | 2014 | 193000 | 2% | 45 |
| NGA | 2016 | 340000 | 3% | 35 |
| YEM | 2016 | 223000 | 3% | 42 |
| CAF | 2020 | 553000 | 6% | 21 |
| ETH | 2021 | 336000 | 32% | 1 |

Given under 50%, and one came: Tunisia 2013 (17%); Lebanon 2006, war (23%); Ukraine 2014 (25%); Malaysia 2013 (26%); Jordan 2016 (27%); Libya 2011, war (28%); Syria 2011, war (40%); China 2008 (46%); Mauritania 2010 (47%); Tajikistan 2010 (47%); Burkina Faso 2018, war (50%).

Given over 50%, and none came: Guinea (78%); Sierra Leone (71%); Zambia (65%); Eritrea (65%); Liberia (63%); Malawi (63%); Uzbekistan (59%); Zimbabwe (56%); Cambodia (56%); Ghana (53%); Laos (51%); South Africa (51%).

Not scored, because they were not states yet: Palestine (80%, 2006, war); South Sudan (38%, 2011, war); Kosovo (11%, nothing); Montenegro (5%, nothing).

| Rank | Country | Chance of a new conflict | What came |
| --- | --- | --- | --- |
| 1 | Pakistan | 97% | 2006, war |
| 2 | Angola | 94% | 2007 |
| 3 | Central African Republic | 90% | 2006 |
| 4 | Nigeria | 88% | 2009, war |
| 5 | Rwanda | 85% | 2009, war |
| 6 | Cote d'Ivoire | 81% | 2011 |
| 7 | Guinea | 78% | nothing |
| 8 | Niger | 74% | 2007 |
| 9 | Mozambique | 74% | 2013 |
| 10 | Mali | 73% | 2007, war |
| 11 | Sierra Leone | 71% | nothing |
| 12 | Tanzania | 71% | 2020 |
| 13 | Somalia | 68% | 2006, war |
| 14 | Cameroon | 68% | 2015 |
| 15 | Kenya | 66% | 2015 |
| 16 | Zambia | 65% | nothing |
| 17 | Eritrea | 65% | nothing |
| 18 | Senegal | 63% | 2011 |
| 19 | Liberia | 63% | nothing |
| 20 | Malawi | 63% | nothing |
| 21 | Haiti | 62% | 2024, war |
| 22 | Egypt | 60% | 2014 |
| 23 | Benin | 59% | 2022 |
| 24 | Uzbekistan | 59% | nothing |
| 25 | Yemen | 56% | 2008, war |
| 26 | Zimbabwe | 56% | nothing |
| 27 | Cambodia | 56% | nothing |
| 28 | Congo Republic | 54% | 2016 |
| 29 | Ghana | 53% | nothing |
| 30 | Togo | 52% | 2022 |
| 31 | Peru | 52% | 2007 |
| 32 | Laos | 51% | nothing |
| 33 | South Africa | 51% | nothing |
| 34 | Burkina Faso | 50% | 2018, war |
| 35 | Papua New Guinea | 50% | nothing |
| 36 | Guinea-Bissau | 50% | nothing |
| 37 | Morocco | 48% | nothing |
| 38 | Tajikistan | 47% | 2010 |
| 39 | Mauritania | 47% | 2010 |
| 40 | China | 46% | 2008 |

## Started in 2010, 1000 runs

| Quantity | Year | Countries | Engine, typical miss | Nothing changes | Trend goes on | Typical pace | Pace of its peers | Made for this quantity | Best | Engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 2025 | 177 | 0.232 | 0.333 | 0.306 | 0.254 | 0.248 | 0.254, “the average since 1870” | engine | wins |
| Life expectancy (years) | 2023 | 177 | 1.380 | 3.516 | 2.745 | 2.000 | 1.457 | – | engine | wins |
| Child deaths (log) | 2023 | 177 | 0.222 | 0.410 | 0.245 | 0.212 | 0.215 | – | “the typical pace” | loses |
| Births per woman (births) | 2023 | 177 | 0.223 | 0.554 | 0.475 | 0.381 | 0.241 | – | engine | wins |
| Population (log) | 2023 | 177 | 0.044 | 0.192 | 0.072 | 0.135 | 0.132 | 0.060, “its people grow older” | engine | wins |
| Carbon per person (log) | 2025 | 176 | 0.319 | 0.367 | 0.448 | 0.368 | 0.301 | – | “the pace of its peers” | loses |
| Liberal democracy (of 1) | 2025 | 177 | 0.077 | 0.079 | 0.144 | 0.103 | 0.115 | – | engine | level |

| Whole range | Miss (CRPS): engine | Typical pace | Pace of its peers | Engine | Truth inside the 80% range: engine | Typical pace | Pace of its peers | Engine with the widths of 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 0.176 | 0.189 | 0.187 | wins | 93% | 82% | 82% | 94% |
| Life expectancy (years) | 1.005 | 1.514 | 1.135 | wins | 84% | 87% | 89% | 80% |
| Child deaths (log) | 0.160 | 0.149 | 0.156 | loses | 78% | 77% | 75% | 75% |
| Births per woman (births) | 0.172 | 0.256 | 0.190 | wins | 79% | 91% | 93% | 77% |
| Population (log) | 0.035 | 0.093 | 0.093 | wins | 89% | 90% | 90% | 85% |
| Carbon per person (log) | 0.228 | 0.264 | 0.218 | loses | 74% | 80% | 86% | 79% |
| Liberal democracy (of 1) | 0.060 | 0.090 | 0.077 | wins | 89% | 46% | 64% | 85% |

| Fighting inside countries | Countries | Happened | Engine expected | Formula expected | AUC engine | AUC formula | AUC record of 20 years | AUC poorest first | As many named as happened: engine | Formula | Record | Poorest | Brier engine | Brier formula | Brier, true rate for all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A new conflict in a state at peace | 152 | 27 | 27.9 | 33.3 | 0.897 | 0.890 | 0.695 | 0.787 | 17 of 27 | 15 | 12 | 10 | 0.091 | 0.108 | 0.146 |
| The same, with countries that were not states yet | 153 | 28 | 28.1 | 33.8 | 0.895 | 0.891 | 0.684 | 0.791 | 17 of 28 | 16 | 13 | 11 | 0.093 | 0.109 | 0.149 |
| Any year of civil war, all states | 175 | 18 | 19.8 | – | 0.891 | – | 0.769 | 0.758 | 11 of 18 | – | 6 | 4 | 0.061 | – | 0.092 |

| The engine’s lead over the better formula, 20 regions drawn again 4000 times | Fitted on | Lead | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- |
| Share of the conflicts among as many countries named | the whole span at once | 0.074 | -0.100 to 0.313 | 25.6 in 100 | no |
| AUC | one year at a time | 0.007 | -0.057 to 0.062 | 39.0 in 100 | no |
| Brier | the whole span at once | 0.017 | -0.002 to 0.036 | 3.8 in 100 | no |

| Every version of the formula | Expected | AUC | As many named as happened | Brier | The engine’s lead in Brier | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| one year at a time | 40.7 | 0.890 | 14 | 0.112 | 0.022 | -0.002 to 0.047 | 3.6 in 100 | no |
| the whole span at once | 33.3 | 0.886 | 15 | 0.108 | 0.017 | -0.002 to 0.036 | 3.8 in 100 | no |
| tried: windows of 5 years | 36.5 | 0.890 | – | 0.108 | 0.018 | -0.003 to 0.039 | 5.0 in 100 | no |
| tried: windows of 10 years | 34.3 | 0.889 | – | 0.107 | 0.017 | -0.002 to 0.035 | 4.2 in 100 | no |
| tried: windows of 20 years | 34.2 | 0.886 | – | 0.108 | 0.017 | -0.002 to 0.037 | 4.3 in 100 | no |
| tried: the whole span, from 1950 | 33.7 | 0.883 | – | 0.108 | 0.017 | -0.002 to 0.036 | 4.1 in 100 | no |
| tried: the whole span, with places not yet states | 32.1 | 0.897 | – | 0.104 | 0.013 | -0.004 to 0.030 | 6.3 in 100 | no |
| tried: the whole span, with countries already fighting | 31.2 | 0.872 | – | 0.114 | 0.023 | 0.004 to 0.043 | 0.9 in 100 | yes |

| Chance given | Countries | Average chance | Happened |
| --- | --- | --- | --- |
| 0%–15% | 89 | 5% | 3 (3%) |
| 15%–30% | 27 | 21% | 4 (15%) |
| 30%–50% | 23 | 37% | 9 (39%) |
| 50%–70% | 8 | 58% | 6 (75%) |
| 70%–100% | 5 | 84% | 5 (100%) |
| All | 152 | 27.9 countries expected | 27 countries |

| World total | In 2010 | Happened | Engine, middle | 80% range | Inside | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total | As often as in the 20 years before | United Nations of 2010, moved to today’s figure for that year | As printed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflicts inside countries | – | 58 | 53 | 35–80 | yes | – | – | – | – | – | 71.25 | – | – |
| Countries where a conflict began or came back | – | 40 | 37 | 26–50 | yes | – | – | – | – | – | – | – | – |
| Countries with a conflict inside in 2025 | 24 | 33 | 21 | 14–30 | no | – | – | – | – | – | 24 | – | – |
| Years of civil war (all countries added up) | – | 110 | 76 | 46–117 | yes | – | – | – | – | – | 117.8 | – | – |
| Coups tried | – | 35 | 27 | 17–41 | yes | – | – | – | – | – | 57 | – | – |
| New fights between two states | – | 17 | 11 | 5–21 | yes | – | – | – | – | – | 9.75 | – | – |
| New wars between two states, 1,000 killed in a year | – | 4 | 3 | 1–8 | yes | – | – | – | – | – | 3 | – | – |
| People in 2023 (billion) | 7.015 | 8.084 | 8.107 | 8.028–8.197 | yes | 7.015 | 8.546 | 8.621 | 8.215 | 8.117, “its people grow older” | – | – | – |
| Income per person in 2025 ($) | 16060 | 21880 | 19600 | 16780–23100 | yes | 16060 | 25100 | 20620 | 19860 | 20230, “the average since 1870” | – | – | – |
| Life expectancy in 2023 (years) | 70.69 | 73.41 | 73.54 | 72.74–74.35 | yes | 70.69 | 74.51 | 74.08 | 73.29 | – | – | – | – |
| Births per woman in 2023 (births) | 2.621 | 2.183 | 2.299 | 2.116–2.521 | yes | 2.621 | 2.082 | 1.984 | 2.222 | – | – | – | – |
| Child deaths in 2023 (in 1,000 births) | 52.99 | 36.26 | 33.81 | 27.89–41.23 | yes | 52.99 | 39.99 | 34.73 | 32.54 | – | – | – | – |
| Liberal democracy in 2025, average of all countries (of 1) | 0.4124 | 0.3732 | 0.4161 | 0.3313–0.5054 | yes | 0.4124 | 0.4848 | 0.4529 | 0.4718 | – | – | – | – |
| Carbon dioxide in 2025 (billion tonnes) | – | 37.73 | 39.43 | 34.99–44.25 | yes | 32.22 | 54.49 | 44.62 | 38.22 | – | – | – | – |
| World energy in 2024 (exajoules) | 509.8 | 636.3 | 613.5 | 553.7–676.2 | yes | 509.8 | 669.9 | – | – | – | – | – | – |
| World oil in 2024 (exajoules) | 173.5 | 199.1 | 192.7 | 172.1–215.1 | yes | 173.5 | 205.2 | – | – | – | – | – | – |
| Clean share of power in 2025 (%) | 32.54 | 42.61 | 30.15 | 25–36.63 | no | 32.54 | 30.1 | – | – | – | – | – | – |
| Warming since 1850 to 1900 in 2025 (°C) | 1 | 1.37 | 1.337 | 1.189–1.493 | yes | 1 | 1.262 | – | – | 1.306, “as much carbon as at the start” | – | – | – |

| The world year by year | Years | Inside the 80% range | Record below it | Record above it | Average miss: engine | Nothing changes | After 3 years: record; engine | After 5 years: record; engine | After 10 years: record; engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside | 15 | 2 | 0 | 13 | 9 | 7.13 | 26; 23 (19–27) | 30; 23 (18–27), outside | 35; 22 (16–29), outside |
| The same, among the states of 2010 | 15 | 5 | 0 | 10 | 8 | 6.8 | 25; 22 (19–27) | 29; 22 (18–27), outside | 34; 22 (16–28), outside |
| Countries with a civil war | 15 | 13 | 0 | 2 | 2.47 | 3.33 | 6; 5 (3–8) | 8; 5 (2–8) | 6; 5 (2–9) |
| People (billion) | 13 | 13 | 0 | 0 | 0.00969 | 0.605 | 7.285; 7.28 (7.272–7.286) | 7.463; 7.454 (7.436–7.469) | 7.88; 7.874 (7.816–7.927) |
| Income per person ($) | 15 | 15 | 0 | 0 | 1080 | 2930 | 17150; 16720 (16010–17510) | 17900; 17160 (16200–18310) | 18820; 18380 (16600–20600) |
| Life expectancy (years) | 13 | 11 | 2 | 0 | 0.31 | 1.43 | 71.55; 71.43 (71.13–71.69) | 71.98; 71.88 (71.47–72.26) | 72.2; 72.95 (72.27–73.62), outside |
| Births per woman (births) | 13 | 13 | 0 | 0 | 0.0536 | 0.201 | 2.561; 2.539 (2.46–2.611) | 2.516; 2.486 (2.372–2.594) | 2.274; 2.365 (2.209–2.549) |
| Child deaths (in 1,000 births) | 13 | 13 | 0 | 0 | 0.975 | 10.4 | 47.12; 47.6 (45.53–49.95) | 44.43; 44.41 (41.2–48.04) | 38.79; 37.43 (32.14–43.39) |
| Carbon dioxide (billion tonnes) | 15 | 13 | 1 | 1 | 1.23 | 3.07 | 34.14; 33.89 (32.8–34.99) | 34.3; 34.97 (33.3–36.51) | 34.23; 37.37 (34.54–40.38), outside |
| World energy (exajoules) | 14 | 14 | 0 | 0 | 7.31 | 62.2 | 538.6; 534.6 (518.8–550.8) | 548.5; 550.4 (526.7–573.8) | 568.8; 587.7 (545.9–629.1) |
| World oil (exajoules) | 14 | 14 | 0 | 0 | 4.02 | 13.6 | 179.7; 179.1 (173.3–184.9) | 184.7; 182.6 (173.7–190.5) | 176.8; 189 (174.4–204.9) |
| Clean share of power (%) | 15 | 5 | 1 | 9 | 4.89 | 3.67 | 32.29; 32.03 (30.86–33.34) | 33.52; 31.69 (29.78–33.86) | 37.9; 30.87 (27.26–35.2), outside |
| Liberal democracy, average of all countries (of 1) | 15 | 15 | 0 | 0 | 0.0144 | 0.0127 | 0.4116; 0.4122 (0.3861–0.4379) | 0.4118; 0.4133 (0.3751–0.4504) | 0.4002; 0.4136 (0.3513–0.4828) |
| Warming since 1850 to 1900 (°C) | 15 | 15 | 0 | 0 | 0.0212 | 0.197 | 1.074; 1.063 (1.035–1.091) | 1.123; 1.107 (1.06–1.154) | 1.247; 1.22 (1.123–1.317) |

| The first three years, 2011 to 2013 | Happened | Engine, middle | 80% range | Inside | Miss (CRPS) | Simple rule, middle | 80% range | Inside | Miss (CRPS) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside, 1st year | 28 | 23 | 21 to 27 | no | 3.15 | 23 | 20 to 27 | no | 2.94 |
| The same, 2nd year | 23 | 23 | 19 to 27 | yes | 0.634 | 24 | 20 to 27 | yes | 0.721 |
| The same, 3rd year | 26 | 23 | 19 to 27 | yes | 1.85 | 23 | 19 to 28 | yes | 1.70 |
| New conflicts | 13 | 11 | 7 to 16 | yes | 1.22 | 15 | 9 to 21 | yes | 1.08 |
| Coup attempts | 8 | 6 | 3 to 10 | yes | 1.10 | 13 | 6 to 22 | yes | 2.59 |
| New famines of 100,000 deaths | 2 | 0 | 0 to 1 | no | 1.21 | 1 | 0 to 2 | yes | 0.688 |
| New fights between states | 4 | 2 | 0 to 4 | yes | 1.11 | 2 | 1 to 4 | yes | 0.957 |
| New wars between states | 0 | 0 | 0 to 2 | yes | 0.268 | 1 | 0 to 1 | yes | 0.419 |
| Growth of the world, % a year | 3.449 | 2.593 | 1.139 to 4.112 | yes | 0.509 | 3.231 | 1.72 to 4.393 | yes | 0.203 |
| Carbon dioxide, % more than at the start | 5.949 | 5.188 | 1.783 to 8.632 | yes | 0.689 | 5.846 | 1.432 to 10.34 | yes | 0.730 |

| How long fighting inside countries lasts | Happened | Engine |
| --- | --- | --- |
| Conflicts over within their first year | 28% | 48% |
| Countries at war that still are three years later | 70% | 44% |

Moved to the engine’s own number of conflicts, the formula scores 0.0173 worse than the engine (Brier). The rest of the lead above is the level, not the ranking.

| Two states that came to fight | Year | Chance given | Rank among all pairs |
| --- | --- | --- | --- |
| ARM-AZE | 2012 | 44% | 1 |
| IND-PAK | 2013 | 17% | 3 |
| ERI-ETH | 2016 | 9% | 6 |
| SDN-SSD | 2012 | 5% | 18 |
| ISR-SYR | 2025 | 5% | 38 |
| CHN-IND | 2020 | 4% | 75 |
| AFG-PAK | 2024 | 4% | 74 |
| KHM-THA | 2011 | 3% | 150 |
| KGZ-TJK | 2021 | 3% | 172 |
| RUS-UKR | 2014 | 2% | 191 |
| USA-YEM | 2024 | 2% | 248 |
| IRN-ISR | 2018 | 0% | never |
| ISR-YEM | 2025 | 0% | never |

Of the 13 likeliest pairs, 3 fought. Of the 13 pairs that had fought most by then, each fight counting less the longer ago it began, 3 did. The squared misses over all pairs add up to 11.7 for the engine, 12.6 for that count taken as a forecast and 13 for “nobody fights”.

Rebels took power in a country 6 times up to 2024, 3.4 times expected (80% range 1 to 6).

Famines of 100,000 deaths or more up to 2023: 7 began, 2.2 expected (80% range 0 to 4). They killed 2.2 million, against 1.0 million expected. Of the 7 likeliest countries, 2 had one. Of the 7 poorest, 2 did.

| A famine began in | Year | Deaths | Chance given | Rank |
| --- | --- | --- | --- | --- |
| SOM | 2011 | 258000 | 19% | 1 |
| SYR | 2012 | 268000 | 0% | 58 |
| SSD | 2014 | 193000 | 2% | 30 |
| NGA | 2016 | 340000 | 1% | 41 |
| YEM | 2016 | 223000 | 3% | 25 |
| CAF | 2020 | 553000 | 3% | 22 |
| ETH | 2021 | 336000 | 18% | 2 |

Given under 50%, and one came: Tunisia 2013 (9%); Lebanon 2014, war (12%); Ukraine 2014 (14%); Malaysia 2013 (15%); Libya 2011, war (17%); Jordan 2016 (19%); Syria 2011, war (30%); Togo 2022 (30%); Burkina Faso 2018, war (33%); Indonesia 2018 (33%); Haiti 2024, war (35%); Senegal 2011 (36%); Congo Republic 2016 (36%); Benin 2022 (42%); Egypt 2014 (42%); Kenya 2015 (47%).

Given over 50%, and none came: Guinea (55%); Nepal (51%).

Not scored, because they were not states yet: Palestine (71%, 2011, war); South Sudan (27%, 2011, war).

| Rank | Country | Chance of a new conflict | What came |
| --- | --- | --- | --- |
| 1 | Nigeria | 93% | 2011, war |
| 2 | Angola | 93% | 2016 |
| 3 | DR Congo | 88% | 2011, war |
| 4 | Niger | 76% | 2015 |
| 5 | Bangladesh | 72% | 2016 |
| 6 | Burundi | 70% | 2014 |
| 7 | Mali | 68% | 2012, war |
| 8 | Cameroon | 55% | 2015 |
| 9 | Guinea | 55% | nothing |
| 10 | Mozambique | 54% | 2013 |
| 11 | Tanzania | 54% | 2020 |
| 12 | Cote d'Ivoire | 54% | 2011 |
| 13 | Nepal | 51% | nothing |
| 14 | China | 49% | nothing |
| 15 | Kenya | 47% | 2015 |
| 16 | Sierra Leone | 45% | nothing |
| 17 | Zambia | 43% | nothing |
| 18 | Egypt | 42% | 2014 |
| 19 | Benin | 42% | 2022 |
| 20 | Liberia | 41% | nothing |
| 21 | Malawi | 40% | nothing |
| 22 | Eritrea | 40% | nothing |
| 23 | Cambodia | 39% | nothing |
| 24 | Uzbekistan | 37% | nothing |
| 25 | Congo Republic | 36% | 2016 |
| 26 | Senegal | 36% | 2011 |
| 27 | Haiti | 35% | 2024, war |
| 28 | Zimbabwe | 34% | nothing |
| 29 | Indonesia | 33% | 2018 |
| 30 | Laos | 33% | nothing |
| 31 | Burkina Faso | 33% | 2018, war |
| 32 | Guinea-Bissau | 33% | nothing |
| 33 | Morocco | 32% | nothing |
| 34 | South Africa | 31% | nothing |
| 35 | Ghana | 31% | nothing |
| 36 | Togo | 30% | 2022 |
| 37 | Syria | 30% | 2011, war |
| 38 | Madagascar | 28% | nothing |
| 39 | Papua New Guinea | 28% | nothing |
| 40 | Djibouti | 28% | nothing |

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
