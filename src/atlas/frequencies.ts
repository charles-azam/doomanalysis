import { histories } from './conflict.ts'
import { countries, load, places } from './data.ts'
import type { SupplyHistory } from './supply-test.ts'

export const food = load<SupplyHistory>('supply-history')
export const definitions = {
  growth: { label: 'Real GDP per person rises by ≥5%', id: 'gdp_per_capita_growth' },
  contraction: { label: 'Real GDP per person falls by ≥5%', id: 'gdp_per_capita_growth' },
  inflation: { label: 'Annual consumer price inflation is ≥10%', id: 'inflation' },
  power: { label: 'Electricity access rises by ≥3 percentage points', id: 'electricity_access' },
  mortality: { label: 'Under-five mortality rate falls by ≥5%', id: 'child_mortality' },
  lifeGain: { label: 'Life expectancy at birth rises by ≥1 year', id: 'life_expectancy' },
  lifeDrop: { label: 'Life expectancy at birth falls by ≥1 year', id: 'life_expectancy' },
  foodGain: { label: 'Dietary energy supply per person rises by ≥5%', id: 'food' },
  foodDrop: { label: 'Dietary energy supply per person falls by ≥5%', id: 'food' },
  fighting: { label: 'Intrastate fighting deaths rise from below 25 to ≥25', id: 'intra' },
  easing: { label: 'Intrastate fighting deaths fall from ≥25 to below 25', id: 'intra' },
} as const
export type ReferenceKey = keyof typeof definitions
export type Reference = { label: string; events: number; n: number; period: string }
export const referenceKeys = Object.keys(definitions) as ReferenceKey[]
const years = Array.from({ length: 14 }, (_, i) => 2011 + i)
export const firstTest = 2018
type Panel = Record<string, Partial<Record<number, number>>>

function series({ key }: { key: ReferenceKey }): Panel {
  const { id } = definitions[key]
  if (id === 'food') return Object.fromEntries(Object.entries(food.countries).map(([iso, c]) =>
    [iso, Object.fromEntries(Object.entries(c.series).map(([year, [value]]) => [year, value]))]))
  if (id === 'intra') return Object.fromEntries(places.map(({ iso }) =>
    [iso, Object.fromEntries((histories[iso] ?? []).map(row => [row.year, row.intra]))]))
  return Object.fromEntries(places.map(({ iso }) => [iso, Object.fromEntries(countries[iso].series[id] ?? [])]))
}

// Use the release precision for exact comparisons at the relative and percentage-point cutoffs.
function units({ value, scale }: { value: number; scale: number }) {
  const scaled = Math.round(value * scale)
  if (scaled / scale !== value) throw Error('Review precision in annual event series')
  return scaled
}

export function classify({ key, prior, value }: { key: ReferenceKey; prior?: number; value?: number }) {
  if (value === undefined) return
  if (key === 'growth') return value >= 5
  if (key === 'contraction') return value <= -5
  if (key === 'inflation') return value >= 10
  if (prior === undefined) return
  if (key === 'fighting') return prior < 25 ? value >= 25 : undefined
  if (key === 'easing') return prior >= 25 ? value < 25 : undefined
  if (key === 'lifeGain') return value - prior >= 1
  if (key === 'lifeDrop') return prior - value >= 1
  const scale = key === 'power' || key === 'mortality' ? 10 : 100
  const before = units({ value: prior, scale })
  const after = units({ value, scale })
  if (key === 'power') return after - before >= 3 * scale
  if (before <= 0) return
  return key === 'foodGain' ? 100 * after >= 105 * before : 100 * after <= 95 * before
}

type Count = { n: number; events: number }
type Prediction = { pooled: number; local: number; repeat: number }
type Row = { year: number; iso: string; prior?: number; value?: number; outcome?: number; estimate?: Prediction }
type Scored = Row & { outcome: number; estimate: Prediction }
const scored = (row: Row): row is Scored => row.outcome !== undefined && row.estimate !== undefined

function count({ rows }: { rows: Row[] }) {
  const total = { n: 0, events: 0 }
  for (const { outcome } of rows) {
    if (outcome === undefined) continue
    total.n++
    total.events += outcome
  }
  return total
}

function errors({ cases }: { cases: Scored[] }) {
  const brier = (key: keyof Prediction) =>
    cases.reduce((sum, row) => sum + (row.estimate[key] - row.outcome) ** 2, 0) / cases.length
  return { pooled: brier('pooled'), local: brier('local'), repeat: brier('repeat') }
}

function calibration({ cases }: { cases: Scored[] }) {
  const cuts = [0, 0.02, 0.05, 0.1, 0.2]
  return cuts.flatMap((lo, i) => {
    const hi = cuts[i + 1]
    const rows = cases.filter(({ estimate }) => estimate.pooled >= lo && (hi === undefined || estimate.pooled < hi))
    if (!rows.length) return []
    return [{ lo, hi, ...count({ rows }), mean: rows.reduce((sum, r) => sum + r.estimate.pooled, 0) / rows.length }]
  })
}

export function study({ key, panel = series({ key }) }: { key: ReferenceKey; panel?: Panel }) {
  const local = new Map<string, Count>()
  const total = { n: 0, events: 0 }
  const annual = years.map(year => {
    const training = { ...total }
    const rows: Row[] = []
    for (const [iso, values] of Object.entries(panel)) {
      if (iso === 'WLD') continue
      const prior = values[year - 1]
      const value = values[year]
      const row: Row = { iso, year, prior, value }
      if (year >= firstTest && training.n) {
        // For a crossing, persisting on the current side always means no crossing.
        const repeat = key === 'fighting' || key === 'easing'
          ? classify({ key, prior, value: prior })
          : classify({ key, prior: values[year - 2], value: prior })
        if (repeat !== undefined) {
          const pooled = training.events / training.n
          const past = local.get(iso)
          row.estimate = { pooled, local: past ? past.events / past.n : pooled, repeat: Number(repeat) }
        }
      }
      const event = classify({ key, prior, value })
      if (event !== undefined) row.outcome = Number(event)
      rows.push(row)
    }
    // Complete the entire year before updating either frequency.
    for (const { iso, outcome } of rows) {
      if (outcome === undefined) continue
      const past = local.get(iso) ?? { n: 0, events: 0 }
      local.set(iso, { n: past.n + 1, events: past.events + outcome })
      total.n++
      total.events += outcome
    }
    const cases = rows.filter(scored)
    const observed = count({ rows })
    return {
      year, rows, training, ...observed, eligible: rows.filter(row => row.estimate).length,
      rate: observed.n ? observed.events / observed.n : undefined,
      test: cases.length ? { ...count({ rows: cases }), ...errors({ cases }) } : undefined,
    }
  })
  const cases = annual.flatMap(a => a.rows.filter(scored))
  const eligible = annual.reduce((sum, a) => sum + a.eligible, 0)
  const test = cases.length ? {
    eligible, ...count({ rows: cases }), ...errors({ cases }), bands: calibration({ cases }),
  } : undefined
  const reference: Reference = { label: definitions[key].label, ...total, period: years[0] + '–' + years.at(-1) }
  return { key, reference, annual, test, places: local.size }
}

export function references(): Record<ReferenceKey, Reference> {
  return Object.fromEntries(referenceKeys.map(key => [key, study({ key }).reference])) as Record<ReferenceKey, Reference>
}
