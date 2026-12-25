# Work and public finances by country of origin

Written by `scripts/century/origins_work.py` from `src/data/century/origins-work.json`.

9,887 figures from 45 tables and pages; the data file names each one. Employment covers people born abroad to two parents born abroad where the source allows it: Denmark, Finland, Norway and Sweden (registers, 2024, ages 20 to 64), the Netherlands (survey, 2024, 25 to 64), England and Wales (census, 2021, 16 to 64), the United States (census, 2000, 16 and over).

## 1. Do the same origins do well or badly everywhere?

Rank correlation of the employment gaps of the same origins in two hosts. 1: the same order. 0: no link. In brackets, the range that holds 95 in 100 draws of origins.

| Hosts | Origins, men and women | Men | Women |
|---|---|---|---|
| Denmark and Finland | 59, 59 | 0.47 (0.23 to 0.67) | 0.76 (0.60 to 0.86) |
| Denmark and Norway | 59, 59 | 0.66 (0.44 to 0.81) | 0.83 (0.72 to 0.91) |
| Denmark and Sweden | 60, 60 | 0.31 (0.05 to 0.55) | 0.71 (0.54 to 0.82) |
| Denmark and Netherlands | 50, 55 | 0.63 (0.39 to 0.78) | 0.76 (0.59 to 0.86) |
| Denmark and England and Wales | 60, 60 | 0.46 (0.23 to 0.63) | 0.73 (0.57 to 0.82) |
| Denmark and United States | 19, 19 | 0.20 (-0.39 to 0.72) | 0.82 (0.54 to 0.95) |
| Finland and Norway | 65, 64 | 0.61 (0.39 to 0.77) | 0.78 (0.64 to 0.86) |
| Finland and Sweden | 66, 65 | 0.36 (0.12 to 0.58) | 0.70 (0.54 to 0.81) |
| Finland and Netherlands | 52, 58 | 0.66 (0.43 to 0.81) | 0.75 (0.61 to 0.84) |
| Finland and England and Wales | 66, 65 | 0.45 (0.20 to 0.64) | 0.71 (0.53 to 0.83) |
| Finland and United States | 19, 19 | 0.10 (-0.43 to 0.61) | 0.83 (0.58 to 0.95) |
| Norway and Sweden | 66, 66 | 0.48 (0.27 to 0.63) | 0.71 (0.54 to 0.81) |
| Norway and Netherlands | 52, 58 | 0.62 (0.38 to 0.80) | 0.80 (0.67 to 0.88) |
| Norway and England and Wales | 66, 66 | 0.31 (0.06 to 0.52) | 0.71 (0.55 to 0.83) |
| Norway and United States | 19, 19 | 0.22 (-0.38 to 0.72) | 0.85 (0.61 to 0.95) |
| Sweden and Netherlands | 52, 59 | 0.18 (-0.10 to 0.45) | 0.56 (0.35 to 0.73) |
| Sweden and England and Wales | 67, 67 | 0.14 (-0.12 to 0.40) | 0.57 (0.38 to 0.73) |
| Sweden and United States | 19, 19 | 0.23 (-0.32 to 0.66) | 0.74 (0.43 to 0.90) |
| Netherlands and England and Wales | 52, 59 | 0.66 (0.46 to 0.79) | 0.81 (0.67 to 0.89) |
| Netherlands and United States | 17, 18 | 0.07 (-0.55 to 0.60) | 0.60 (0.06 to 0.92) |
| England and Wales and United States | 19, 19 | 0.44 (-0.08 to 0.85) | 0.83 (0.56 to 0.93) |

Middle of the 15 pairs without the United States: 0.47 for men, 0.73 for women. With it, 21 pairs: 0.44 and 0.75.
Only origins with an income under $30,000, without the United States: 0.58 for men, 0.75 for women. So the order is not only rich against poor.
The United States figures are of 2000 and cover everyone aged 16 and over, retired people included. The people born there are older than most who moved, so nearly every origin looks better there (Morocco, men, +9). Its gaps are not comparable with the others and are not on the site.

## 2. Origin, host or neither?

Share of the spread in employment that goes with the origin wherever its people live, with the host whatever the origin, and with neither (one origin in one host). Only origins with a figure in every host of the row.

| Hosts | What | Origins | Origin, % | Host, % | Neither, % | Spread, points |
|---|---|---|---|---|---|---|
| Six hosts, 2021 to 2024 | men, rate | 46 | 43 (31 to 53) | 25 (20 to 34) | 32 (24 to 40) | 10.0 |
| Six hosts, 2021 to 2024 | women, rate | 49 | 69 (59 to 75) | 13 (10 to 19) | 18 (13 to 25) | 13.9 |
| Six hosts, 2021 to 2024 | men, gap | 46 | 45 (32 to 56) | 22 (14 to 33) | 33 (25 to 42) | 9.7 |
| Six hosts, 2021 to 2024 | women, gap | 49 | 68 (57 to 75) | 15 (11 to 22) | 18 (13 to 23) | 14.0 |
| Seven hosts, with the United States in 2000 | men, rate | 17 | 51 (30 to 63) | 20 (12 to 37) | 29 (19 to 39) | 9.8 |
| Seven hosts, with the United States in 2000 | women, rate | 18 | 64 (44 to 75) | 20 (13 to 37) | 15 (10 to 23) | 14.9 |
| Seven hosts, with the United States in 2000 | men, gap | 17 | 39 (19 to 52) | 39 (25 to 60) | 22 (14 to 30) | 11.2 |
| Seven hosts, with the United States in 2000 | women, gap | 18 | 60 (39 to 72) | 26 (17 to 44) | 14 (10 to 20) | 15.5 |

Rate: the employment rate itself. Gap: the rate less that of people without a migrant background in that host. “Neither” also holds chance in small groups and the different ages counted in each host.

## 3. How much is who moved?

