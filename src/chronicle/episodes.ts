// Historical context only. These studies neither set the threshold nor enter the forecasts.
// The evidence field contains labelled observations or estimates, never a verbatim quotation.
export type Episode = {
  evidence: string
  source: string
  year: number // Publication year. The observation period is part of the evidence.
  title: string
  locator: string
  url: string
}

const unaids = {
  source: 'UNAIDS',
  year: 2010,
  title: 'Global Report · UNAIDS Report on the Global AIDS Epidemic',
  locator: 'Annex 1, p. 185, 2001 estimates',
  url: 'https://www.unaids.org/globalreport/documents/20101123_GlobalReport_Annexes.pdf#page=10',
}

export const episodes: Partial<Record<string, Episode>> = {
  BWA: {
    ...unaids,
    evidence: 'An estimated 15,000 AIDS-related deaths in 2001 (range 12,000–18,000).',
  },
  LSO: {
    ...unaids,
    evidence: 'An estimated 14,000 AIDS-related deaths in 2001 (range 12,000–18,000).',
  },
  SWZ: {
    ...unaids,
    locator: 'Annex 1, p. 185, Swaziland, 2001 estimates',
    evidence: 'An estimated 6,800 AIDS-related deaths in 2001 (range 5,700–8,400).',
  },
  ZMB: {
    evidence: 'In a Lusaka cohort in 1995–99, women with HIV died at 10.1 times the rate of women without HIV.',
    source: 'Dzekedzeke et al.',
    year: 2008,
    title: 'The impact of HIV infection on adult mortality in some communities in Zambia: a cohort study',
    locator: 'Table 2, p. 156, urban women',
    url: 'https://onlinelibrary.wiley.com/doi/pdfdirect/10.1111/j.1365-3156.2007.01985.x#page=5',
  },
  ZWE: {
    evidence: 'In a Manicaland cohort in 1998–2003, women with HIV died at 10.2 times the rate of women without HIV.',
    source: 'Lopman et al.',
    year: 2006,
    title: 'Assessing adult mortality in HIV-1 afflicted Zimbabwe: Manicaland 1998–2003',
    locator: 'Table 2, all women',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1808347/',
  },
  TLS: {
    evidence: 'Of 5,120 civilian killings reported to the truth commission, 3,451 were dated to 1975–81.',
    source: 'Silva & Ball',
    year: 2006,
    title: 'The Profile of Human Rights Violations in Timor-Leste, 1974–1999',
    locator: 'Section 1.5.1, p. 18, figure 7',
    url: 'https://hrdag.org/wp-content/uploads/2013/02/Benetech-Report-to-CAVR.pdf#page=23',
  },
  RWA: {
    evidence: 'In 1994, the year of the genocide, estimated under-five mortality reached 238 per 1,000 live births.',
    source: 'Musafili et al.',
    year: 2015,
    title: 'Trends and social differentials in child mortality in Rwanda 1990–2010: results from three demographic and health surveys',
    locator: 'Abstract, results',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4552928/',
  },
  KHM: {
    evidence: 'Under Pol Pot in 1975–79, estimated excess deaths ranged from 1.2 to 2.8 million (95% simulation interval).',
    source: 'Heuveline',
    year: 2015,
    title: 'The boundaries of genocide: Quantifying the uncertainty of the death toll during the Pol Pot regime in Cambodia (1975–79)',
    locator: 'Abstract, p. 201',
    url: 'https://pubmed.ncbi.nlm.nih.gov/26218856/',
  },
}
