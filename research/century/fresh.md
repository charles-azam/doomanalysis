# Other starts, the same outcomes

Written by `scripts/century/replay.ts`. A typical miss is the average distance between the middle of the runs and what happened.
Every start ends in 2025, so these share most of their years and outcomes with the starts of 1980, 1990 and 2000. They are no blind test. The last correction of the engine was made with these scores in view.
The formula is a logistic regression on income, population, years of conflict in the last 20 and liberal democracy (`scripts/century/rival.py`). The formula is fitted in two ways: one year at a time, with the chance held to the end, and on whole spans as long as the test that end by the start. From 1985 the second has nothing to learn from: the record holds no earlier span of 40 years. On every score the engine meets the better of the two. Six more versions were tried. Against the best of all versions, chosen after the fact, the engine’s chances are closer beyond luck from 1985, closer from 2005 and 2010, which could be luck, no closer from 1995. From 2010 the best version scores 0.104 and the engine 0.090, where 0 is perfect.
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

On the world’s totals the simple forecasts are added up over countries and set against the engine’s middle, 44 times. Closer than the engine: “the pace of its peers” in 12 of 28, “the trend goes on” in 10, “the typical pace” in 10 of 28, “nothing changes” in 7, “the average since 1870” in 4 of 4, “its people grow older” in 0 of 4 and “as much carbon as at the start” in 0 of 4. The engine is closer than each of them in 17. “The average since 1870” is closer on income from all four starts. “The typical pace” is closer on child deaths from all four starts. “Nothing changes” is closer on democracy from three of four starts. “Nothing changes” is closer on clean power from all four starts.

Conflicts and wars are set against a count that goes on as over the 20 years before the start, and countries in conflict against the number at the start. The engine is closer 8 times out of 20, the simple count 9. Coups are left out: the rule that sets their level was kept after seeing these totals.

New conflicts among the first countries named, engine / formula. The page leads with as many as really happened.

| Countries named | From 1985 | From 1995 | From 2005 | From 2010 |
| --- | --- | --- | --- | --- |
| 10 | 9 / 9 | 8 / 9 | 9 / 8 | 10 / 6 |
| 20 | 16 / 14 | 15 / 14 | 14 / 12 | 14 / 10 |
| 25 | 19 / 18 | 20 / 17 | 17 / 14 | 15 / 14 |
| 30 | 22 / 22 | 23 / 22 | 20 / 17 | 18 / 16 |
| 35 | 27 / 25 | 25 / 25 | 22 / 22 | 19 / 19 |
| 40 | 32 / 27 | 28 / 28 | 25 / 23 | 21 / 21 |
| 50 | 38 / 35 | 32 / 33 | 26 / 26 | 21 / 23 |
| As many as happened | 38 / 35 of 50 | 29 / 29 of 43 | 21 / 19 of 32 | 16 / 15 of 27 |

## What the corrections do

The engine uses the wider ranges and no shift. The wider ranges take the share of countries inside from 72% to 84% and change the typical miss by +1.3%. What each shift adds to the miss of what it shifts, over 5 starts, and without the start it helps most: growth +6.1% and +7.1%, carbon 0.0% and 0.0%, child deaths +3.1% and +4.0%, births +5.5% and +6.3%, life expectancy +1.0% and +1.4%, new conflicts +1.6% and +2.7% and conflicts that become wars +3.5% and +4.1%. A shift would have to take 3% off without that start. None does.

| Started in 1995, 250 runs each | Income per person (log) | Life expectancy (years) | Child deaths (log) | Births per woman (births) | Population (log) | Carbon per person (log) | Liberal democracy (of 1) | New conflicts (Brier) | Wars (Brier) | Violence: totals of the world inside, of 7 | The rest: totals of the world inside, of 11 | People in 2023 (billion) | Income per person in 2025 ($) | Life expectancy in 2023 (years) | Births per woman in 2023 (births) | Child deaths in 2023 (in 1,000 births) | Carbon dioxide in 2025 (billion tonnes) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nothing learned from the past | 0.451 | 2.259 | 0.356 | 0.399 | 0.121 | 0.475 | 0.104 | 0.144 | 0.103 | 5 | 9 | 7.981 | 16960 | 72.21 | 2.256 | 46.49 | 37.91 |
| Wider ranges, as the engine runs | 0.450 | 2.316 | 0.358 | 0.398 | 0.124 | 0.487 | 0.106 | 0.144 | 0.102 | 5 | 10 | 7.943 | 17010 | 71.7 | 2.258 | 47.09 | 37.99 |
| Wider ranges and all seven shifts | 0.515 | 2.319 | 0.360 | 0.440 | 0.128 | 0.484 | 0.107 | 0.148 | 0.112 | 4 | 10 | 7.839 | 15190 | 71.78 | 2.14 | 47.8 | 34.93 |
| Wider ranges and the shift of growth | 0.511 | 2.323 | 0.358 | 0.398 | 0.124 | 0.483 | 0.106 | 0.146 | 0.103 | 5 | 10 | 7.942 | 15180 | 71.67 | 2.258 | 47.04 | 35.33 |
| of carbon | 0.450 | 2.316 | 0.358 | 0.398 | 0.124 | 0.487 | 0.106 | 0.144 | 0.102 | 5 | 10 | 7.943 | 17010 | 71.7 | 2.258 | 47.09 | 37.99 |
| of child deaths | 0.450 | 2.315 | 0.359 | 0.397 | 0.124 | 0.487 | 0.106 | 0.144 | 0.102 | 5 | 10 | 7.943 | 17010 | 71.7 | 2.258 | 47.43 | 37.99 |
| of births | 0.449 | 2.314 | 0.358 | 0.440 | 0.127 | 0.487 | 0.106 | 0.144 | 0.102 | 5 | 9 | 7.841 | 17090 | 71.71 | 2.142 | 47.42 | 37.52 |
| of life expectancy | 0.450 | 2.308 | 0.357 | 0.398 | 0.124 | 0.487 | 0.106 | 0.144 | 0.102 | 5 | 10 | 7.949 | 17010 | 71.84 | 2.258 | 46.97 | 38.02 |
| of new conflicts | 0.453 | 2.314 | 0.358 | 0.398 | 0.124 | 0.487 | 0.107 | 0.148 | 0.105 | 5 | 10 | 7.943 | 17010 | 71.7 | 2.258 | 47.14 | 37.86 |
| of conflicts that become wars | 0.453 | 2.322 | 0.360 | 0.398 | 0.124 | 0.488 | 0.106 | 0.145 | 0.108 | 4 | 10 | 7.94 | 17000 | 71.68 | 2.258 | 47.07 | 37.96 |
| What happened | – | – | – | – | – | – | – | – | – | – | – | 8.084 | 21880 | 73.41 | 2.183 | 36.26 | 37.73 |

| Started in 2005, 250 runs each | Income per person (log) | Life expectancy (years) | Child deaths (log) | Births per woman (births) | Population (log) | Carbon per person (log) | Liberal democracy (of 1) | New conflicts (Brier) | Wars (Brier) | Violence: totals of the world inside, of 7 | The rest: totals of the world inside, of 11 | People in 2023 (billion) | Income per person in 2025 ($) | Life expectancy in 2023 (years) | Births per woman in 2023 (births) | Child deaths in 2023 (in 1,000 births) | Carbon dioxide in 2025 (billion tonnes) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nothing learned from the past | 0.292 | 1.671 | 0.251 | 0.322 | 0.067 | 0.405 | 0.081 | 0.106 | 0.087 | 7 | 10 | 8.01 | 18750 | 72.75 | 2.224 | 37.66 | 39.95 |
| Wider ranges, as the engine runs | 0.292 | 1.676 | 0.254 | 0.320 | 0.068 | 0.414 | 0.085 | 0.105 | 0.087 | 7 | 10 | 7.995 | 18870 | 72.52 | 2.233 | 38.07 | 40.04 |
| Wider ranges and all seven shifts | 0.291 | 1.675 | 0.264 | 0.335 | 0.070 | 0.415 | 0.085 | 0.107 | 0.087 | 7 | 10 | 7.971 | 18970 | 72.62 | 2.179 | 36.78 | 40.01 |
| Wider ranges and the shift of growth | 0.291 | 1.675 | 0.254 | 0.320 | 0.068 | 0.415 | 0.085 | 0.105 | 0.087 | 7 | 10 | 7.995 | 18980 | 72.52 | 2.233 | 38.07 | 40.16 |
| of carbon | 0.292 | 1.676 | 0.254 | 0.320 | 0.068 | 0.414 | 0.085 | 0.105 | 0.087 | 7 | 10 | 7.995 | 18870 | 72.52 | 2.233 | 38.07 | 40.04 |
| of child deaths | 0.292 | 1.675 | 0.264 | 0.320 | 0.068 | 0.414 | 0.085 | 0.105 | 0.087 | 7 | 10 | 7.995 | 18870 | 72.54 | 2.233 | 36.67 | 40.04 |
| of births | 0.292 | 1.676 | 0.254 | 0.335 | 0.070 | 0.414 | 0.085 | 0.105 | 0.087 | 7 | 10 | 7.968 | 18900 | 72.52 | 2.179 | 38.21 | 39.86 |
| of life expectancy | 0.292 | 1.679 | 0.254 | 0.320 | 0.068 | 0.414 | 0.085 | 0.105 | 0.087 | 7 | 10 | 7.999 | 18870 | 72.6 | 2.233 | 38.05 | 40.06 |
| of new conflicts | 0.292 | 1.676 | 0.254 | 0.320 | 0.068 | 0.414 | 0.085 | 0.108 | 0.087 | 7 | 10 | 7.995 | 18830 | 72.52 | 2.233 | 38.07 | 40.04 |
| of conflicts that become wars | 0.292 | 1.675 | 0.253 | 0.320 | 0.068 | 0.414 | 0.085 | 0.105 | 0.087 | 7 | 10 | 7.996 | 18870 | 72.52 | 2.233 | 38.07 | 40.04 |
| What happened | – | – | – | – | – | – | – | – | – | – | – | 8.084 | 21880 | 73.41 | 2.183 | 36.26 | 37.73 |

