import type { ProductAccount } from './economy.ts'
export const fbsSource = 'https://www.fao.org/faostat/en/#data/FBS'
export const foodArchive = 'https://bulks-faostat.fao.org/production/FoodBalanceSheets_E_All_Data_(Normalized).zip'
export const balanceYear = 2024
export const foodCodes: Record<string, string> = {
  '2511': '1001',
  '2514': '1005',
  '2513': '1003',
  '2807': '1006',
  '2515': '1002',
  '2516': '1004',
  '2531': '0701',
  '2555': '1201',
  '2557': '1206',
  '2542': '1701',
  '2577': '1511',
  '2571': '1507',
  '2601': '0702',
  '2630': '0901',
  '2633': '1801',
  '2733': '0203',
  '2734': '0207',
  '2744': '0407',
  '2615': '0803',
}
export type Supply = { production?: number; imports?: number; exports?: number; supply?: number }
export type Food = Record<string, Record<number, Supply>>
export type Side = 'imports' | 'exports'
// For the same partner that leads in 2024, store their exact flow and the country's total by heading.
export type Prior = [number, number] | null
export type BackSeries = Record<Side, Record<string, Prior[]>>
export type Archive = { food: Food; earlier: BackSeries }
export type Books = { names: Record<string, string>; countries: Record<string, Archive> }
export function lead({ row, side }: { row: ProductAccount; side: Side }) {
  const incoming = side === 'imports'
  const peer = incoming ? row.supplier : row.client
  const total = incoming ? row.bought : row.sold
  if (!peer || !total) return
  return { code: row.code, id: peer.id, value: peer.value, total, share: (100 * peer.value) / total }
}
export const profileStats = [
  ['NY.GDP.MKTP.CD', 'GDP', 'USD'],
  ['NY.GDP.PCAP.CD', 'GDP per person', 'USD'],
  ['NY.GDP.MKTP.KD.ZG', 'Real growth', '%'],
  ['FP.CPI.TOTL.ZG', 'Inflation', '%'],
]
export type Output = {
  label: string
  unit: string
  value: number
  year: number
  source: string
  path: string
  rank: number
  reporters: number
  share?: number
  prior?: number
  /** FAO filled in the figure. No country reported it. */
  imputed?: true
}
export type Summary = {
  code: string
  title: string
  unit: string
  series: Record<number, Supply>
  path?: string
  /** Years whose output FAO filled in. */
  imputed?: number[]
}
export type SeaRoute = { name: string; gate: string; value: number; share: number; all: number }
export type Reliance = { food: Summary[]; inputs: Summary[]; earlier: BackSeries; sea: Record<Side, SeaRoute[]> }
export function netRatio(r?: Supply) {
  if (!r?.supply || r.supply <= 0 || r.imports == null || r.exports == null) return
  return (100 * (r.imports - r.exports)) / r.supply
}
export function priorShare(pair?: Prior) {
  return pair?.[1] ? (100 * pair[0]) / pair[1] : undefined
}
export function concentration({ goods, side, earlier }: { goods: ProductAccount[]; side: Side; earlier: BackSeries }) {
  const rows = goods.flatMap((row) => {
    const match = lead({ row, side })
    if (!match) return []
    const prior = earlier[side][row.code] ?? []
    const start = priorShare(prior[0])
    return [{ ...match, prior, delta: start == null ? undefined : match.share - start }]
  })
  const groups = new Map<string, { id: string; count: number; value: number; largest: string; peak: number }>()
  let total = 0,
    exposed = 0
  for (const r of rows) {
    total += r.total
    if (2 * r.value <= r.total) continue
    exposed += r.value
    const group = groups.get(r.id) ?? { id: r.id, count: 0, value: 0, largest: '', peak: 0 }
    group.value += r.value
    group.count++
    if (r.value > group.peak) {
      group.peak = r.value
      group.largest = r.code
    }
    groups.set(r.id, group)
  }
  return { rows, groups: [...groups.values()].sort((a, b) => b.value - a.value), total, exposed }
}
