# Immigration and conflicts inside the country that takes people in

Written by `scripts/century/arrivals.py`.

4,311 peaceful country-years from 1996 to 2024, 117 followed by a new conflict. Each number is added to the inputs of the fitted rate of new conflicts. ×1 means no effect.

| Added | Odds of a new conflict | 95 in 100 between |
|---|---|---|
| Immigrants, for each 1% of the people | ×1.08 | 1.00 and 1.15 |
| Immigrants from countries at war, for each 1% | ×1.03 | 0.96 and 1.12 |
| Arrivals in five years, for each 1% | ×1.08 | 0.98 and 1.20 |
| Arrivals from countries at war in five years, for each 1% | ×1.10 | 0.98 and 1.23 |

Fitted before a year and scored on the years after it. Lower log loss is better.

| Cut | New conflicts after it | Log loss without | With arrivals from countries at war | With the share of immigrants |
|---|---|---|---|---|
| 2005 | 75 | 0.0842 | 0.0840 | 0.0843 |
| 2010 | 58 | 0.0846 | 0.0843 | 0.0847 |
| 2015 | 35 | 0.0712 | 0.0710 | 0.0712 |

In 474 country-years, more than 0.5% of the people had come from countries at war since the count before. 2.1 in 100 were followed by a new conflict, against 2.8 in 100 of the others.
22 of these countries had an income over $25,000, for 323 country-years. New conflicts there: 0.

A conflict is fighting between a state and an organised group with 25 battle deaths a year. Riots, attacks and crime are not in it.
