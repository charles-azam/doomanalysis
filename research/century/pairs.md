# How often two states start to fight

Written by `scripts/century/pairs.py`. 15576 pairs, 1950–2025. 167 pair-years of fighting since 1946.

| Fitted up to | Scored on | Started | Expected | AUC | Log loss | Log loss, one rate for all |
|---|---|---|---|---|---|---|
| 1980 | 1980–2025 | 41 | 96.8 | 0.984 | 0.00048 | 0.00075 |
| 1990 | 1990–2025 | 29 | 40.5 | 0.983 | 0.00037 | 0.00065 |
| 2000 | 2000–2025 | 23 | 18.8 | 0.980 | 0.00041 | 0.00068 |

Left out because one side is not among the 177 countries: 1 pair-years (GRD-USA).

- Pairs with a land border or a claim: 20475 pair-years, 67 starts, 66.7 by the model fitted up to 2025.
- Pairs with one of the five and neither: 49593 pair-years, 7 starts, 6.8 by the model fitted up to 2025.
- Pairs with neither: 748577 pair-years, 2 starts, 2.5 by the model fitted up to 2025.
- Pairs with a defence pact between them: 48852 pair-years, 11 starts, 11.0 by the model fitted up to 2025.

Every way of counting past fights and contact that was tried, by the log-likelihood of the starts it was fitted on (closer to zero is better):

| | to 1980 | to 1990 | to 2000 | to 2025 |
|---|---|---|---|---|
| a neighbour within 240 km; fought before or not, and how much lately | -214.5 | -293.5 | -335.4 | -483.1 |
| a border or a claim; fought before or not, and how much lately | -201.0 | -275.8 | -316.4 | -463.7 |
| a border or a claim; log(1 + fights begun in the last 30 years) | -201.5 | -272.2 | -311.6 | -459.6 |
| a border or a claim; fights begun, fading over 15 years | -203.4 | -270.1 | -304.7 | -451.3 |
| a border or a claim; log(1 + fights begun, fading over 15 years) | -201.0 | -269.2 | -304.7 | -451.2 |
| the same, and whether the two ever fought | -198.2 | -269.2 | -304.5 | -451.2 |
| the same, and whether they fought in the last five years | -196.8 | -266.2 | -301.1 | -449.9 |
| the same, with the border and the claim apart | -201.2 | -269.5 | -305.0 | -451.1 |
| the same, with a third input for 240 km without either | -201.0 | -269.2 | -304.7 | -451.1 |
| the record counts up to the highest seen | -201.0 | -269.0 | -303.6 | -451.2 |
| the record counts up to the highest seen, India and Pakistan apart | -201.0 | -267.7 | -300.6 | -448.0 |
| the record counts up to 0.5 | -198.3 | -270.6 | -307.3 | -464.2 |
| the record counts up to 0.5, India and Pakistan apart | -198.2 | -267.9 | -301.7 | -455.3 |
| the record counts up to 0.75 | -198.5 | -270.4 | -305.8 | -461.7 |
| the record counts up to 0.75, India and Pakistan apart | -198.4 | -268.0 | -300.9 | -453.5 |
| the record counts up to 1.0 | -198.7 | -269.7 | -305.1 | -458.2 |
| the record counts up to 1.0, India and Pakistan apart | -198.6 | -267.8 | -301.0 | -452.0 |
| the record counts up to 1.25 | -199.0 | -269.5 | -304.7 | -456.2 |
| the record counts up to 1.25, India and Pakistan apart | -198.9 | -268.0 | -301.1 | -450.9 |
| the record counts up to 1.5 | -199.3 | -269.6 | -304.2 | -454.9 |
| the record counts up to 1.5, India and Pakistan apart | -199.3 | -268.1 | -300.8 | -450.1 |
| the record counts up to 2.0 | -200.1 | -269.1 | -303.6 | -452.8 |
| the record counts up to 2.0, India and Pakistan apart | -200.0 | -267.8 | -300.6 | -448.9 |
| chosen: log(1 + fights begun), fading over 26, 11, 8, 12 years | -198.3 | -269.0 | -300.6 | -448.0 |

How often a pair at peace began another fight, and how often the fit up to 2025 says:

| After | Pair-years | Fights | By the fit |
|---|---|---|---|
| a first fight | 1535 | 12 | 11.2 |
| a second | 245 | 9 | 6.3 |
| a third or a later one | 213 | 6 | 8.4 |
| a third or a later one, India and Pakistan | 30 | 7 | 6.6 |

The 14 fights of the five since 1951 against a state that they neither border nor quarrel with over land or waters:

| Year | Power | State | Its democracy the year before | What stood behind it |
|---|---|---|---|---|
| 1951 | GBR | EGY | 0.19 | a war with another state |
| 1956 | GBR | EGY | 0.09 | a coup or an attempt, a war with another state, an earlier fight of the two |
| 1961 | FRA | TUN | 0.15 | [a quarrel over the French base at Bizerte](https://en.wikipedia.org/wiki/Bizerte_crisis) |
| 1963 | GBR | IDN | 0.10 | a conflict inside, a war with another state |
| 1964 | FRA | GAB | 0.11 | a conflict inside, a coup or an attempt |
| 1965 | USA | VNM | 0.07 | [the war of North Vietnam in the South](https://en.wikipedia.org/wiki/Vietnam_War) |
| 1989 | USA | PAN | 0.07 | a conflict inside, a coup or an attempt |
| 1991 | USA | IRQ | 0.06 | a conflict inside, a coup or an attempt, a war with another state |
| 1999 | USA | SRB | 0.18 | a conflict inside |
| 2001 | USA | AFG | 0.02 | a conflict inside |
| 2003 | USA | IRQ | 0.10 | an earlier fight of the two |
| 2011 | USA | LBY | 0.04 | a conflict inside |
| 2020 | USA | IRN | 0.13 | a conflict inside, a war with another state |
| 2024 | USA | YEM | 0.04 | a conflict inside |
