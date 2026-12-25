# Crime by country of origin, in seven host countries

Written by `scripts/century/origins_crime.py` from `src/data/century/origins-crime.json`, which gives the source, page and definition of every figure. Everything here is a ratio: the rate of people of one origin over the rate of the people of the host country.

## In short

- **In Europe the same origins stand high and low almost everywhere.** Rank correlation between two hosts with figures for many origins: 0.58 to 0.85, middle 0.70. Inside one kind of figure, suspects and people charged, it is as close: 0.75 to 0.85. Tunisia, Congo (Kinshasa), Somalia, Morocco, Iraq are in the highest third of every host that publishes them, Germany, Netherlands, United States, Greece, United Kingdom, Canada, China, India in the lowest third (48 origins in at least four of the five hosts with many origins; if the hosts had nothing in common, 0.4 origins would be in each list).
- **The United States ranks them differently.** Correlation with Europe: 0.29 (0.01 to 0.54; 54 origins). Its figures are of men who came as children, against men born there, who are often in prison.
- **Among these origins, a half to two thirds of the spread goes with the origin.** Six European hosts: 49% (41% to 57%) to the origin, 26% (20% to 34%) to the host, 25% (19% to 31%) to neither. In the three that count suspects or charges it is more: 70% (61% to 77%) to the origin, 13% (8% to 20%) to the host, 16% (11% to 23%) to neither. The origin stands here for everything that travels with it, who moved and why included.
- **The size depends on the host.** In Europe Morocco goes from 1.4 to 12.0, Somalia from 2.0 to 9.4, Pakistan from 0.5 to 2.0, India from 0.3 to 1.1. The highest are Italian, where prisoners without residence are counted over residents only.
- **Age and sex take off a quarter to two thirds of the excess**: 25% in Switzerland, 27% in Norway, 66% in Finland for the middle origin. In Norway, with place and work taken off as well, more than half of the excess of Kosovo, Iraq and Somalia stays.
- **North Africa and the Middle East stand above what income, homicide and war predict**: ×1.51 (1.13 to 2.08) over all offences, ×2.10 (1.57 to 2.66) for violence. The other origins with a Muslim majority do not: ×0.94 (0.70 to 1.24) and ×1.12 (0.80 to 1.55). So the share of Muslims at the origin goes with violence (×1.46 (1.25 to 1.69) for a standard step) and, more weakly, with all offences (×1.14 (0.97 to 1.30)), and these figures cannot tell religion from region: beside a mark for the region it is ×1.29 (0.99 to 1.66) and ×1.01 (0.82 to 1.24).
- **Strict religious views at the origin do not go with the level over all offences**: 0.07 (-0.40 to 0.54; 15) for sharia, 0.01 (-0.46 to 0.51; 14) for death for leaving Islam. For violence the link leans that way, 0.60 (-0.13 to 0.99; 10) and 0.40 (-0.33 to 0.89; 9), and cannot be told from chance.

The figures used, one series for each host:

| Host | Kind of figure | Origins |
| --- | --- | ---: |
| Switzerland | convicted, 2020-2021, age and sex taken off | 81 |
| Norway | charges, 2020-2023, nothing taken off | 70 |
| Finland | suspected, 2019-2023, age and sex taken off | 76 |
| Netherlands | men born abroad, suspected, 2018-2020, age taken off | 59 |
| Italy | men in prison, 2026, nothing else taken off | 60 |
| Germany | men, suspected, 2024, immigration offences left out, nothing else taken off | 10 |
| United States | men who arrived by age 15, in prison, 2006-2024, age taken off | 86 |

## 1. Do two hosts rank the same origins alike?

1 is the same order, 0 is no link. The range holds 95 in 100, from drawing the origins again.

| Hosts | Origins in both | Rank correlation | 95 in 100 between |
| --- | ---: | ---: | --- |
| Norway and Netherlands | 41 | 0.85 | 0.70 to 0.92 |
| Finland and Netherlands | 41 | 0.84 | 0.69 to 0.92 |
| Switzerland and Netherlands | 48 | 0.83 | 0.68 to 0.91 |
| Finland and Germany | 10 | 0.77 | 0.15 to 1.00 |
| Norway and Germany | 10 | 0.76 | 0.14 to 0.99 |
| Norway and Finland | 59 | 0.75 | 0.59 to 0.85 |
| Netherlands and Italy | 34 | 0.70 | 0.40 to 0.87 |
| Switzerland and Norway | 60 | 0.70 | 0.54 to 0.81 |
| Italy and Germany | 9 | 0.70 | 0.20 to 0.95 |
| Finland and Italy | 45 | 0.64 | 0.43 to 0.78 |
| Switzerland and Italy | 51 | 0.63 | 0.41 to 0.79 |
| Switzerland and Finland | 62 | 0.63 | 0.43 to 0.78 |
| Switzerland and Germany | 10 | 0.59 | -0.16 to 0.95 |
| Norway and Italy | 43 | 0.58 | 0.29 to 0.77 |
| Netherlands and Germany | 8 | 0.57 | -0.24 to 1.00 |
| Italy and United States | 40 | 0.49 | 0.17 to 0.72 |
| Netherlands and United States | 41 | 0.41 | 0.10 to 0.66 |
| Switzerland and United States | 51 | 0.31 | 0.03 to 0.57 |
| Germany and United States | 9 | 0.22 | -0.68 to 0.90 |
| Finland and United States | 44 | 0.15 | -0.18 to 0.46 |
| Norway and United States | 45 | 0.06 | -0.27 to 0.37 |

- Switzerland, Norway, Finland, the Netherlands and Italy: 10 pairs, from 0.58 to 0.85, middle 0.70. All 10 ranges stay above 0.
- Norway, Finland and the Netherlands, which count suspects or charges: 0.75 to 0.85. The order is as alike inside one kind of figure as across kinds.
- Germany, ten origins picked for their number of suspects, with the other European hosts: 0.57 to 0.77. Ten origins say little: 3 of 5 ranges stay above 0.
- The United States with each European host: from 0.06 to 0.49, middle 0.26. 3 of 6 ranges stay above 0.
- The United States with the six European hosts taken together: 0.29 (0.01 to 0.54), 54 origins.
- Two Norwegian tables, one of 2010-2013 with age and sex taken off and one of 2020-2023 with nothing taken off: 0.91 (0.80 to 0.95), 26 origins. This is about as close as two tables of one country come.
- Two Norwegian tables of 2020-2023, one of charges and one of persons charged, 30 origins: 0.96. One person can have many charges, and the order is the same.

## 2. How much belongs to the origin, how much to the host?

The logarithm of each ratio is a middle, plus a part of the origin, plus a part of the host, plus what is left. The host's part mixes the country itself with the kind of figure it publishes and whom it compares with, so it is not a finding about the country.

