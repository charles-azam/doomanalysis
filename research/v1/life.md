# The 2020–2021 dip in life expectancy

[World Development Indicators](https://databankfiles.worldbank.org/public/ddpext_download/WDI_CSV.zip), release 2026-11-16, retrieved 2026-12-11, [CC BY 4.0](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets). The pinned archive digest and release metadata are in `src/data/atlas/series.json`. Use the README atlas refresh procedure to regenerate it. Run `node --experimental-strip-types --test tests/life.test.ts` to check the comparisons in `src/atlas/life.ts`. The page uses three existing series.

* [SP.DYN.LE00.IN](https://data.worldbank.org/indicator/SP.DYN.LE00.IN) gives period life expectancy at birth in years for both sexes combined. The measure applies one year's age-specific mortality schedule over a lifetime. WDI combines national sources, Eurostat and UN estimates, with interpolation possible. It lacks per-observation status.
* [SP.DYN.CDRT.IN](https://data.worldbank.org/indicator/SP.DYN.CDRT.IN) gives deaths per 1,000 midyear residents. Its denominator includes all ages. The crude rate reflects age structure and cannot explain the life expectancy change alone.
* [SP.POP.TOTL](https://data.worldbank.org/indicator/SP.POP.TOTL) gives estimated midyear residents. Use the same WDI country definitions and release throughout.

## What the sources establish

The [UN World Population Prospects 2024 summary, printed page 10](https://population.un.org/wpp/assets/Files/WPP2024_Summary-of-Results.pdf#page=24) supplies the direct quotation. [Figure 1.7 on page 11](https://population.un.org/wpp/assets/Files/WPP2024_Summary-of-Results.pdf#page=25) places the UN all-cause series alongside a modeled counterfactual excluding COVID-19 excess mortality. See also [WHO, 24 May 2024](https://www.who.int/news/item/24-05-2024-covid-19-eliminated-a-decade-of-progress-in-global-level-of-life-expectancy). These are independent publications with different global figures. Do not mix their levels or changes into WDI, read exact values off the chart, or infer national causes from coincident dates.

## Arithmetic and checks

Use the published WLD series for global history. The 2019–2021 change is 71.21607802602963 − 72.86991120335598 years. The 2022 value exceeds the 2019 baseline. Compare unrounded values, then round for display.

For the comparison require every year from 2019 through 2024 and positive 2019 population. The sample contains 217 WDI countries and territories, excluding WLD. Subtract each place's 2019 value from its value in each later year. Among the 182 places with a negative 2021 change, count negative changes again in 2022, 2023 and 2024. The resulting counts are 86, 26 and 15. A return to baseline can reverse. West Bank and Gaza exceeded baseline in 2022 and fell below it in 2023.

For each place multiply its 2019–2021 change by its 2019 population divided by 7,753,571,445, the sum of sample populations in 2019. Adding signed terms including gains yields −1.5614 years with weights held fixed. The WDI world population in 2019 is 7,777,162,476. Coverage differs, and fixed weights remove changes in population shares. This calculation cannot apportion the published world change exactly or establish deaths attributable to COVID-19. Bolivia has the largest decline in years, India the largest negative weighted term.

The [World Bank table for Central African Republic](https://databank.worldbank.org/reports.aspx?country=SSA%2CCAF&series=SP.DYN.LE00.IN&source=2) confirms the unusually low 2019, 2021 and 2022 values in the snapshot. Retain the source values with a warning. The reason for the swings remains unresolved. Review these rows, coverage, ranks, status and the chart bounds at each release.