For the same origin in different hosts: points of employment that go with 10 points more higher education among those who moved, once each origin and each host has its own level. Share: how much of what is left between hosts it explains.

| Hosts | Sex | Origins, figures | Points for 10 more in 100 with higher education | Share explained, % |
|---|---|---|---|---|
| Six hosts | men | 69, 331 | -0.3 (-1.2 to +0.4) | 0 |
| Six hosts | women | 69, 337 | -0.0 (-1.1 to +1.0) | 0 |
| Six hosts, origins under $30,000 | men | 48, 235 | +0.4 (-0.6 to +1.1) | 0 |
| Six hosts, origins under $30,000 | women | 48, 238 | +0.9 (-0.4 to +2.3) | 2 |
| Without the United States | men | 69, 312 | -0.4 (-1.3 to +0.3) | 0 |
| Without the United States | women | 69, 318 | -0.2 (-1.2 to +0.9) | 0 |
| Denmark, Norway and Sweden: one definition, one year | men | 69, 194 | -0.6 (-1.6 to +0.4) | 1 |
| Denmark, Norway and Sweden: one definition, one year | women | 69, 194 | -0.5 (-1.6 to +0.6) | 0 |

No link between the schooling of those who moved and their work can be seen here. That is not proof of none: the share is of everyone from an origin, men and women, whatever their age; hosts define it differently; and a diploma from elsewhere is not always recognised or recorded.

Denmark, Norway and Sweden, with two more things that differ between hosts for the same origin. Points of employment for 10 more in 100.

| Sex | Origins, figures | Higher education | Came as refugees or their family | Came less than 8 years ago | Share explained, % |
|---|---|---|---|---|---|
| men | 51, 144 | +0.8 (-0.6 to +2.7) | -1.8 (-3.3 to +0.1) | -0.9 (-1.8 to +0.1) | 18 |
| women | 51, 144 | +1.3 (-0.5 to +3.3) | -1.3 (-2.5 to +0.1) | -1.6 (-2.7 to -0.6) | 18 |

### Four origins, host by host

Employment in %, gap in points against people without a migrant background, same sex. Higher education among those who moved in % of those with known education, and as a multiple of the share at home (Barro-Lee, 2015, some or completed).

**Morocco** (at home: 12% with some higher education)

| Host | Men | Women | Higher education, % | Against home | Refugees and family, % of recorded permits |
|---|---|---|---|---|---|
| Denmark, 20-64, 2024 | 67 (-16) | 55 (-25) | 31 | ×2.6 | 6 |
| Finland, 20-64, 2024 | 56 (-18) | 42 (-36) | – | – | – |
| Norway, 20-64, 2024 | 60 (-23) | 49 (-31) | 28 | ×2.4 | 9 |
| Sweden, 20-64, 2024 | 71 (-14) | 59 (-26) | 33 | ×2.8 | 8 |
| Netherlands, 25-64, 2024 | 64 (-26) | 40 (-43) | 13 | ×1.1 | – |
| England and Wales, 16-64, 2021 | 71 (-3) | 39 (-30) | 34 | ×2.9 | – |
| United States, 16 and over, 2000 | 75 (+9) | 47 (-8) | 36 | ×3.1 | – |
| France, with Tunisia, 15-64, 2025 | both sexes 61 (-11) |  | 27 | – | – |
| Belgium, North African origin, both generations, 20-64, 2022 | both sexes 51 (-24) |  | – | – | – |

**India** (at home: 11% with some higher education)

| Host | Men | Women | Higher education, % | Against home | Refugees and family, % of recorded permits |
|---|---|---|---|---|---|
| Denmark, 20-64, 2024 | 87 (+4) | 62 (-18) | 90 | ×8.0 | 1 |
| Finland, 20-64, 2024 | 74 (+0) | 49 (-29) | – | – | – |
| Norway, 20-64, 2024 | 84 (+1) | 64 (-16) | 82 | ×7.3 | 1 |
| Sweden, 20-64, 2024 | 83 (-2) | 59 (-26) | 85 | ×7.6 | 1 |
| Netherlands, 25-64, 2024 | 91 (+2) | 70 (-13) | 70 | ×6.2 | – |
| England and Wales, 16-64, 2021 | 80 (+6) | 63 (-5) | 51 | ×4.5 | – |
| United States, 16 and over, 2000 | 80 (+14) | 51 (-4) | 69 | ×6.2 | – |

**Pakistan** (at home: 9% with some higher education)

| Host | Men | Women | Higher education, % | Against home | Refugees and family, % of recorded permits |
|---|---|---|---|---|---|
| Denmark, 20-64, 2024 | 77 (-6) | 51 (-29) | 45 | ×4.9 | 3 |
| Finland, 20-64, 2024 | 65 (-9) | 31 (-47) | – | – | – |
| Norway, 20-64, 2024 | 76 (-7) | 46 (-34) | 42 | ×4.5 | 9 |
| Sweden, 20-64, 2024 | 78 (-7) | 43 (-42) | 53 | ×5.7 | 8 |
| Netherlands, 25-64, 2024 | 77 (-12) | 38 (-45) | 34 | ×3.7 | – |
| England and Wales, 16-64, 2021 | 75 (+1) | 31 (-38) | 29 | ×3.1 | – |
| United States, 16 and over, 2000 | 76 (+10) | 35 (-20) | 51 | ×5.5 | – |

**Vietnam** (at home: 7% with some higher education)

