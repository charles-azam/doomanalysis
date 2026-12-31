import series from './housing-history.json' with { type: 'json' }
import observations from './observations.json' with { type: 'json' }
import totals from './totals.json' with { type: 'json' }
import { firstYear } from './metrics.ts'
import { counts, coverage, observation, type History, type Measure } from '../../model/housing.ts'

// Read at build time only. A page loads the file of the country it shows.
export const everySeries = series as Record<string, Record<string, (number | null)[]>>
export function housingHistory({ id }: { id: string }): History {
  const rows: History = {}
  for (const [key, group] of Object.entries(everySeries)) if (group[id]) rows[key as Measure] = group[id]
  return rows
}

// The World Bank’s figures of the country, in the year of the share.
const recent = new Map(observations.rows.map(({ id, series }) => [id, series as Record<string, (number | null)[]>]))
const extra = totals.values as unknown as Record<string, Record<string, (number | null)[]>>
function reading({ id, code, year }: { id: string; code: string; year: number }): number | null | undefined {
  return recent.get(id)?.[code]?.[year - firstYear] ?? extra[id]?.[code]?.[year - totals.firstYear]
}
/** What each share is a share of. Rent is a share of one tenant’s income, and the value added of a country is not in the data. */
const wholes: Partial<Record<Measure, (at: { id: string; year: number }) => number | null | undefined>> = {
  burden: (at) => reading({ ...at, code: 'SP.POP.TOTL' }),
  crowd: (at) => reading({ ...at, code: 'SP.POP.TOTL' }),
  slum: (at) => reading({ ...at, code: 'SP.URB.TOTL' }),
  jobs: (at) => {
    const labour = reading({ ...at, code: 'SL.TLF.TOTL.IN' }), idle = reading({ ...at, code: 'SL.UEM.TOTL.ZS' })
    return labour == null || idle == null ? undefined : (labour * (100 - idle)) / 100
  },
}
/** The people behind a share, and the homes behind a rate, for the same country and year. */
export function behindShares(): Partial<Record<Measure, Record<string, number>>> {
  const people = Object.entries(wholes).map(([key, whole]) => {
    const measure = key as Measure
    return [measure, Object.fromEntries(coverage(measure).flatMap((id) => {
      const { value, year } = observation({ id, key: measure })!, total = whole({ id, year })
      return total == null ? [] : [[id, Math.round((value * total) / 100)]]
    }))]
  })
  const homes = Object.entries(counts).filter(([id, [year]]) => observation({ id, key: 'built' })?.year === year).map(([id, [, count]]) => [id, count])
  return { ...Object.fromEntries(people), built: Object.fromEntries(homes) }
}
