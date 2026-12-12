import { capacity } from './scenarios.ts'

export type Shipment = [origin: string, buyer: string, kg: number | null, usd?: number]
export type Archive = {
  years: Record<number, Record<string, Shipment[]>>
  release: string
  sha256: string
  url: string
  labels: Record<string, string>
}
export type Caps = { supplier: number; route: number }
export const limits = { supplier: capacity.total, route: capacity.route }
export const horizons = [1, 2, 3] as const
export const split = 2021
type Link = { origin: string; buyer: string; kg: number; unusual: boolean }
type Demand = { buyer: string; loss: number; alternatives: Link[] }
const total = (rows: Link[]) => rows.reduce((s, row) => s + row.kg, 0)
const clip = ({ value, max }: { value: number; max: number }) => Math.min(max, Math.max(0, value))

function index({ rows }: { rows: Shipment[] }) {
  const values = rows.flatMap(([, , kg, usd]) => kg && kg > 0 && usd ? [usd / kg] : []).sort((a,b) => a - b)
  const median = (values[Math.floor(values.length / 2)] + values[Math.floor((values.length - 1) / 2)]) / 2
  const routes = new Map<string, Link>()
  const exports = new Map<string, number>()
  const buyers = new Map<string, Link[]>()
  for (const [origin, buyer, kg, usd] of rows) {
    if (kg === null || kg === 0) continue
    const key = origin + '/' + buyer
    if (routes.has(key) || origin === buyer || !Number.isSafeInteger(kg) || kg < 0 || (usd !== undefined && !(usd > 0)))
      throw Error('Review route ' + key)
    const unusual = usd !== undefined && (usd / kg < median / 5 || usd / kg > median * 5)
    const link = { origin, buyer, kg, unusual }
    routes.set(key, link)
    exports.set(origin, (exports.get(origin) ?? 0) + kg)
    if (!buyers.has(buyer)) buyers.set(buyer, [])
    buyers.get(buyer)!.push(link)
  }
  return { routes, exports, buyers }
}
type Network = ReturnType<typeof index>

function match({ links, now }: { links: Link[]; now: Network }) {
  let prior = 0, current = 0, unusual = false, n = 0
  for (const link of links) {
    const end = now.routes.get(link.origin + '/' + link.buyer)
    if (!end) continue
    prior += link.kg
    current += end.kg
    n++
    if (link.unusual || end.unusual) unusual = true
  }
  return { prior, current, unusual, n }
}

/** All importers share one book of extra shipments from each alternative exporter. */
export function allocateReplacement({ buyers, exports, caps }: {
  buyers: Demand[]; exports: Map<string, number>; caps: Caps
}) {
  if (![caps.route, caps.supplier].every(v => Number.isFinite(v) && v >= 0)) throw Error('Invalid limits')
  const requests = new Map<string, number>()
  const fill = new Map<string, number>()
  const orders = buyers.flatMap(({ buyer, loss, alternatives }) => {
    fill.set(buyer, 0)
    const available = total(alternatives)
    if (!available) return []
    const fraction = Math.min(loss / available, caps.route)
    return alternatives.map(({ origin, kg }) => {
      const request = fraction * kg
      requests.set(origin, (requests.get(origin) ?? 0) + request)
      return { origin, buyer, request }
    })
  })
  for (const { origin, buyer, request } of orders) {
    if (!request) continue
    const extra = request * Math.min(1, caps.supplier * exports.get(origin)! / requests.get(origin)!)
    fill.set(buyer, fill.get(buyer)! + extra)
  }
  return fill
}

function screen({ before, start, code, year }: { before: Network; start: Network; code: string; year: number }) {
  const routes = [...before.routes.values()]
  const suppliers = [...before.exports].sort(([a,x],[b,y]) => y - x || a.localeCompare(b, 'en')).slice(0,8)
    .map(([origin, baseline]) => {
      const pair = match({ links: routes.filter(r => r.origin === origin), now: start })
      const covered = pair.prior * 10 >= baseline * 9
      const decline = pair.prior > 0 && pair.current * 4 <= pair.prior * 3
      return { origin, baseline, ...pair, covered, decline }
    })
  const hit = suppliers.filter(s => s.covered && s.decline)
  const disrupted = new Set(hit.map(s => s.origin))
  const buyers = [...before.buyers].flatMap(([buyer, links]) => {
    const affected = links.filter(r => disrupted.has(r.origin) && start.routes.has(r.origin + '/' + buyer))
    if (!affected.length) return []
    const first = match({ links: affected, now: start })
    const loss = first.prior - first.current
    if (loss <= 0) return []
    const alternatives = links.filter(r => !disrupted.has(r.origin))
    return [{ buyer, loss, baseline: total(links), alternatives, affected, first }]
  })
  return { code, year, suppliers, hit, buyers, exports: before.exports }
}
type Episode = ReturnType<typeof screen>