| Started in 2010, 250 runs each | Income per person (log) | Life expectancy (years) | Child deaths (log) | Births per woman (births) | Population (log) | Carbon per person (log) | Liberal democracy (of 1) | New conflicts (Brier) | Wars (Brier) | Violence: totals of the world inside, of 7 | The rest: totals of the world inside, of 11 | People in 2023 (billion) | Income per person in 2025 ($) | Life expectancy in 2023 (years) | Births per woman in 2023 (births) | Child deaths in 2023 (in 1,000 births) | Carbon dioxide in 2025 (billion tonnes) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nothing learned from the past | 0.229 | 1.406 | 0.222 | 0.223 | 0.044 | 0.323 | 0.076 | 0.090 | 0.061 | 6 | 10 | 8.114 | 19540 | 73.59 | 2.32 | 34.07 | 39.38 |
| Wider ranges, as the engine runs | 0.229 | 1.409 | 0.223 | 0.222 | 0.044 | 0.325 | 0.078 | 0.090 | 0.060 | 6 | 10 | 8.107 | 19550 | 73.59 | 2.314 | 34.24 | 39.25 |
| Wider ranges and all seven shifts | 0.227 | 1.457 | 0.260 | 0.222 | 0.044 | 0.332 | 0.078 | 0.091 | 0.060 | 5 | 10 | 8.112 | 20890 | 73.74 | 2.315 | 32.04 | 40.86 |
| Wider ranges and the shift of growth | 0.227 | 1.411 | 0.223 | 0.222 | 0.044 | 0.332 | 0.078 | 0.090 | 0.060 | 6 | 10 | 8.107 | 20840 | 73.59 | 2.313 | 34.18 | 40.79 |
| of carbon | 0.229 | 1.409 | 0.223 | 0.222 | 0.044 | 0.325 | 0.078 | 0.090 | 0.060 | 6 | 10 | 8.107 | 19550 | 73.59 | 2.314 | 34.24 | 39.25 |
| of child deaths | 0.229 | 1.408 | 0.258 | 0.222 | 0.044 | 0.325 | 0.078 | 0.090 | 0.060 | 6 | 10 | 8.106 | 19550 | 73.6 | 2.314 | 32.09 | 39.23 |
| of births | 0.229 | 1.409 | 0.223 | 0.222 | 0.044 | 0.325 | 0.078 | 0.090 | 0.060 | 6 | 10 | 8.109 | 19540 | 73.58 | 2.315 | 34.23 | 39.26 |
| of life expectancy | 0.229 | 1.456 | 0.223 | 0.221 | 0.044 | 0.325 | 0.078 | 0.090 | 0.060 | 6 | 10 | 8.11 | 19550 | 73.72 | 2.314 | 34.21 | 39.28 |
| of new conflicts | 0.228 | 1.408 | 0.223 | 0.221 | 0.044 | 0.325 | 0.078 | 0.091 | 0.060 | 6 | 10 | 8.107 | 19580 | 73.59 | 2.314 | 34.24 | 39.24 |
| of conflicts that become wars | 0.229 | 1.411 | 0.223 | 0.222 | 0.044 | 0.325 | 0.078 | 0.090 | 0.060 | 5 | 10 | 8.107 | 19560 | 73.59 | 2.314 | 34.23 | 39.26 |
| What happened | – | – | – | – | – | – | – | – | – | – | – | 8.084 | 21880 | 73.41 | 2.183 | 36.26 | 37.73 |

## Started in 1985, 1000 runs

| Quantity | Year | Countries | Engine, typical miss | Nothing changes | Trend goes on | Typical pace | Pace of its peers | Made for this quantity | Best | Engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 2025 | 177 | 0.444 | 0.732 | 0.692 | 0.522 | 0.483 | 0.487, “the average since 1870” | engine | wins |
| Life expectancy (years) | 2023 | 177 | 3.151 | 10.600 | 8.542 | 5.536 | 3.211 | – | engine | level |
| Child deaths (log) | 2023 | 177 | 0.388 | 1.322 | 0.698 | 0.402 | 0.582 | – | engine | wins |
| Births per woman (births) | 2023 | 177 | 0.447 | 1.887 | 1.391 | 0.801 | 0.780 | – | engine | wins |
| Population (log) | 2023 | 177 | 0.186 | 0.626 | 0.341 | 0.431 | 0.391 | 0.247, “its people grow older” | engine | wins |
| Carbon per person (log) | 2025 | 170 | 0.600 | 0.732 | 1.625 | 1.002 | 0.766 | – | engine | wins |
| Liberal democracy (of 1) | 2025 | 177 | 0.181 | 0.166 | 0.213 | 0.159 | 0.158 | – | “the pace of its peers” | loses |

| Whole range | Miss (CRPS): engine | Typical pace | Pace of its peers | Engine | Truth inside the 80% range: engine | Typical pace | Pace of its peers | Engine with the widths of 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 0.321 | 0.369 | 0.356 | wins | 90% | 74% | 75% | 89% |
| Life expectancy (years) | 2.242 | 3.685 | 2.381 | wins | 69% | 86% | 91% | 72% |
| Child deaths (log) | 0.270 | 0.273 | 0.420 | level | 80% | 87% | 57% | 85% |
| Births per woman (births) | 0.329 | 0.557 | 0.529 | wins | 64% | 86% | 94% | 68% |
| Population (log) | 0.143 | 0.307 | 0.284 | wins | 55% | 58% | 59% | 67% |
| Carbon per person (log) | 0.434 | 0.730 | 0.495 | wins | 71% | 51% | 82% | 74% |
| Liberal democracy (of 1) | 0.145 | 0.122 | 0.124 | loses | 51% | 73% | 66% | 60% |

| Fighting inside countries | Countries | Happened | Engine expected | Formula expected | AUC engine | AUC formula | AUC record of 20 years | AUC poorest first | As many named as happened: engine | Formula | Record | Poorest | Brier engine | Brier formula | Brier, true rate for all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A new conflict in a state at peace | 124 | 50 | 57.9 | 68.2 | 0.872 | 0.818 | 0.599 | 0.775 | 38 of 50 | 35 | 32 | 32 | 0.149 | 0.193 | 0.241 |
| The same, with countries that were not states yet | 150 | 62 | 64.7 | 82.7 | 0.827 | 0.808 | 0.577 | 0.755 | 44 of 62 | 42 | 40 | 39 | 0.168 | 0.198 | 0.242 |
| Any year of civil war, all states | 151 | 38 | 55.5 | – | 0.878 | – | 0.746 | 0.716 | 25 of 38 | – | 25 | 16 | 0.133 | – | 0.188 |

| The engine’s lead over the better formula, 19 regions drawn again 4000 times | Fitted on | Lead | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- |
| Share of the conflicts among as many countries named | one year at a time | 0.060 | -0.026 to 0.161 | 11.3 in 100 | no |
| AUC | one year at a time | 0.054 | 0.008 to 0.102 | 1.1 in 100 | yes |
| Brier | one year at a time | 0.044 | 0.019 to 0.075 | 0.0 in 100 | yes |

| Every version of the formula | Expected | AUC | As many named as happened | Brier | The engine’s lead in Brier | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| one year at a time | 68.2 | 0.818 | 35 | 0.193 | 0.044 | 0.019 to 0.075 | 0.0 in 100 | yes |
| tried: windows of 5 years | 67.0 | 0.814 | – | 0.191 | 0.042 | 0.014 to 0.074 | 0.1 in 100 | yes |
| tried: windows of 10 years | 66.4 | 0.814 | – | 0.191 | 0.041 | 0.013 to 0.072 | 0.1 in 100 | yes |
| tried: windows of 20 years | 66.2 | 0.828 | – | 0.185 | 0.036 | 0.010 to 0.064 | 0.4 in 100 | yes |

| Chance given | Countries | Average chance | Happened |
| --- | --- | --- | --- |
| 0%–15% | 17 | 8% | 0 (0%) |
| 15%–30% | 30 | 23% | 2 (7%) |
| 30%–50% | 24 | 40% | 9 (38%) |
| 50%–70% | 19 | 61% | 13 (68%) |
| 70%–100% | 34 | 84% | 26 (76%) |
| All | 124 | 57.9 countries expected | 50 countries |

| World total | In 1985 | Happened | Engine, middle | 80% range | Inside | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total | As often as in the 20 years before | United Nations of 1985, moved to today’s figure for that year | As printed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflicts inside countries | – | 176 | 128 | 89–184 | yes | – | – | – | – | – | 134 | – | – |
| Countries where a conflict began or came back | – | 77 | 80 | 60–102 | yes | – | – | – | – | – | – | – | – |
| Countries with a conflict inside in 2025 | 27 | 33 | 38 | 24–57 | yes | – | – | – | – | – | 27 | – | – |
| Years of civil war (all countries added up) | – | 324 | 487 | 274–839 | yes | – | – | – | – | – | 288 | – | – |
| Coups tried | – | 142 | 202 | 129–311 | yes | – | – | – | – | – | 332 | – | – |
| New fights between two states | – | 37 | 58 | 40–81 | no | – | – | – | – | – | 54 | – | – |
| New wars between two states, 1,000 killed in a year | – | 10 | 24 | 16–36 | no | – | – | – | – | – | 22 | – | – |
| People in 2023 (billion) | 4.864 | 8.084 | 8.384 | 8.073–8.703 | yes | 4.864 | 10.81 | 11.42 | 7.809 | 8.581, “its people grow older” | – | – | – |
| Income per person in 2025 ($) | 10600 | 21880 | 18840 | 11600–30500 | yes | 10600 | 28480 | 23300 | 21200 | 18850, “the average since 1870” | – | – | – |
| Life expectancy in 2023 (years) | 63.76 | 73.41 | 72.62 | 71.32–73.93 | yes | 63.76 | 80.82 | 77.14 | 72.81 | – | – | – | – |
| Births per woman in 2023 (births) | 3.619 | 2.183 | 2.384 | 2.175–2.604 | yes | 3.619 | 2.188 | 1.924 | 2.095 | – | – | – | – |
| Child deaths in 2023 (in 1,000 births) | 109.1 | 36.26 | 44.44 | 33.58–59.09 | yes | 109.1 | 77.78 | 36.98 | 30.06 | – | – | – | – |
| Liberal democracy in 2025, average of all countries (of 1) | 0.2446 | 0.3732 | 0.2432 | 0.2242–0.2642 | no | 0.2446 | 0.3024 | 0.2606 | 0.3151 | – | – | – | – |
| Carbon dioxide in 2025 (billion tonnes) | – | 37.73 | 36.71 | 23.13–52.97 | yes | 19.66 | over 100,000 | 140.2 | 50.2 | – | – | – | – |
| World energy in 2024 (exajoules) | 303.6 | 636.3 | 695.1 | 541.5–886.7 | yes | 303.6 | 1111 | – | – | – | – | – | – |
| World oil in 2024 (exajoules) | 121.3 | 199.1 | 171.2 | 121.4–237.9 | yes | 121.3 | 411.9 | – | – | – | – | – | – |
| Clean share of power in 2025 (%) | 35.88 | 42.61 | 49.94 | 30.51–71.54 | yes | 35.88 | 72.48 | – | – | – | – | – | – |
| Warming since 1850 to 1900 in 2025 (°C) | 0.55 | 1.37 | 1.274 | 0.9534–1.647 | yes | 0.55 | 1.2 | – | – | 1.083, “as much carbon as at the start” | – | – | – |

