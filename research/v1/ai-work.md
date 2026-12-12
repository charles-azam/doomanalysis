# Generative AI and employment

What share of employed women and employed men work in occupations where generative AI could change tasks? Each percentage uses employment of the same sex as its denominator. The ILO index groups exposed occupations into four levels based on the potential automation of their tasks. This series includes all four levels. It measures neither actual AI use nor lost jobs.

The ILO applies task scores to occupations. The country estimates therefore reflect who holds which jobs in a given year. They do not measure exposure for a particular income group or person. A low share can coincide with very few women in paid work. Read alongside employment and participation rates. No probability in the forecasting experiment depends on this series.

## Evidence

* **Country estimates** come from the ILO [March 2026 research brief, figure 6, page 7](https://www.ilo.org/sites/default/files/2026-03/Research%20Brief%20GenAI_final0403_0.pdf#page=7). Employment years range from 2009 to 2023. The index is applied retrospectively to those job mixes. Comparisons across places can mix survey years. France in 2023 shows 37% of employed women and 27% of employed men. In Iraq in 2021 the order reverses at 18% and 26%. The often quoted 29% and 16% in figure 5 refer to counts of occupations grouped by sex composition, a different denominator.
* **Coverage** follows the figure. The [study](https://www.ilo.org/publications/gen-ai-occupational-segregation-and-gender-equality-world-work) describes 84 countries. Figure 6 prints 82 places. Of those, 77 match atlas codes, including Kosovo as XKX. The atlas has no matching pages for Montserrat, Wallis and Futuna, Cook Islands, Niue or Tokelau. Missing places have no estimate. Tanzania's printed 0% for women retains whole-percent rounding.
* **World estimate** comes directly from Gmyrek et al., [ILO Working Paper 140, figure 20, printed page 43](https://www.ilo.org/sites/default/files/2025-05/WP140_web.pdf#page=46). Its global employment model uses harmonized microdata and imputation. The 2025 edition gives 28% for women and 21% for men across all four levels. The year identifies the model release. These are the published totals, independent of atlas coverage. The narrower highest level alone accounts for 4.7% and 2.4% respectively.

© International Labour Organization 2026 and 2025, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The atlas transcribes percentage labels, adds place codes and selects matching places. Both publications were retrieved 12 December 2026.

## Reproduce

From the repository root, use the pinned public PDFs.

```sh
curl -fsSL 'https://www.ilo.org/sites/default/files/2026-03/Research%20Brief%20GenAI_final0403_0.pdf' -o /tmp/ai-work-ilo-brief.pdf
curl -fsSL 'https://www.ilo.org/sites/default/files/2025-05/WP140_web.pdf' -o /tmp/ai-work-ilo-paper.pdf
uv run pipeline/doom_pipeline/ai_work.py --brief /tmp/ai-work-ilo-brief.pdf --paper /tmp/ai-work-ilo-paper.pdf
node --experimental-strip-types --test tests/ai-work.test.ts
```

Both figures are embedded images. The source labels are transcribed in the importer in publication order. The script checks each PDF's SHA-256, page and caption. It independently checks all 164 country percentages against the corresponding bar lengths, then checks the atlas crosswalk and writes `src/data/atlas/ai-work.json`. Codes, employment years and world labels require visual verification against the original figures for any revision. A different PDF stops the import.
