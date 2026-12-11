import { load } from './data.ts'

export const fatalities = ['intra', 'nonstate', 'civilians'] as const
export const political = ['power', 'freedom', 'polarization'] as const
export type Political = (typeof political)[number]
export type Estimate = (typeof fatalities)[number] | Political
export type Measure = Estimate | 'pairs' | 'communal'
export type ConflictYear = {
  year: number
} & Partial<Record<Measure | `${Political}N`, number>> &
  Partial<Record<`${Estimate}Range`, [number, number]>>

export const { histories, first, sources, license } = load<{
  histories: Record<string, ConflictYear[]>
  first: Record<string, number>
  sources: Record<'violence' | 'groups' | 'politics', string>
  license: string
}>('conflict')

export const years = Array.from({ length: 37 }, (_, i) => 1989 + i)

export const labels: Record<Measure, string> = {
  intra: 'Intrastate fighting',
  nonstate: 'Non-state fighting',
  civilians: 'One-sided violence',
  pairs: 'Intrastate pairs',
  communal: 'Communal pairs',
  power: 'Equality of power',
  freedom: 'Religious freedom',
  polarization: 'Political polarization',
}

export const inSample = ({ rows }: { rows: ConflictYear[] }) =>
  years.every(year => rows.some(r => r.year === year && r.intra !== undefined && r.nonstate !== undefined && r.civilians !== undefined))

export function annualCounts({ panel }: { panel: Record<string, ConflictYear[]> }) {
  const full = Object.values(panel).filter(rows => inSample({ rows }))
  const charts = fatalities.map(field => ({
    field,
    counts: years.map(year => full.filter(rows => rows.some(r => r.year === year && r[field]! > 0)).length),
  }))
  return { n: full.length, charts }
}

const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })
export function printValue({ value }: { value?: number }) {
  return value === undefined ? '—' : format.format(value)
}

export function trend({ rows, field }: { rows: ConflictYear[]; field: Measure }) {
  const points = rows.flatMap(row => {
    const value = row[field]
    return value === undefined ? [] : [{ year: row.year, value }]
  })
  const values = points.map(p => p.value)
  const min = Math.min(0, ...values)
  const max = Math.max(0, ...values)
  const y = (value: number) => +(46 - (value - min) * 42 / (max - min || 1)).toFixed(1)
  const d = points.map(({ year, value }, i) => {
    const move = points[i - 1]?.year === year - 1 ? 'L' : 'M'
    return move + (year - years[0]) * 6 + ',' + y(value) + (move === 'M' ? 'h0' : '')
  }).join('')
  return { d, zero: y(0), last: points.at(-1), n: points.length }
}