| The world year by year | Years | Inside the 80% range | Record below it | Record above it | Average miss: engine | Nothing changes | After 3 years: record; engine | After 5 years: record; engine | After 10 years: record; engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside | 40 | 33 | 7 | 0 | 6.42 | 4.13 | 26; 30 (26–35) | 35; 31 (26–37) | 31; 33 (25–43) |
| The same, among the states of 1985 | 40 | 33 | 7 | 0 | 6.8 | 3.55 | 26; 30 (25–34) | 35; 30 (25–36) | 26; 32 (25–42) |
| Countries with a civil war | 40 | 35 | 5 | 0 | 4.53 | 3.25 | 14; 11 (8–15) | 12; 11 (7–16) | 9; 12 (7–19) |
| People (billion) | 38 | 19 | 15 | 4 | 0.119 | 1.69 | 5.137; 5.131 (5.127–5.135), outside | 5.323; 5.313 (5.302–5.322), outside | 5.753; 5.775 (5.74–5.805) |
| Income per person ($) | 40 | 40 | 0 | 0 | 1030 | 4470 | 11140; 10970 (10520–11460) | 11320; 11240 (10570–12000) | 11460; 11930 (10800–13300) |
| Life expectancy (years) | 38 | 38 | 0 | 0 | 0.399 | 5.15 | 64.71; 64.65 (64.44–64.85) | 65.15; 65.21 (64.9–65.49) | 66.21; 66.55 (66.01–67.09) |
| Births per woman (births) | 38 | 18 | 18 | 2 | 0.163 | 0.847 | 3.48; 3.478 (3.412–3.532) | 3.384; 3.389 (3.291–3.473) | 2.951; 3.207 (3.069–3.335), outside |
| Child deaths (in 1,000 births) | 38 | 38 | 0 | 0 | 5.28 | 41.1 | 101.5; 100.2 (97.34–103.3) | 96.82; 95.38 (91.22–99.6) | 90.19; 84.05 (77.38–91.61) |
| Carbon dioxide (billion tonnes) | 40 | 40 | 0 | 0 | 1.01 | 9.18 | 21.37; 20.98 (20.44–21.55) | 22.2; 21.88 (20.98–22.78) | 22.91; 24.07 (22.2–25.97) |
| World energy (exajoules) | 39 | 38 | 1 | 0 | 29.1 | 157 | 333.6; 327.1 (319.4–335.1) | 345.1; 343.4 (331.5–356.1) | 364.7; 384.4 (362–409.6) |
| World oil (exajoules) | 39 | 34 | 0 | 5 | 11.3 | 42.6 | 131.9; 127.2 (124.1–130.5), outside | 136.5; 131 (125.7–136.2), outside | 142.8; 139.5 (129.6–150.3) |
| Clean share of power (%) | 40 | 34 | 6 | 0 | 7.6 | 1.96 | 36.66; 36.7 (35.29–38.27) | 35.79; 37.4 (35.03–40.04) | 37.08; 39.17 (34.33–44.76) |
| Liberal democracy, average of all countries (of 1) | 40 | 0 | 0 | 40 | 0.135 | 0.131 | 0.2579; 0.243 (0.239–0.2475), outside | 0.3158; 0.2423 (0.2366–0.248), outside | 0.368; 0.241 (0.232–0.2491), outside |
| Warming since 1850 to 1900 (°C) | 40 | 40 | 0 | 0 | 0.0451 | 0.386 | 0.61; 0.5918 (0.5727–0.6112) | 0.65; 0.6208 (0.5886–0.6539) | 0.725; 0.697 (0.6314–0.7658) |

| The first three years, 1986 to 1988 | Happened | Engine, middle | 80% range | Inside | Miss (CRPS) | Simple rule, middle | 80% range | Inside | Miss (CRPS) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside, 1st year | 30 | 29 | 26 to 32 | yes | 0.837 | 28 | 25 to 31 | yes | 1.26 |
| The same, 2nd year | 30 | 30 | 25 to 34 | yes | 0.764 | 28 | 25 to 33 | yes | 1.08 |
| The same, 3rd year | 26 | 30 | 26 to 35 | yes | 2.45 | 28 | 25 to 34 | yes | 1.89 |
| New conflicts | 5 | 10 | 6 to 16 | no | 3.77 | 11 | 7 to 14 | no | 4.24 |
| Coup attempts | 17 | 21 | 14 to 28 | yes | 2.47 | 25 | 20 to 32 | no | 6.04 |
| New famines of 100,000 deaths | 1 | 1 | 0 to 3 | yes | 0.233 | 1 | 0 to 3 | yes | 0.277 |
| New fights between states | 4 | 4 | 2 to 6 | yes | 0.431 | 4 | 3 to 6 | yes | 0.209 |
| New wars between states | 1 | 1 | 0 to 3 | yes | 0.338 | 1 | 0 to 3 | yes | 0.292 |
| Growth of the world, % a year | 3.481 | 2.942 | 1.546 to 4.418 | yes | 0.358 | 4.761 | 2.286 to 5.512 | yes | 0.483 |
| Carbon dioxide, % more than at the start | 8.7 | 6.761 | 3.998 to 9.631 | yes | 1.14 | 9.834 | -0.5724 to 16.37 | yes | 1.77 |

| How long fighting inside countries lasts | Happened | Engine |
| --- | --- | --- |
| Conflicts over within their first year | 37% | 29% |
| Countries at war that still are three years later | 53% | 61% |

Moved to the engine’s own number of conflicts, the formula scores 0.0275 worse than the engine (Brier). The rest of the lead above is the level, not the ranking.

| Two states that came to fight | Year | Chance given | Rank among all pairs |
| --- | --- | --- | --- |
| CHN-VNM | 1986 | 79% | 1 |
| IND-PAK | 1987 | 77% | 2 |
| ISR-SYR | 2025 | 36% | 7 |
| KHM-THA | 2011 | 28% | 11 |
| CHN-IND | 2020 | 25% | 12 |
| ERI-ETH | 1998 | 13% | 20 |
| AFG-PAK | 2024 | 12% | 30 |
| SDN-SSD | 2012 | 11% | 62 |
| CMR-NGA | 1996 | 10% | 100 |
| IRQ-KWT | 1990 | 9% | 109 |
| DJI-ERI | 2008 | 9% | 137 |
| RUS-UKR | 2014 | 9% | 141 |
| KGZ-TJK | 2021 | 8% | 157 |
| GEO-RUS | 2008 | 8% | 176 |
| LBY-TCD | 1987 | 8% | 182 |
| LAO-THA | 1986 | 8% | 184 |
| ARM-AZE | 1991 | 6% | 258 |
| IRQ-USA | 2003 | 3% | 363 |
| ECU-PER | 1995 | 3% | 368 |
| AFG-USA | 2001 | 2% | 416 |
| USA-YEM | 2024 | 1% | 462 |
| PAN-USA | 1989 | 0% | 699 |
| IRN-ISR | 2018 | 0% | never |
| ISR-YEM | 2025 | 0% | never |

Of the 24 likeliest pairs, 6 fought. Of the 24 pairs that had fought most by then, each fight counting less the longer ago it began, 5 did. The squared misses over all pairs add up to 22.1 for the engine, 30.9 for that count taken as a forecast and 24 for “nobody fights”.

Rebels took power in a country 18 times up to 2024, 10.9 times expected (80% range 6 to 16).

Famines of 100,000 deaths or more up to 2023: 14 began, 17.9 expected (80% range 11 to 25). They killed 3.8 million, against 11.5 million expected. Of the 11 likeliest countries, 4 had one. Of the 11 poorest, 3 did.

| A famine began in | Year | Deaths | Chance given | Rank |
| --- | --- | --- | --- | --- |
| SDN | 1988 | 250000 | 36% | 10 |
| SOM | 1991 | 240000 | 42% | 8 |
| SDN | 1992 | 225000 | 36% | 10 |
| PRK | 1995 | 330000 | 6% | 48 |
| COD | 1998 | 290000 | 24% | 19 |
| SDN | 2003 | 200000 | 36% | 10 |
| UGA | 2003 | 100000 | 64% | 3 |
| SOM | 2011 | 258000 | 42% | 8 |
| SYR | 2012 | 268000 | 4% | 63 |
| SSD | 2014 | 193000 | 19% | 25 |
| NGA | 2016 | 340000 | 19% | 24 |
| YEM | 2016 | 223000 | 14% | 32 |
| CAF | 2020 | 553000 | 9% | 40 |
| ETH | 2021 | 336000 | 83% | 1 |

Given under 50%, and one came: Serbia 1991, war (25%); Suriname 1987 (29%); Trinidad and Tobago 1990 (35%); Romania 1989 (36%); Lesotho 1998 (36%); Panama 1989 (39%); Tunisia 2013 (40%); Comoros 1989 (42%); Haiti 1989, war (46%); Paraguay 1989 (46%); Djibouti 1991 (49%).

Given over 50%, and none came: Malawi (89%); Brazil (87%); Ghana (86%); Zambia (82%); Bolivia (81%); Vietnam (80%); Zimbabwe (79%); Madagascar (77%); Honduras (65%); Ecuador (63%); Saudi Arabia (60%); Gambia (56%); Argentina (52%); Taiwan (51%).

Not scored, because they were not states yet: South Sudan (56%, 2011, war); Uzbekistan (53%, 1999); Tajikistan (43%, 1992, war); Eritrea (39%, 1997); Kazakhstan (37%, nothing); Palestine (37%, 1994, war); Turkmenistan (35%, nothing); Timor-Leste (35%, nothing); Azerbaijan (34%, 1993); Namibia (33%, nothing); Kyrgyz Republic (33%, nothing); Kosovo (27%, nothing); Ukraine (25%, 2014); Armenia (24%, nothing); Georgia (21%, 1991, war); North Macedonia (20%, 2001); Moldova (19%, 1992); Bosnia and Herzegovina (18%, 1992, war); Belarus (17%, nothing); Slovakia (13%, nothing); Lithuania (12%, nothing); Croatia (12%, 1992, war); Latvia (11%, nothing); Estonia (10%, nothing); Slovenia (10%, nothing); Montenegro (10%, nothing).

| Rank | Country | Chance of a new conflict | What came |
| --- | --- | --- | --- |
| 1 | Nigeria | 97% | 2004, war |
| 2 | DR Congo | 96% | 1996, war |
| 3 | Kenya | 93% | 2015 |
| 4 | Niger | 93% | 1991 |
| 5 | Pakistan | 92% | 1990, war |
| 6 | Burundi | 90% | 1991, war |
| 7 | Nepal | 90% | 1996, war |
| 8 | Chad | 89% | 1986, war |
| 9 | Malawi | 89% | nothing |
| 10 | Syria | 88% | 2011, war |
| 11 | Tanzania | 88% | 2020 |
| 12 | Brazil | 87% | nothing |
| 13 | Ghana | 86% | nothing |
| 14 | Yemen | 86% | 1994, war |
| 15 | Rwanda | 83% | 1990, war |
| 16 | Central African Republic | 82% | 2001 |
| 17 | Zambia | 82% | nothing |
| 18 | Algeria | 82% | 1991, war |
| 19 | Thailand | 81% | 2003 |
| 20 | Egypt | 81% | 1993 |
| 21 | Bolivia | 81% | nothing |
| 22 | Mali | 80% | 1990, war |
| 23 | Liberia | 80% | 1989, war |
| 24 | Vietnam | 80% | nothing |
| 25 | Cameroon | 80% | 2015 |
| 26 | Mexico | 80% | 1994 |
| 27 | Zimbabwe | 79% | nothing |
| 28 | Cote d'Ivoire | 78% | 2002 |
| 29 | Madagascar | 77% | nothing |
| 30 | China | 77% | 2008 |
| 31 | Senegal | 74% | 1990 |
| 32 | Sierra Leone | 74% | 1991, war |
| 33 | Togo | 74% | 1986 |
| 34 | Somalia | 72% | 1986, war |
| 35 | Benin | 70% | 2022 |
| 36 | Laos | 69% | 1989 |
| 37 | Guinea | 69% | 2000 |
| 38 | Congo Republic | 66% | 1993, war |
| 39 | Jordan | 66% | 2016 |
| 40 | Burkina Faso | 66% | 1987, war |

## Started in 1995, 1000 runs