| Figures | Origins | Figures used | The origin | The host | Neither | Agreement expected between two hosts |
| --- | ---: | ---: | --- | --- | --- | --- |
| All seven hosts | 94 | 400 | 31% (22% to 39%) | 47% (41% to 56%) | 22% (17% to 26%) | 59% (49% to 67%) |
| Six European hosts | 86 | 330 | 49% (41% to 57%) | 26% (20% to 34%) | 25% (19% to 31%) | 67% (57% to 74%) |
| Five of them, without Germany | 86 | 320 | 50% (40% to 57%) | 25% (18% to 34%) | 25% (19% to 32%) | 66% (57% to 74%) |
| Four, without Germany and Italy | 81 | 260 | 66% (57% to 73%) | 10% (5% to 16%) | 24% (19% to 31%) | 73% (64% to 80%) |
| Norway, Finland and the Netherlands: suspects and charges | 71 | 177 | 70% (61% to 77%) | 13% (8% to 20%) | 16% (11% to 23%) | 81% (74% to 87%) |
| Four hosts with age and sex taken off | 75 | 213 | 63% (54% to 70%) | 10% (6% to 17%) | 27% (19% to 35%) | 70% (62% to 78%) |
| Violence: Norway, Finland, Germany | 57 | 123 | 50% (34% to 62%) | 30% (18% to 44%) | 21% (13% to 30%) | 70% (56% to 82%) |
| The five hosts, chance in the counts set apart | 86 | 320 | 48% (40% to 56%) | 28% (20% to 36%) | 24% (18% to 31%) | 67% (58% to 75%) |

The ranges come from drawing the origins again, not the hosts, of which there are few. The shares also depend on which origins are in: a set with rich and poor origins spreads more.

Chance in small counts is 2% of the spread in the five hosts. The other 21% that belongs to neither is a real difference of the same origin between hosts, or a difference in what the hosts count.

What is left has a usual size of a factor of 1.52 in the European hosts: knowing the origin and the host, the ratio is still off by about that much, up or down.

## 3. The same origin in each host

The ratio of each origin. 1 is the rate of the people it is compared with. – is not published.

| Origin | Switzerland | Norway | Finland | Netherlands | Italy | Germany | United States | Usual change between hosts |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Morocco | 5.03 | 1.93 | 1.41 | 3.18 | 11.99 | – | – | ×1.47 |
| India | 0.35 | 0.52 | 0.31 | 0.33 | 1.10 | – | 0.14 | ×1.28 |
| Pakistan | 2.01 | 1.58 | 0.51 | 1.37 | 1.61 | – | 0.17 | ×1.51 |
| Vietnam | 2.25 | 0.99 | 0.42 | 0.98 | – | – | 0.39 | ×1.43 |
| Iran | 2.01 | 2.02 | 1.28 | 2.47 | 1.14 | – | 0.18 | ×1.83 |
| Somalia | 3.32 | 4.72 | 1.98 | 3.90 | 9.43 | – | 2.68 | ×1.49 |
| Afghanistan | 2.06 | 2.91 | 1.24 | 2.44 | 4.07 | 4.15 | 0.38 | ×1.28 |
| Syria | 1.97 | 2.62 | 1.67 | 1.90 | 4.06 | 4.16 | 0.34 | ×1.30 |
| Iraq | 3.94 | 3.15 | 2.25 | 2.71 | 5.94 | 4.44 | 0.57 | ×1.22 |
| Lebanon | 1.96 | 1.38 | – | 2.27 | 2.14 | – | 0.29 | ×1.35 |
| Turkey | 2.77 | 1.47 | 1.52 | 2.03 | 3.95 | 2.48 | 0.26 | ×1.38 |
| Poland | 0.78 | 1.44 | 0.73 | 1.91 | 3.35 | 2.25 | 0.29 | ×1.39 |
| Romania | 1.74 | 1.39 | 1.34 | 1.26 | 2.60 | 3.11 | 0.37 | ×1.18 |
| Ukraine | 1.45 | 0.51 | 0.83 | – | 1.68 | 2.51 | 0.35 | ×1.38 |
| China | 0.45 | 0.48 | 0.31 | 0.50 | 0.61 | – | 0.14 | ×1.23 |
| Philippines | 1.51 | 0.48 | 0.34 | 0.67 | 0.72 | – | 0.22 | ×1.50 |
| former Yugoslavia | – | – | – | 2.03 | – | – | 0.64 | ×1.06 |
| Bosnia | 2.19 | 1.23 | 1.39 | – | 8.57 | – | 0.40 | ×1.50 |
| Kosovo | 2.65 | 2.74 | – | – | 2.66 | – | – | ×1.42 |
| Serbia | 2.40 | 1.53 | 1.52 | – | 6.95 | 3.50 | – | ×1.28 |
| North Macedonia | 1.92 | 1.91 | 1.02 | – | 2.34 | – | – | ×1.24 |
| Croatia | 1.86 | 1.08 | 1.01 | – | 4.99 | – | – | ×1.29 |

The last column takes off the level of each host first. ×1.20 means that the origin sits within about a fifth of its usual place. The table compares places in the order better than levels: a prison figure and a figure of suspects are not the same thing.

France publishes the largest groups only. People in prison for each 1,000 residents, 2026: French citizens 1.1, Algerians 7.7 (ratio 7.1), Moroccans and Tunisians together 3.8 (3.6), Portuguese 0.9 (0.9). Prisoners without residence are counted, so these are too high. The order is that of the other European hosts.

Sweden publishes regions of birth. Suspects of 2018 with age and sex taken off: rest of Africa 3.7, North Africa 3.5, Western Asia 2.8, Central Asia 2.8, East Africa 2.5, Central America and the Caribbean 2.5, rest of Europe 2.3, South America 2.2, newer EU countries 1.8, South Asia 1.6, South-East Asia and Oceania 1.4, Nordic countries 1.3, EU15 and Western Europe 1.0, United States, Canada, Australia, New Zealand 0.9, East Asia 0.9.

People who moved, and people born there to parents who moved:

| Origin | Netherlands, men, age taken off: born abroad | born there | Norway, men of 15 to 24: born abroad | born there |
| --- | ---: | ---: | ---: | ---: |
| Morocco | 3.18 | 5.19 | – | 3.09 |
| Somalia | 3.90 | 5.29 | 2.79 | 2.84 |
| Iraq | 2.71 | 3.20 | 3.13 | 2.34 |
| Iran | 2.47 | 2.29 | 2.27 | 1.65 |
| Afghanistan | 2.44 | 1.87 | 1.98 | – |
| Turkey | 2.03 | 2.75 | – | 1.77 |
| Pakistan | 1.37 | 1.92 | 2.24 | 2.39 |
| Lebanon | 2.27 | 2.64 | – | – |
| Suriname | 3.89 | 3.47 | – | – |
| Vietnam | 0.98 | 0.66 | – | 0.61 |
| India | 0.33 | 1.54 | – | – |
| China | 0.50 | 0.52 | – | – |
| Poland | 1.91 | 1.53 | 1.22 | – |
| Germany | 0.83 | 1.32 | – | – |

In the Netherlands the order carries over from one generation to the next: 0.89 (0.82 to 0.93), 59 origins. 48 of the 59 are higher in the generation born there, which there needs only one parent born abroad.

Of the 48 origins with figures in at least four of the five European hosts with many origins (Germany, with ten, is left out):

- In the highest third of every host that publishes them: Tunisia, Congo (Kinshasa), Somalia, Morocco, Iraq. Of these, in the United States: Somalia 2.68, Iraq 0.57.
- In the higher half of every host: Tunisia, Algeria, Congo (Kinshasa), Somalia, Morocco, Iraq, Afghanistan, Serbia, Syria, Egypt, Turkey.
- In the lowest third of every host: Germany, Netherlands, United States, Greece, United Kingdom, Canada, China, India.
- In the lower half of every host: Portugal, Ukraine, Spain, Hungary, France, Italy, Germany, Netherlands, Philippines, United States, Greece, United Kingdom, Canada, China, India.
- If the hosts had nothing in common, each list of thirds would hold 0.4 origins.
- Most change between hosts, the United States included: Bulgaria (×2.43), Algeria (×1.94), Sri Lanka (×1.87), Iran (×1.83), Germany (×1.71), United Kingdom (×1.71), Nigeria (×1.63), Peru (×1.56).
- Least change: Spain (×1.18), Romania (×1.18), Hungary (×1.20), Iraq (×1.22), China (×1.23), Egypt (×1.24), Ethiopia (×1.24), North Macedonia (×1.24).

