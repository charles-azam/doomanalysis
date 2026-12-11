/** A counterfactual on a fixed network. No probability or causal effect is estimated. */
export type Route = [string, string, number | null]
export type Market = { label: string; flows: Route[] }
export type Markets = Record<string, Market>
export const goods = [
  ['100630', 'Milled rice'],
  ['100590', 'Maize'],
  ['100199', 'Non-durum wheat and meslin'],
  ['120190', 'Soybeans'],
  ['100390', 'Barley'],
  ['100290', 'Rye'],
  ['270900', 'Crude oil'],
  ['270112', 'Bituminous coal'],
] as const
export const intensities = [0.5, 0.25, 1]
export const durations = [3, 1, 6]
export const timeline = Array.from({ length: 10 }, (_, i) => 2026 + i)
export const capacity = { total: 0.1, route: 0.5 }
export type Shock = { id: number; code: string; product: string; origin: string; cut: number; duration: number }
export type Buyer = {
  iso: string
  baseline: number
  exposed: number
  missing: string[]
  loss: number
  replaced: number
  gap: number
  sources: { iso: string; volume: number; request: number; extra: number }[]
}

/** Numbering belongs to the v1 network. Sort deterministically even for exact ties. */
export function catalogue({ markets }: { markets: Markets }) {
  const cases: Shock[] = []
  for (const [code, product] of goods) {
    const totals = new Map<string, number>()
    for (const [a, , q] of markets[code].flows) if (q !== null && q > 0) totals.set(a, (totals.get(a) ?? 0) + q)
    const top = [...totals].sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'en')).slice(0, 8)
    for (const [origin] of top)
      for (const cut of intensities)
        for (const duration of durations) cases.push({ id: cases.length + 1, code, product, origin, cut, duration })
  }
  return cases
}

/**
 * Each buyer requests replacement shipments in proportion to existing alternatives,
 * capped per route. Exporters ration that request book proportionally. No second pass.
 */
export function allocate({ flows, origin, cut, ramp }: { flows: Route[]; origin: string; cut: number; ramp: number }) {
  if (![cut, ramp].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)) throw Error('Invalid disruption or response')
  const rows = new Map<string, Buyer>()
  const exports = new Map<string, number>()
  const requests = new Map<string, number>()
  for (const [a, iso, q] of flows) {
    if (!rows.has(iso)) rows.set(iso, { iso, baseline: 0, exposed: 0, missing: [], loss: 0, replaced: 0, gap: 0, sources: [] })
    const row = rows.get(iso)!
    if (q === null) {
      row.missing.push(a)
      continue
    }
    if (!Number.isFinite(q) || q < 0 || a === iso) throw Error('Invalid trade flow')
    exports.set(a, (exports.get(a) ?? 0) + q)
    row.baseline += q
    if (a === origin) row.exposed += q
    else row.sources.push({ iso: a, volume: q, request: 0, extra: 0 })
  }
  for (const row of rows.values()) {
    row.loss = row.exposed * cut
    const alternatives = row.sources.reduce((s, r) => s + r.volume, 0)
    if (!alternatives || !row.loss) continue
    for (const link of row.sources) {
      link.request = link.volume * Math.min(row.loss / alternatives, capacity.route * ramp)
      requests.set(link.iso, (requests.get(link.iso) ?? 0) + link.request)
    }
  }
  for (const row of rows.values()) {
    if (!row.loss) continue
    for (const link of row.sources) {
      const need = requests.get(link.iso) ?? 0
      link.extra = need ? link.request * Math.min(1, ((exports.get(link.iso) ?? 0) * capacity.total * ramp) / need) : 0
      row.replaced += link.extra
    }
    // A fully filled order can differ from its component sum by a few floating-point units.
    if (Math.abs(row.loss - row.replaced) <= 1e-12 * row.loss) row.replaced = row.loss
    row.gap = Math.max(0, row.loss - row.replaced)
  }
  const buyers = [...rows.values()].sort((a, b) => b.loss - a.loss || b.baseline - a.baseline || a.iso.localeCompare(b.iso, 'en'))
  const loss = buyers.reduce((s, b) => s + b.loss, 0)
  const gap = buyers.reduce((s, b) => s + b.gap, 0)
  return { buyers, loss, gap, replaced: loss - gap }
}

export function pathFor({ market, shock }: { market: Market; shock: Shock }) {
  const { origin, duration, cut } = shock
  const frames = new Map<string, ReturnType<typeof allocate>>()
  return timeline.map((year) => {
    const age = year - 2027
    const fraction = age < 0 || age > duration ? 0 : age === duration ? cut / 2 : cut
    const ramp = fraction === 0 ? 0 : Math.min(1, age / 2)
    const key = fraction + '/' + ramp
    if (!frames.has(key)) frames.set(key, allocate({ flows: market.flows, origin, cut: fraction, ramp }))
    return { year, fraction, ramp, ...frames.get(key)! }
  })
}