| Host | Men | Women | Higher education, % | Against home | Refugees and family, % of recorded permits |
|---|---|---|---|---|---|
| Denmark, 20-64, 2024 | 76 (-7) | 74 (-6) | 36 | ×5.3 | 7 |
| Finland, 20-64, 2024 | 63 (-11) | 62 (-16) | – | – | – |
| Norway, 20-64, 2024 | 71 (-12) | 68 (-12) | 32 | ×4.7 | 31 |
| Sweden, 20-64, 2024 | 76 (-9) | 75 (-10) | 26 | ×3.8 | 5 |
| Netherlands, 25-64, 2024 | 81 (-8) | 74 (-9) | 28 | ×4.1 | – |
| England and Wales, 16-64, 2021 | 60 (-14) | 55 (-13) | 30 | ×4.5 | – |
| United States, 16 and over, 2000 | 66 (+0) | 55 (-1) | 19 | ×2.8 | – |
| France, South-East Asia, 15-64, 2025 | both sexes 74 (+2) |  | 35 | – | – |

Higher education means a bachelor's degree at 25 and over in the United States, level 4 or above at 16 and over in England and Wales, ISCED 5 to 8 at 25 to 64 in the Nordic countries, HBO or university at 15 to 75 in the Netherlands, a diploma above two years after the baccalauréat in France. Compare origins inside a host first, then hosts.
Refugees and family: of the people whose first permit is on record. The records leave out many older arrivals: in Denmark they hold 3,665 of the 10,661 people born in Vietnam. So refugees who came early are undercounted.

### Higher education among those who moved, %, other origins

At home: some or completed, ages 25 to 64, 2015 (Barro-Lee), then completed, 25 and over, newest year (World Bank).

| Origin | At home, some or completed | At home, completed | Denmark | Norway | Sweden | Netherlands | England and Wales | United States |
|---|---|---|---|---|---|---|---|---|
| Iran | 28 | 23 | 62 | 55 | 52 | 48 | 48 | 51 |
| Somalia | – | – | 21 | 16 | 11 | 7 | 24 | 17 |
| Turkey | 17 | 24 | 23 | 34 | 28 | 19 | 35 | 43 |
| Algeria | 14 | 3 | 48 | 46 | 44 | – | 40 | 49 |
| Lebanon | – | 37 | 25 | 37 | 26 | 51 | 51 | 36 |
| Syria | 5 | 6 | 22 | 26 | 29 | 17 | 30 | 33 |
| Afghanistan | 10 | – | 32 | 26 | 17 | 26 | 21 | 29 |
| Egypt | 17 | 17 | 63 | 72 | 62 | 43 | 62 | 60 |
| Nigeria | – | 11 | 51 | 61 | 50 | 40 | 68 | 59 |

## 4. Years of stay and the second generation

Gap in points against people without a migrant background, ages 20 to 64, 2024, middle of the hosts among Denmark, Finland, Norway and Sweden. This compares people who came at different times; it does not follow the same people.

| Origin | Men, 0-3 years | Men, 4-7 years | Men, 8-15 years | Men, over 15 years | Women, 0-3 years | Women, 4-7 years | Women, 8-15 years | Women, over 15 years |
|---|---|---|---|---|---|---|---|---|
| All origins | -18 | -11 | -10 | -10 | -36 | -18 | -13 | -10 |
| Syria | -44 | -24 | -18 | -24 | -72 | -50 | -36 | -26 |
| Afghanistan | -30 | -6 | -5 | -8 | -68 | -40 | -28 | -20 |
| Somalia | -37 | -22 | -22 | -28 | -61 | -43 | -36 | -30 |
| Eritrea | -34 | -8 | -2 | -9 | -64 | -28 | -13 | -3 |
| Iraq | -26 | -20 | -20 | -24 | -55 | -38 | -28 | -30 |
| Iran | -16 | -8 | -10 | -16 | -40 | -18 | -12 | -17 |
| Lebanon | -20 | -6 | -17 | -22 | -49 | -37 | -30 | -33 |
| Turkey | -16 | -4 | -6 | -12 | -42 | -23 | -19 | -31 |
| Pakistan | -8 | +2 | -2 | -10 | -52 | -38 | -30 | -26 |
| Morocco | -18 | -14 | -15 | -18 | -46 | -33 | -20 | -22 |
| India | -4 | +6 | +4 | -2 | -34 | -16 | -10 | -8 |
| Vietnam | -14 | -5 | -8 | -9 | -28 | -8 | -6 | -10 |
| Sri Lanka | -10 | +4 | -1 | -4 | -38 | -20 | -10 | -8 |
| Bosnia and Herzegovina | -11 | -5 | -4 | -8 | -22 | -5 | -1 | -7 |
| Thailand | -14 | -9 | -10 | -8 | -28 | -4 | +0 | -4 |
| Philippines | +2 | +2 | +2 | -2 | -17 | -0 | +3 | +4 |
| China | -30 | -14 | -11 | -7 | -40 | -18 | -11 | -6 |
| Nigeria | -8 | -4 | -6 | -9 | -31 | -12 | -11 | -8 |
| Poland | -6 | -12 | -10 | -5 | -16 | -9 | -6 | -2 |

Men, over 15 years: 12 of 69 origins are still 15 points or more behind: Algeria -32, Somalia -28, Iraq -24, Syria -24, Lebanon -22, Tunisia -22, Sudan -19, Egypt -18, Morocco -18, Kosovo -18, Jordan -17, Iran -16.

Women, over 15 years: 16 of 69 origins are still 15 points or more behind: Lebanon -33, Turkey -31, Somalia -30, Iraq -30, Tunisia -29, Pakistan -26, Syria -26, Algeria -25, Egypt -23, Jordan -22, Kosovo -22, Morocco -22, Afghanistan -20, North Macedonia -18, Iran -17, South Korea -16.

By reason, people born outside the EU, 2024, employment in %.

