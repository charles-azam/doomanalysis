# The life score: what a correct map must show

Written on 27 December 2026, before the formula was chosen. Until then the score was the average of health, felt safety, income and air. It painted Libya and Algeria “Good” and put North Korea above Mexico: freedom, law and the rights of women counted for nothing, one strong part hid a terrible one, and where no one had asked people whether they feel safe, a neighbour’s murders answered for them.

## The checks

1. **Nobody lives well without rights.** Where law, women’s liberties and everyone’s liberties average under 0.3 of 1 (V-Dem 16), the country is “Hard” or “Harsh”.
2. **“Great” needs every part.** No part of a “Great” country is under one half.
3. **“Good” has no hole.** No part of a “Good” country is under 0.3.
4. **Order.** Spain stands above Morocco by two grades or more, Morocco above Algeria, Algeria above Libya. Mexico and India stand above North Korea and Afghanistan.
5. **Nothing borrowed.** Where neither a survey nor a count of murders of the last ten years exists, the part “safety” is left out, and the country’s page says so.
6. **It is not only money.** Among countries of equal income, the score still differs with rights: the rank correlation with income stays under 0.9.

## What was chosen

The geometric mean of six parts, each held at 0.1 or more: health, safety, income, air, **law** (V-Dem’s rule of law index) and **liberties** (the average of its indices of women’s civil liberties, forced labour included, and of everyone’s). The United Nations has averaged its development index this way since 2010, so that one strong part does not make up for a terrible one. On today’s countries it passes checks 1, 2, 4, 5 and 6. **Check 3 fails for three of 25 countries**: Mauritius and Kosovo (income) and Chile (felt safety).

**A war weighs on the whole.** The first map put Syria above India: nobody has asked Syrians how safe they feel, so its war did not count. The score is now multiplied by the square root of what the war leaves of safety (judged). A seventh check, added after that first look: Syria, Yemen, Sudan, Somalia, Myanmar and Congo stand below India. Palestine, at 34 against 32, does not: its incomes are carried from surveys older than the war.

**A mistake found on the way.** The engine took every survey for one made during the fighting. Those of Palestine (2023) and Myanmar (2019) are older than their wars, so both countries started safer than they are. Corrected in the engine.

Tried and dropped: the average of five parts (Libya and Russia stay “Fair”), half the weight on the worst part (78 countries become “Harsh”), the same geometric mean with law and liberties as one part (Belarus, Russia, Azerbaijan and China stay “Fair”).

**Weighed again on 30 December 2026**, over the 10,000 futures (`scripts/century/parts.ts`). With law and liberties as one part, 32 of 177 countries change grade today and China becomes “Fair”. With AI by the end of 2027 in every future, 2,840 futures end good or great instead of 1,585, and the 759 that stop before 2100 are the same. China, Belarus and Azerbaijan then break check 1, so the rule stays. The method page gives these numbers to the reader.

**How law and liberties move.** Changes over ten years, 1975 to 2025, 846 country-decades: law moves by 0.78 of the change in liberal democracy and 0.03 for each doubling-and-a-bit (one unit of the logarithm) of income; liberties by 0.85, less 0.06 for that income and 0.03 where a war has come. The rest, a spread of 0.09 in ten years, stays with each country.
