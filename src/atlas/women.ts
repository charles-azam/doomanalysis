import { load, countries, indicatorMap, places, trade } from './data.ts'
import { reported, short } from './format.ts'
import { rights } from './rights.ts'
import { religionFor } from './religion.ts'
import { histories } from './conflict.ts'
import { localViolence, link, matches, type Filter } from './struggles.ts'
import { featuredTests } from './perspective.ts'
import { aiWorkFor } from './ai-work.ts'

export const surveyKeys = ['cm', 'fgm', 'birth'] as const
export type SurveyKey = (typeof surveyKeys)[number]
type Survey = { year: number; source: string; status: string; note: string; middleSample: number | null; values: (number | null)[] }
type Series = { url: string; code: string; sha256: string; age: string; countries: Record<string, Survey> }
export type Middle = { publisher: string; terms: string; retrieved: string; series: Record<SurveyKey, Series> }
export const middle = load<Middle>('middle')
export const measures = [
  'female_labor',
  'female_unemployment',
  'female_literacy',
  'unpaid_care',
  'household_decisions',
  'reproductive_autonomy',
  'partner_violence',
  'maternal_mortality',
  'female_life_expectancy',
  'child_marriage',
  'fgm',
  'parliament',
  'consumption',
  'inflation',
  'out_of_pocket',
  'electricity_per_capita',
  'energy_per_capita',
  'clean_cooking',
  'electricity_access',
  'migrants',
  'refugees_hosted',
  'refugees_abroad',
  'remittances_in',
  'manufacturing',
  'industry',
  'unemployment',
  'cereal_production',
  'cereal_yield',
  'severe_food_insecurity',
  'displaced',
  'internet',
] as const
export type Measure = (typeof measures)[number]
export type Observation = { y: number; v: number; display: string }
export function localRecord({ iso, id }: { iso: string; id: Measure }): Observation | null {
  const point = countries[iso].series[id]?.at(-1)
  if (!point) return null
  const [y, v] = point
  const display = reported({ id, value: v, compact: true }) + (indicatorMap[id].unit.startsWith('%') ? '%' : '')
  return { y, v, display }
}
const violenceFilters = ['civil', 'communal', 'civilians', 'interstate', 'groups'] as const satisfies readonly Filter[]
export type Fighting = (typeof violenceFilters)[number]
const eventYear = 2025
export function conflicts({ iso }: { iso: string }) {
  const local = localViolence({ iso })
  // The combined report is accessible in the atlas but cannot be attributed to either area.
  if (!local || local.scope || local.end < eventYear || local.start > eventYear) return null
  const records = local.rows.filter((row) => row[0] === eventYear)
  return Object.fromEntries(
    violenceFilters.map((kind) => {
      const rows = records.filter((row) => matches({ kind, row })).sort((a, b) => b[3] - a[3] || a[1] - b[1])
      const top = rows.find((row) => row[3] > 0)
      const range =
        rows.length && rows.every((row) => row[4] !== null && row[5] !== null && row[4] <= row[3] && row[5] >= row[3])
          ? [rows.reduce((n, r) => n + r[4]!, 0), rows.reduce((n, r) => n + r[5]!, 0)]
          : null
      const actors = top ? local.actors[top[1]] : null
      return [
        kind,
        {
          deaths: rows.reduce((n, r) => n + r[3], 0),
          range,
          pair: actors ? actors.join(kind === 'civilians' ? ' → ' : ' / ') : null,
          url: link({ country: iso, year: eventYear, kind }),
        },
      ]
    }),
  ) as Record<Fighting, { deaths: number; range: number[] | null; pair: string | null; url: string }>
}
function indicatorsFor({ iso }: { iso: string }) {
  return Object.fromEntries(measures.map((id) => [id, localRecord({ iso, id })])) as Record<Measure, Observation | null>
}
export const women = places.map(({ iso, name, url }) => {
  const wbl = rights.countries[iso]
  const affiliation = religionFor({ iso })
  const political = histories[iso]?.find((r) => r.year === eventYear)
  const record = indicatorsFor({ iso })
  const exposure = aiWorkFor({ iso })
  const chips = trade.essentials?.countries[iso]?.imports.products.find(([code]) => code === '8542')
  const surveys = Object.fromEntries(surveyKeys.map((k) => [k, middle.series[k].countries[iso] ?? null])) as Record<
    SurveyKey,
    Survey | null
  >
  return {
    iso,
    name,
    url,
    record,
    laws: wbl?.answers ?? null,
    surveys,
    affiliation,
    violence: conflicts({ iso }),
    exposure,
    chipImports: chips ? { year: trade.year, amount: chips[1], label: '$' + short(chips[1]) } : null,
    religion: political?.freedom === undefined ? null : { v: political.freedom, range: political.freedomRange, n: political.freedomN },
    polarization:
      political?.polarization === undefined
        ? null
        : { v: political.polarization, range: political.polarizationRange, n: political.polarizationN },
  }
})
export type Profile = (typeof women)[number]
export const profiles = Object.fromEntries(women.map((p) => [p.iso, p]))
export const measureInfo = Object.fromEntries(
  measures.map((id) => {
    const { code, name, unit, url, source } = indicatorMap[id]
    return [id, { code, name, unit, url, source }]
  }),
) as Record<Measure, { code: string; name: string; unit: string; url: string; source: string }>

// A small, dated extract for the country currently selected in the film.
// Scope is explicit on each row. Fiction and the probability model never read it.
export function snapshot({ profile: p }: { profile: Profile }) {
  const reading = (id: Measure) => {
    const point = p.record[id]
    return point ? ([point.display, point.y] as const) : null
  }
  const deaths = (key: Fighting) => (p.violence ? ([p.violence[key].deaths.toLocaleString('en-US'), eventYear] as const) : null)
  const law = (id: string) => p.laws?.[id]?.value ?? null
  return {
    law: featuredTests.map(law),
    religion: p.affiliation ? ([p.affiliation.label + ' ' + p.affiliation.share, p.affiliation.year] as const) : null,
    migration: reading('migrants'),
    energy: reading('electricity_access'),
    food: reading('cereal_production'),
    ai: p.exposure ? ([p.exposure.women + '%', p.exposure.year] as const) : null,
    industry: reading('manufacturing'),
    internal: deaths('civil'),
    war: deaths('interstate'),
  }
}
export const snapshots = Object.fromEntries(women.map((profile) => [profile.iso, snapshot({ profile })]))