| Host | Reason | 0-3 years, men / women | 4-7 years, men / women | 8-15 years, men / women | over 15 years, men / women |
|---|---|---|---|---|---|
| Denmark | refugees and their family | 65 / 20 | 73 / 41 | 74 / 52 | 53 / 43 |
| Denmark | other family | 74 / 52 | 81 / 70 | 80 / 79 | 73 / 70 |
| Denmark | work, study and other | 76 / 58 | 81 / 67 | 82 / 72 | 75 / 68 |
| Norway | refugees and their family | 36 / 13 | 67 / 36 | 68 / 55 | 63 / 61 |
| Norway | other family | 65 / 44 | 78 / 65 | 76 / 73 | 72 / 70 |
| Norway | work, study and other | 72 / 58 | 81 / 79 | 85 / 85 | 82 / 86 |
| Sweden | refugees and their family | 42 / 27 | 70 / 48 | 69 / 59 | 74 / 75 |
| Sweden | other family | 56 / 33 | 70 / 60 | 73 / 72 | 75 / 75 |
| Sweden | work, study and other | 70 / 50 | 85 / 74 | 79 / 76 | 79 / 81 |

Norway, ages 20 to 66, 2025, both sexes, employment in %. People without a migrant background: 79.5.

| Origin | 1-2 years | 3-4 years | 5-6 years | 7-10 years | 10-15 years | over 15 years |
|---|---|---|---|---|---|---|
| Syria | 30 | 32 | 43 | 52 | 56 | 52 |
| Afghanistan | 26 | 37 | 49 | 70 | 66 | 68 |
| Somalia | 30 | 44 | 50 | 53 | 50 | 48 |
| Eritrea | 27 | 44 | 61 | 78 | 81 | 76 |
| Iraq | 43 | 54 | 53 | 53 | 56 | 53 |
| Iran | 54 | 69 | 73 | 68 | 69 | 62 |
| Pakistan | 53 | 68 | 74 | 67 | 68 | 58 |
| Turkey | 48 | 62 | 74 | 74 | 67 | 50 |
| Morocco | 46 | 56 | 64 | 56 | 61 | 51 |
| India | 58 | 70 | 78 | 83 | 84 | 76 |
| Vietnam | 69 | 63 | 70 | 82 | 80 | 66 |
| Philippines | 53 | 78 | 86 | 88 | 89 | 83 |
| Poland | 75 | 67 | 69 | 72 | 74 | 76 |

### People born in the host country to two parents of that origin

Gap in points against people without a migrant background of the same sex and ages. Middle of the hosts with both figures among Denmark, Finland, Norway and Sweden, ages 30 to 34, 2024. The people born abroad are of the same ages, so they are not the parents.

| Origin | Hosts | Men born abroad | Men born here | Women born abroad | Women born here | Higher education, men born abroad, % | Men born here, % | Women born abroad, % | Women born here, % |
|---|---|---|---|---|---|---|---|---|---|
| Afghanistan | 1 | -4 | -12 | -33 | -7 | – | – | – | – |
| Bosnia and Herzegovina | 3 | -4 | -1 | -2 | +3 | 41 | 57 | 60 | 72 |
| Chile | 2 | -9 | -7 | -14 | -4 | 53 | 28 | 52 | 44 |
| China | 3 | -20 | -4 | -17 | +4 | 76 | 71 | 84 | 87 |
| Germany | 3 | -7 | -4 | -9 | -2 | – | – | – | – |
| Eritrea | 2 | -4 | -8 | -24 | -7 | 7 | 53 | 9 | 68 |
| Ethiopia | 2 | -14 | -16 | -24 | +1 | 31 | 43 | 32 | 62 |
| India | 3 | -1 | -2 | -26 | +3 | 91 | 65 | 94 | 85 |
| Iran | 3 | -8 | -8 | -20 | -3 | 57 | 56 | 70 | 72 |
| Iraq | 3 | -13 | -11 | -19 | -6 | 29 | 48 | 43 | 66 |
| Lebanon | 3 | -16 | -13 | -33 | -15 | 44 | 36 | 46 | 53 |
| Sri Lanka | 3 | -5 | +2 | -23 | +3 | 62 | 68 | 61 | 84 |
| Morocco | 3 | -13 | -15 | -34 | -10 | 44 | 35 | 46 | 58 |
| North Macedonia | 3 | -7 | -4 | -13 | +0 | 33 | 33 | 54 | 49 |
| Pakistan | 3 | -5 | -7 | -36 | -10 | 68 | 49 | 66 | 67 |
| Philippines | 3 | -4 | -5 | -14 | +0 | – | – | – | – |
| Poland | 3 | -13 | -9 | -8 | -6 | 31 | 50 | 54 | 67 |
| Somalia | 3 | -25 | -23 | -35 | -11 | 13 | 36 | 19 | 63 |
| Serbia | 1 | -1 | -7 | -3 | +1 | 40 | – | 64 | – |
| Syria | 3 | -13 | -7 | -40 | -11 | – | – | – | – |
| Thailand | 1 | -10 | -15 | -11 | -3 | – | – | – | – |
| Tunisia | 1 | -13 | -15 | -36 | -10 | 41 | 33 | 69 | 43 |
| Turkey | 3 | -6 | -7 | -26 | -4 | 48 | 35 | 59 | 56 |
| Vietnam | 3 | -4 | -1 | -12 | +1 | 50 | 54 | 59 | 75 |
| Kosovo | 1 | -7 | -7 | -14 | -9 | – | – | – | – |

People without a migrant background with higher education at these ages: 42% of men, 64% of women.
Women born here are +18 points from women of the same origin born abroad (middle of 25 origins); men +0 points.
Women born here are -4 points from women without a migrant background; men -7 points.
Men born here, still 10 points or more behind: Somalia -23, Ethiopia -16, Morocco -15, Thailand -15, Tunisia -15, Lebanon -13, Afghanistan -12, Iraq -11.
Women born here, still 10 points or more behind: Lebanon -15, Somalia -11, Syria -11, Morocco -10, Pakistan -10, Tunisia -10.

Other hosts. Employment in %.

