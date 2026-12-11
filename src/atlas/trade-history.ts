import { goods, type Markets, type Route } from './scenarios.ts'

/** Sum integer kilograms so equality at a threshold survives decimal roundoff. */
export function pairedRoutes({ before, after }: { before: Route[]; after: Route[] }) {
  const kg = (t: number) => Math.round(t * 1000)
  const totals = new Map<string, number>()
  const next = new Map(after.flatMap(([a, b, q]) => (q !== null && q > 0 ? [[a + '/' + b, kg(q)] as const] : [])))
  const paired = before.flatMap(([origin, buyer, t]) => {
    if (t === null || t <= 0) return []
    const initial = kg(t)
    totals.set(origin, (totals.get(origin) ?? 0) + initial)
    const end = next.get(origin + '/' + buyer)
    return end === undefined ? [] : [{ origin, buyer, initial, end }]
  })
  const sum = (rows: typeof paired, key: 'initial' | 'end') => rows.reduce((s, r) => s + r[key], 0)
  return [...totals]
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'en'))
    .slice(0, 8)
    .map(([origin, total]) => {
      const linked = paired.filter((r) => r.origin === origin)
      const initial = sum(linked, 'initial'),
        end = sum(linked, 'end')
      const losses = linked.filter((r) => r.initial > r.end)
      const buyers = losses
        .flatMap((r) => {
          const others = paired.filter((q) => q.buyer === r.buyer && q.origin !== origin)
          if (!others.length) return []
          const loss = r.initial - r.end
          const change = sum(others, 'end') - sum(others, 'initial')
          return [{ buyer: r.buyer, loss, change, offset: Math.min(loss, Math.max(0, change)) }]
        })
        .sort((a, b) => b.loss - a.loss)
      return { origin, total, initial, end, losses: losses.length, buyers, episode: initial > 0 && end * 4 <= initial * 3 }
    })
}
export function historyScreen({ years }: { years: Record<number, Markets> }) {
  return [2023, 2024].flatMap((year) =>
    goods.flatMap(([code, product]) => {
      const before = years[year - 1][code].flows,
        after = years[year][code].flows
      return pairedRoutes({ before, after }).map((row) => ({ ...row, code, product, year }))
    }),
  )
}
export function offsets({ buyers }: { buyers: { loss: number; change: number; offset: number }[] }) {
  const loss = buyers.reduce((s, b) => s + b.loss, 0)
  const covered = buyers.reduce((s, b) => s + b.offset, 0)
  return {
    n: buyers.length,
    loss,
    covered,
    more: buyers.filter((b) => b.change > 0).length,
    full: buyers.filter((b) => b.change >= b.loss).length,
  }
}
