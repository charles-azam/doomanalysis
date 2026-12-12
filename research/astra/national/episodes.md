# What was happening during the mortality declines?

The [historical check](evaluation.md) identifies six places where period life expectancy at birth fell at least ten years below the selected baseline for five consecutive years. Five first qualified in southern Africa in runs beginning between 1995 and 2000. All five experienced substantial HIV-related mortality around those years. One regional epidemic can affect several countries, and one long decline can qualify under several baselines. Counting all 64 matching windows as separate catastrophes would overstate the evidence.

The [source records](../../../src/chronicle/episodes.ts) supply context selected after the historical check. None of these studies entered the [issued forecasts](README.md). Their estimates can share underlying data with the World Bank series. Matching dates cannot identify how much of a change in national life expectancy a given cause explains.

## Five countries during the HIV epidemic

The [2010 UNAIDS report, annex 1, p. 185](https://www.unaids.org/globalreport/documents/20101123_GlobalReport_Annexes.pdf#page=10) gives retrospective estimates of AIDS-related deaths among adults and children in 2001. The last two columns give the estimate and its published bounds. The table also has 2009 estimates and new infections, which measure different things. These national counts depend on population size. They cannot rank individual risk.

| Place | Earliest qualifying five years | Estimated deaths in 2001 | Low to high estimate |
| --- | --- | ---: | ---: |
| Botswana | 1998–2002 | 15,000 | 12,000–18,000 |
| Lesotho | 2000–04 | 14,000 | 12,000–18,000 |
| Eswatini (Swaziland in the report) | 1998–2002 | 6,800 | 5,700–8,400 |
| Zambia | 1995–99 | 68,000 | 57,000–78,000 |
| Zimbabwe | 1996–2000 | 130,000 | 110,000–160,000 |

The 2001 column comes after the first five qualifying years in Zambia and Zimbabwe. Two studies following local residents overlap those years and identify mortality by HIV status. The site uses these studies for those two countries.

* **Zambia.** The 1995–99 study included Chelston Township in Lusaka. Among urban women aged 15–49 at enrolment, the recorded rates were 54.8 deaths per 1,000 person-years with HIV and 5.4 without. The authors report a rate ratio of 10.1 (95% confidence interval 5.2–19.5). [Dzekedzeke, Siziya and Fylkesnes, 2008, table 2, p. 156, urban women](https://onlinelibrary.wiley.com/doi/pdfdirect/10.1111/j.1365-3156.2007.01985.x#page=5).
* **Zimbabwe.** In Manicaland in 1998–2003, the corresponding rates for women were 62.5 and 6.2 per 1,000 person-years. The authors report a rate ratio of 10.2 (95% confidence interval 7.4–14.1). [Lopman et al., 2006, table 2, all women](https://pmc.ncbi.nlm.nih.gov/articles/PMC1808347/).

Use the published rate ratios. Dividing rounded rates or counts can give different results. Both studies compare all-cause mortality by initial HIV status in particular communities. Sampling, age composition, migration and loss to follow-up limit interpretation. Neither study identifies a national effect for middle-class women, or present-day risks under current treatment.

Other sources document changes in all-cause mortality. [Statistics Botswana, 2011 census analysis, chapter 8](https://www.statsbots.org.bw/sites/default/files/publications/Population%20%26%20Housing%20Census%20Dissemination%20analytical%20report%20.pdf#page=114) reports life expectancy falling from 65.3 years in 1991 to 55.6 in 2001. The [Lesotho Demographic and Health Survey 2009, table 1.1](https://dhsprogram.com/pubs/pdf/FR241/FR241.pdf#page=27) reports a fall from 59 years in 1996 to 41 in 2006. Their dates, methods and levels differ from the frozen [World Bank series](history.json). Only the latter determines the threshold results.

## Timor-Leste

The earliest qualifying run was 1975–79. In witness statements to the truth commission, 3,451 of 5,120 reported civilian killings were dated to 1975–81. The authors warn of uncertainty in the dates, especially in the late 1970s. This is a count of reports about killings, with incomplete coverage. It excludes other causes of death. The same study separately examined hunger and illness during the occupation using a mortality survey and graveyard records. [Silva and Ball, 2006, section 1.5.1, p. 18](https://hrdag.org/wp-content/uploads/2013/02/Benetech-Report-to-CAVR.pdf#page=23) and [section 1.4.2, figures 3–4](https://hrdag.org/wp-content/uploads/2013/02/Benetech-Report-to-CAVR.pdf#page=17).

## Two severe losses outside the definition

The evaluation selects the window with the deepest fall for each place that crossed the cutoff without ever meeting the five-year rule.

* **Rwanda.** Only 1994 fell below the cutoff in the selected window. A study of three national surveys estimated under-five mortality in the year of the genocide at 238 per 1,000 live births (95% confidence interval 226–251). The figure covers all causes. [Musafili et al., 2015, abstract and results](https://pmc.ncbi.nlm.nih.gov/articles/PMC4552928/).
* **Cambodia.** The series was below the cutoff for four consecutive years, 1975–78. A demographic reconstruction of the Pol Pot regime in 1975–79 gave a 95% simulation interval of 1.2–2.8 million excess deaths. That interval depends on assumptions about how many people would have died in the absence of the crisis. [Heuveline, 2015, abstract, p. 201](https://pubmed.ncbi.nlm.nih.gov/26218856/).

The duration of a threshold crossing says little about how long survivors endured harm. None of these measures estimates the probability of genocide, any catastrophe, or global extinction.

## Reproduction

Sources checked on 12 December 2026. The evidence strings are short labels for published results. The cited studies retain their own units and periods. For a fresh audit compare each entry to the indicated row, then check the dates below against [the evaluation code](../../../src/chronicle/evaluation.ts). The final column lists all years at or below the selected cutoff within that window.

```sh
node --experimental-strip-types --input-type=module - <<'NODE'
import assert from 'node:assert/strict'
import { evaluation } from './src/chronicle/evaluation.ts'
import { episodes } from './src/chronicle/episodes.ts'
import history from './research/astra/national/history.json' with { type: 'json' }

const rows = [...Object.values(evaluation.firstHits), evaluation.misses.RWA, evaluation.misses.KHM]
assert.deepEqual(Object.keys(episodes).sort(), rows.map(row => row.iso).sort())
for (const { iso, first, last, firstYear, threshold } of rows) {
  const years = Object.entries(history[iso])
    .filter(([year, value]) => Number(year) >= first && Number(year) <= last && value <= threshold)
    .map(([year]) => year)
  console.log(iso, firstYear, years.join(' '))
}
NODE
```