Europe against the United States, 54 origins, by place from the lowest (1) to the highest (54):

- Much lower in the United States: Bulgaria (35 in Europe, 1 in the United States), Ghana (42 in Europe, 9 in the United States), Iran (33 in Europe, 7 in the United States), Peru (36 in Europe, 10 in the United States), Nigeria (49 in Europe, 24 in the United States), Ecuador (46 in Europe, 22 in the United States), Chile (37 in Europe, 14 in the United States), Turkey (40 in Europe, 17 in the United States).
- Much higher in the United States: Nepal (6, 47), Mexico (13, 51), Germany (16, 52), United Kingdom (7, 42), Thailand (22, 50), Ireland (4, 28), Australia (3, 26), Netherlands (11, 32).
- 79 of the 86 origins are in prison less often than men born in the United States. 59 are below white men born there. The people of the United States are imprisoned far more often than those of Europe, which lowers every ratio.
- Morocco, Algeria and Tunisia are not in the American table: fewer than 500 of their men were surveyed. So Moroccans in France against Moroccans in the United States cannot be tested here.

## 4. What age, sex, income and place take off

Part of the excess taken off: 100% would bring the ratio to 1. Origins whose ratio starts at 1.5 or more.

| Host | What is taken off | Origins | Middle ratio before | Middle ratio after | Part of the excess taken off, middle origin |
| --- | --- | ---: | ---: | ---: | ---: |
| Switzerland | age and sex | 48 | 3.24 | 2.51 | 25% |
| Finland | age and sex | 35 | 2.23 | 1.52 | 66% |
| Netherlands, men born abroad | age | 34 | 2.61 | 2.25 | 23% |
| Netherlands, men born there | age | 54 | 3.10 | 1.88 | 55% |
| Norway | age and sex | 13 | 2.10 | 1.70 | 27% |
| Norway | age, sex, place | 13 | 2.10 | 1.76 | 22% |
| Norway | age, sex, place, being in work | 13 | 2.10 | 1.66 | 43% |

Norway, 2010-2013, step by step:

| Origin | Nothing taken off | Age and sex | and place | and being in work |
| --- | ---: | ---: | ---: | ---: |
| Kosovo | 2.93 | 2.52 | 2.51 | 2.36 |
| Afghanistan | 2.84 | 2.08 | 2.09 | 1.89 |
| Iraq | 2.79 | 2.27 | 2.30 | 2.02 |
| Somalia | 2.76 | 2.28 | 2.34 | 1.98 |
| Iran | 2.42 | 2.17 | 2.22 | 2.02 |
| Lithuania | 2.13 | 1.62 | 1.62 | 1.52 |
| Morocco | 2.10 | 1.92 | 2.03 | 1.75 |
| Turkey | 1.94 | 1.66 | 1.71 | 1.47 |
| Chile | 1.78 | 1.70 | 1.76 | 1.66 |
| Eritrea | 1.78 | 1.49 | 1.52 | 1.17 |
| Russia | 1.77 | 1.69 | 1.69 | 1.53 |
| Sri Lanka | 1.55 | 1.40 | 1.49 | 1.38 |
| Pakistan | 1.54 | 1.42 | 1.52 | 1.25 |
| Poland | 1.47 | 1.03 | 1.05 | 0.92 |
| Vietnam | 1.45 | 1.41 | 1.45 | 1.30 |
| Bosnia | 1.33 | 1.22 | 1.23 | 1.15 |
| Sweden | 0.89 | 0.76 | 0.79 | 0.81 |
| Denmark | 0.89 | 1.10 | 1.10 | 1.10 |
| Thailand | 0.87 | 1.04 | 1.05 | 0.84 |
| India | 0.83 | 0.70 | 0.75 | 0.61 |
| China | 0.77 | 0.65 | 0.70 | 0.51 |
| Finland | 0.75 | 0.99 | 0.98 | 0.95 |
| Germany | 0.74 | 0.64 | 0.65 | 0.62 |
| Netherlands | 0.64 | 0.60 | 0.61 | 0.57 |
| United Kingdom | 0.64 | 0.64 | 0.67 | 0.64 |
| Philippines | 0.48 | 0.67 | 0.70 | 0.51 |

- Sweden, 2015-2018: born abroad 2.5 falls to 1.8 once age, sex, income, schooling and kind of municipality are taken off. Born in Sweden to two parents born abroad: 3.2 falls to 1.7. Sweden publishes regions of birth, not countries.
- Denmark, 2025, men: with age taken off, immigrants from the Middle East, North Africa, Pakistan and Turkey have 214 and those born in Denmark to parents from there 326 for the Penal Code (all men are 100). With age and social position taken off, over all laws, they have 177 and 285. The two lines count different offences, so the gap between them is not only social position.

The Netherlands, men of 18 to 22, both generations, 2023:

| Compared with men of a Dutch background | Morocco | Suriname | Turkey |
| --- | ---: | ---: | ---: |
| men of 18 to 22 only | 4.18 | 2.53 | 1.79 |
| men of 18 to 22 in vocational school (mbo) | 3.80 | 2.44 | 1.78 |
| men of 18 to 22 in vocational school (mbo), household above the low-income line | 3.64 | 2.36 | 1.79 |
| men of 18 to 22 in vocational school (mbo), household below the low-income line | 2.29 | 1.61 | 1.00 |
| men of 18 to 22 in higher education (hbo or university) | 3.19 | 1.68 | 1.10 |
| men of 18 to 22, spread over seven kinds of school as those of the origin | 3.58 | 2.27 | 1.61 |

## 5. What the origins that stand high have in common

Each origin has one level over all hosts, with the level of each host taken off. First each measure alone, as a rank correlation (95 in 100 between; origins).

| Measure at the origin | All offences, seven hosts | Violence, three hosts |
| --- | --- | --- |
| Income a person | -0.60 (-0.74 to -0.43; 93) | -0.56 (-0.76 to -0.32; 57) |
| Years of school | -0.52 (-0.67 to -0.33; 90) | -0.50 (-0.72 to -0.23; 55) |
| Movers with lower school only | 0.72 (0.58 to 0.82; 68) | 0.70 (0.53 to 0.82; 50) |
| Homicide rate | 0.44 (0.25 to 0.61; 86) | 0.41 (0.16 to 0.61; 52) |
| Battle deaths 1990-2020 | 0.40 (0.21 to 0.56; 93) | 0.35 (0.08 to 0.57; 57) |
| Share who came as refugees | 0.60 (0.46 to 0.71; 76) | 0.69 (0.51 to 0.81; 54) |
| Share who stayed over 15 years | 0.02 (-0.22 to 0.24; 68) | 0.04 (-0.25 to 0.31; 50) |
| Share of Muslims | 0.25 (0.05 to 0.44; 93) | 0.56 (0.34 to 0.72; 57) |

