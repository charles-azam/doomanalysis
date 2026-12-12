import { countries, indicatorMap } from './data.ts'
import { histories, labels, political } from './conflict.ts'
import { population } from './population.ts'
import { society } from './society.ts'

export type Reading = [year: number, value: number, experts?: number, low?: number, high?: number]
export type Series = {
  id?: string
  title: string
  note: string
  url: string
  unit: 'people' | '%' | 'estimate' | 'rating'
  points: Reading[]
  fixedMax?: number
}

const migration = [
  ['population', 'Population', 'Midyear estimate · people'],
  ['population_growth', 'Population growth', 'Annual change · %'],
  ['migrants', 'International migrants', 'Share of residents at midyear · %'],
  ['net_migration', 'Net migration', 'Arrivals minus departures · people'],
  ['refugees_hosted', 'Refugees hosted', 'UNHCR · place of asylum · people'],
  ['refugees_abroad', 'Refugees abroad', 'UNHCR · place of origin · people'],
] as const

export function demographicSeries({ iso }: { iso: string }): Series[] {
  return migration.map(([id, title, note]) => {
    const source = countries[iso].series[id] ?? []
    // WDI includes modeled WPP net migration after the UN historical cutoff.
    const points = id === 'net_migration' ? source.filter(([year]) => year <= population.lastEstimate) : source
    return { id, title, note, url: indicatorMap[id].url, unit: id === 'migrants' || id === 'population_growth' ? '%' : 'people', points }
  })
}

const definitions = {
  power: 'Across social groups',
  freedom: 'Choice and practice of religion',
  polarization: 'Antagonism between political camps',
}

export function politicalSeries({ iso }: { iso: string }): Series[] {
  const url = '/society/#' + iso
  const rows = society[iso]
  const opposition = (key: 'party' | 'business'): Series => ({
    title: key === 'party' ? 'Governing party elites' : 'Business elites',
    note: 'Experts naming regime opponents · %',
    unit: '%', fixedMax: 100, url,
    points: rows.flatMap(r => r[key] === undefined ? [] : [[r.year, r[key] * 100, r.opponents]]),
  })
  return [
    ...political.map((key): Series => ({
      title: labels[key], note: definitions[key], unit: 'estimate', url: '/conflict/#' + iso,
      points: histories[iso].flatMap(r => r[key] === undefined ? [] :
        [[r.year, r[key], r[`${key}N`], ...r[`${key}Range`]!]]),
    })),
    {
      title: 'Anti-system movements', note: 'Activity · minimal (0) to very high (4)',
      unit: 'rating', fixedMax: 4, url,
      points: rows.flatMap(r => r.activity === undefined ? [] : [[r.year, r.activity, r.n, r.low, r.high]]),
    },
    opposition('party'), opposition('business'),
  ]
}
