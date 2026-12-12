import { worldInputs } from '../src/simulation/world.ts'
import { editions, expand, initial, type Edition } from '../src/simulation/editions.ts'
import { keys, isGrain, type Plan, type Rules, type Season } from '../src/simulation/types.ts'
import { simulate } from '../src/simulation/solve.ts'
const world = worldInputs()
const stats = {
  plans: 0,
  seasons: 0,
  rowchecks: 0,
  routes: 0,
  peakIterations: 0,
  peakResidual: 0,
  maxMass: 0,
  maxBudget: 0,
  maxPurchaseResidual: 0,
  maxLossResidual: 0,
  maxDemand: 0,
  maxDemandG: 0,
  maxRouteG: 0,
  maxCapacityG: 0,
  maxRoute: 0,
  maxCapacity: 0,
  maxCapDraw: 0,
  maxNegative: 0,
  simultaneousBuyerAndSeller: 0,
  failed: 0,
}
const memo: (string | number)[][] = []
const fail = (msg: string, id: (string | number)[]) => {
  throw Error(msg + ' ' + id)
}
function audit(ed: Edition, plan: Plan, c: number) {
  const checked = expand({ world, plan })
  const run = simulate({ world, plan: checked })
  stats.plans++
  for (const k of keys) {
    const book = world.books[k],
      grain = isGrain(k)
    let previous: Season | undefined
    for (const s of run[k]) {
      stats.seasons++
      if (s.residual > stats.peakResidual) stats.peakResidual = s.residual
      if (s.iterations > stats.peakIterations) stats.peakIterations = s.iterations
      if (!grain && previous && previous.rows === s.rows) continue
      const incoming: Record<string, number> = {},
        outgoing: Record<string, number> = {},
        sales: Record<string, number> = {},
        bought: Record<string, number> = {}
      stats.routes += book.routes.length
      for (let i = book.routes.length - 1; i >= 0; i--) {
        const [a, b, v] = book.routes[i],
          x = s.extra[i] ?? 0,
          q = v * s.delivered[a] + x
        if (!Number.isFinite(q) || q < 0 || x < 0 || x > v * 0.5 + 1e-6 || s.delivered[a] < 0 || s.delivered[a] > 1)
          fail('route', [k, a, b, i, q])
        incoming[b] = (incoming[b] ?? 0) + q
        outgoing[a] = (outgoing[a] ?? 0) + q
        sales[a] = (sales[a] ?? 0) + x
        bought[b] = (bought[b] ?? 0) + x
      }
      let received = 0,
        sent = 0,
        mass = 0
      for (const [id, n] of Object.entries(book.nodes)) {
        stats.rowchecks++
        const r = s.rows[id],
          q = s.delivered[id]
        if (r.iso !== id || r.opening !== (previous?.rows[id].closing ?? n.stock) || r.addedHarvest !== (previous?.rows[id].sown ?? 0))
          fail('lag', [k, id])
        const smallest = Math.min(...Object.values(r).filter((v): v is number => typeof v === 'number'))
        stats.maxNegative = Math.min(stats.maxNegative, smallest)
        if (!Number.isFinite(smallest) || smallest < -1e-6) fail('bad number', [k, id, smallest])
        const budget = n.exports * plan.rules.reroute
        stats.maxCapacity = Math.max(stats.maxCapacity, r.extraSales - budget, r.closing - n.capacity, r.replaced - r.lost)
        stats.maxRoute = Math.max(
          stats.maxRoute,
          Math.abs((incoming[id] ?? 0) + (1 - s.boundaryCut) * (n.imports - n.knownIn) - r.imports),
          Math.abs((outgoing[id] ?? 0) + (n.exports - n.knownOut) * q - r.exports),
          Math.abs((bought[id] ?? 0) - r.replaced),
          Math.abs((sales[id] ?? 0) - r.extraSales),
        )
        stats.maxDemand = Math.max(stats.maxDemand, Math.abs(r.use + r.shortfall - r.target))
        received += r.replaced
        sent += r.extraSales
        if (grain) {
          stats.maxDemandG = Math.max(stats.maxDemandG, Math.abs(r.use + r.shortfall - r.target))
          stats.maxRouteG = Math.max(
            stats.maxRouteG,
            Math.abs((incoming[id] ?? 0) + (1 - s.boundaryCut) * (n.imports - n.knownIn) - r.imports),
            Math.abs((outgoing[id] ?? 0) + (n.exports - n.knownOut) * q - r.exports),
          )
          stats.maxCapacityG = Math.max(stats.maxCapacityG, r.extraSales - budget, r.closing - n.capacity, r.replaced - r.lost)
          const x = r.opening + r.production + r.imports - r.use - r.exports - r.closing - r.unallocated
          stats.maxMass = Math.max(stats.maxMass, Math.abs(x))
          stats.maxCapDraw = Math.max(stats.maxCapDraw, r.opening * (1 - plan.rules.draw) - r.closing)
          if (r.replaced > 1e-6 && r.extraSales > 1e-6) {
            stats.simultaneousBuyerAndSeller++
            if (memo.length < 5) memo.push([ed.id, c, k, s.year, id, r.replaced, r.extraSales])
          }
          mass +=
            r.opening +
            r.production +
            (1 - s.boundaryCut) * (n.imports - n.knownIn) -
            q * (n.exports - n.knownOut) -
            r.closing -
            r.unallocated -
            r.use
          if (r.extraSales > 1e-6 && (r.shortfall > 1e-6 || s.delivered[id] !== 1)) fail('sold too much', [ed.id, k, s.year, id])
        }
      }
      stats.maxBudget = Math.max(stats.maxBudget, Math.abs(mass))
      stats.maxPurchaseResidual = Math.max(stats.maxPurchaseResidual, Math.abs(received - sent))
      stats.maxLossResidual = Math.max(stats.maxLossResidual, Math.abs(s.lost - s.direct - s.secondary))
      previous = s
    }
    if (c === -1 && ed.market === k) {
      const s = run[k][ed.year - 2027],
        r = s.rows[ed.focus]
      console.log(
        'edition',
        ed.id,
        k,
        ed.year,
        ed.focus,
        ...[s.lost, s.replaced, s.shortfall, r.lost, r.replaced, r.shortfall].map(Math.round),
      )
    }
  }
}
for (const ed of editions) {
  const plan = initial({ edition: ed })
  audit(ed, plan, -1)
  if (ed.id === 'generation') for (let seed = 2; seed <= 100; seed++) audit(ed, { ...plan, seed }, seed)
  for (let c = 0; c < 128; c++) {
    const rules: Rules = {
      priority: c & 1 ? 'contracts' : 'home',
      draw: (c >> 1) & 1,
      reroute: (c >> 2) & 1,
      sow: (c >> 3) & 1,
      nutrition: c & 16 ? 'population' : 'fixed',
      fertilizer: (c >> 5) & 1,
      brake: (c >> 6) & 1,
    }
    try {
      audit(ed, { ...plan, rules }, c)
    } catch (e) {
      if (++stats.failed < 8) console.log('failure', c, ed.id, String(e))
    }
  }
  console.log(ed.id, JSON.stringify(stats))
}
console.log(memo)

if (
  stats.failed ||
  stats.maxMass > 1e-4 ||
  stats.maxBudget > 1e-4 ||
  stats.maxCapacityG > 1e-4 ||
  stats.maxRouteG > 1e-4 ||
  stats.maxRoute > 0.02 ||
  stats.maxCapacity > 0.02 ||
  stats.maxPurchaseResidual > 0.02 ||
  stats.maxLossResidual > 0.02
)
  throw Error('Accounting error')