function resolve({ episode, now, horizon }: { episode: Episode; now: Network; horizon: number }) {
  return episode.buyers.map(({ buyer, loss, baseline, alternatives, affected, first }) => {
    const other = match({ links: alternatives, now })
    const direct = match({ links: affected, now })
    const available = total(alternatives)
    const change = available && other.prior * 10 >= available * 9 ? other.current - other.prior : undefined
    const offset = change === undefined ? undefined : clip({ value: change, max: loss })
    const left = direct.prior === first.prior ? direct.prior - direct.current : undefined
    const recovered = left !== undefined && change !== undefined ? change >= left : undefined
    const unusual = first.unusual || direct.unusual || other.unusual
    return {
      year: episode.year, code: episode.code, suppliers: episode.hit.map(s => s.origin), horizon,
      buyer, baseline, loss, available, first, direct, other, offset, change, left, recovered, unusual,
    }
  })
}
type Observation = ReturnType<typeof resolve>[number]
type Predicted = Observation & { predicted: number[] }
const scales = [0.5, 1, 2, 4]
const options: Caps[] = [{ supplier: 0, route: 0 }, ...scales.flatMap(s => scales.map(r => ({
  supplier: s * limits.supplier, route: r * limits.route,
})))]
const immediate = options.findIndex(c => c.route === limits.route && c.supplier === limits.supplier)
const ramp = [0, options.findIndex(c => c.route === limits.route / 2 && c.supplier === limits.supplier / 2), immediate]

function compare({ episode, panel }: { episode: Episode; panel: Map<number,Network> }): Predicted[] {
  const book = options.map(caps => allocateReplacement({ buyers: episode.buyers, exports: episode.exports, caps }))
  return horizons.flatMap(horizon => {
    const now = panel.get(episode.year + horizon - 1)
    if (!now) return []
    return resolve({ episode, now, horizon }).map(r => ({
      ...r, predicted: book.map(b => clip({ value: b.get(r.buyer)!, max: r.loss })),
    }))
  })
}

type Resolved = Predicted & { offset: number }
function fit({ train }: { train: Resolved[] }) {
  if (!train.length) throw Error('No earlier observations')
  const errors = options.map((_, i) =>
    train.reduce((s, r) => s + Math.abs(r.offset - r.predicted[i]) / r.baseline, 0) / train.length)
  const best = errors.indexOf(Math.min(...errors))
  // Weighted median minimises absolute error as a share of baseline imports.
  const sorted = train.map(r => ({ fraction: r.offset / r.loss, weight: r.loss / r.baseline }))
    .sort((a,b) => a.fraction - b.fraction)
  let remaining = sorted.reduce((s,r) => s + r.weight, 0) / 2
  const fraction = sorted.find(row => (remaining -= row.weight) <= 0)!.fraction
  return { fraction, best, caps: options[best], n: train.length }
}

export function replayReplacement({ years, frozen }: Pick<Archive,'years'> & { frozen?: ReturnType<typeof fit>[] }) {
  const dates = Object.keys(years).map(Number).sort((a,b) => a-b)
  const episodes: Episode[] = []
  const cases: Predicted[] = []
  for (const code of Object.keys(years[dates[0]])) {
    const panel = new Map(dates.map(y => [y, index({ rows: years[y][code] })]))
    for (const year of dates) {
      const before = panel.get(year - 1)
      if (!before) continue
      const episode = screen({ before, start: panel.get(year)!, year, code })
      episodes.push(episode)
      if (episode.hit.length) cases.push(...compare({ episode, panel }))
    }
  }
  const key = (r: Observation) => [r.year, r.code, r.buyer].join('/')
  const initial = new Map(cases.filter(r => r.horizon === 1).map(r => [key(r), r.offset]))
  const paths = new Map<string, number>()
  for (const r of cases) if (r.recovered !== undefined) paths.set(key(r), (paths.get(key(r)) ?? 0) + 1)
  const fits = frozen ?? horizons.map(horizon => fit({ train: cases.filter((r): r is Resolved =>
    r.horizon === horizon && r.year + horizon - 1 < split && r.offset !== undefined) }))
  const rows = cases.map(({ predicted, ...r }) => {
    const fitted = fits[r.horizon - 1]
    const estimates = {
      zero: 0, constant: r.loss * fitted.fraction, scenario: predicted[ramp[r.horizon - 1]],
      immediate: predicted[immediate], fitted: predicted[fitted.best], held: predicted[fits[0].best],
      repeat: r.horizon === 1 ? undefined : initial.get(key(r)),
    }
    const group = r.year >= split ? 'test' : r.year + r.horizon - 1 < split ? 'train' : 'boundary'
    return { ...r, estimates, group, complete: paths.get(key(r)) === 3 }
  })
  const screenRows = episodes.flatMap(e => e.suppliers.map(s => ({ code: e.code, year: e.year, ...s })))
  return { rows, fits, screenRows }
}

export type ReplacementRow = ReturnType<typeof replayReplacement>['rows'][number]
export type Method = keyof ReplacementRow['estimates']
export function errors({ rows, method }: { rows: ReplacementRow[]; method: Method }) {
  const observed = rows.flatMap(r => {
    const estimate = r.estimates[method]
    return estimate === undefined || r.offset === undefined ? [] : [Math.abs(r.offset - estimate) / r.baseline]
  })
  return observed.length ? observed.reduce((s,e) => s + e, 0) / observed.length : undefined
}
