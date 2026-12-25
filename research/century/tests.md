# The tests a forecast must pass before it is shown

Written on 25 December 2026, before the new core of the engine existed. The limits do not move afterwards. If a test marked **must** fails, the site shows no forecast.

The record is `src/data/century/history.json`: 177 countries, 1960 to 2025. "Beside the others" means less the average growth of all countries in the same year. An event counts when none of its kind came in the years before: five years for a conflict or a fall of output over 7%, three for a coup. Ranges in brackets hold nine in ten of 2,000 records made by drawing whole countries again. They describe what goes together, not what causes what; the same count is made on the futures.

| | Test | The record | Must |
|---|---|---|---|
| 1 | Income ten years after a conflict begins, beside the others | −13.0% (−18.2 to −7.6) | inside the range |
| 2 | Income ten years after a coup | −9.3% (−13.8 to −4.7) | inside the range |
| 3 | Income ten years after a fall of output over 7% | −26.3% (−30.3 to −22.3) | inside the range |
| 4 | A coup within three years of a new conflict, beside countries of like income without a crisis | × 2.47 (1.64 to 3.40) | inside the range |
| 5 | A fall of output within three years of a new conflict | × 1.62 (1.10 to 2.18) | inside the range |
| 6 | A conflict within three years of a fall of output | × 1.46 (0.93 to 2.10) | inside the range |
| 7 | A coup within three years of a fall of output | × 1.46 (0.96 to 1.95) | inside the range |
| 8 | Countries poorer than 45 years before | 30 of 177 in 2025; 25 to 35 for each start from 1960 to 1980 | 20 to 40 in the middle future of 2070, under the mildest assumption; and 30 inside the 80% range from the start of 1980 |
| 9 | Wars from past starts: countries at war in an average year, and new wars between states | what came after each of seven starts, 1980 to 2010 | inside the 80% range in 70% of the cases or more |
| 10 | World totals from past starts: score of the whole range (CRPS) | what came | no more than 5% worse than the engine it replaces, and better than "nothing changes" |
| 11 | The same draws, one degree warmer from 2030 on | none | the world is poorer in 90% of the pairs or more, and its life score lower on average, under each assumption |
| 12 | Great storms, floods and droughts | more with warming | come more often in 2075 to 2100 than in 2026 to 2050 |
| 13 | Damage from warming | already there | above zero in every future by 2050 |
| 14 | The three assumptions | none | level 3 or worse is no rarer under severe than under mild, nor under extreme than under severe |

Tests 1 to 7 are counted on futures from 2025 to 2100. By chance alone about one range in ten would miss. Tests 1, 2, 4 and 5 are those the engine before this one failed: it gave −2%, +1%, × 1.3 and × 1.0.

## The five levels

A future gets the worst level it reaches in any year. The share is that of the people alive.

| Level | Share of humanity | For scale |
|---|---|---|
| 1 Limited | under 1% | COVID-19 |
| 2 Serious | 1 to 10% | the Second World War, the influenza of 1918 |
| 3 Severe | 10 to 50% | the Black Death in Europe |
| 4 Global catastrophe | over 50%, and the world recovers | none |
| 5 Doom | over 50% or extinction, with no recovery within a century, or the end of human control | none |

Deaths and lost living conditions are counted apart. **Deaths** are those of ten years in a row from wars, hunger, epidemics, disasters and heat, beyond what the start year had. **Lost living conditions** are counted on people and not on averages of countries; the rule is set so that the record since 1960 never leaves level 2.