| Quantity | Year | Countries | Engine, typical miss | Nothing changes | Trend goes on | Typical pace | Pace of its peers | Made for this quantity | Best | Engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 2025 | 177 | 0.450 | 0.684 | 0.788 | 0.578 | 0.589 | 0.438, “the average since 1870” | “the average since 1870” | loses |
| Life expectancy (years) | 2023 | 177 | 2.263 | 8.399 | 6.338 | 3.384 | 3.554 | – | engine | wins |
| Child deaths (log) | 2023 | 177 | 0.352 | 0.995 | 0.575 | 0.350 | 0.461 | – | “the typical pace” | loses |
| Births per woman (births) | 2023 | 177 | 0.407 | 1.203 | 0.947 | 0.632 | 0.506 | – | engine | wins |
| Population (log) | 2023 | 177 | 0.123 | 0.446 | 0.215 | 0.329 | 0.300 | 0.164, “its people grow older” | engine | wins |
| Carbon per person (log) | 2025 | 174 | 0.481 | 0.585 | 0.935 | 0.565 | 0.419 | – | “the pace of its peers” | loses |
| Liberal democracy (of 1) | 2025 | 177 | 0.106 | 0.106 | 0.234 | 0.175 | 0.176 | – | engine | level |

| Whole range | Miss (CRPS): engine | Typical pace | Pace of its peers | Engine | Truth inside the 80% range: engine | Typical pace | Pace of its peers | Engine with the widths of 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 0.320 | 0.407 | 0.411 | wins | 83% | 68% | 72% | 87% |
| Life expectancy (years) | 1.817 | 2.513 | 2.331 | wins | 92% | 88% | 85% | 83% |
| Child deaths (log) | 0.254 | 0.244 | 0.332 | loses | 87% | 80% | 62% | 82% |
| Births per woman (births) | 0.296 | 0.438 | 0.347 | wins | 73% | 75% | 94% | 71% |
| Population (log) | 0.091 | 0.221 | 0.213 | wins | 78% | 66% | 66% | 74% |
| Carbon per person (log) | 0.338 | 0.396 | 0.313 | loses | 83% | 85% | 94% | 77% |
| Liberal democracy (of 1) | 0.083 | 0.120 | 0.108 | wins | 93% | 51% | 69% | 85% |

| Fighting inside countries | Countries | Happened | Engine expected | Formula expected | AUC engine | AUC formula | AUC record of 20 years | AUC poorest first | As many named as happened: engine | Formula | Record | Poorest | Brier engine | Brier formula | Brier, true rate for all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A new conflict in a state at peace | 142 | 43 | 61.0 | 58.5 | 0.880 | 0.881 | 0.724 | 0.818 | 29 of 43 | 29 | 25 | 26 | 0.146 | 0.151 | 0.211 |
| The same, with countries that were not states yet | 146 | 44 | 62.4 | 61.0 | 0.883 | 0.882 | 0.720 | 0.815 | 30 of 44 | 30 | 26 | 27 | 0.145 | 0.155 | 0.210 |
| Any year of civil war, all states | 172 | 34 | 50.3 | – | 0.913 | – | 0.789 | 0.774 | 24 of 34 | – | 21 | 16 | 0.102 | – | 0.159 |

| The engine’s lead over the better formula, 20 regions drawn again 4000 times | Fitted on | Lead | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- |
| Share of the conflicts among as many countries named | one year at a time | 0.000 | -0.136 to 0.125 | 53.5 in 100 | no |
| AUC | one year at a time | -0.000 | -0.070 to 0.056 | 51.6 in 100 | no |
| Brier | the whole span at once | 0.005 | -0.040 to 0.047 | 39.2 in 100 | no |

| Every version of the formula | Expected | AUC | As many named as happened | Brier | The engine’s lead in Brier | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| one year at a time | 70.5 | 0.881 | 29 | 0.173 | 0.027 | -0.004 to 0.058 | 4.2 in 100 | no |
| the whole span at once | 58.5 | 0.878 | 28 | 0.151 | 0.005 | -0.040 to 0.047 | 39.2 in 100 | no |
| tried: windows of 5 years | 65.9 | 0.881 | – | 0.164 | 0.018 | -0.018 to 0.053 | 16.7 in 100 | no |
| tried: windows of 10 years | 64.0 | 0.881 | – | 0.161 | 0.015 | -0.023 to 0.051 | 21.0 in 100 | no |
| tried: windows of 20 years | 62.2 | 0.879 | – | 0.159 | 0.013 | -0.027 to 0.051 | 25.6 in 100 | no |
| tried: the whole span, from 1950 | 60.3 | 0.873 | – | 0.155 | 0.009 | -0.034 to 0.051 | 33.5 in 100 | no |
| tried: the whole span, with places not yet states | 52.8 | 0.889 | – | 0.141 | -0.005 | -0.043 to 0.031 | 60.0 in 100 | no |
| tried: the whole span, with countries already fighting | 58.2 | 0.875 | – | 0.153 | 0.007 | -0.039 to 0.050 | 36.4 in 100 | no |

| Chance given | Countries | Average chance | Happened |
| --- | --- | --- | --- |
| 0%–15% | 30 | 7% | 0 (0%) |
| 15%–30% | 30 | 21% | 2 (7%) |
| 30%–50% | 25 | 41% | 5 (20%) |
| 50%–70% | 24 | 59% | 13 (54%) |
| 70%–100% | 33 | 85% | 23 (70%) |
| All | 142 | 61.0 countries expected | 43 countries |

| World total | In 1995 | Happened | Engine, middle | 80% range | Inside | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total | As often as in the 20 years before | United Nations of 1995, moved to today’s figure for that year | As printed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflicts inside countries | – | 122 | 153 | 109–206 | yes | – | – | – | – | – | 129 | – | – |
| Countries where a conflict began or came back | – | 63 | 81 | 66–98 | no | – | – | – | – | – | – | – | – |
| Countries with a conflict inside in 2025 | 31 | 33 | 36 | 24–48 | yes | – | – | – | – | – | 31 | – | – |
| Years of civil war (all countries added up) | – | 219 | 295 | 195–429 | yes | – | – | – | – | – | 301.5 | – | – |
| Coups tried | – | 81 | 134 | 92–187 | no | – | – | – | – | – | 202.5 | – | – |
| New fights between two states | – | 27 | 32 | 17–66 | yes | – | – | – | – | – | 33 | – | – |
| New wars between two states, 1,000 killed in a year | – | 7 | 12 | 5–26 | yes | – | – | – | – | – | 9 | – | – |
| People in 2023 (billion) | 5.753 | 8.084 | 7.932 | 7.673–8.185 | yes | 5.753 | 9.84 | 10.36 | 8.402 | 7.921, “its people grow older” | – | – | – |
| Income per person in 2025 ($) | 11460 | 21880 | 17100 | 11600–24790 | yes | 11460 | 22680 | 13270 | 12410 | 17560, “the average since 1870” | – | – | – |
| Life expectancy in 2023 (years) | 66.21 | 73.41 | 71.72 | 69.46–73.51 | yes | 66.21 | 75.51 | 73.66 | 71.14 | – | – | – | – |
| Births per woman in 2023 (births) | 2.951 | 2.183 | 2.252 | 2.037–2.509 | yes | 2.951 | 1.843 | 1.768 | 1.939 | – | – | – | – |
| Child deaths in 2023 (in 1,000 births) | 90.19 | 36.26 | 47.77 | 36.37–61.17 | no | 90.19 | 65.85 | 37.93 | 34.91 | – | – | – | – |
| Liberal democracy in 2025, average of all countries (of 1) | 0.368 | 0.3732 | 0.3697 | 0.2768–0.4804 | yes | 0.368 | 0.5368 | 0.5058 | 0.5255 | – | – | – | – |
| Carbon dioxide in 2025 (billion tonnes) | – | 37.73 | 37.97 | 28.76–48.6 | yes | 22.91 | 64.48 | 51.71 | 30.05 | – | – | – | – |
| World energy in 2024 (exajoules) | 364.7 | 636.3 | 609.8 | 475.3–758.7 | yes | 364.7 | 661.8 | – | – | – | – | – | – |
| World oil in 2024 (exajoules) | 142.8 | 199.1 | 191 | 147–241.7 | yes | 142.8 | 195 | – | – | – | – | – | – |
| Clean share of power in 2025 (%) | 37.08 | 42.61 | 36.89 | 29.89–45.87 | yes | 37.08 | 50.24 | – | – | – | – | – | – |
| Warming since 1850 to 1900 in 2025 (°C) | 0.725 | 1.37 | 1.302 | 1.05–1.586 | yes | 0.725 | 1.25 | – | – | 1.182, “as much carbon as at the start” | – | – | – |

| The world year by year | Years | Inside the 80% range | Record below it | Record above it | Average miss: engine | Nothing changes | After 3 years: record; engine | After 5 years: record; engine | After 10 years: record; engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside | 30 | 20 | 10 | 0 | 6 | 3.83 | 30; 33 (28–38) | 28; 33 (28–39) | 22; 34 (27–42), outside |
| The same, among the states of 1995 | 30 | 18 | 12 | 0 | 6.6 | 3.77 | 30; 32 (28–37) | 27; 33 (27–39) | 21; 34 (27–41), outside |
| Countries with a civil war | 30 | 26 | 4 | 0 | 3 | 2.37 | 11; 9 (6–13) | 11; 9 (6–14) | 5; 10 (6–15), outside |
| People (billion) | 28 | 28 | 0 | 0 | 0.0621 | 1.22 | 6.001; 6.001 (5.996–6.007) | 6.166; 6.164 (6.15–6.177) | 6.58; 6.565 (6.519–6.611) |
| Income per person ($) | 30 | 28 | 0 | 2 | 2320 | 4920 | 12110; 11860 (11390–12420) | 12780; 12170 (11380–13040) | 14380; 12960 (11500–14610) |
| Life expectancy (years) | 28 | 21 | 0 | 7 | 0.929 | 4 | 67.08; 66.99 (66.62–67.34) | 67.66; 67.47 (66.88–68) | 69.12; 68.54 (67.33–69.53) |
| Births per woman (births) | 28 | 28 | 0 | 0 | 0.0662 | 0.361 | 2.832; 2.835 (2.762–2.904) | 2.807; 2.765 (2.664–2.871) | 2.68; 2.623 (2.461–2.794) |
| Child deaths (in 1,000 births) | 28 | 12 | 16 | 0 | 7.68 | 32.7 | 84.24; 83.56 (80.88–86.32) | 78.16; 79.45 (75.45–84.17) | 64.84; 70.38 (63.72–78.75) |
| Carbon dioxide (billion tonnes) | 30 | 30 | 0 | 0 | 0.986 | 8.29 | 23.58; 24.24 (23.56–25.04) | 24.69; 25.23 (24.03–26.45) | 28.66; 27.68 (25.35–30.18) |
| World energy (exajoules) | 29 | 29 | 0 | 0 | 16.9 | 136 | 381.1; 386.4 (375.8–398.6) | 397.5; 402 (383.9–421.3) | 460.6; 442.1 (407.6–481.2) |
| World oil (exajoules) | 29 | 28 | 0 | 1 | 4.98 | 31 | 150.4; 148.2 (144.1–153) | 154.9; 152.2 (145.1–159.4) | 169.3; 161.6 (148.4–175.8) |
| Clean share of power (%) | 30 | 14 | 16 | 0 | 2.85 | 3.03 | 35.81; 36.78 (36–37.69), outside | 35.34; 36.78 (35.45–38.29), outside | 33.13; 36.78 (34.17–39.78), outside |
| Liberal democracy, average of all countries (of 1) | 30 | 30 | 0 | 0 | 0.0298 | 0.0297 | 0.3766; 0.3678 (0.346–0.3899) | 0.3847; 0.3668 (0.3372–0.401) | 0.4041; 0.3659 (0.3168–0.4241) |
| Warming since 1850 to 1900 (°C) | 30 | 30 | 0 | 0 | 0.0263 | 0.305 | 0.77; 0.7725 (0.7511–0.7938) | 0.8; 0.8057 (0.7695–0.8417) | 0.9; 0.8927 (0.8178–0.9671) |

