import districts from './india-districts.json' with { type: 'json' }
import type { LocalSource } from './local.ts'

export const indiaSources = {
  c01: 'https://censusindia.gov.in/nada/index.php/catalog/11361',
  c16: 'https://censusindia.gov.in/nada/index.php/catalog/10191',
  religion: 'https://data.gov.in/catalog/population-religious-community-india-and-states',
  language: 'https://data.gov.in/catalog/population-mother-tongue-census-2011-india-and-states',
  licence: 'https://www.meity.gov.in/static/uploads/2024/02/Gazette-Notification_OpenDataLicense_13.02.2017.pdf#page=5',
  geography: 'https://projects.datameet.org/maps/districts/',
  shapeLicence: 'https://creativecommons.org/licenses/by/2.5/in/',
  sheets:
    'https://github.com/Mady356/Indian-election-simulator/tree/4b0ec21b7d1de0a4f708d7fc25a1b0aae699f2ae/data/demographics/census/raw/religion',
  extract: 'https://cran.r-project.org/web/packages/censusindia/index.html',
}
const topics = {
  religion: {
    name: 'Religion',
    source: 'Census of India · C-01',
    url: indiaSources.c01,
    main: 1,
    detail: 'One response per person. The base includes residents whose religion was not stated.',
  },
  language: {
    name: 'Mother tongue',
    source: 'Census of India · C-16',
    url: indiaSources.c16,
    main: 6,
    detail: 'The census groups mother tongues under 121 languages and a residual category.',
  },
}
export const indiaDivisions: Record<string, LocalSource> = {
  ind: {
    heading: 'India',
    reference: 'India',
    region: 'State or territory',
    count: districts.length,
    date: 2011,
    topics,
  },
  ...Object.fromEntries(
    districts.map(({ id, name, count }) => [
      'in' + id,
      { heading: name, reference: name, region: 'District', count, date: 2011, topics },
    ]),
  ),
}
export function indianScope({ district }: { district: string }) {
  if (!/^\d{3}$/.test(district)) return 'ind'
  const code = Number(district)
  const state = districts.find(({ first, count }) => code >= first && code < first + count)
  return state ? 'in' + state.id : 'ind'
}