| Host | Origin | Born abroad, or no migrant background | Born here |
|---|---|---|---|
| Netherlands, 25-35, 2024, men | Morocco | 74 | 72 |
| Netherlands, 25-35, 2024, women | Morocco | 49 | 72 |
| Netherlands, 25-35, 2024, men | Turkey | 81 | 82 |
| Netherlands, 25-35, 2024, women | Turkey | 63 | 77 |
| Netherlands, 25-35, 2024, men | Pakistan | 83 | 80 |
| Netherlands, 25-35, 2024, women | Pakistan | 43 | 72 |
| Netherlands, 25-35, 2024, men | Vietnam | 80 | 85 |
| Netherlands, 25-35, 2024, women | Vietnam | 79 | 87 |
| Netherlands, 25-35, 2024, men | Somalia | 70 | 68 |
| Netherlands, 25-35, 2024, women | Somalia | 46 | 76 |
| Netherlands, 25-35, 2024, men | No migrant background | 91 | – |
| Netherlands, 25-35, 2024, women | No migrant background | 90 | – |
| England and Wales, 25-49, 2021, men, ethnic group | Bangladeshi | 78 | 77 |
| England and Wales, 25-49, 2021, women, ethnic group | Bangladeshi | 32 | 64 |
| England and Wales, 25-49, 2021, men, ethnic group | Pakistani | 82 | 76 |
| England and Wales, 25-49, 2021, women, ethnic group | Pakistani | 35 | 60 |
| England and Wales, 25-49, 2021, men, ethnic group | Indian | 87 | 86 |
| England and Wales, 25-49, 2021, women, ethnic group | Indian | 70 | 83 |
| England and Wales, 25-49, 2021, men, ethnic group | Chinese | 74 | 86 |
| England and Wales, 25-49, 2021, women, ethnic group | Chinese | 66 | 83 |
| England and Wales, 25-49, 2021, men, ethnic group | African | 76 | 74 |
| England and Wales, 25-49, 2021, women, ethnic group | African | 65 | 75 |
| England and Wales, 25-49, 2021, men, ethnic group | White British | 86 | – |
| England and Wales, 25-49, 2021, women, ethnic group | White British | 79 | – |
| France, 15-64, 2025, both sexes, one immigrant parent is enough | Algeria | 58 | 53 |
| France, 15-64, 2025, both sexes, one immigrant parent is enough | Morocco and Tunisia | 61 | 56 |
| France, 15-64, 2025, both sexes, one immigrant parent is enough | Turkey | 53 | 51 |
| France, 15-64, 2025, both sexes, one immigrant parent is enough | South-East Asia | 74 | 66 |
| France, 15-64, 2025, both sexes, one immigrant parent is enough | Portugal | 70 | 76 |
| France, 15-64, 2025, both sexes, one immigrant parent is enough | No migrant background | 72 | – |

In France the children of immigrants are younger and many are still at school, so the two columns do not compare like with like.

## 5. What is alike among origins with low employment?

The figure explained is the part of the gap that goes with the origin wherever its people live (one term for each origin and each host, origins with three hosts or more). Seven causes enter together. One step is one standard deviation between origins. In brackets, the range that holds 95 in 100 draws of origins.

Origins in the EU and the Nordic countries drop out, since their citizens need no permit and no reason is on record. One step is 43 points in the share of Muslims, 18 in women at work, 32 in refugees, 15 in recent arrivals, 17 in higher education, and an income ×2.4.

**All origins, men: 50 origins**

| Cause | Alone: points for one step | Alone: share explained, % | With the others: points for one step | Its part of the explained spread, % | Lost without it, % | Already told by the other six, % |
|---|---|---|---|---|---|---|
| Income a person at origin (log) | +1.1 | 3 | -1.9 (-3.6 to -0.2) | 3 | 4.3 | 52 |
| Years of war at origin since 1985 (log) | -1.1 | 3 | +1.1 (-0.0 to +2.4) | 2 | 2.0 | 35 |
| Women at work at origin | +2.2 | 13 | -0.5 (-2.3 to +0.8) | 4 | 0.3 | 54 |
| Share who came as refugees or their family | -3.8 | 36 | -4.5 (-7.0 to -2.5) | 25 | 22.4 | 57 |
| Share who came less than 8 years ago | +2.4 | 15 | +1.0 (-1.3 to +3.1) | 6 | 1.6 | 36 |
| Higher education among those who moved | +2.6 | 18 | -0.4 (-2.2 to +1.6) | 5 | 0.1 | 63 |
| Share of Muslims at origin | -3.3 | 28 | -2.7 (-4.6 to -1.4) | 14 | 7.7 | 59 |

All seven explain 60% of the spread, 39% when each origin is forecast from the others. Without the share of Muslims: 52% and 32%. With this many origins, an effect of the share of Muslims under 2.3 points for one step would be missed one time in five or more.

**All origins, women: 50 origins**

| Cause | Alone: points for one step | Alone: share explained, % | With the others: points for one step | Its part of the explained spread, % | Lost without it, % | Already told by the other six, % |
|---|---|---|---|---|---|---|
| Income a person at origin (log) | +3.3 | 9 | -1.7 (-4.4 to +0.7) | 2 | 1.3 | 52 |
| Years of war at origin since 1985 (log) | -3.2 | 9 | +0.0 (-2.2 to +2.1) | 2 | 0.0 | 35 |
| Women at work at origin | +6.8 | 40 | +1.6 (-1.6 to +3.7) | 17 | 1.0 | 54 |
| Share who came as refugees or their family | -5.8 | 29 | -4.4 (-7.8 to -1.2) | 13 | 7.1 | 57 |
| Share who came less than 8 years ago | +0.6 | 0 | -2.4 (-5.4 to -0.0) | 2 | 3.3 | 36 |
| Higher education among those who moved | +4.2 | 15 | +0.6 (-2.4 to +3.2) | 4 | 0.1 | 63 |
| Share of Muslims at origin | -8.3 | 59 | -6.3 (-10.0 to -3.8) | 32 | 14.3 | 59 |