| The first three years, 1996 to 1998 | Happened | Engine, middle | 80% range | Inside | Miss (CRPS) | Simple rule, middle | 80% range | Inside | Miss (CRPS) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside, 1st year | 30 | 33 | 29 to 37 | yes | 1.70 | 32 | 27 to 36 | yes | 1.04 |
| The same, 2nd year | 29 | 33 | 28 to 38 | yes | 2.31 | 32 | 27 to 37 | yes | 1.81 |
| The same, 3rd year | 30 | 33 | 28 to 38 | yes | 1.64 | 34 | 29 to 38 | yes | 1.74 |
| New conflicts | 17 | 18 | 12 to 24 | yes | 1.13 | 11 | 6 to 21 | yes | 3.13 |
| Coup attempts | 10 | 16 | 11 to 23 | no | 4.29 | 22 | 17 to 29 | no | 9.12 |
| New famines of 100,000 deaths | 1 | 1 | 0 to 2 | yes | 0.247 | 1 | 0 to 3 | yes | 0.182 |
| New fights between states | 4 | 3 | 2 to 6 | yes | 0.470 | 4 | 2 to 5 | yes | 0.245 |
| New wars between states | 1 | 1 | 0 to 3 | yes | 0.219 | 1 | 0 to 3 | yes | 0.134 |
| Growth of the world, % a year | 3.231 | 2.536 | 1.181 to 4.084 | yes | 0.423 | 3.081 | 1.485 to 4.181 | yes | 0.235 |
| Carbon dioxide, % more than at the start | 2.892 | 5.769 | 2.8 to 9.274 | yes | 1.84 | 6.076 | -1.197 to 9.834 | yes | 2.07 |

| How long fighting inside countries lasts | Happened | Engine |
| --- | --- | --- |
| Conflicts over within their first year | 37% | 42% |
| Countries at war that still are three years later | 54% | 46% |

Moved to the engine’s own number of conflicts, the formula scores 0.0094 worse than the engine (Brier). The rest of the lead above is the level, not the ranking.

| Two states that came to fight | Year | Chance given | Rank among all pairs |
| --- | --- | --- | --- |
| IND-PAK | 1996 | 93% | 1 |
| ARM-AZE | 1997 | 27% | 2 |
| ERI-ETH | 1998 | 13% | 15 |
| AFG-PAK | 2024 | 12% | 22 |
| SDN-SSD | 2012 | 12% | 35 |
| CHN-IND | 2020 | 10% | 62 |
| CMR-NGA | 1996 | 9% | 89 |
| ISR-SYR | 2025 | 9% | 95 |
| DJI-ERI | 2008 | 9% | 101 |
| KHM-THA | 2011 | 8% | 120 |
| KGZ-TJK | 2021 | 8% | 126 |
| GEO-RUS | 2008 | 5% | 223 |
| RUS-UKR | 2014 | 5% | 244 |
| IRQ-USA | 2003 | 2% | 313 |
| AFG-USA | 2001 | 2% | 325 |
| USA-YEM | 2024 | 1% | 425 |
| IRN-ISR | 2018 | 0% | never |
| ISR-YEM | 2025 | 0% | never |

Of the 18 likeliest pairs, 3 fought. Of the 18 pairs that had fought most by then, each fight counting less the longer ago it began, 4 did. The squared misses over all pairs add up to 16.5 for the engine, 21.5 for that count taken as a forecast and 18 for “nobody fights”.

Rebels took power in a country 11 times up to 2024, 13.6 times expected (80% range 8 to 20).

Famines of 100,000 deaths or more up to 2023: 10 began, 9.2 expected (80% range 5 to 14). They killed 2.8 million, against 4.8 million expected. Of the 10 likeliest countries, 4 had one. Of the 10 poorest, 2 did.

| A famine began in | Year | Deaths | Chance given | Rank |
| --- | --- | --- | --- | --- |
| COD | 1998 | 290000 | 26% | 9 |
| SDN | 2003 | 200000 | 17% | 18 |
| UGA | 2003 | 100000 | 31% | 6 |
| SOM | 2011 | 258000 | 36% | 4 |
| SYR | 2012 | 268000 | 2% | 63 |
| SSD | 2014 | 193000 | 8% | 29 |
| NGA | 2016 | 340000 | 10% | 26 |
| YEM | 2016 | 223000 | 5% | 43 |
| CAF | 2020 | 553000 | 7% | 30 |
| ETH | 2021 | 336000 | 53% | 1 |

Given under 50%, and one came: United Kingdom 1998 (21%); North Macedonia 2001 (29%); Tunisia 2013 (38%); Serbia 1998, war (39%); Lesotho 1998 (41%); Malaysia 2013 (41%); Ukraine 2014 (49%).

Given over 50%, and none came: Malawi (91%); Zambia (90%); Madagascar (86%); Morocco (85%); Ghana (85%); Bolivia (75%); South Africa (75%); Zimbabwe (74%); Brazil (72%); Laos (71%); Vietnam (69%); Nicaragua (65%); Kazakhstan (63%); Kyrgyz Republic (60%); Honduras (59%); Turkmenistan (58%); Venezuela (58%); El Salvador (56%); Namibia (54%); Ecuador (53%); Mongolia (53%).

Not scored, because they were not states yet: Palestine (73%, 1996, war); South Sudan (60%, 2011, war); Timor-Leste (36%, nothing); Kosovo (27%, nothing); Montenegro (13%, nothing).

| Rank | Country | Chance of a new conflict | What came |
| --- | --- | --- | --- |
| 1 | Rwanda | 99% | 1996, war |
| 2 | Nigeria | 97% | 2004, war |
| 3 | Mozambique | 97% | 2013 |
| 4 | Chad | 96% | 1997, war |
| 5 | Bangladesh | 96% | 2005 |
| 6 | Mali | 94% | 2007, war |
| 7 | DR Congo | 94% | 1996, war |
| 8 | Tanzania | 93% | 2020 |
| 9 | Malawi | 91% | nothing |
| 10 | Zambia | 90% | nothing |
| 11 | Kenya | 90% | 2015 |
| 12 | Iran | 90% | 1996 |
| 13 | Cote d'Ivoire | 87% | 2002 |
| 14 | Indonesia | 87% | 1997 |
| 15 | Nepal | 87% | 1996, war |
| 16 | Madagascar | 86% | nothing |
| 17 | Morocco | 85% | nothing |
| 18 | Ghana | 85% | nothing |
| 19 | Cameroon | 84% | 2015 |
| 20 | Yemen | 84% | 2008, war |
| 21 | Guinea | 83% | 2000 |
| 22 | Benin | 82% | 2022 |
| 23 | Mexico | 80% | 1996 |
| 24 | Central African Republic | 78% | 2001 |
| 25 | Togo | 77% | 2022 |
| 26 | Congo Republic | 76% | 1997, war |
| 27 | Burkina Faso | 76% | 2018, war |
| 28 | Bolivia | 75% | nothing |
| 29 | South Africa | 75% | nothing |
| 30 | Uzbekistan | 74% | 1999 |
| 31 | Zimbabwe | 74% | nothing |
| 32 | Brazil | 72% | nothing |
| 33 | Laos | 71% | nothing |
| 34 | Mauritania | 70% | 2010 |
| 35 | China | 69% | 2008 |
| 36 | Vietnam | 69% | nothing |
| 37 | Syria | 67% | 2011, war |
| 38 | Liberia | 66% | 2000, war |
| 39 | Nicaragua | 65% | nothing |
| 40 | Guinea-Bissau | 63% | 1998 |

## Started in 2005, 1000 runs

| Quantity | Year | Countries | Engine, typical miss | Nothing changes | Trend goes on | Typical pace | Pace of its peers | Made for this quantity | Best | Engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 2025 | 177 | 0.289 | 0.437 | 0.428 | 0.318 | 0.311 | 0.318, “the average since 1870” | engine | wins |
| Life expectancy (years) | 2023 | 177 | 1.625 | 5.219 | 4.199 | 2.507 | 2.222 | – | engine | wins |
| Child deaths (log) | 2023 | 177 | 0.250 | 0.601 | 0.348 | 0.247 | 0.279 | – | “the typical pace” | loses |
| Births per woman (births) | 2023 | 177 | 0.324 | 0.706 | 0.723 | 0.527 | 0.346 | – | engine | wins |
| Population (log) | 2023 | 177 | 0.068 | 0.279 | 0.103 | 0.199 | 0.188 | 0.090, “its people grow older” | engine | wins |
| Carbon per person (log) | 2025 | 176 | 0.407 | 0.461 | 0.639 | 0.463 | 0.370 | – | “the pace of its peers” | loses |
| Liberal democracy (of 1) | 2025 | 177 | 0.084 | 0.084 | 0.191 | 0.132 | 0.146 | – | engine | level |

| Whole range | Miss (CRPS): engine | Typical pace | Pace of its peers | Engine | Truth inside the 80% range: engine | Typical pace | Pace of its peers | Engine with the widths of 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 0.212 | 0.233 | 0.231 | wins | 89% | 84% | 82% | 92% |
| Life expectancy (years) | 1.333 | 1.865 | 1.488 | wins | 94% | 87% | 89% | 86% |
| Child deaths (log) | 0.184 | 0.181 | 0.204 | loses | 84% | 78% | 68% | 77% |
| Births per woman (births) | 0.243 | 0.362 | 0.252 | wins | 76% | 84% | 95% | 74% |
| Population (log) | 0.053 | 0.133 | 0.132 | wins | 85% | 82% | 83% | 76% |
| Carbon per person (log) | 0.288 | 0.324 | 0.270 | loses | 76% | 82% | 91% | 75% |
| Liberal democracy (of 1) | 0.067 | 0.114 | 0.092 | wins | 94% | 41% | 79% | 90% |

| Fighting inside countries | Countries | Happened | Engine expected | Formula expected | AUC engine | AUC formula | AUC record of 20 years | AUC poorest first | As many named as happened: engine | Formula | Record | Poorest | Brier engine | Brier formula | Brier, true rate for all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A new conflict in a state at peace | 152 | 32 | 42.0 | 46.1 | 0.902 | 0.892 | 0.697 | 0.791 | 21 of 32 | 19 | 15 | 12 | 0.105 | 0.121 | 0.166 |
| The same, with countries that were not states yet | 155 | 33 | 42.5 | 46.9 | 0.901 | 0.893 | 0.689 | 0.793 | 22 of 33 | 20 | 15 | 13 | 0.105 | 0.121 | 0.168 |
| Any year of civil war, all states | 173 | 21 | 26.0 | – | 0.873 | – | 0.752 | 0.771 | 11 of 21 | – | 10 | 6 | 0.088 | – | 0.107 |

| The engine’s lead over the better formula, 20 regions drawn again 4000 times | Fitted on | Lead | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- |
| Share of the conflicts among as many countries named | one year at a time | 0.063 | -0.087 to 0.200 | 34.4 in 100 | no |
| AUC | one year at a time | 0.010 | -0.040 to 0.058 | 35.2 in 100 | no |
| Brier | the whole span at once | 0.016 | 0.001 to 0.032 | 2.1 in 100 | yes |

