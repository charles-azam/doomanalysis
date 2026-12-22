import { countryScale } from './national.ts'
import { quantity } from './observations.ts'

export const timberFile = '/atlas/earth/timber.json'
export const handbook =
  'https://ec.europa.eu/eurostat/documents/3859598/19764075/KS-GQ-24-015-EN-N.pdf/b70bb6bc-57eb-8074-dad7-edab3144482e?t=1733398613839&version=2.0'
export const timberMetadata = 'https://ec.europa.eu/eurostat/cache/metadata/en/for_eaf_esms.htm'
export const timberYears = Array.from({ length: 36 }, (_, i) => 2025 - i)
export const forestClass = {
  FAWS: 'Available for wood supply',
  FOR: 'All forest',
  FNAWS: 'Restricted supply',
}
export type Scope = keyof typeof forestClass
export const movements = {
  STK_OP: 'Opening stock',
  NAI: 'Net growth',
  RMOV: 'Removed',
  LOSS: 'Irretrievable losses',
  RCLAS: 'Reclassification',
  BAL: 'Balancing item',
  STK_CL: 'Closing stock',
}
export type Term = keyof typeof movements
export const flags = {
  e: 'Estimated',
  p: 'Provisional',
  ep: 'Estimated and provisional',
  b: 'Break in series',
  d: 'Different definition',
  i: 'Imputed',
}
export type Flag = keyof typeof flags | ''
export type Observation = [number, Flag]
export type Ledger = Partial<Record<Term | 'AREA', Observation>>
export type Inventory = Partial<Record<Scope, Ledger>>
export type TimberData = { codes: Record<string, string>; rows: Record<string, Record<number, Inventory>> }

export const compareTimber = {
  ratio: { name: 'Removals / net growth', unit: '%', ticks: [0, 40, 65, 85, 100, 130, 220] },
  NAI: { name: 'Net growth', unit: 'million m³', ticks: [0, 1, 5, 20, 60, 150] },
  RMOV: { name: 'Timber removed', unit: 'million m³', ticks: [0, 1, 5, 20, 60, 120] },
  LOSS: { name: 'Irretrievable losses', unit: 'million m³', ticks: [0, 0.1, 1, 5, 25, 100] },
  change: { name: 'Stock change', unit: 'million m³', ticks: [-450, -15, -2, 0, 2, 15, 450] },
  STK_CL: { name: 'Closing volume', unit: 'million m³', ticks: [0, 5, 50, 300, 1500, 5000] },
  AREA: { name: 'Closing area', unit: 'Mha', ticks: [0, 0.2, 1, 4, 10, 30] },
  share: { name: 'Share of forest area', unit: '%', ticks: [0, 25, 50, 75, 100] },
}
export type TimberMetric = keyof typeof compareTimber
export const timberScale = (key: TimberMetric) => countryScale(compareTimber[key])
export type TimberSettings = { year: number; scope: Scope; key: TimberMetric }
export function readTimber(query: URLSearchParams): TimberSettings {
  const year = Number(query.get('timberYear')),
    scope = query.get('stand') ?? '',
    key = query.get('timber') ?? ''
  return {
    year: timberYears.includes(year) ? year : 2024,
    scope: Object.hasOwn(forestClass, scope) ? (scope as Scope) : 'FAWS',
    key: Object.hasOwn(compareTimber, key) ? (key as TimberMetric) : 'ratio',
  }
}
export const isArea = (key: TimberMetric) => key === 'share' || key === 'AREA'
export function timberLink({
  table,
  scope,
  year,
  country,
  term,
}: {
  table: 'vol' | 'area'
  scope?: Scope
  year?: number
  country?: string
  term?: Term
}) {
  if (!year) return 'https://doi.org/10.2908/FOR_' + table.toUpperCase() + '_EFA'
  const q = new URLSearchParams({ lang: 'EN', unit: table === 'area' ? 'THS_HA' : 'THS_M3', time: String(year) })
  if (scope) q.set('indic_fo', scope)
  if (country) q.set('geo', country)
  if (table === 'area' || term) q.set('stk_flow', table === 'area' ? 'STK_CL' : term!)
  return 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/for_' + table + '_efa?' + q.toString()
}
export function formula({ inventory, scope, key }: { inventory?: Inventory; scope: Scope; key: TimberMetric }) {
  const row = inventory?.[scope]
  const primary =
    key === 'ratio' ? row?.RMOV : key === 'share' ? row?.AREA : key === 'change' ? row?.STK_CL : row?.[key]
  const secondary =
    key === 'ratio' ? row?.NAI : key === 'share' ? inventory?.FOR?.AREA : key === 'change' ? row?.STK_OP : undefined
  const a = primary?.[0],
    b = secondary?.[0]
  if (a == null) return
  const caveats = [...new Set([primary?.[1], secondary?.[1]].filter((s): s is keyof typeof flags => !!s))]
  if (key === 'ratio' || key === 'share') {
    if (b == null || b <= 0 || (key === 'share' && a > b)) return
    return { value: (a / b) * 100, flags: caveats, detail: quantity(a, 9) + ' ÷ ' + quantity(b, 9) + ' × 100' }
  }
  if (key === 'change') {
    if (b == null) return
    return {
      value: (a - b) / 1000,
      flags: caveats,
      detail: '(' + quantity(a, 9) + ' − ' + quantity(b, 9) + ') ÷ 1,000',
    }
  }
  return { value: a / 1000, flags: caveats, detail: quantity(a, 9) + ' ÷ 1,000' }
}
export function discrepancies(inventory?: Inventory) {
  const total = inventory?.FOR?.AREA?.[0],
    available = inventory?.FAWS?.AREA?.[0],
    restricted = inventory?.FNAWS?.AREA?.[0]
  if (total == null || available == null || restricted == null) return
  const missing = total - available - restricted
  return Math.abs(missing) > 0.02 ? missing : undefined
}
export const effects = ['NAI', 'RMOV', 'LOSS', 'RCLAS', 'BAL'] as const
export function timberChanges(row?: Ledger) {
  let running: number | undefined = 0
  const bars = effects.map((k) => {
    const begin: number | undefined = running
    const raw = row?.[k]?.[0]
    const change = raw == null ? undefined : raw * (k === 'RMOV' || k === 'LOSS' ? -1 : 1)
    running = begin != null && change != null ? begin + change : undefined
    return { k, begin, change, end: running }
  })
  const first = row?.STK_OP?.[0],
    last = row?.STK_CL?.[0]
  const delta = first != null && last != null ? last - first : undefined
  return { bars, delta, sum: bars.at(-1)?.end }
}