Then together. A standard step is one standard deviation between origins. The last column is 1 when a measure has nothing in common with the others and grows with the overlap.

| Figures | Measure | A standard step multiplies the ratio by | 95 in 100 between | Explained by it alone among the others | How much it overlaps the others |
| --- | --- | ---: | --- | ---: | ---: |
| All offences, seven hosts: 86 origins, 34% explained | Income a person | ×0.88 | 0.75 to 1.03 | 2% | 1.9 |
|  | Homicide rate | ×1.16 | 1.03 to 1.33 | 4% | 1.4 |
|  | Battle deaths 1990-2020 | ×1.09 | 0.95 to 1.25 | 2% | 1.4 |
|  | Share of Muslims | ×1.14 | 0.97 to 1.30 | 3% | 1.5 |
| All offences, Europe: 79 origins, 33% explained | Income a person | ×0.90 | 0.76 to 1.09 | 2% | 1.8 |
|  | Homicide rate | ×1.12 | 0.98 to 1.30 | 2% | 1.3 |
|  | Battle deaths 1990-2020 | ×1.12 | 0.97 to 1.28 | 2% | 1.4 |
|  | Share of Muslims | ×1.19 | 1.01 to 1.38 | 6% | 1.4 |
| All offences, Switzerland, Norway, Finland and the Netherlands: 75 origins, 38% explained | Income a person | ×0.87 | 0.71 to 1.04 | 3% | 1.8 |
|  | Homicide rate | ×1.11 | 0.98 to 1.30 | 2% | 1.3 |
|  | Battle deaths 1990-2020 | ×1.08 | 0.94 to 1.23 | 1% | 1.4 |
|  | Share of Muslims | ×1.23 | 1.05 to 1.40 | 8% | 1.4 |
| Violence, three hosts: 52 origins, 55% explained | Income a person | ×0.94 | 0.77 to 1.18 | 1% | 1.7 |
|  | Homicide rate | ×1.14 | 1.00 to 1.27 | 3% | 1.3 |
|  | Battle deaths 1990-2020 | ×1.02 | 0.88 to 1.17 | 0% | 1.4 |
|  | Share of Muslims | ×1.46 | 1.25 to 1.69 | 26% | 1.4 |
| Theft, Norway and Finland: 51 origins, 21% explained | Income a person | ×0.88 | 0.72 to 1.06 | 2% | 1.8 |
|  | Homicide rate | ×1.04 | 0.90 to 1.23 | 0% | 1.3 |
|  | Battle deaths 1990-2020 | ×0.97 | 0.81 to 1.11 | 0% | 1.7 |
|  | Share of Muslims | ×1.22 | 1.00 to 1.43 | 7% | 1.5 |
| Drugs, Norway and Finland: 47 origins, 26% explained | Income a person | ×1.15 | 0.89 to 1.51 | 3% | 1.7 |
|  | Homicide rate | ×1.11 | 0.90 to 1.38 | 2% | 1.3 |
|  | Battle deaths 1990-2020 | ×0.89 | 0.70 to 1.06 | 2% | 1.7 |
|  | Share of Muslims | ×1.47 | 1.20 to 1.80 | 24% | 1.5 |

With who came, how long they have stayed, and the region (North Africa and the Middle East, with Turkey and Iran):

| Figures | Measure | A standard step multiplies the ratio by | 95 in 100 between | Explained by it alone among the others | How much it overlaps the others |
| --- | --- | ---: | --- | ---: | ---: |
| All offences: 64 origins, 36% explained | Income a person | ×0.91 | 0.76 to 1.10 | 1% | 2.1 |
|  | Homicide rate | ×1.11 | 0.98 to 1.28 | 3% | 1.2 |
|  | Battle deaths 1990-2020 | ×1.05 | 0.89 to 1.23 | 0% | 1.8 |
|  | Share who came as refugees | ×1.00 | 0.84 to 1.21 | 0% | 2.2 |
|  | Share who stayed over 15 years | ×1.04 | 0.93 to 1.19 | 0% | 1.2 |
|  | Share of Muslims | ×1.25 | 1.06 to 1.45 | 10% | 1.5 |
| All offences: 86 origins, 37% explained | Income a person | ×0.83 | 0.69 to 0.99 | 4% | 2.2 |
|  | Homicide rate | ×1.13 | 1.00 to 1.31 | 3% | 1.4 |
|  | Battle deaths 1990-2020 | ×1.07 | 0.93 to 1.22 | 1% | 1.4 |
|  | Share of Muslims | ×1.01 | 0.82 to 1.24 | 0% | 2.8 |
|  | North Africa and Middle East | ×1.16 | 1.00 to 1.37 | 3% | 2.2 |
| All offences: 64 origins, 44% explained | Homicide rate | ×1.10 | 0.99 to 1.23 | 3% | 1.1 |
|  | Battle deaths 1990-2020 | ×1.01 | 0.88 to 1.13 | 0% | 1.4 |
|  | Movers with lower school only | ×1.26 | 1.12 to 1.53 | 10% | 1.7 |
|  | Share of Muslims | ×1.17 | 1.00 to 1.35 | 5% | 1.5 |
| All offences: 64 origins, 45% explained | Homicide rate | ×1.10 | 0.99 to 1.24 | 3% | 1.1 |
|  | Battle deaths 1990-2020 | ×1.00 | 0.87 to 1.14 | 0% | 1.4 |
|  | Movers with lower school only | ×1.27 | 1.12 to 1.54 | 10% | 1.7 |
|  | Share of Muslims | ×1.12 | 0.92 to 1.37 | 2% | 2.4 |
|  | North Africa and Middle East | ×1.07 | 0.91 to 1.28 | 1% | 2.0 |
| Violence: 47 origins, 62% explained | Income a person | ×1.00 | 0.79 to 1.25 | 0% | 2.0 |
|  | Homicide rate | ×1.13 | 0.98 to 1.27 | 3% | 1.3 |
|  | Battle deaths 1990-2020 | ×0.94 | 0.76 to 1.11 | 1% | 1.8 |
|  | Share who came as refugees | ×1.28 | 1.02 to 1.59 | 6% | 2.3 |
|  | Share who stayed over 15 years | ×1.02 | 0.91 to 1.17 | 0% | 1.2 |
|  | Share of Muslims | ×1.39 | 1.19 to 1.59 | 17% | 1.5 |
| Violence: 52 origins, 58% explained | Income a person | ×0.90 | 0.74 to 1.14 | 1% | 1.9 |
|  | Homicide rate | ×1.15 | 1.01 to 1.29 | 4% | 1.3 |
|  | Battle deaths 1990-2020 | ×1.01 | 0.86 to 1.15 | 0% | 1.4 |
|  | Share of Muslims | ×1.29 | 0.99 to 1.66 | 5% | 3.1 |
|  | North Africa and Middle East | ×1.17 | 0.97 to 1.43 | 2% | 2.5 |
| Violence: 47 origins, 62% explained | Homicide rate | ×1.14 | 1.01 to 1.26 | 3% | 1.1 |
|  | Battle deaths 1990-2020 | ×0.99 | 0.86 to 1.11 | 0% | 1.4 |
|  | Movers with lower school only | ×1.24 | 1.11 to 1.52 | 7% | 1.6 |
|  | Share of Muslims | ×1.38 | 1.17 to 1.56 | 16% | 1.4 |
| Violence: 47 origins, 64% explained | Homicide rate | ×1.17 | 1.03 to 1.30 | 5% | 1.2 |
|  | Battle deaths 1990-2020 | ×0.99 | 0.83 to 1.10 | 0% | 1.4 |
|  | Movers with lower school only | ×1.25 | 1.11 to 1.51 | 7% | 1.6 |
|  | Share of Muslims | ×1.23 | 0.99 to 1.57 | 3% | 2.8 |
|  | North Africa and Middle East | ×1.16 | 0.94 to 1.39 | 2% | 2.3 |

