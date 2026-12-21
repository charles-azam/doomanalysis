import { mapScale } from '../map-scale.ts'

export const gridLayers = { limits: 'Renewable curtailment · study', flows: 'Net transfers · actual' }
export type GridLayer = keyof typeof gridLayers
export type GridView = { grid: GridLayer; region: string; year: number; period: number }
export const seasons = ['Spring', 'Summer', 'Autumn', 'Winter']
export const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const gridYears = Array.from({ length: 12 }, (_, index) => 2025 - index)
export type GridStudy = {
  renewables: number
  peak: number
  cuts: number[]
  limits: number
  durations: number[]
  frequent: number
  daytime: number
}
export type FrenchRegion = {
  id: string
  name: string
  x: number
  y: number
  path: string
  months: number[][]
  study?: GridStudy
}
export function readGrid({ regions, query }: { regions: FrenchRegion[]; query: URLSearchParams }): GridView {
  const grid = query.get('grid') === 'flows' ? 'flows' : 'limits'
  const requested = query.get('region')
  const year = Number(query.get('gridyear'))
  const time = Number(query.get('period'))
  return {
    grid,
    region: regions.find((r) => r.id === requested)?.id ?? '75',
    year: gridYears.includes(year) ? year : 2025,
    period: Number.isInteger(time) && time >= 0 && time <= (grid === 'limits' ? 4 : 12) ? time : 0,
  }
}
export function gridScale({ grid, period }: Pick<GridView, 'grid' | 'period'>) {
  if (grid === 'limits') return mapScale({ values: [0, 300], unit: 'GWh' })
  // Keep the transfer scale common across all twelve historical years.
  const extent = period === 0 ? 75 : 9
  return mapScale({ values: [-extent, extent], unit: 'TWh' })
}
export function flows({ region, year, period = 0 }: { region: FrenchRegion; year: number; period?: number }) {
  if (!gridYears.includes(year) || !Number.isInteger(period) || period < 0 || period > 12) return
  const start = (year - 2014) * 12 + Math.max(0, period - 1)
  const count = period === 0 ? 12 : 1
  const rows = region.months.slice(start, start + count)
  if (rows.length !== count || rows.some((row) => row.length !== 4 || !row.every(Number.isFinite))) return
  const sum = (i: number) => rows.reduce((acc, row) => acc + row[i], 0)
  const output = sum(0)
  const pumped = sum(1)
  const net = -sum(2)
  const demand = sum(3)
  return { output, pumped, net, demand, residual: output - pumped - net - demand }
}
export function curtailment({ study, period = 0 }: { study?: GridStudy; period?: number }) {
  if (
    !study ||
    study.cuts.length !== 4 ||
    !study.cuts.every(Number.isFinite) ||
    !Number.isInteger(period) ||
    period < 0 ||
    period > 4
  )
    return
  return period === 0 ? study.cuts.reduce((a, b) => a + b, 0) : study.cuts[period - 1]
}

export function mapGrid({ regions, view }: { regions: FrenchRegion[]; view: GridView }) {
  const physical = view.grid === 'flows'
  return regions.map((region) => {
    const balance = flows({ region, year: view.year, period: physical ? view.period : 0 })
    const cut = curtailment({ study: region.study, period: physical ? 0 : view.period })
    const quantity = physical ? balance?.net : cut
    const value = quantity == null ? undefined : quantity / (physical ? 1e6 : 1000)
    return { region, balance, cut, value }
  })
}
export type GridRow = ReturnType<typeof mapGrid>[number]

// Short labels for the interior of a region. The readout retains source precision.
export function gridLabel({ value, signed }: { value?: number; signed: boolean }) {
  if (value == null) return '—'
  if (value === 0) return '0'
  const sign = value < 0 ? '−' : signed ? '+' : ''
  const n = Math.abs(value)
  if (n < 0.1) return sign + String(Number(n.toFixed(n < 0.01 ? 3 : 2)))
  return sign + String(Number(n.toFixed(n >= 10 ? 0 : 1)))
}
