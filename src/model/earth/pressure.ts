import { noSample, type FieldLayer } from './field.ts'

export const pressureSources = {
  source: 'https://www.wri.org/data/aqueduct-global-maps-40-data',
  method: 'https://doi.org/10.46830/writn.23.00061',
  dictionary: 'https://github.com/wri/Aqueduct40/blob/master/data_dictionary_water-risk-atlas.md#baseline-monthly',
  codes: 'https://github.com/wri/Aqueduct40/blob/master/data_FAQ.md#water-stress',
  archive: 'https://files.wri.org/aqueduct/aqueduct-4-0-water-risk-data.zip',
  grid: '/atlas/earth/aqueduct.bin',
  profiles: '/atlas/earth/pressure.bin',
}
export const pressures = {
  dryMonths: 'High-stress months',
  stress: 'Water stress',
  depletion: 'Water consumption',
  variability: 'Supply variability',
}
export const pressureMonths = [
  'Year',
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]
export type Pressure = keyof typeof pressures
export type WaterRatio = Exclude<Pressure, 'dryMonths'>
export const ratioKeys: WaterRatio[] = ['stress', 'depletion', 'variability']
export function isPressure(s: string): s is Pressure {
  return Object.hasOwn(pressures, s)
}
export const subBasinCount = 15833
export const stride = 40
export const lowDemand = -1,
  scarce = 9999,
  noRatio = -9999
export const ratioWords: Record<WaterRatio, string> = {
  stress: 'Gross demand ÷ renewable supply',
  depletion: 'Consumption ÷ renewable supply',
  variability: 'Supply across years · standard deviation ÷ mean',
}
export function localRatio({
  table,
  row,
  indicator,
  month,
}: {
  table?: Float32Array
  row: number
  indicator: WaterRatio
  month: number
}) {
  if (
    !table ||
    row < 0 ||
    row >= subBasinCount ||
    month < 0 ||
    month > 12 ||
    !Number.isInteger(month) ||
    !Number.isInteger(row)
  )
    return noRatio
  return table[row * stride + 1 + ratioKeys.indexOf(indicator) * 13 + month] ?? noRatio
}
export function pressureMonthsCount({ table, row }: { table?: Float32Array; row: number }) {
  let count = 0
  for (let month = 1; month <= 12; month++) {
    const v = localRatio({ table, row, indicator: 'stress', month })
    if (v < 0) return v
    if (v >= 0.4) count++
  }
  return count
}
export function pressureText({
  raw,
  indicator,
  compact = false,
}: {
  raw: number
  indicator: Pressure
  compact?: boolean
}) {
  if (raw === noRatio || !Number.isFinite(raw)) return compact ? '—' : 'No data'
  if (raw === lowDemand) return compact ? 'Arid' : 'Arid · low demand'
  if (raw === scarce) return compact ? 'Scarce' : 'Severe scarcity'
  if (indicator === 'dryMonths') return raw + (raw === 1 ? ' month' : ' months')
  if (indicator !== 'variability' && raw > 1) return '>100%'
  const n = raw * 100
  if (n > 0 && n < 0.1) return '<0.1%'
  const upper = thresholds[indicator].find((v) => n < v && n >= v - 0.05)
  if (upper !== undefined) return '<' + upper + '%'
  return n.toLocaleString('en', { maximumFractionDigits: n >= 100 ? 0 : 1 }) + '%'
}
const thresholds: Record<Pressure, number[]> = {
  dryMonths: [0, 1, 3, 6, 9, 12],
  stress: [0, 10, 20, 40, 80, 100],
  depletion: [0, 5, 25, 50, 75, 100],
  variability: [0, 25, 50, 75, 100, 200],
}
const colours = ['#d7eae3', '#a6cdc4', '#f4e3b2', '#e7b065', '#be5e38', '#6b2227']
export const lowDemandColor = '#a7a4b8',
  noRatioColor = noSample.land
export function pressureScale(key: Pressure): FieldLayer['stops'] {
  return thresholds[key].map((n, i) => [n, colours[i]])
}
export function pressureLayer({
  indicator,
  month,
  table,
}: {
  indicator: Pressure
  month: number
  table?: Float32Array
}): FieldLayer {
  const count = indicator === 'dryMonths'
  const scale = pressureScale(indicator)
  const raw = (r: number) =>
    count ? pressureMonthsCount({ row: r, table }) : localRatio({ row: r, indicator, month, table })
  const lookup = new Float32Array(subBasinCount)
  for (let row = 0; row < subBasinCount; row++) lookup[row] = raw(row)
  const explanation = count
    ? 'Months with high or extremely high stress · WRI threshold 40%'
    : ratioWords[indicator] + ' · ' + (month === 0 ? 'Annual' : pressureMonths[month])
  return {
    title: pressures[indicator],
    detail: explanation + ' · 1979–2019 model',
    stops: [[noRatio, noRatioColor], [lowDemand, lowDemandColor], ...scale],
    unit: '',
    width: 4320,
    clipToLand: true,
    url: pressureSources.grid,
    decode: (idx) => {
      const v = lookup[idx] ?? noRatio
      return count || v < 0 ? v : v * 100
    },
    format: (v) => pressureText({ raw: count || v < 0 ? v : v / 100, indicator }),
    credit: [
      { label: 'WRI · Aqueduct 4.0', href: pressureSources.source },
      { label: 'Kuzma et al. (2023)', href: pressureSources.method },
    ],
    note: 'CC BY 4.0 · Sub-basins shown on a 5′ grid.',
  }
}

// Preserve WRI's severe scarcity and no-data sentinels. An arid flag is
// independent of each raw ratio and reinstates the source's placeholder.
export function pressureCSV({ row, table }: { row: number; table: Float32Array }) {
  const id = table[row * stride]
  if (!id) return
  const header = 'pfaf_id,period,bws_raw,bwd_raw,iav_raw,bws_status,bwd_status,iav_status'
  const body = pressureMonths.map((label, month) => {
    const tuple = ratioKeys.map((indicator) => localRatio({ row, table, indicator, month }))
    const statuses = tuple.map((v) =>
      v === lowDemand
        ? 'arid and low water use'
        : v === noRatio
          ? 'no data'
          : v === scarce
            ? 'severe scarcity'
            : 'ratio',
    )
    const numbers = tuple.map((v) => (v === lowDemand ? 1 : Number(v.toPrecision(8))))
    return [id, label, ...numbers, ...statuses].join(',')
  })
  return [header, ...body].join('\r\n') + '\r\n'
}