What is left once income, homicide and war are taken into account, by group. 1 is what these three predict.

| Group | Origins, all offences | Left, all offences | Origins, violence | Left, violence |
| --- | ---: | ---: | ---: | ---: |
| North Africa and the Middle East | 9 | ×1.51 (1.13 to 2.08) | 7 | ×2.10 (1.57 to 2.66) |
| Other origins with a Muslim majority | 10 | ×0.94 (0.70 to 1.24) | 7 | ×1.12 (0.80 to 1.55) |
| All others | 67 | ×0.96 (0.90 to 1.01) | 38 | ×0.85 (0.77 to 0.94) |
| North Africa and the Middle East, the homicide rate left out | 10 | ×1.41 (1.09 to 1.84) | 8 | ×1.97 (1.56 to 2.47) |
| Other origins with a Muslim majority, the homicide rate left out | 13 | ×0.90 (0.71 to 1.14) | 9 | ×1.18 (0.86 to 1.62) |
| All others, the homicide rate left out | 70 | ×0.97 (0.92 to 1.03) | 40 | ×0.84 (0.76 to 0.92) |

The share of Muslims for a standard step, beside income, homicide and war and a mark for a region, by where the region is drawn:

| Mark | All offences | Violence |
| --- | --- | --- |
| none | ×1.14 (0.97 to 1.30) | ×1.46 (1.25 to 1.69) |
| North Africa and the Middle East, with Turkey and Iran | ×1.01 (0.82 to 1.24) | ×1.29 (0.99 to 1.66) |
| without Turkey, Iran and Sudan | ×1.04 (0.87 to 1.20) | ×1.33 (1.09 to 1.60) |
| with Pakistan and Afghanistan | ×1.08 (0.86 to 1.35) | ×1.44 (1.20 to 1.90) |
| Morocco, Algeria and Tunisia | ×1.04 (0.90 to 1.19) | ×1.42 (1.19 to 1.66) |
| none, and the homicide rate left out, which lets Somalia, Sudan and Congo in (93 and 57 origins) | ×1.07 (0.93 to 1.23) | ×1.48 (1.27 to 1.73) |

The share of Muslims beside income, homicide and war, in other cuts:

| Cut | Origins | A standard step multiplies the ratio by | 95 in 100 between |
| --- | ---: | ---: | --- |
| Without North Africa and the Middle East, all offences | 77 | ×1.00 | 0.84 to 1.16 |
| Without North Africa and the Middle East, violence | 45 | ×1.21 | 1.00 to 1.51 |
| Origins under 25,000 dollars a person, all offences | 49 | ×1.15 | 0.95 to 1.36 |
| Origins under 25,000 dollars a person, violence | 29 | ×1.58 | 1.29 to 1.89 |
| Switzerland alone | 75 | ×1.12 | 0.90 to 1.34 |
| Norway alone | 65 | ×1.29 | 1.14 to 1.46 |
| Finland alone | 70 | ×1.18 | 1.02 to 1.36 |
| Netherlands alone | 50 | ×1.32 | 1.09 to 1.60 |
| Italy alone | 53 | ×1.31 | 0.94 to 1.82 |
| United States alone | 78 | ×0.90 | 0.78 to 1.02 |

How the measures go together, 64 origins (1 is the same thing, 0 nothing in common):

| | Income a person | Homicide rate | Battle deaths 1990-2020 | Share who came as refugees | Share who stayed over 15 years | Share of Muslims |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Income a person | 1.00 | -0.37 | -0.45 | -0.57 | 0.25 | -0.47 |
| Homicide rate | -0.37 | 1.00 | 0.18 | 0.26 | -0.15 | 0.01 |
| Battle deaths 1990-2020 | -0.45 | 0.18 | 1.00 | 0.64 | 0.08 | 0.40 |
| Share who came as refugees | -0.57 | 0.26 | 0.64 | 1.00 | 0.03 | 0.46 |
| Share who stayed over 15 years | 0.25 | -0.15 | 0.08 | 0.03 | 1.00 | 0.08 |
| Share of Muslims | -0.47 | 0.01 | 0.40 | 0.46 | 0.08 | 1.00 |

Origins where at least half of the people are Muslims, by level over the hosts: Somalia 4.3, Tunisia 3.9, Algeria 3.8, Gambia 3.4, Morocco 3.1, Senegal 2.9, Iraq 2.7, Sudan 2.5, Nigeria 2.2, Eritrea 2.1, Kosovo 2.0, Afghanistan 2.0, Bosnia 1.9, Syria 1.9, Egypt 1.8, Albania 1.7, Turkey 1.6, Lebanon 1.4, Iran 1.3, Pakistan 1.0, Uzbekistan 0.9, Indonesia 0.7, Bangladesh 0.6.

Origins at 2 or more where fewer than 15 in 100 are: Angola 4.3, Cape Verde 4.2, Dominican Republic 3.8, Congo (Kinshasa) 3.7, Georgia 3.1, Kenya 2.8, Cuba 2.5, Guyana 2.4, Serbia 2.1, El Salvador 2.0.

What this shows:

- Poor, little schooled and war-torn origins stand higher, and these things come together. The closest single measure is not about the country of origin but about who moved: the share of those who moved with lower school only.
- Violence: a standard step in the share of Muslims goes with ×1.46 (1.25 to 1.69) beside income, homicide and war. This holds without Germany and without the homicide rate.
- All offences: ×1.14 (0.97 to 1.30) over seven hosts, ×1.19 (1.01 to 1.38) in Europe. The range is at the edge of 1, and in the United States it is ×0.90 (0.78 to 1.02). For theft ×1.22 (1.00 to 1.43), for drugs ×1.47 (1.20 to 1.80).
- These steps cannot be read as the effect of a religion. In the file nearly every origin of North Africa and the Middle East has a Muslim majority, so a mark for the region is a part of the same measure and not an independent control. What can be said is where the excess sits: the region stands at ×1.51 (1.13 to 2.08) of what income, homicide and war predict, ×2.10 (1.57 to 2.66) for violence; the other origins with a Muslim majority stand at ×0.94 (0.70 to 1.24) and ×1.12 (0.80 to 1.55); the rest at ×0.96 (0.90 to 1.01) and ×0.85 (0.77 to 0.94). With the homicide rate left out, which lets Somalia and Sudan in, the region stands at ×1.41 (1.09 to 1.84) and ×1.97 (1.56 to 2.47), the other origins with a Muslim majority at ×0.90 (0.71 to 1.14) and ×1.18 (0.86 to 1.62).
- Beside the mark, the share of Muslims keeps ×1.29 (0.99 to 1.66) for violence and ×1.01 (0.82 to 1.24) for all offences. A separate part for violence is neither shown nor ruled out.
- What it cannot show: a cause. These are averages of origins, not of persons. No source gives the religion of those convicted. Income, war, refuge, schooling, region and the share of Muslims overlap, and with 50 to 90 origins they can be told apart only in part.