All seven explain 73% of the spread, 61% when each origin is forecast from the others. Without the share of Muslims: 58% and 44%. With this many origins, an effect of the share of Muslims under 4.5 points for one step would be missed one time in five or more.

**Origins with an income under $30,000, men: 46 origins**

| Cause | Alone: points for one step | Alone: share explained, % | With the others: points for one step | Its part of the explained spread, % | Lost without it, % | Already told by the other six, % |
|---|---|---|---|---|---|---|
| Income a person at origin (log) | +1.8 | 8 | -0.8 (-2.6 to +0.8) | 3 | 0.8 | 47 |
| Years of war at origin since 1985 (log) | -1.4 | 4 | +1.0 (-0.1 to +2.5) | 2 | 1.6 | 33 |
| Women at work at origin | +2.6 | 16 | +0.1 (-1.8 to +1.7) | 6 | 0.0 | 56 |
| Share who came as refugees or their family | -4.2 | 43 | -3.7 (-6.2 to -1.5) | 22 | 13.1 | 61 |
| Share who came less than 8 years ago | +2.6 | 17 | +1.0 (-1.4 to +3.3) | 6 | 1.4 | 35 |
| Higher education among those who moved | +3.7 | 33 | +0.6 (-1.2 to +2.6) | 11 | 0.3 | 58 |
| Share of Muslims at origin | -3.8 | 36 | -2.4 (-4.1 to -0.9) | 16 | 6.3 | 57 |

All seven explain 66% of the spread, 45% when each origin is forecast from the others. Without the share of Muslims: 59% and 40%. With this many origins, an effect of the share of Muslims under 2.2 points for one step would be missed one time in five or more.

**Origins with an income under $30,000, women: 46 origins**

| Cause | Alone: points for one step | Alone: share explained, % | With the others: points for one step | Its part of the explained spread, % | Lost without it, % | Already told by the other six, % |
|---|---|---|---|---|---|---|
| Income a person at origin (log) | +3.9 | 12 | -0.1 (-2.5 to +2.1) | 3 | 0.0 | 47 |
| Years of war at origin since 1985 (log) | -3.6 | 11 | -0.2 (-2.1 to +2.0) | 3 | 0.0 | 33 |
| Women at work at origin | +7.2 | 42 | +2.5 (-0.7 to +5.0) | 19 | 2.2 | 56 |
| Share who came as refugees or their family | -6.3 | 32 | -3.0 (-6.5 to +0.2) | 11 | 2.9 | 61 |
| Share who came less than 8 years ago | +0.7 | 0 | -2.6 (-5.1 to -0.2) | 2 | 3.5 | 35 |
| Higher education among those who moved | +5.0 | 20 | +2.0 (-0.6 to +4.4) | 7 | 1.4 | 58 |
| Share of Muslims at origin | -8.9 | 64 | -5.9 (-9.3 to -3.5) | 33 | 12.3 | 57 |

All seven explain 79% of the spread, 70% when each origin is forecast from the others. Without the share of Muslims: 67% and 55%. With this many origins, an effect of the share of Muslims under 4.0 points for one step would be missed one time in five or more.

How the causes go together, 50 origins (correlation with the share of Muslims): income a person at origin (log) -0.31, years of war at origin since 1985 (log) +0.19, women at work at origin -0.68, share who came as refugees or their family +0.38, share who came less than 8 years ago -0.20, higher education among those who moved -0.45.

Men, all origins, with the other causes held still. Women at work at origin: +1.3 (-0.3 to +2.8) points for one step when the share of Muslims is left out, -0.5 (-2.1 to +1.1) when it is in. Share of Muslims: -2.4 (-3.9 to -0.8) when women at work is left out, -2.7 (-4.3 to -1.1) when it is in, and -2.1 (-4.1 to -0.2) beside a mark for the 10 origins in the Middle East and North Africa, whose own mark is -3.5 (-9.6 to +2.6) points.

Women, all origins, with the other causes held still. Women at work at origin: +5.7 (+3.4 to +8.0) points for one step when the share of Muslims is left out, +1.6 (-0.9 to +4.1) when it is in. Share of Muslims: -7.5 (-9.8 to -5.1) when women at work is left out, -6.3 (-9.4 to -3.2) when it is in, and -5.5 (-9.3 to -1.7) beside a mark for the 10 origins in the Middle East and North Africa, whose own mark is -5.1 (-12.7 to +2.6) points.

| Origins | Number | Men: middle gap (lowest to highest) | Women: middle gap (lowest to highest) |
|---|---|---|---|
| Muslims are over half of the people at origin | 21 | -10 (-22, Syria, to -0, Albania) | -29 (-46, Syria, to -7, Bosnia and Herzegovina) |
| – in the Middle East and North Africa | 10 | -14 (-22, Syria, to -8, Egypt) | -30 (-46, Syria, to -20, Iran) |
| – elsewhere | 11 | -9 (-22, Somalia, to -0, Albania) | -28 (-37, Pakistan, to -7, Bosnia and Herzegovina) |
| Under half, income under $30,000 | 25 | -4 (-14, China, to +3, India) | -9 (-22, DR Congo, to +2, Philippines) |
| Under half, richer | 4 | -11 (-12, South Korea, to -8, Russia) | -18 (-21, South Korea, to -11, Russia) |

Men aged 30 to 34 in the Nordic countries, 25 origins: from an origin with no Muslims to one with only Muslims the gap changes by -5 points among those born abroad and -6 among those born here to two parents of that origin (nothing else held still).

Women aged 30 to 34 in the Nordic countries, 25 origins: from an origin with no Muslims to one with only Muslims the gap changes by -17 points among those born abroad and -9 among those born here to two parents of that origin (nothing else held still).