| Every version of the formula | Expected | AUC | As many named as happened | Brier | The engine’s lead in Brier | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| one year at a time | 54.4 | 0.892 | 19 | 0.130 | 0.026 | 0.008 to 0.045 | 0.2 in 100 | yes |
| the whole span at once | 46.1 | 0.885 | 18 | 0.121 | 0.016 | 0.001 to 0.032 | 2.1 in 100 | yes |
| tried: windows of 5 years | 48.6 | 0.894 | – | 0.122 | 0.017 | 0.001 to 0.033 | 1.8 in 100 | yes |
| tried: windows of 10 years | 47.5 | 0.894 | – | 0.121 | 0.016 | 0.001 to 0.031 | 2.1 in 100 | yes |
| tried: windows of 20 years | 47.4 | 0.881 | – | 0.123 | 0.019 | 0.002 to 0.035 | 1.1 in 100 | yes |
| tried: the whole span, from 1950 | 47.4 | 0.881 | – | 0.123 | 0.019 | 0.002 to 0.035 | 1.1 in 100 | yes |
| tried: the whole span, with places not yet states | 44.6 | 0.891 | – | 0.117 | 0.012 | -0.005 to 0.029 | 8.2 in 100 | no |
| tried: the whole span, with countries already fighting | 40.5 | 0.877 | – | 0.126 | 0.021 | 0.005 to 0.039 | 0.5 in 100 | yes |

| Chance given | Countries | Average chance | Happened |
| --- | --- | --- | --- |
| 0%–15% | 67 | 6% | 0 (0%) |
| 15%–30% | 31 | 24% | 6 (19%) |
| 30%–50% | 22 | 41% | 5 (23%) |
| 50%–70% | 20 | 59% | 11 (55%) |
| 70%–100% | 12 | 81% | 10 (83%) |
| All | 152 | 42.0 countries expected | 32 countries |

| World total | In 2005 | Happened | Engine, middle | 80% range | Inside | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total | As often as in the 20 years before | United Nations of 2005, moved to today’s figure for that year | As printed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflicts inside countries | – | 75 | 91 | 61–134 | yes | – | – | – | – | – | 101 | – | – |
| Countries where a conflict began or came back | – | 46 | 53 | 40–69 | yes | – | – | – | – | – | – | – | – |
| Countries with a conflict inside in 2025 | 22 | 33 | 22 | 13–32 | no | – | – | – | – | – | 22 | – | – |
| Years of civil war (all countries added up) | – | 136 | 114 | 75–172 | yes | – | – | – | – | – | 188 | – | – |
| Coups tried | – | 46 | 50 | 34–72 | yes | – | – | – | – | – | 96 | – | – |
| New fights between two states | – | 20 | 17 | 8–32 | yes | – | – | – | – | – | 17 | – | – |
| New wars between two states, 1,000 killed in a year | – | 4 | 5 | 1–10 | yes | – | – | – | – | – | 6 | – | – |
| People in 2023 (billion) | 6.58 | 8.084 | 7.999 | 7.811–8.202 | yes | 6.58 | 8.87 | 9.106 | 8.306 | 7.982, “its people grow older” | – | – | – |
| Income per person in 2025 ($) | 14380 | 21880 | 18810 | 14850–23850 | yes | 14380 | 23870 | 19340 | 18010 | 19440, “the average since 1870” | – | – | – |
| Life expectancy in 2023 (years) | 69.12 | 73.41 | 72.44 | 70.96–73.78 | yes | 69.12 | 74.31 | 73.69 | 72.35 | – | – | – | – |
| Births per woman in 2023 (births) | 2.68 | 2.183 | 2.229 | 1.954–2.567 | yes | 2.68 | 1.855 | 1.799 | 2.054 | – | – | – | – |
| Child deaths in 2023 (in 1,000 births) | 64.84 | 36.26 | 37.74 | 31.12–45.87 | yes | 64.84 | 47.84 | 37.32 | 33.99 | – | – | – | – |
| Liberal democracy in 2025, average of all countries (of 1) | 0.4041 | 0.3732 | 0.4079 | 0.3096–0.5229 | yes | 0.4041 | 0.5296 | 0.4811 | 0.5057 | – | – | – | – |
| Carbon dioxide in 2025 (billion tonnes) | – | 37.73 | 40.24 | 33.92–46.57 | yes | 28.67 | 55.89 | 52.21 | 37.11 | – | – | – | – |
| World energy in 2024 (exajoules) | 460.6 | 636.3 | 629.4 | 549.2–714 | yes | 460.6 | 684.4 | – | – | – | – | – | – |
| World oil in 2024 (exajoules) | 169.3 | 199.1 | 211.4 | 179.4–245.4 | yes | 169.3 | 232.4 | – | – | – | – | – | – |
| Clean share of power in 2025 (%) | 33.13 | 42.61 | 29.55 | 22.45–38.92 | no | 33.13 | 30.38 | – | – | – | – | – | – |
| Warming since 1850 to 1900 in 2025 (°C) | 0.9 | 1.37 | 1.332 | 1.144–1.537 | yes | 0.9 | 1.25 | – | – | 1.268, “as much carbon as at the start” | – | – | – |

| The world year by year | Years | Inside the 80% range | Record below it | Record above it | Average miss: engine | Nothing changes | After 3 years: record; engine | After 5 years: record; engine | After 10 years: record; engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside | 20 | 10 | 0 | 10 | 7.45 | 7.5 | 26; 22 (18–27) | 24; 22 (18–28) | 30; 22 (16–29), outside |
| The same, among the states of 2005 | 20 | 14 | 0 | 6 | 6.35 | 7.15 | 25; 22 (18–27) | 23; 22 (17–27) | 29; 22 (16–29) |
| Countries with a civil war | 20 | 20 | 0 | 0 | 1.6 | 2.1 | 5; 5 (3–8) | 4; 6 (3–9) | 8; 6 (3–10) |
| People (billion) | 18 | 18 | 0 | 0 | 0.0502 | 0.823 | 6.838; 6.831 (6.822–6.84) | 7.015; 6.999 (6.974–7.02) | 7.463; 7.406 (7.33–7.482) |
| Income per person ($) | 20 | 17 | 0 | 3 | 1500 | 3750 | 15760; 14970 (14390–15550), outside | 16060; 15390 (14450–16300) | 17900; 16500 (14680–18300) |
| Life expectancy (years) | 18 | 18 | 0 | 0 | 0.652 | 2.43 | 70.02; 69.81 (69.47–70.12) | 70.69; 70.22 (69.69–70.73) | 71.98; 71.14 (70.21–72.04) |
| Births per woman (births) | 18 | 18 | 0 | 0 | 0.0739 | 0.195 | 2.66; 2.595 (2.483–2.692) | 2.621; 2.537 (2.378–2.689) | 2.516; 2.411 (2.184–2.664) |
| Child deaths (in 1,000 births) | 18 | 16 | 2 | 0 | 2.58 | 18.2 | 57.09; 59.24 (57.04–61.38) | 52.99; 55.69 (52.69–58.76) | 44.43; 47.8 (42.71–53.26) |
| Carbon dioxide (billion tonnes) | 20 | 20 | 0 | 0 | 1.22 | 5.48 | 30.96; 30.47 (29.6–31.38) | 32.22; 31.69 (30.34–33.12) | 34.3; 34.64 (31.84–37.49) |
| World energy (exajoules) | 19 | 18 | 0 | 1 | 5.58 | 89.9 | 494; 488.7 (475.5–501.2) | 509.8; 507.2 (486.4–527.4) | 548.5; 552.3 (512.4–592.4) |
| World oil (exajoules) | 19 | 14 | 5 | 0 | 10.2 | 13.8 | 171.7; 177.1 (172.1–182.5), outside | 173.5; 182.2 (174.3–190.5), outside | 184.7; 193.7 (177.9–209.8) |
| Clean share of power (%) | 20 | 13 | 1 | 6 | 4.06 | 2.69 | 32.31; 32.53 (31.25–33.97) | 32.54; 32.15 (30.01–34.52) | 33.52; 31.27 (27.16–35.9) |
| Liberal democracy, average of all countries (of 1) | 20 | 20 | 0 | 0 | 0.0113 | 0.00987 | 0.4091; 0.4042 (0.3782–0.4317) | 0.4124; 0.4044 (0.3661–0.4434) | 0.4118; 0.4022 (0.3463–0.4731) |
| Warming since 1850 to 1900 (°C) | 20 | 20 | 0 | 0 | 0.0196 | 0.238 | 0.96; 0.9572 (0.9318–0.983) | 1; 0.9973 (0.9539–1.041) | 1.123; 1.103 (1.012–1.196) |

| The first three years, 2006 to 2008 | Happened | Engine, middle | 80% range | Inside | Miss (CRPS) | Simple rule, middle | 80% range | Inside | Miss (CRPS) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside, 1st year | 25 | 23 | 20 to 27 | yes | 1.12 | 21 | 18 to 25 | yes | 2.01 |
| The same, 2nd year | 24 | 22 | 18 to 27 | yes | 0.994 | 21 | 18 to 26 | yes | 1.62 |
| The same, 3rd year | 26 | 22 | 18 to 27 | yes | 2.04 | 21 | 17 to 25 | no | 3.29 |
| New conflicts | 11 | 15 | 9 to 21 | yes | 2.08 | 14 | 6 to 21 | yes | 1.58 |
| Coup attempts | 6 | 8 | 5 to 13 | yes | 1.48 | 17 | 8 to 22 | no | 6.68 |
| New famines of 100,000 deaths | 0 | 0 | 0 to 2 | yes | 0.221 | 1 | 0 to 2 | yes | 0.862 |
| New fights between states | 3 | 2 | 1 to 5 | yes | 0.495 | 3 | 1 to 4 | yes | 0.455 |
| New wars between states | 0 | 1 | 0 to 2 | yes | 0.281 | 1 | 0 to 1 | yes | 0.478 |
| Growth of the world, % a year | 4.34 | 2.603 | 1.269 to 3.858 | no | 1.22 | 3.148 | 1.544 to 3.507 | no | 0.995 |
| Carbon dioxide, % more than at the start | 8.015 | 6.297 | 3.276 to 9.459 | yes | 1.01 | 5.821 | -0.05586 to 8.7 | yes | 1.21 |

| How long fighting inside countries lasts | Happened | Engine |
| --- | --- | --- |
| Conflicts over within their first year | 33% | 52% |
| Countries at war that still are three years later | 66% | 43% |

Moved to the engine’s own number of conflicts, the formula scores 0.0128 worse than the engine (Brier). The rest of the lead above is the level, not the ranking.

| Two states that came to fight | Year | Chance given | Rank among all pairs |
| --- | --- | --- | --- |
| IND-PAK | 2013 | 51% | 1 |
| ARM-AZE | 2008 | 36% | 2 |
| ERI-ETH | 2016 | 16% | 3 |
| SDN-SSD | 2012 | 7% | 24 |
| ISR-SYR | 2025 | 7% | 22 |
| DJI-ERI | 2008 | 6% | 40 |
| AFG-PAK | 2024 | 6% | 42 |
| CHN-IND | 2020 | 6% | 72 |
| KHM-THA | 2011 | 4% | 133 |
| GEO-RUS | 2008 | 4% | 137 |
| KGZ-TJK | 2021 | 4% | 170 |
| RUS-UKR | 2014 | 4% | 180 |
| USA-YEM | 2024 | 1% | 340 |
| IRN-ISR | 2018 | 0% | never |
| ISR-YEM | 2025 | 0% | never |

Of the 15 likeliest pairs, 3 fought. Of the 15 pairs that had fought most by then, each fight counting less the longer ago it began, 3 did. The squared misses over all pairs add up to 13.0 for the engine, 14.6 for that count taken as a forecast and 15 for “nobody fights”.