## 6. A literal reading of scripture and little schooling

The idea tested: a literal reading of scripture together with little schooling leads to violence. The share of Muslims cannot test it. Pew asked Muslims in 38 countries in 2008-2012 whether sharia should be the law of the land and whether those who leave Islam should be put to death. Both questions were put to every Muslim surveyed, so both shares are of all Muslims asked. Only origins where at least half of the people are Muslims are used. These are the views of those who live in the country of origin, not of those who left.

Rank correlation with the level of each origin (95 in 100 between; origins):

| Offences and hosts | For sharia as law | For death for leaving Islam | Years of school at the origin | Movers with lower school only |
| --- | --- | --- | --- | --- |
| All offences, seven hosts | 0.07 (-0.40 to 0.54; 15) | 0.01 (-0.46 to 0.51; 14) | -0.44 (-0.73 to -0.05; 21) | 0.43 (-0.03 to 0.74; 21) |
| All offences, Europe | 0.11 (-0.40 to 0.59; 15) | 0.07 (-0.41 to 0.56; 14) | -0.37 (-0.69 to 0.04; 20) | 0.39 (-0.08 to 0.71; 21) |
| All offences, four hosts, age and sex taken off | -0.03 (-0.50 to 0.49; 15) | 0.02 (-0.46 to 0.52; 14) | -0.23 (-0.58 to 0.22; 19) | 0.32 (-0.22 to 0.68; 21) |
| Violence, three hosts | 0.60 (-0.13 to 0.99; 10) | 0.40 (-0.33 to 0.89; 9) | -0.52 (-0.92 to 0.03; 15) | 0.54 (0.10 to 0.82; 16) |
| Theft, Norway and Finland | 0.47 (-0.33 to 0.84; 9) | -0.02 (-0.73 to 0.72; 8) | -0.19 (-0.66 to 0.43; 14) | 0.26 (-0.34 to 0.68; 14) |
| Drugs, Norway and Finland | 0.45 (-0.46 to 0.94; 9) | 0.26 (-0.75 to 0.64; 8) | -0.03 (-0.58 to 0.68; 12) | 0.26 (-0.32 to 0.66; 13) |
| Norway alone | 0.72 (0.23 to 0.92; 12) | 0.47 (-0.14 to 0.80; 11) | -0.51 (-0.84 to -0.04; 17) | 0.57 (0.18 to 0.80; 17) |
| Switzerland alone | 0.02 (-0.42 to 0.51; 15) | 0.08 (-0.41 to 0.56; 14) | -0.24 (-0.58 to 0.16; 18) | 0.26 (-0.25 to 0.64; 20) |
| Finland alone | 0.04 (-0.56 to 0.62; 13) | -0.03 (-0.61 to 0.66; 12) | -0.42 (-0.77 to 0.03; 20) | 0.51 (0.12 to 0.74; 18) |
| Netherlands alone | 0.16 (-0.53 to 0.69; 10) | 0.12 (-0.59 to 0.84; 9) | -0.14 (-0.60 to 0.38; 15) | 0.21 (-0.45 to 0.72; 15) |
| Italy alone | -0.01 (-0.48 to 0.45; 15) | -0.20 (-0.67 to 0.32; 14) | 0.18 (-0.30 to 0.62; 20) | 0.10 (-0.40 to 0.57; 18) |
| United States alone | -0.14 (-0.84 to 0.50; 13) | -0.14 (-0.70 to 0.54; 13) | 0.04 (-0.45 to 0.55; 18) | 0.34 (-0.21 to 0.74; 15) |

Together, with their product for the idea that the two work only in company:

| Offences | Origins | Attitude: a standard step | Movers with lower school only: a standard step | Both at once, beyond each | Explained: attitude alone, schooling alone, both, with the product |
| --- | ---: | --- | --- | --- | --- |
| All offences, death for leaving Islam | 14 | ×0.97 (0.72 to 1.21) | ×1.25 (0.95 to 1.69) | ×0.98 (0.69 to 2.01) | 1%, 22%, 22%, 22% |
| Violence, death for leaving Islam | 9 | ×1.10 (0.70 to 1.60) | ×1.22 (0.86 to 1.95) | ×1.07 (0.16 to 3.00) | 3%, 18%, 23%, 25% |
| All offences, sharia as law | 15 | ×0.99 (0.79 to 1.24) | ×1.27 (0.97 to 1.68) | ×1.22 (0.84 to 2.73) | 0%, 24%, 24%, 39% |
| Violence, sharia as law | 10 | ×1.21 (0.82 to 1.44) | ×1.19 (1.01 to 1.90) | ×1.12 (0.70 to 3.77) | 25%, 21%, 39%, 45% |

Origin by origin, from the highest level:

| Origin | Level, all offences | Level, violence | For sharia as law | For death for leaving Islam | Years of school | Movers with lower school only |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Somalia | 4.28 | 9.09 | – | – | – | 51% |
| Tunisia | 3.94 | – | 56% | 18% | 7.4 | 29% |
| Algeria | 3.81 | 4.37 | – | – | 7.2 | 26% |
| Gambia | 3.37 | 8.40 | – | – | 4.5 | – |
| Morocco | 3.14 | 4.74 | 83% | – | 6.0 | 35% |
| Senegal | 2.94 | – | 55% | 35% | 2.9 | 34% |
| Iraq | 2.73 | 6.62 | 91% | 41% | 6.7 | 36% |
| Sudan | 2.50 | 8.19 | – | – | 3.9 | 41% |
| Nigeria | 2.20 | 3.32 | 71% | 29% | 7.4 | 24% |
| Eritrea | 2.08 | 3.46 | – | – | 5.1 | 57% |
| Kosovo | 1.97 | 3.07 | 20% | 3% | – | 35% |
| Afghanistan | 1.97 | 5.55 | 99% | 79% | 2.8 | 42% |
| Bosnia | 1.93 | 2.19 | 15% | 4% | 10.5 | 20% |
| Syria | 1.91 | 5.81 | – | – | 6.0 | 50% |
| Egypt | 1.82 | 3.30 | 74% | 88% | 9.9 | 15% |
| Albania | 1.68 | 2.47 | 12% | 2% | 10.1 | 22% |
| Turkey | 1.64 | 2.52 | 12% | 8% | 8.8 | 41% |
| Lebanon | 1.38 | – | 29% | 17% | 10.4 | 39% |
| Iran | 1.32 | 3.98 | – | – | 10.7 | 18% |
| Pakistan | 1.03 | 1.38 | 84% | 75% | 4.4 | 27% |
| Uzbekistan | 0.92 | – | – | – | 11.9 | – |
| Indonesia | 0.73 | – | 72% | 16% | 8.6 | 14% |
| Bangladesh | 0.64 | – | 82% | 43% | 7.1 | 16% |

What this shows:

