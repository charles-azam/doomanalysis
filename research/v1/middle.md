# The middle fifth by household wealth

The [UNICEF Data Warehouse](https://data.unicef.org/open-data/) publishes survey percentages by wealth quintile. We use Q3, the middle fifth of the survey population ranked by household wealth. For example, [Bangladesh MICS 2025, section 4.5](https://www.unicef.org/bangladesh/media/13106/file/Bangladesh%202025%20MICS%20Survey%20Findings%20Report.pdf.pdf#page=69) uses assets and housing conditions to rank people. This measures relative standing within that survey. It cannot identify a common income threshold across countries or a woman's household wealth when she first married.

## Coverage on 12 December 2026

UNICEF supplies at least one usable breakdown for 126 of 217 atlas places. Years mark the end of fieldwork. Each percentage has its own denominator and survey date.

| UNICEF CSV | Percentage measured within Q3 | Places | Years |
| --- | --- | ---: | --- |
| [PT_F_20-24_MRD_U18](https://sdmx.data.unicef.org/ws/public/sdmxapi/rest/data/UNICEF,PT_CM,1.0/.PT_F_20-24_MRD_U18.?format=csv&labels=both) | Women aged 20–24 married or in union before age 18 | 112 | 2006–2025 |
| [PT_F_15-49_FGM](https://sdmx.data.unicef.org/ws/public/sdmxapi/rest/data/UNICEF,PT_FGM,1.0/.PT_F_15-49_FGM.?format=csv&labels=both) | Girls and women aged 15–49 who underwent female genital mutilation | 29 | 2004–2024 |
| [MNCH_SAB](https://sdmx.data.unicef.org/ws/public/sdmxapi/rest/data/UNICEF,MNCH,1.0/.MNCH_SAB.?format=csv&labels=both) | Deliveries to women aged 15–49 attended by skilled personnel | 121 | 2005–2025 |

Read the survey notes before comparing places. Algeria, Bangladesh, Libya and Mauritania count formal marriages only. Somalia’s FGM denominator covers respondents who had heard of the practice. Egypt’s 2021 marriage survey excludes North Sinai. A gap says nothing about prevalence.

The `middleSample` field holds UNICEF’s unweighted Q3 sample size (`UNWGTD_SAMPL_SIZE`) or `null` when unavailable. The only three counts all concern deliveries. They are 2,070 in DR Congo (2024), 1,464 in Mali (2024) and 369 in Tajikistan (2023). No Q3 confidence bounds are supplied.

## Reproduce

From the repository root, with the Python environment installed, run

```sh
(cd pipeline && uv run python -m doom_pipeline.middle --cache /tmp/atlas-middle)
node --experimental-strip-types --test tests/middle.test.ts
```

The importer fetches missing `women-sdmx-{cm,fgm,birth}.csv` files and checks SHA-256 against the pinned release. Keep those bytes for exact replay. The live service can revise files. Review any change before updating hashes. The filtered [JSON](../../src/data/atlas/middle.json) records the source URLs and checksums. Data © UNICEF, [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/).

Select the latest fieldwork year with a reported or reanalysed Q3 percentage for each place and indicator. Hold other breakdowns at total. Preserve Q1 through Q5 from that same survey. Low-reliability and missing values stay blank, including the entire marriage rows for Nauru and Tuvalu. The two 2024 delivery labels for each of Malawi and Zambia differ in capitalization and agree on every fifth.

An independent CSV check covered all 1,318 source rows for the selected place-years, including ten duplicate rows. The regression test hashes one line per ISO code in ascending order. Join ISO, year, lowercase source label, status label, survey note and Q1–Q5 with pipes. Leave absent cells empty and join lines with a single newline.
