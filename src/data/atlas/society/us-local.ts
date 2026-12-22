import districts from './us-districts.json' with { type: 'json' }
import type { LocalSource } from './local.ts'

export const acsSources = {
  files: 'https://www.census.gov/programs-surveys/acs/data/summary-file.html',
  uncertainty:
    'https://www2.census.gov/programs-surveys/acs/tech_docs/accuracy/MultiyearACSAccuracyofData2024.pdf#page=14',
  controls: 'https://www.census.gov/data/developers/data-sets/acs-1year/data-notes.html',
  reuse: 'https://www.census.gov/about/policies/citation.html',
}
function measure({ code, name, main, detail }: { code: string; name: string; main: number; detail: string }) {
  return {
    name,
    source: 'US Census Bureau · ' + code,
    url: 'https://data.census.gov/table/ACSDT5Y2024.' + code,
    main,
    detail,
  }
}
const language = (code: string, name: string) =>
  measure({ code, name, main: 2, detail: 'Language spoken at home by residents aged 5+. Each person appears once.' })
const english = (code: string, name: string) =>
  measure({
    code,
    name,
    main: 2,
    detail: 'Reported English proficiency among residents aged 5+ speaking the selected language at home.',
  })
const broad = {
  language: language('C16001', 'Home language'),
  english: english('C16001', 'English proficiency'),
  origin: measure({
    code: 'B03002',
    name: 'Origin and race',
    main: 9,
    detail: 'All residents. Each of the two Hispanic origin totals includes the seven race categories beneath it.',
  }),
}
const state: Record<string, LocalSource> = Object.fromEntries(
  districts.map(({ id, name, count }) => [
    'us' + id,
    {
      heading: name,
      reference: name,
      date: 2024,
      count,
      region: 'County',
      topics: broad,
    },
  ]),
)
export const acsDivisions: Record<string, LocalSource> = {
  usa: {
    heading: 'United States',
    reference: 'US',
    date: 2024,
    count: 51,
    region: 'State or DC',
    topics: {
      ...broad,
      detail: language('B16001', 'Detailed languages · States'),
      fluency: english('B16001', 'English by language · States'),
    },
  },
  ...state,
  pri: { heading: 'Puerto Rico', reference: 'Puerto Rico', date: 2024, count: 78, region: 'Municipio', topics: broad },
}
export const usScopes = ['usa', ...Object.keys(state)]
export function localGeography({ scope, id }: { scope: string; id: string }) {
  return id === 'USA' && Object.hasOwn(state, scope) ? scope.toUpperCase() : id
}
export function localUSScope({ district }: { district: string }) {
  const key = 'us' + district.slice(0, 2)
  return /^\d{5}$/.test(district) && Object.hasOwn(state, key) ? key : 'usa'
}
export function localAgeLink({ scope, id, district }: { scope: string; id: string; district: string }) {
  const region = localGeography({ scope, id })
  const stateParam = region === id ? '' : '&state=' + region.slice(2)
  return '/societies/?country=' + id + stateParam + '&area=' + region + '.' + district + '#regions'
}
