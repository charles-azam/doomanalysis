import { reserveArea, type GrainBalance } from '../atlas/reserves.ts'
import { isGrain, type MarketNode, type Book, type Pair, type Product } from './types.ts'

export type Corridors = { routes: Pair[]; missing: [string, string, string][]; unit: 't' | 'USD' }
const node = (iso: string): MarketNode => ({
  iso,
  imports: 0,
  exports: 0,
  harvest: 0,
  capacity: 0,
  stock: 0,
  use: 0,
  reportedUse: 0,
  knownIn: 0,
  knownOut: 0,
})

/**
 * Allocate only traffic supported at both ends. Never increase a measured edge.
 * Residual inflows and outflows remain in separate boundary accounts.
 */
export function network({
  key,
  source,
  balances = {},
}: {
  key: Product
  source: Corridors
  balances?: Record<string, GrainBalance>
}): Book {
  const physics = isGrain(key)
  if ((source.unit === 't') !== physics) throw new Error('Incompatible units')
  const nodes: Record<string, MarketNode> = {}
  if (physics)
    for (const [iso, b] of Object.entries(balances)) {
      if (
        [b.opening, b.production, b.imports, b.exports, b.use, b.closing].some((v) => !Number.isFinite(v) || v < 0) ||
        b.opening + b.production + b.imports !== b.use + b.exports + b.closing
      )
        throw new Error('Unbalanced inputs for ' + iso)
      const use = b.production + b.imports - b.exports
      if (use < 0) throw new Error('Negative steady use in ' + iso)
      nodes[iso] = {
        ...node(iso),
        imports: 1000 * b.imports,
        exports: 1000 * b.exports,
        stock: 1000 * b.closing,
        capacity: 1000 * b.closing,
        harvest: 1000 * b.production,
        reportedUse: 1000 * b.use,
        use: 1000 * use,
      }
    }
  const totals = new Map<string, number>()
  const incoming: Record<string, number> = {},
    outgoing: Record<string, number> = {}
  for (const [a, b, v] of source.routes) {
    if (!(v > 0 && Number.isFinite(v)) || a === b) throw Error('Invalid corridor')
    const from = physics ? reserveArea({ iso: a }) : a,
      to = physics ? reserveArea({ iso: b }) : b
    if (from === to) continue
    if (!physics) {
      nodes[from] ??= node(from)
      nodes[to] ??= node(to)
    }
    if (!nodes[from] || !nodes[to]) continue
    const id = from + '>' + to
    totals.set(id, (totals.get(id) ?? 0) + v)
    incoming[to] = (incoming[to] ?? 0) + v
    outgoing[from] = (outgoing[from] ?? 0) + v
  }
  if (!physics)
    for (const n of Object.values(nodes)) {
      n.exports = outgoing[n.iso] ?? 0
      n.imports = incoming[n.iso] ?? 0
      n.use = n.imports
      n.reportedUse = n.imports
    }
  const routes: Pair[] = []
  for (const [id, v] of totals) {
    const [a, b] = id.split('>')
    const q = v * Math.min(1, nodes[a].exports / outgoing[a], nodes[b].imports / incoming[b])
    if (!q) continue
    routes.push([a, b, q])
    nodes[a].knownOut += q
    nodes[b].knownIn += q
  }
  return { key, unit: source.unit, nodes, routes, missing: source.missing.length, observed: source.routes.length }
}