- All offences: the views explain almost nothing. For death for leaving Islam 1% of the spread, schooling 22%, 14 origins; for sharia as law 0% of the spread, schooling 24%, 15 origins. Little schooling goes with a higher level, with a range that touches 0. The two together do no better than schooling alone, and their product adds nothing that can be told from chance.
- Violence: the link with the views is in the direction of the idea, 0.60 (-0.13 to 0.99; 10) for sharia and 0.40 (-0.33 to 0.89; 9) for death for leaving Islam, and both ranges cross 0. Theft and drugs give 0.47 (-0.33 to 0.84; 9) and 0.45 (-0.46 to 0.94; 9) for sharia. Violence cannot be told from theft or drugs.
- One host by one, sharia: Norway 0.72 (0.23 to 0.92; 12), Switzerland 0.02 (-0.42 to 0.51; 15), Finland 0.04 (-0.56 to 0.62; 13), Netherlands 0.16 (-0.53 to 0.69; 10), Italy -0.01 (-0.48 to 0.45; 15), United States -0.14 (-0.84 to 0.50; 13). Among so many tests one range in twenty is expected to miss 0 by chance.
- Origins that do not fit. Strict views and a low level: Pakistan 1.0, Bangladesh 0.6, Indonesia 0.7. Mild views and a level near 2: Bosnia 1.9, Kosovo 2.0, Albania 1.7, Turkey 1.6. Views in the lower half and the highest level: Tunisia 3.9. Egypt, with the strictest answers on leaving Islam, stands between the two at 1.8. Malaysia is in the American table only, at 0.12, and Kazakhstan in one table only (Finland, 0.61).
- Origins that fit: Iraq 2.7 and Afghanistan 2.0, with strict views and a high level.
- What so few origins can show: with 15 origins a rank correlation has to pass about 0.5 to be told from chance, with 12 about 0.6, with 9 about 0.7. Smaller links would be missed. Somalia, Algeria, Syria and Iran were not surveyed, and Morocco was not asked about leaving Islam. The idea is not confirmed here, and a weak form of it is not ruled out.

## 7. In people

Out of 1,000 of the group in one year. Norway 2010-2013 counts four years.

| Origin | Switzerland, men, convicted | Netherlands, men born abroad, suspected | Netherlands, men born there, suspected | Norway, men of 15 to 35, charged | Norway, charged in four years | Finland, suspected | Italy, men, in prison on the day |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **The people compared with** | **4.0** | **10.6** | **10.6** | **41.0** | **44.9** | **23.4** | **1.6** |
| Morocco | 25.9 | 30.1 | 92.8 | 83.6 | 94.2 | 61.3 | 19.7 |
| India | 1.5 | 4.8 | 26.3 | – | 37.2 | 12.2 | 1.8 |
| Pakistan | 10.5 | 15.8 | 34.7 | 51.6 | 69.3 | 21.8 | 2.7 |
| Vietnam | 8.8 | 10.4 | 12.2 | 47.2 | 65.1 | 17.6 | – |
| Iran | 10.6 | 28.7 | 42.9 | 69.0 | 108.6 | 51.4 | 1.9 |
| Somalia | 18.8 | 57.5 | 103.9 | 81.5 | 123.8 | 66.5 | 15.5 |
| Afghanistan | 12.9 | 33.3 | 35.3 | 68.0 | 127.6 | 60.8 | 6.7 |
| Syria | 11.8 | 28.9 | 52.1 | 35.9 | – | 51.7 | 6.7 |
| Iraq | 22.1 | 33.1 | 61.7 | 95.7 | 125.3 | 92.1 | 9.8 |
| Lebanon | 12.1 | 26.4 | 49.3 | – | – | – | 3.5 |
| Turkey | 13.9 | 20.5 | 48.5 | 58.7 | 87.0 | 57.3 | 6.5 |
| Poland | 4.3 | 27.4 | 20.4 | 36.9 | 66.2 | 24.8 | 5.5 |
| Romania | 8.0 | 19.1 | 25.3 | 40.6 | – | 49.5 | 4.3 |
| Ukraine | 5.3 | – | – | – | – | 30.7 | 2.8 |
| China | 2.3 | 6.8 | 9.0 | – | 34.4 | 10.8 | 1.0 |
| Philippines | 5.7 | 9.3 | 17.7 | 21.8 | 21.8 | 10.3 | 1.2 |
| former Yugoslavia | – | 21.7 | 44.4 | – | – | – | – |
| Bosnia | 9.8 | – | – | 44.9 | 59.9 | 46.2 | 14.1 |
| Kosovo | 14.0 | – | – | 88.2 | 131.5 | – | 4.4 |
| Serbia | 10.9 | – | – | – | – | 57.0 | 11.4 |
| North Macedonia | 9.8 | – | – | – | – | 36.0 | 3.9 |
| Croatia | 8.6 | – | – | – | – | 34.1 | 8.2 |
| Algeria | 30.7 | 28.1 | 78.7 | – | – | 47.6 | 40.0 |
| Tunisia | 23.3 | 30.0 | 71.6 | – | – | 76.4 | 28.4 |
| Albania | 9.7 | – | – | – | – | 44.5 | 9.3 |
| Suriname | – | 33.5 | 57.7 | – | – | – | – |
| Germany | 3.3 | 9.4 | 10.1 | 22.7 | 33.1 | 13.9 | 3.0 |

- A high ratio still leaves most people out of the figure. The highest rate of a year among men of 15 to 35 in Norway is Palestine: 96 of 1,000 charged, 904 not.
- Over a life the part is larger. Denmark, men born in 1987, sentenced at least once under the Penal Code by age 37: 19 in 100 of Danish origin, 52 in 100 immigrants from the Middle East, North Africa, Pakistan and Turkey, 42.5 in 100 born in Denmark to parents from there. Men born in 1997, by age 27: 10, 32 and 33.

Part of all offences or offenders, beside the part of the residents:

| Host | Group | Part of the figure | Part of the residents |
| --- | --- | ---: | ---: |
| Norway, charges 2020-2023, people without residence counted | all immigrants | 20.1% | 12.9% |
| Norway, same | born in Norway to two immigrants | 4.9% | – |
| Norway, same | Poland | 2.3% | 1.9% |
| Norway, same | Somalia | 2.0% | 0.5% |
| Norway, same | Syria | 1.4% | 0.6% |
| Norway, same | Lithuania | 1.2% | 0.8% |
| Norway, same | Iraq | 1.1% | 0.4% |
| Netherlands, men suspected 2018-2020, both generations | Morocco | 9.0% | 2.2% |
| Netherlands, men suspected 2018-2020, both generations | Suriname | 6.1% | 2.0% |
| Netherlands, men suspected 2018-2020, both generations | Turkey | 5.5% | 2.5% |
| Netherlands, men suspected 2018-2020, both generations | former Netherlands Antilles and Aruba | 4.0% | 0.9% |
| Netherlands, men suspected 2018-2020, both generations | Poland | 1.8% | 1.0% |
| Switzerland, residents convicted 2020-2021 | all foreign citizens | 38.6% | 24.6% |
| Switzerland, residents convicted 2020-2021 | Portugal | 5.1% | 2.8% |
| Switzerland, residents convicted 2020-2021 | Italy | 4.7% | 3.9% |
| Switzerland, residents convicted 2020-2021 | Kosovo | 3.4% | 1.2% |
| Switzerland, residents convicted 2020-2021 | Germany | 2.8% | 3.7% |
| Switzerland, residents convicted 2020-2021 | Turkey | 2.2% | 0.8% |
| Finland, residents suspected 2019-2023 | all foreign citizens | 9.0% | 5.5% |
| Finland, residents suspected 2019-2023 | Estonia | 2.1% | 0.9% |
| Finland, residents suspected 2019-2023 | Iraq | 1.0% | 0.3% |
| Finland, residents suspected 2019-2023 | Russia | 0.7% | 0.6% |
| Finland, residents suspected 2019-2023 | Afghanistan | 0.4% | 0.1% |
| Finland, residents suspected 2019-2023 | Somalia | 0.3% | 0.1% |
| Sweden, residents suspected 2018 | born abroad | 35.5% | 20.5% |
| Sweden, residents suspected 2018 | born in Sweden to two parents born abroad | 8.1% | 3.5% |