Rebels took power in a country 6 times up to 2024, 6.6 times expected (80% range 3 to 11).

Famines of 100,000 deaths or more up to 2023: 7 began, 4.0 expected (80% range 2 to 7). They killed 2.2 million, against 1.8 million expected. Of the 7 likeliest countries, 2 had one. Of the 7 poorest, 2 did.

| A famine began in | Year | Deaths | Chance given | Rank |
| --- | --- | --- | --- | --- |
| SOM | 2011 | 258000 | 14% | 7 |
| SYR | 2012 | 268000 | 1% | 59 |
| SSD | 2014 | 193000 | 3% | 41 |
| NGA | 2016 | 340000 | 3% | 34 |
| YEM | 2016 | 223000 | 3% | 43 |
| CAF | 2020 | 553000 | 7% | 17 |
| ETH | 2021 | 336000 | 32% | 1 |

Given under 50%, and one came: Tunisia 2013 (17%); Lebanon 2006, war (23%); Ukraine 2014 (25%); Malaysia 2013 (26%); Jordan 2016 (26%); Libya 2011, war (28%); Syria 2011, war (40%); China 2008 (45%); Mauritania 2010 (46%); Tajikistan 2010 (46%); Burkina Faso 2018, war (49%).

Given over 50%, and none came: Guinea (78%); Sierra Leone (70%); Liberia (67%); Eritrea (66%); Zambia (64%); Malawi (62%); Uzbekistan (58%); Zimbabwe (57%); Cambodia (55%); Ghana (52%); Laos (50%).

Not scored, because they were not states yet: Palestine (81%, 2006, war); South Sudan (38%, 2011, war); Kosovo (10%, nothing); Montenegro (5%, nothing).

| Rank | Country | Chance of a new conflict | What came |
| --- | --- | --- | --- |
| 1 | Pakistan | 97% | 2006, war |
| 2 | Angola | 95% | 2007 |
| 3 | Central African Republic | 90% | 2006 |
| 4 | Nigeria | 88% | 2009, war |
| 5 | Rwanda | 85% | 2009, war |
| 6 | Cote d'Ivoire | 81% | 2011 |
| 7 | Guinea | 78% | nothing |
| 8 | Niger | 74% | 2007 |
| 9 | Mozambique | 73% | 2013 |
| 10 | Mali | 73% | 2007, war |
| 11 | Tanzania | 70% | 2020 |
| 12 | Sierra Leone | 70% | nothing |
| 13 | Somalia | 68% | 2006, war |
| 14 | Liberia | 67% | nothing |
| 15 | Cameroon | 67% | 2015 |
| 16 | Eritrea | 66% | nothing |
| 17 | Kenya | 64% | 2015 |
| 18 | Zambia | 64% | nothing |
| 19 | Haiti | 62% | 2024, war |
| 20 | Malawi | 62% | nothing |
| 21 | Senegal | 62% | 2011 |
| 22 | Egypt | 58% | 2014 |
| 23 | Uzbekistan | 58% | nothing |
| 24 | Benin | 57% | 2022 |
| 25 | Zimbabwe | 57% | nothing |
| 26 | Yemen | 56% | 2008, war |
| 27 | Cambodia | 55% | nothing |
| 28 | Congo Republic | 54% | 2016 |
| 29 | Togo | 52% | 2022 |
| 30 | Ghana | 52% | nothing |
| 31 | Peru | 51% | 2007 |
| 32 | Laos | 50% | nothing |
| 33 | Burkina Faso | 49% | 2018, war |
| 34 | Guinea-Bissau | 49% | nothing |
| 35 | South Africa | 49% | nothing |
| 36 | Papua New Guinea | 49% | nothing |
| 37 | Morocco | 46% | nothing |
| 38 | Tajikistan | 46% | 2010 |
| 39 | Mauritania | 46% | 2010 |
| 40 | China | 45% | 2008 |

## Started in 2010, 1000 runs

| Quantity | Year | Countries | Engine, typical miss | Nothing changes | Trend goes on | Typical pace | Pace of its peers | Made for this quantity | Best | Engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 2025 | 177 | 0.229 | 0.333 | 0.306 | 0.254 | 0.248 | 0.254, “the average since 1870” | engine | wins |
| Life expectancy (years) | 2023 | 177 | 1.381 | 3.516 | 2.745 | 2.000 | 1.457 | – | engine | wins |
| Child deaths (log) | 2023 | 177 | 0.223 | 0.410 | 0.245 | 0.212 | 0.215 | – | “the typical pace” | loses |
| Births per woman (births) | 2023 | 177 | 0.223 | 0.554 | 0.475 | 0.381 | 0.241 | – | engine | wins |
| Population (log) | 2023 | 177 | 0.044 | 0.192 | 0.072 | 0.135 | 0.132 | 0.060, “its people grow older” | engine | wins |
| Carbon per person (log) | 2025 | 176 | 0.320 | 0.367 | 0.448 | 0.368 | 0.301 | – | “the pace of its peers” | loses |
| Liberal democracy (of 1) | 2025 | 177 | 0.077 | 0.079 | 0.144 | 0.103 | 0.115 | – | engine | level |

| Whole range | Miss (CRPS): engine | Typical pace | Pace of its peers | Engine | Truth inside the 80% range: engine | Typical pace | Pace of its peers | Engine with the widths of 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Income per person (log) | 0.175 | 0.189 | 0.187 | wins | 93% | 82% | 82% | 94% |
| Life expectancy (years) | 1.007 | 1.514 | 1.135 | wins | 84% | 87% | 89% | 80% |
| Child deaths (log) | 0.160 | 0.149 | 0.156 | loses | 78% | 77% | 75% | 75% |
| Births per woman (births) | 0.172 | 0.256 | 0.190 | wins | 79% | 91% | 93% | 77% |
| Population (log) | 0.035 | 0.093 | 0.093 | wins | 89% | 90% | 90% | 85% |
| Carbon per person (log) | 0.229 | 0.264 | 0.218 | loses | 76% | 80% | 86% | 79% |
| Liberal democracy (of 1) | 0.060 | 0.090 | 0.077 | wins | 89% | 46% | 64% | 85% |

| Fighting inside countries | Countries | Happened | Engine expected | Formula expected | AUC engine | AUC formula | AUC record of 20 years | AUC poorest first | As many named as happened: engine | Formula | Record | Poorest | Brier engine | Brier formula | Brier, true rate for all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A new conflict in a state at peace | 152 | 27 | 27.7 | 33.3 | 0.898 | 0.890 | 0.695 | 0.787 | 16 of 27 | 15 | 12 | 10 | 0.090 | 0.108 | 0.146 |
| The same, with countries that were not states yet | 153 | 28 | 28.0 | 33.8 | 0.896 | 0.891 | 0.684 | 0.791 | 17 of 28 | 16 | 13 | 11 | 0.093 | 0.109 | 0.149 |
| Any year of civil war, all states | 175 | 18 | 19.8 | – | 0.888 | – | 0.769 | 0.758 | 11 of 18 | – | 6 | 4 | 0.060 | – | 0.092 |

| The engine’s lead over the better formula, 20 regions drawn again 4000 times | Fitted on | Lead | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- |
| Share of the conflicts among as many countries named | the whole span at once | 0.037 | -0.100 to 0.313 | 27.9 in 100 | no |
| AUC | one year at a time | 0.008 | -0.054 to 0.064 | 38.0 in 100 | no |
| Brier | the whole span at once | 0.018 | -0.001 to 0.036 | 3.5 in 100 | no |

| Every version of the formula | Expected | AUC | As many named as happened | Brier | The engine’s lead in Brier | 95 redraws in 100 | Engine not ahead | Established |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| one year at a time | 40.7 | 0.890 | 14 | 0.112 | 0.022 | -0.001 to 0.048 | 3.3 in 100 | no |
| the whole span at once | 33.3 | 0.886 | 15 | 0.108 | 0.018 | -0.001 to 0.036 | 3.5 in 100 | no |
| tried: windows of 5 years | 36.5 | 0.890 | – | 0.108 | 0.018 | -0.003 to 0.040 | 4.8 in 100 | no |
| tried: windows of 10 years | 34.3 | 0.889 | – | 0.107 | 0.017 | -0.002 to 0.036 | 4.0 in 100 | no |
| tried: windows of 20 years | 34.2 | 0.886 | – | 0.108 | 0.018 | -0.002 to 0.038 | 4.0 in 100 | no |
| tried: the whole span, from 1950 | 33.7 | 0.883 | – | 0.108 | 0.018 | -0.002 to 0.036 | 3.8 in 100 | no |
| tried: the whole span, with places not yet states | 32.1 | 0.897 | – | 0.104 | 0.014 | -0.003 to 0.031 | 5.9 in 100 | no |
| tried: the whole span, with countries already fighting | 31.2 | 0.872 | – | 0.114 | 0.024 | 0.005 to 0.043 | 0.7 in 100 | yes |

| Chance given | Countries | Average chance | Happened |
| --- | --- | --- | --- |
| 0%–15% | 89 | 5% | 3 (3%) |
| 15%–30% | 27 | 21% | 4 (15%) |
| 30%–50% | 24 | 38% | 9 (38%) |
| 50%–70% | 7 | 58% | 6 (86%) |
| 70%–100% | 5 | 84% | 5 (100%) |
| All | 152 | 27.7 countries expected | 27 countries |

| World total | In 2010 | Happened | Engine, middle | 80% range | Inside | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total | As often as in the 20 years before | United Nations of 2010, moved to today’s figure for that year | As printed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflicts inside countries | – | 58 | 54 | 36–81 | yes | – | – | – | – | – | 71.25 | – | – |
| Countries where a conflict began or came back | – | 40 | 37 | 26–50 | yes | – | – | – | – | – | – | – | – |
| Countries with a conflict inside in 2025 | 24 | 33 | 21 | 14–30 | no | – | – | – | – | – | 24 | – | – |
| Years of civil war (all countries added up) | – | 110 | 76 | 45–119 | yes | – | – | – | – | – | 117.8 | – | – |
| Coups tried | – | 35 | 27 | 17–40 | yes | – | – | – | – | – | 57 | – | – |
| New fights between two states | – | 17 | 11 | 5–21 | yes | – | – | – | – | – | 9.75 | – | – |
| New wars between two states, 1,000 killed in a year | – | 4 | 3 | 1–8 | yes | – | – | – | – | – | 3 | – | – |
| People in 2023 (billion) | 7.015 | 8.084 | 8.106 | 8.028–8.197 | yes | 7.015 | 8.546 | 8.621 | 8.215 | 8.117, “its people grow older” | – | – | – |
| Income per person in 2025 ($) | 16060 | 21880 | 19670 | 16750–23160 | yes | 16060 | 25100 | 20620 | 19860 | 20230, “the average since 1870” | – | – | – |
| Life expectancy in 2023 (years) | 70.69 | 73.41 | 73.53 | 72.73–74.36 | yes | 70.69 | 74.51 | 74.08 | 73.29 | – | – | – | – |
| Births per woman in 2023 (births) | 2.621 | 2.183 | 2.299 | 2.116–2.521 | yes | 2.621 | 2.082 | 1.984 | 2.222 | – | – | – | – |
| Child deaths in 2023 (in 1,000 births) | 52.99 | 36.26 | 33.83 | 27.91–41.35 | yes | 52.99 | 39.99 | 34.73 | 32.54 | – | – | – | – |
| Liberal democracy in 2025, average of all countries (of 1) | 0.4124 | 0.3732 | 0.4162 | 0.3311–0.5053 | yes | 0.4124 | 0.4848 | 0.4529 | 0.4718 | – | – | – | – |
| Carbon dioxide in 2025 (billion tonnes) | – | 37.73 | 39.51 | 35.01–44.35 | yes | 32.22 | 54.49 | 44.62 | 38.22 | – | – | – | – |
| World energy in 2024 (exajoules) | 509.8 | 636.3 | 613.8 | 553.3–676.4 | yes | 509.8 | 669.9 | – | – | – | – | – | – |
| World oil in 2024 (exajoules) | 173.5 | 199.1 | 193.1 | 171.6–215.9 | yes | 173.5 | 205.2 | – | – | – | – | – | – |
| Clean share of power in 2025 (%) | 32.54 | 42.61 | 30.21 | 25.06–36.67 | no | 32.54 | 30.1 | – | – | – | – | – | – |
| Warming since 1850 to 1900 in 2025 (°C) | 1 | 1.37 | 1.338 | 1.19–1.494 | yes | 1 | 1.262 | – | – | 1.306, “as much carbon as at the start” | – | – | – |

