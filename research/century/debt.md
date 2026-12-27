# Debt: does a state that owes much fall more often?

Written by `scripts/century/debt.py`. 172 countries, 3,556 country-years from 1983 to 2019, International Monetary Fund.

| Owed, in share of output | Country-years | A fall of income over 5% within three years | Growth over the next five years, beside the others, points |
|---|---|---|---|
| under 40% | 1,622 | 13% | +1.0 |
| 40 to 60% | 874 | 12% | +1.7 |
| 60 to 90% | 672 | 15% | +0.2 |
| 90 to 120% | 225 | 20% | −1.1 |
| over 120% | 163 | 25% | +0.9 |

Under 90% of output, debt says nothing. Above it, falls are more frequent. Few states ever owed that much, the same ones for years, and many of them were poor or at war: the table says what goes together, not what causes what.

Rich and poorer countries apart, by how many points falls are more frequent over 90% of output than under it:

| Income per person | Country-years over 90% | All years | Without the starts whose three years reach 2020 |
|---|---|---|---|
| over $25,000 | 197 | +3.9 | −3.2 |
| under $25,000 | 191 | +13.0 | +11.8 |

In rich countries debt adds about three tenths of what it adds in the others, and nothing once the pandemic is left out. The rich ones are few, and the same for years: Japan, Italy, Belgium, Greece, Singapore.

What the engine makes of it (`debtYear` in `engine.ts`): a state can fail from 75% of output on, and at 135% the chance reaches 4% a year. Over three years that is about 12 points more, which takes the rate of the first rows to that of the last. Where people earn over $25,000 the chance is 0.3 of that. A failure costs 6 to 12% of output and writes off a quarter of the debt; both are judged.

What is judged: that a failure makes the next one likelier elsewhere. It does nothing where societies adapt, and most where crises set each other off. The debt of a country moves with its growth, its age and its wars, and no government decides to save or to spend.