## 8. Over time

The Netherlands, men of 18 to 24, ratio to men of a Dutch background (rate for 1,000 men in brackets):

| Origin and generation | 2005 | 2010 | 2015 | 2022 |
| --- | ---: | ---: | ---: | ---: |
| Morocco, born abroad | 3.3 (214) | 3.9 (213) | 5.1 (161) | 3.3 (84) |
| Turkey, born abroad | 1.3 (85) | 1.8 (100) | 2.1 (66) | 1.3 (32) |
| Suriname, born abroad | 2.2 (143) | 2.7 (149) | 3.2 (103) | 3.0 (76) |
| former Netherlands Antilles and Aruba, born abroad | 2.9 (188) | 3.2 (173) | 3.7 (118) | 3.0 (76) |
| Somalia, born abroad | 2.6 (168) | 2.2 (120) | 3.2 (101) | 3.2 (81) |
| Iraq, born abroad | 2.1 (133) | 2.5 (139) | 2.6 (81) | 2.1 (53) |
| Afghanistan, born abroad | 1.6 (101) | 2.0 (108) | 2.5 (80) | 1.9 (49) |
| Iran, born abroad | 2.1 (135) | 2.0 (111) | 2.3 (74) | 1.6 (41) |
| China, born abroad | 0.2 (16) | 0.2 (13) | 0.3 (8) | 0.3 (8) |
| Poland, born abroad | 0.8 (54) | 1.2 (63) | 1.3 (42) | 1.2 (32) |
| Morocco, born there | 4.0 (257) | 4.5 (243) | 5.7 (181) | 4.0 (103) |
| Turkey, born there | 2.2 (138) | 2.2 (120) | 2.4 (77) | 2.1 (55) |
| Suriname, born there | 2.1 (133) | 2.6 (142) | 2.8 (90) | 2.6 (65) |
| former Netherlands Antilles and Aruba, born there | 1.9 (125) | 2.5 (134) | 3.1 (99) | 3.3 (84) |
| Iraq, born there | 1.4 (89) | 2.3 (126) | 2.4 (76) | 2.5 (64) |
| Iran, born there | 1.7 (110) | 2.0 (111) | 1.8 (58) | 2.0 (50) |
| Vietnam, born there | 0.9 (59) | 0.7 (37) | 0.6 (19) | 0.8 (20) |
| China, born there | 0.5 (32) | 0.5 (27) | 0.4 (11) | 0.4 (10) |
| Poland, born there | 1.1 (71) | 1.0 (56) | 1.5 (48) | 1.6 (40) |
| Men of a Dutch background, for 1,000 | 64 | 54 | 32 | 26 |

- Norway, charges for each resident, 2015-2018 against 2020-2023, 58 origins born abroad: the order stays (0.89, 0.79 to 0.95). The middle origin's ratio moved by ×1.11; 39 rose, 19 fell.
- Denmark, men of 15 to 79, age taken off, against men of Danish origin, 2016 to 2025: immigrants from the Middle East, North Africa, Pakistan and Turkey went from 2.7 to 2.5 for the Penal Code and from 3.0 to 2.4 for violence.
- Denmark, men of 15 to 79, age taken off, against men of Danish origin, 2016 to 2025: men born in Denmark to parents from there went from 4.0 to 3.7 for the Penal Code and from 4.4 to 4.0 for violence.
- Sweden, born abroad, 2007 to 2018: 2.45 to 2.51; with age and sex taken off 2.33 to 2.17.
- Sweden, born in Sweden to two parents born abroad, 2007 to 2018: 3.21 to 3.32; with age and sex taken off 1.91 to 2.03.

## Limits

- A suspect is not a convict, and a conviction follows what is reported and what the police look into. A group that is watched more shows more.
- The hosts count different things: convictions, charges, suspects, people in prison. The order of the origins can be compared, the size of the ratios cannot.
- Switzerland, Finland, Germany and Italy go by citizenship. Those who became citizens leave the group, and most hosts ask for a clean record first, so the group that is left has a higher rate. They join the citizens it is compared with, which pushes the other way. Finland can be counted both ways, though not over the same offences: foreign citizens have 1.7 times the rate of Finnish citizens (2021, table 13jg), people born abroad to parents born abroad 1.4 times that of people with a Finnish background (2021, table 14pd). So citizenship seems to give the higher ratio. Norway, the Netherlands and the United States go by birth.
- Norway, Finland, the Netherlands, Switzerland and Germany count residents only. The prisons of Italy and France hold people without residence who are missing from the residents, so their ratios are too high, most of all for origins with many people without a permit. This work cannot say by how much. No finding rests on them alone, and they are not on the site.
- Age and sex are not taken off for the wide Norwegian table. Germany and Italy are men only. The wide Norwegian table counts charges, and one person can have many; the table of persons has 30 origins and the same order.
- In the Netherlands the source leaves out the rate of a band of age with few suspects. The first version of this work counted such a band as zero, which made small groups look too low (Algeria 2.0 where the count over all ages gives 3.2). The figures now use the ages of each origin.
- The American figures are of men who arrived by age 15. Their ratio is with all men born there, of whom 2.6% are inside, many times the share in Europe. The survey is official, the calculation is a think tank's.
- Germany gives ten nationalities only, those with the most suspects, which are the large groups and not those with the highest rates. They are left out of the lists of thirds.
- Denmark is missing: its statistics office publishes an index by country of origin, and did not answer. The ministry's figures by group of countries are used.
- The homicide rate is missing for Somalia, Congo (Kinshasa), Sudan and others, which are left out wherever it is used. War deaths are counted at the state that fought, so Kosovo has none. The share of refugees is of the Nordic countries, and is set to 0 for origins in the European Union.
- Schooling of those who moved is that of three Nordic countries and stands in for all hosts.
- A small count can be chance. The ranges in the data file show it for each figure; the Swiss figures of under ten convicts and the American ones of a few hundred men say little alone.
- Many tests were made. About one range in twenty misses by chance.
- Read again in the sources by a second reader: every ratio of the main series of Switzerland, Norway, Finland, the Netherlands, Italy, Germany and the United States, and 60 figures drawn at random over this file and the one on work, at least five for each host. None was copied wrongly.

## What could not be had

- Denmark, crime by country of origin (Statistics Denmark, Indvandrere i Danmark, page 107 onward; statbank.dk): dst.dk, statbank.dk and its data service gave no answer at any try. The Ministry of Immigration and the Ministry of Justice answer, with groups of countries only. A chart on a blog and a copy on a private site gave figures by country; neither is used.
- Danish Parliament, answers with tables by country of origin (ft.dk): asks for a check that the visitor is not a robot; left alone.
- Cato Institute, imprisonment by country of birth: asks for a check that the visitor is not a robot; left alone.
- United States Census Bureau, survey data: needs an account.
- France, quarterly tables of prisoners by nationality: 12 megabytes, over the limit set for this work.
- Spain, prison yearbook by nationality: not opened, over the limit; the table of convictions of the statistics office gives continents only.
- Austria and Belgium: no official table by nationality with residents beside it was found.