| The world year by year | Years | Inside the 80% range | Record below it | Record above it | Average miss: engine | Nothing changes | After 3 years: record; engine | After 5 years: record; engine | After 10 years: record; engine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside | 15 | 2 | 0 | 13 | 8.87 | 7.13 | 26; 23 (19–27) | 30; 23 (18–27), outside | 35; 22 (16–29), outside |
| The same, among the states of 2010 | 15 | 5 | 0 | 10 | 8 | 6.8 | 25; 22 (19–27) | 29; 22 (18–27), outside | 34; 22 (16–28), outside |
| Countries with a civil war | 15 | 13 | 0 | 2 | 2.47 | 3.33 | 6; 5 (3–8) | 8; 5 (2–9) | 6; 5 (2–9) |
| People (billion) | 13 | 13 | 0 | 0 | 0.00962 | 0.605 | 7.285; 7.28 (7.272–7.286) | 7.463; 7.454 (7.435–7.47) | 7.88; 7.874 (7.816–7.927) |
| Income per person ($) | 15 | 15 | 0 | 0 | 1050 | 2930 | 17150; 16740 (16020–17530) | 17900; 17190 (16240–18340) | 18820; 18430 (16610–20630) |
| Life expectancy (years) | 13 | 11 | 2 | 0 | 0.309 | 1.43 | 71.55; 71.43 (71.13–71.69) | 71.98; 71.88 (71.46–72.26) | 72.2; 72.95 (72.26–73.63), outside |
| Births per woman (births) | 13 | 13 | 0 | 0 | 0.0536 | 0.201 | 2.561; 2.538 (2.46–2.611) | 2.516; 2.486 (2.372–2.593) | 2.274; 2.365 (2.209–2.548) |
| Child deaths (in 1,000 births) | 13 | 13 | 0 | 0 | 0.968 | 10.4 | 47.12; 47.6 (45.53–49.96) | 44.43; 44.4 (41.21–48.02) | 38.79; 37.41 (32.15–43.46) |
| Carbon dioxide (billion tonnes) | 15 | 13 | 1 | 1 | 1.26 | 3.07 | 34.14; 33.9 (32.81–35) | 34.3; 35.01 (33.33–36.55) | 34.23; 37.41 (34.51–40.44), outside |
| World energy (exajoules) | 14 | 14 | 0 | 0 | 7.08 | 62.2 | 538.6; 534.8 (519.1–551.5) | 548.5; 551.2 (526.8–574.6) | 568.8; 589 (546.2–630.6) |
| World oil (exajoules) | 14 | 14 | 0 | 0 | 3.95 | 13.6 | 179.7; 179.2 (173.5–185.1) | 184.7; 182.7 (173.8–190.7) | 176.8; 189.1 (174.6–205.1) |
| Clean share of power (%) | 15 | 4 | 1 | 10 | 4.87 | 3.67 | 32.29; 32.04 (30.86–33.33) | 33.52; 31.7 (29.79–33.82) | 37.9; 30.87 (27.27–35.17), outside |
| Liberal democracy, average of all countries (of 1) | 15 | 15 | 0 | 0 | 0.0146 | 0.0127 | 0.4116; 0.4124 (0.3861–0.4379) | 0.4118; 0.4137 (0.3757–0.451) | 0.4002; 0.414 (0.3515–0.4825) |
| Warming since 1850 to 1900 (°C) | 15 | 15 | 0 | 0 | 0.0209 | 0.197 | 1.074; 1.063 (1.035–1.091) | 1.123; 1.107 (1.06–1.154) | 1.247; 1.221 (1.123–1.317) |

| The first three years, 2011 to 2013 | Happened | Engine, middle | 80% range | Inside | Miss (CRPS) | Simple rule, middle | 80% range | Inside | Miss (CRPS) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Countries with a conflict inside, 1st year | 28 | 24 | 21 to 27 | no | 3.08 | 23 | 20 to 27 | no | 2.94 |
| The same, 2nd year | 23 | 23 | 20 to 27 | yes | 0.649 | 24 | 20 to 27 | yes | 0.721 |
| The same, 3rd year | 26 | 23 | 19 to 27 | yes | 1.79 | 23 | 19 to 28 | yes | 1.70 |
| New conflicts | 13 | 11 | 7 to 17 | yes | 1.15 | 15 | 9 to 21 | yes | 1.08 |
| Coup attempts | 8 | 6 | 3 to 10 | yes | 1.07 | 13 | 6 to 22 | yes | 2.59 |
| New famines of 100,000 deaths | 2 | 0 | 0 to 1 | no | 1.21 | 1 | 0 to 2 | yes | 0.688 |
| New fights between states | 4 | 2 | 0 to 4 | yes | 1.10 | 2 | 1 to 4 | yes | 0.957 |
| New wars between states | 0 | 0 | 0 to 2 | yes | 0.269 | 1 | 0 to 1 | yes | 0.419 |
| Growth of the world, % a year | 3.449 | 2.626 | 1.155 to 4.176 | yes | 0.490 | 3.231 | 1.72 to 4.393 | yes | 0.203 |
| Carbon dioxide, % more than at the start | 5.949 | 5.213 | 1.821 to 8.641 | yes | 0.682 | 5.846 | 1.432 to 10.34 | yes | 0.730 |

| How long fighting inside countries lasts | Happened | Engine |
| --- | --- | --- |
| Conflicts over within their first year | 28% | 48% |
| Countries at war that still are three years later | 70% | 44% |

Moved to the engine’s own number of conflicts, the formula scores 0.0178 worse than the engine (Brier). The rest of the lead above is the level, not the ranking.

| Two states that came to fight | Year | Chance given | Rank among all pairs |
| --- | --- | --- | --- |
| ARM-AZE | 2012 | 45% | 1 |
| IND-PAK | 2013 | 17% | 3 |
| ERI-ETH | 2016 | 9% | 6 |
| SDN-SSD | 2012 | 5% | 19 |
| ISR-SYR | 2025 | 5% | 38 |
| CHN-IND | 2020 | 4% | 74 |
| AFG-PAK | 2024 | 4% | 92 |
| KHM-THA | 2011 | 3% | 150 |
| KGZ-TJK | 2021 | 3% | 171 |
| RUS-UKR | 2014 | 2% | 184 |
| USA-YEM | 2024 | 2% | 235 |
| IRN-ISR | 2018 | 0% | never |
| ISR-YEM | 2025 | 0% | never |

Of the 13 likeliest pairs, 3 fought. Of the 13 pairs that had fought most by then, each fight counting less the longer ago it began, 3 did. The squared misses over all pairs add up to 11.7 for the engine, 12.6 for that count taken as a forecast and 13 for “nobody fights”.

Rebels took power in a country 6 times up to 2024, 3.5 times expected (80% range 1 to 6).

Famines of 100,000 deaths or more up to 2023: 7 began, 2.2 expected (80% range 0 to 4). They killed 2.2 million, against 1.0 million expected. Of the 7 likeliest countries, 2 had one. Of the 7 poorest, 2 did.

| A famine began in | Year | Deaths | Chance given | Rank |
| --- | --- | --- | --- | --- |
| SOM | 2011 | 258000 | 19% | 1 |
| SYR | 2012 | 268000 | 1% | 56 |
| SSD | 2014 | 193000 | 2% | 31 |
| NGA | 2016 | 340000 | 1% | 43 |
| YEM | 2016 | 223000 | 3% | 24 |
| CAF | 2020 | 553000 | 4% | 19 |
| ETH | 2021 | 336000 | 17% | 2 |

Given under 50%, and one came: Tunisia 2013 (9%); Lebanon 2014, war (12%); Malaysia 2013 (15%); Ukraine 2014 (15%); Libya 2011, war (17%); Jordan 2016 (19%); Togo 2022 (30%); Syria 2011, war (30%); Haiti 2024, war (32%); Burkina Faso 2018, war (33%); Indonesia 2018 (33%); Senegal 2011 (35%); Congo Republic 2016 (38%); Egypt 2014 (41%); Benin 2022 (41%); Kenya 2015 (47%).

Given over 50%, and none came: Guinea (53%).

Not scored, because they were not states yet: Palestine (71%, 2011, war); South Sudan (27%, 2011, war).

| Rank | Country | Chance of a new conflict | What came |
| --- | --- | --- | --- |
| 1 | Nigeria | 94% | 2011, war |
| 2 | Angola | 93% | 2016 |
| 3 | DR Congo | 87% | 2011, war |
| 4 | Niger | 76% | 2015 |
| 5 | Bangladesh | 71% | 2016 |
| 6 | Burundi | 69% | 2014 |
| 7 | Mali | 69% | 2012, war |
| 8 | Cameroon | 55% | 2015 |
| 9 | Cote d'Ivoire | 54% | 2011 |
| 10 | Mozambique | 53% | 2013 |
| 11 | Guinea | 53% | nothing |
| 12 | Tanzania | 52% | 2020 |
| 13 | Nepal | 50% | nothing |
| 14 | China | 48% | nothing |
| 15 | Kenya | 47% | 2015 |
| 16 | Sierra Leone | 46% | nothing |
| 17 | Zambia | 43% | nothing |
| 18 | Benin | 41% | 2022 |
| 19 | Egypt | 41% | 2014 |
| 20 | Liberia | 41% | nothing |
| 21 | Malawi | 40% | nothing |
| 22 | Eritrea | 40% | nothing |
| 23 | Cambodia | 38% | nothing |
| 24 | Congo Republic | 38% | 2016 |
| 25 | Uzbekistan | 36% | nothing |
| 26 | Senegal | 35% | 2011 |
| 27 | Zimbabwe | 35% | nothing |
| 28 | Indonesia | 33% | 2018 |
| 29 | Burkina Faso | 33% | 2018, war |
| 30 | Laos | 33% | nothing |
| 31 | Guinea-Bissau | 33% | nothing |
| 32 | Haiti | 32% | 2024, war |
| 33 | Morocco | 31% | nothing |
| 34 | Ghana | 30% | nothing |
| 35 | South Africa | 30% | nothing |
| 36 | Syria | 30% | 2011, war |
| 37 | Togo | 30% | 2022 |
| 38 | Madagascar | 29% | nothing |
| 39 | Djibouti | 28% | nothing |
| 40 | Papua New Guinea | 27% | nothing |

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