What this can show: which facts about an origin go with its employment gap once the others are held still.
What it cannot show: a cause. These are facts about countries, not about the people who moved. A country's share of Muslims is not the religion of its emigrants, and nobody here was asked. The seven causes are tied to each other, so a part given to one can belong to another.

## The Danish accounts, as published

Net contribution to public finances, 2019, 1,000 kroner a person. Ministry of Finance, revised September 2023, table 2.1. MENAPT: the Middle East and North Africa with Pakistan, Turkey, Afghanistan, Somalia, Sudan, Djibouti and Mauritania.

| Group | 1,000 kroner a person | 1,000 people | Billion kroner |
|---|---|---|---|
| Everyone | +16 | 5,817 | +95 |
| Danish origin | +22 | 5,020 | +112 |
| Immigrants and their children | -21 | 797 | -16 |
| Immigrants | +5 | 608 | +3 |
| – western | +52 | 256 | +13 |
| – MENAPT | -74 | 174 | -13 |
| – other non-western | +14 | 178 | +2 |
| Their children born in Denmark | -102 | 189 | -19 |
| – western | -72 | 31 | -2 |
| – MENAPT | -109 | 105 | -11 |
| – other non-western | -106 | 52 | -6 |

By country of origin, immigrants and their children together, table B2: Somalia -145, Syria -122, Lebanon -120, Iraq -111, Afghanistan -98, Eritrea -85, Morocco -70, Bosnia and Herzegovina -53, Yugoslavia -48, Turkey -48, Pakistan -45, Iran -42, Sri Lanka -37, Vietnam -26, North Macedonia -20, Latvia -3, Philippines -2, Bulgaria +1, Thailand +3, Russia +4, Iceland +8, Hungary +11, Romania +13, Ukraine +19, Poland +20, Lithuania +24, China +24, Norway +30, Germany +34, Spain +49, Sweden +55, Italy +63, India +69, Netherlands +81, United States +100, United Kingdom +101, France +102.

| Immigrants by reason, table B4 | Western | MENAPT | Other non-western |
|---|---|---|---|
| asylum | – | -103 | -74 |
| work | +129 | +55 | +113 |
| family | +83 | -89 | +1 |
| study | +10 | +5 | +31 |
| other | +14 | -61 | -4 |

| Age, table B3 | Men, Danish origin | Men, immigrants | Men, children of immigrants | Women, Danish origin | Women, immigrants | Women, children of immigrants |
|---|---|---|---|---|---|---|
| under 10 | -143 | -155 | -146 | -142 | -147 | -141 |
| 10-19 | -158 | -169 | -169 | -151 | -154 | -151 |
| 20-29 | -17 | -6 | -83 | -52 | -39 | -74 |
| 30-39 | +148 | +91 | +59 | +62 | +15 | +23 |
| 40-49 | +257 | +108 | +140 | +143 | +38 | +82 |
| 50-59 | +267 | +71 | +253 | +147 | +14 | +155 |
| 60-69 | +134 | -11 | +131 | +34 | -52 | +107 |
| 70-79 | -16 | -99 | – | -96 | -119 | – |
| 80-89 | -121 | -152 | – | -203 | -189 | – |

Children cost more than they pay at any origin: a child of Danish origin under 10 is at −143 (boys) and −142 (girls). With the ages of people of Danish origin, the children of MENAPT immigrants would move from −109 to −53, of western immigrants from −72 to +21, of the others from −106 to −24 (table 2.3).
MENAPT immigrants, each change alone (table 2.3): the Danish employment rate +110, Danish hourly pay +69, Danish ages −37. From 2014 to 2019 they went from −110 to −74 (table 3.2).
Counted: taxes, transfers, public services, and an equal share for everyone of defence and other collective spending (26 of the 28 to 37). Left out: the rest of life, later generations, what a firm or a colleague gains. Children are counted as a group of their own. The year was a good one for jobs, and the figures are not corrected for it.

