import { short } from '../atlas/format.ts'
import { firstYear, isGrain, keys, products, type Product, type Season, type Run, type Shock, type World, type Ledger } from './types.ts'
import { regionFor } from './editions.ts'
export const pct = (n: number) =>
  n === 0 ? '0%' : Math.abs(n) < 0.0005 ? '<0.05%' : (100 * n).toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%'
export const precise = (n: number) =>
  n === 0 ? '0' : n > 0 && n < 0.01 ? '<0.01' : n.toLocaleString('en-US', { maximumFractionDigits: n >= 100 ? 0 : 2 })
export const amount = (k: Product, n: number) => (isGrain(k) ? short(n) + ' t' : '$' + short(n))
export const exact = (k: Product, n: number) => (isGrain(k) ? precise(n) + ' t' : '$' + precise(n))
export const changeName = { exports: 'Exports', production: 'Harvest', demand: 'Domestic use target' }
export const signed = (n: number) => (n > 0 ? '+' : '−') + Math.abs(n) + '%'
export const dates = (s: Shock) => (s.start === s.end ? String(s.start) : s.start + '–' + s.end)
export const placeName = (world: World, iso: string) => (iso === 'ALL' ? 'All places' : (world.places[iso]?.name ?? iso))
export const gap = (r?: Ledger) => (r?.target ? r.shortfall / r.target : undefined)
export function supplierLinks({
  world,
  key,
  frame,
  iso,
  direction,
}: {
  world: World
  key: Product
  frame: Season
  iso: string
  direction: 'in' | 'out'
}) {
  return world.books[key].routes
    .flatMap(([a, b, base], i) => {
      if ((direction === 'in' ? b : a) !== iso) return []
      const id = direction === 'in' ? a : b
      const loss = base * (1 - frame.delivered[a])
      const extra = frame.extra[i] ?? 0
      return [{ iso: id, base, loss, extra, actual: base - loss + extra }]
    })
    .sort((a, b) => Math.max(b.extra, b.loss) - Math.max(a.extra, a.loss) || b.base - a.base || a.iso.localeCompare(b.iso))
}
export function localEvents({ run, focus, year }: { run: Run; focus: string; year: number }) {
  return keys.flatMap((key) => {
    const here = regionFor({ market: key, focus })
    const frame = run[key][year - firstYear],
      row = frame.rows[here]
    if (!row) return []
    const news: string[] = []
    if (row.lost > 0) news.push(amount(key, row.lost) + ' cut from incoming orders')
    if (row.replaced > 0) news.push(amount(key, row.replaced) + ' replaced')
    if (row.fertilizerLoss > 0) news.push(amount(key, row.fertilizerLoss) + ' harvest loss from the fertiliser assumption')
    if (row.extraSales > 0) news.push(amount(key, row.extraSales) + ' of extra exports')
    if (frame.delivered[here] < 1) news.push(pct(1 - frame.delivered[here]) + ' of usual exports withheld')
    if (row.opening > row.closing + 0.001) news.push(amount(key, row.opening - row.closing) + ' drawn from stocks')
    if (row.closing > row.opening + 0.001) news.push(amount(key, row.closing - row.opening) + ' added to stocks')
    if (row.addedHarvest > 0) news.push(amount(key, row.addedHarvest) + ' of additional harvest planned last year')
    if (row.shortfall > 0) news.push(pct(row.shortfall / row.target) + (isGrain(key) ? ' of planned use unmet' : ' of imports unfilled'))
    if (row.unallocated > 0.001) news.push(amount(key, row.unallocated) + ' above the storage limit')
    return news.length ? [{ key, here, news }] : []
  })
}
export const labelOf = (key: Product) => products[key][0]