**Other studies.** Netherlands: van de Beek, Hartog, Kreffer and Roodenburg (2021, 2023) put asylum at about −€400,000 a person over a lifetime, family at −€200,000, and work at more than +€100,000 for those who came at 20 to 50 (discussion paper 17569, page 40). It is contested. The finance minister said he could neither confirm nor deny it, and that it charges immigrants a full share of roads, defence and administration but credits them only with the taxes they pay themselves (answer to parliament, 14 September 2021, https://zoek.officielebekendmakingen.nl/ah-tk-20202021-4036.html).

## 6. For a simulated country: 1% more people

(a) Countries at war: refugees and the family who joined them, whom registers count apart. The next line takes everyone from an origin at war instead: two years or more with 1,000 battle deaths a year, in 2010 to 2019 for those who came 4 to 7 years ago and in 1985 to 2009 for those who came over 15 years ago. (c) Rich countries: $30,000 a person or more in 2019. (b) Poor countries at peace: the rest.

**Output.** People of working age from the group work at rate *e* and those at work earn *w* times the pay of residents without a migrant background. Each arrival then adds *r* = (*e* / *e* of residents) × *w* × (their share of working age / everyone's share) of what a resident adds. Output a person changes by (1 + 0.01 *r*) / 1.01 − 1. Pay stands for output; capital is taken to keep pace.

| Arrivals | Years after | Employed, % of 20 to 64 (lowest and highest host) | Residents, % | Pay of those at work, *w* | Working-age share against everyone | *r* | Output a person, %, if as old as residents | Output a person, %, at their own ages (range) |
|---|---|---|---|---|---|---|---|---|
| (a) Refugees and their family | 5 | 56 (54 to 60) | 83 | 0.46 | 1.07 | 0.33 | -0.68 | -0.66 (-0.69 to -0.65) |
| (a) Refugees and their family | 20 | 61 (48 to 74) | 83 | 0.75 | 1.57 | 0.87 | -0.44 | -0.13 (-0.56 to +0.02) |
| Everyone from countries at war | 5 | 50 (35 to 58) | 81 | 0.50 | 1.39 | 0.42 | -0.69 | -0.57 (-0.76 to -0.50) |
| Everyone from countries at war | 20 | 64 (58 to 76) | 81 | 0.83 | 1.39 | 0.92 | -0.34 | -0.08 (-0.38 to +0.04) |
| (b) Poor countries at peace | 5 | 70 (60 to 75) | 81 | 0.65 | 1.39 | 0.78 | -0.44 | -0.22 (-0.49 to -0.17) |
| (b) Poor countries at peace | 20 | 69 (65 to 77) | 81 | 0.81 | 1.39 | 0.96 | -0.31 | -0.04 (-0.35 to +0.02) |
| (c) Rich countries | 5 | 69 (59 to 74) | 81 | 0.88 | 1.39 | 1.04 | -0.25 | +0.04 (-0.31 to +0.12) |
| (c) Rich countries | 20 | 77 (71 to 80) | 81 | 1.14 | 1.39 | 1.51 | +0.08 | +0.51 (+0.06 to +0.55) |

Employment: Denmark, Finland, Norway and Sweden, 2024, men and women alike, origins weighted by their people, 4 to 7 years after the move and over 15; Finland does not count refugees apart. Pay: Norway, 2025, monthly pay of a full-time equivalent times contracted hours, by reason for coming (by region for rich countries), after 4 to 6 years (rich: up to 9) and after 15 or more (rich: 10 or more).
Worked example, first line: 56 / 83 × 0.46 × 1.07 = 0.33, and (1 + 0.01 × 0.33) / 1.01 − 1 = -0.66%, before rounding.
Working age: Denmark, 2019, ages 25 to 64. Refugees and their family 47% in years 0 to 4, 62% in years 5 to 14, 81% in years 15 to 23 (the first two are averaged for year 5). All immigrants 72%, used for the others. Everyone 52%.
The range runs from the lowest host to the highest, with and without the difference in ages. Children born after the move are not counted.

**Public finances.** Denmark, 2019, Ministry of Finance. 1% of the people is 58,170. Output was 2,304 billion kroner. So 1,000 kroner a person is 0.0025% of GDP for 1% more people.

Across 34 countries of origin, one point more employment goes with +4.6 thousand kroner a person (+3.4 to +5.7); employment explains 51% of the spread. The accounts give years of stay only for refugees, so (b) and (c) are moved from their average by the employment of each band of stay times this slope.

A check: the ministry finds that MENAPT immigrants aged 25 to 64 would each add 110 thousand kroner at the Danish employment rate. Their nine largest origins were 29 points behind at 20 to 64 in 2019, which makes 3.7 thousand a point.

| Arrivals | Years after | Middle, 1,000 kroner a person | Low | High | Middle, % of GDP | Low | High |
|---|---|---|---|---|---|---|---|
| (a) Countries at war | 5 | −100: refugees and family, years 5 to 14 | −145: years 0 to 4 | −85: personal items only | -0.25 | -0.37 | -0.21 |
| (a) Countries at war | 20 | −84: years 15 to 23 | −103: all refugees and family | −58: collective spending does not grow | -0.21 | -0.26 | -0.15 |
| (b) Poor countries at peace | 5 | +21: non-western, not refugees -2, moved +23 | -24: other non-western at Danish ages -47 | +136: came for work +113 | +0.05 | -0.06 | +0.34 |
| (b) Poor countries at peace | 20 | -6: non-western, not refugees -2, moved -4 | -51: other non-western at Danish ages -47 | +109: came for work +113 | -0.02 | -0.13 | +0.28 |
| (c) Rich countries | 5 | +53: western immigrants +52, moved +1 | +11: at Danish ages +10 | +130: came for work +129 | +0.13 | +0.03 | +0.33 |
| (c) Rich countries | 20 | +78: western immigrants +52, moved +26 | +36: at Danish ages +10 | +155: came for work +129 | +0.20 | +0.09 | +0.39 |

The same sum elsewhere: Sweden, 74,000 kronor a year for an average refugee over a lifetime and 60,000 in 2015 (Ruist, for the expert group of the Ministry of Finance). Norway, 94,000 kroner of 2006 a year in 2020 for each extra immigrant of 2015 from outside the rich countries and the EU, 20,000 in 2050; a gain of 79,000 and 77,000 for the other two groups.
One year is not a life. Immigrants are of working age more often than others; with the ages of people of Danish origin the western group would give 42,000 kroner less, MENAPT 37,000 less, the others 61,000 less.

## What is missing

- The OECD (its database of immigrants and its Migration Outlook of 2021), the Migration Policy Institute and the Italian Ministry of Labour refused our requests. A trade union's summary of the Italian reports was used at first and has been taken out, since the ministry publishes the figures. The United States Census Bureau now asks for a key, so its figures here are the census of 2000, the newest table by exact country of birth that we found open.
- Statistics Denmark did not answer. The Danish rates come from the Nordic Statistics database, which it supplies.
- Germany publishes these rates by citizenship and for groups of countries. Spain and Belgium: no open table by exact country of birth within our limit. Sweden's own open tables give regions of birth only.
- France gives Morocco together with Tunisia, and no employment rate by sex and origin in the tables read.
- A figure for one origin in one host is rounded to a point in the Nordic tables, and small groups are left out there.
- A second reader read again in the downloaded files every rate of 2024 of the four Nordic countries by origin and sex and by years of stay, every rate of the Netherlands by age, every rate of England and Wales for the 60 countries of birth, table B2 of the Danish accounts, and the figures of this file among 60 drawn at random. None was copied wrongly. The rates by sex in England and Wales that are worked out from the longer list of countries came out the same again; tried on the countries whose exact rate is published, the method is off by 0.7 points in the middle and 2.6 at most. The share with higher education at home now comes from the file of its authors (Barro and Lee, version 3) and differs from the copy used before by up to 16 points.
