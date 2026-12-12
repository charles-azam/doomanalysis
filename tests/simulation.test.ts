import test from 'node:test'
import { vintage, harvestFactor } from '../src/simulation/seasons.ts'
import { editions, address, readSetup, expand, initial } from '../src/simulation/editions.ts'
import assert from 'node:assert/strict'
import { network } from '../src/simulation/network.ts'
import { season, simulate, checkPlan, demographics } from '../src/simulation/solve.ts'
import {
  reference,
  adaptive,
  calendar,
  keys,
  isGrain,
  type World,
  type Shock,
  type Book,
  type Rules,
  type Pair,
  type Plan,
} from '../src/simulation/types.ts'
import { worldInputs } from '../src/simulation/world.ts'
const near = (x: number, y: number) => assert.ok(Number.isFinite(x) && Math.abs(x - y) < 1e-5 + Math.abs(y) * 1e-10, x + ' vs ' + y)
function small({ rows, flows }: { rows: [string, number, number, number, number][]; flows: Pair[] }) {
  const balances = Object.fromEntries(
    rows.map(([iso, production, imports, exports, closing]) => [
      iso,
      { year: 2024, production, imports, exports, closing, use: production + imports - exports, opening: closing },
    ]),
  )
  return network({ key: 'rice', source: { routes: flows, missing: [], unit: 't' }, balances })
}
const sampleWorld = (rice: Book) => ({ books: { rice } as World['books'], places: {} })
const shock: Shock = { key: 'rice', iso: 'A', kind: 'exports', start: 2027, end: 2028, pct: -100 }
function trial({ book, rules = adaptive, shocks = [shock] }: { book: Book; rules?: Rules; shocks?: Shock[] }) {
  const world = sampleWorld(book)
  const run: ReturnType<typeof season>[] = []
  for (let year = 2027; year <= 2031; year++) run.push(season({ world, book, year, shocks, rules, previous: run.at(-1) }))
  return run
}
test('Both ends constrain observed trade. EU members aggregate once. Unknown partners stay outside.', () => {
  const book = small({
    rows: [
      ['EU27', 10, 0, 8, 2],
      ['B', 6, 10, 0, 0],
      ['C', 2, 5, 0, 0],
    ],
    flows: [
      ['ITA', 'FRA', 1000],
      ['ITA', 'B', 12500],
      ['FRA', 'C', 3500],
      ['S19', 'B', 1000],
    ],
  })
  assert.deepEqual(book.routes, [
    ['EU27', 'B', 6250],
    ['EU27', 'C', 1750],
  ])
  assert.equal(book.nodes.B.knownIn, 6250)
  const base = trial({ book, shocks: [] })[0]
  near(base.rows.B.imports, 10000)
  assert.equal(base.shortfall, 0)
})
test('A crop failure cascades via a re-exporter to a third place within the same year', () => {
  const book = small({
    rows: [
      ['A', 10, 0, 10, 0],
      ['B', 0, 10, 5, 0],
      ['C', 0, 5, 0, 0],
    ],
    flows: [
      ['A', 'B', 10000],
      ['B', 'C', 5000],
    ],
  })
  const shocks: Shock[] = [{ ...shock, kind: 'production', pct: -60 }]
  const home = trial({ book, shocks })[0],
    contracts = trial({ book, shocks, rules: reference })[0]
  near(home.rows.C.shortfall, 5000)
  near(contracts.rows.C.shortfall, 1000)
  near(home.shortfall, 6000)
  near(contracts.shortfall, 6000)
  assert.ok(home.iterations >= 3)
})
test('A second shock encounters depleted stocks and next-season sowing uses only prior information', () => {
  const book = small({
    rows: [
      ['A', 10, 0, 10, 1],
      ['B', 20, 10, 0, 12],
    ],
    flows: [['A', 'B', 10000]],
  })
  const [one, two, three] = trial({ book })
  near(one.rows.B.closing, 2000)
  near(one.rows.B.shortfall, 0)
  near(two.rows.B.opening, 2000)
  near(two.rows.B.production, 22000)
  near(two.rows.B.shortfall, 6000)
  near(three.rows.B.closing, 2000)
  near(one.rows.A.unallocated, 10000)
  const frozen = trial({ book, rules: { ...reference, draw: 0 } })
  near(frozen[0].rows.B.shortfall, 10000)
  near(frozen[0].rows.B.closing, 12000)
})
test('Two buyers cannot both claim the same extra supply', () => {
  const book = small({
    rows: [
      ['A', 20, 0, 20, 0],
      ['C', 20, 0, 20, 3],
      ['X', 0, 20, 0, 0],
      ['Y', 0, 20, 0, 0],
    ],
    flows: [
      ['A', 'X', 10000],
      ['A', 'Y', 10000],
      ['C', 'X', 10000],
      ['C', 'Y', 10000],
    ],
  })
  const [one, two] = trial({ book, rules: { ...adaptive, sow: 0 } })
  near(one.rows.X.replaced, 1000)
  near(one.rows.Y.replaced, 1000)
  near(one.rows.C.closing, 1000)
  near(two.rows.C.closing, 0)
  near(two.replaced, 1000)
  const reversed = trial({ book: { ...book, routes: [...book.routes].reverse() } })[0]
  near(reversed.replaced, one.replaced)
})
const world = worldInputs()
function inspect({ plan }: { plan: Plan }) {
  const result = simulate({ world, plan })
  for (const key of keys) {
    const book = world.books[key]
    for (const [i, s] of result[key].entries()) {
      near(s.direct + s.secondary, s.lost)
      assert.ok(s.replaced <= s.lost + 0.001)
      const received: Record<string, number> = {},
        sent: Record<string, number> = {}
      for (const [j, [a, b, v]] of book.routes.entries()) {
        const q = v * s.delivered[a] + (s.extra[j] ?? 0)
        received[b] = (received[b] ?? 0) + q
        sent[a] = (sent[a] ?? 0) + q
        assert.ok(q >= 0 && q <= 1.5 * v + 0.0001)
      }
      for (const [iso, r] of Object.entries(s.rows)) {
        const n = book.nodes[iso]
        near(r.exports, (sent[iso] ?? 0) + (n.exports - n.knownOut) * s.delivered[iso])
        near(r.imports, (received[iso] ?? 0) + (n.imports - n.knownIn) * (1 - s.boundaryCut))
        near(r.target, r.use + r.shortfall)
        near(r.opening, i ? result[key][i - 1].rows[iso].closing : n.stock)
        assert.ok(r.closing >= 0 && r.closing <= n.capacity)
        if (isGrain(key)) near(r.opening + r.production + r.imports, r.closing + r.use + r.exports + r.unallocated)
      }
    }
  }
  return result
}
test('The stationary system can repeat 24 times without drift or a manufactured deficit', () => {
  const result = inspect({ plan: { rules: adaptive, shocks: [] } })
  for (const key of keys)
    for (const s of result[key]) {
      near(s.shortfall, 0)
      near(s.lost, 0)
      near(s.replaced, 0)
    }
  assert.equal(calendar.at(-1), 2050)
})
test('Concurrent trade, demographic and production changes balance across all markets', () => {
  const shocks: Shock[] = [
    { ...shock, iso: 'IND', pct: -67 },
    { ...shock, iso: 'PAK', kind: 'production', pct: -45 },
    { ...shock, key: 'urea', iso: 'RUS', pct: -55 },
    { ...shock, key: 'processors', iso: 'S19', pct: -70 },
    { ...shock, key: 'wheat', iso: 'RUS', kind: 'production', pct: -90 },
    { ...shock, key: 'maize', iso: 'USA', kind: 'demand', pct: 20 },
  ]
  const result = inspect({ plan: { rules: { ...adaptive, nutrition: 'population', fertilizer: 0.1 }, shocks } })
  near(result.rice[0].rows.IND.fertilizerLoss, 0)
  assert.ok(result.rice[1].rows.IND.fertilizerLoss > 0)
  assert.equal(result.rice[3].rows.IND.fertilizerLoss, 0)
  assert.ok(result.processors[0].shortfall > 0)
  assert.equal(result.processors[2].shortfall, 0)
  assert.ok(result.rice.at(-1)!.rows.KEN.target > result.rice[0].rows.KEN.target)
})
test('A vanished supplier is not restored by simply skipping to a later year', () => {
  const plan = { rules: reference, shocks: [{ ...shock, iso: 'IND', pct: -67 }] }
  const r = simulate({ world, plan })
  const k = r.rice.map((f) => f.rows.KEN)
  near(k[0].opening, 141000)
  near(k[1].shortfall - k[0].shortfall, 141000)
  near(k[2].closing, 0)
  assert.throws(() => checkPlan({ world, plan: { ...plan, shocks: plan.shocks.concat(plan.shocks) } }))
  assert.throws(() => checkPlan({ world, plan: { ...plan, shocks: [{ ...shock, iso: '__proto__' }] } }))
  assert.throws(() => checkPlan({ world, plan: { ...plan, rules: { ...reference, draw: NaN } } }))
  near(demographics({ place: world.places.IND, year: 2030 })!.population, world.places.IND.people![1].population)
})
test('A nearly closed trade cycle reaches the greatest feasible solution, even at 99.999% re-export', () => {
  const book = small({
    rows: [
      ['A', 1, 100, 100, 0],
      ['B', 0, 100, 100, 0],
    ],
    flows: [
      ['A', 'B', 99999],
      ['B', 'A', 99999],
    ],
  })
  const [one] = trial({ book, shocks: [{ ...shock, kind: 'production', pct: -1 }] })
  near(one.rows.A.exports, 0)
  near(one.rows.B.exports, 1)
  near(one.rows.A.shortfall, 8.00001)
  const [two] = trial({ book, shocks: [{ ...shock, kind: 'production', pct: -1 }], rules: reference })
  near(two.rows.A.exports, 100000)
})
test('Coverage includes unmatched imports in a worldwide suspension, including the boundary', () => {
  const plan = expand({ world, plan: { rules: adaptive, shocks: [{ ...shock, iso: 'ALL' }] } })
  const result = inspect({ plan })
  for (const r of Object.values(result.rice[0].rows)) near(r.imports, 0)
})
test('Calendars preserve common three-year blocks and can be replayed and shared', () => {
  const signatures = new Set<string>()
  for (let seed = 1; seed <= 100; seed++) {
    const years = calendar.map((year) => vintage({ seed, year }))
    signatures.add(years.join())
    years.forEach((v, i) => {
      assert.ok(v >= 2002 && v <= 2022)
      if (i % 3) assert.equal(v, years[i - 1] + 1)
    })
  }
  assert.equal(signatures.size, 100)
  const original = readSetup({ query: '?case=generation&calendar=51', world })
  const copy = readSetup({ query: address(original), world })
  assert.equal(copy.plan.seed, 51)
  assert.equal(copy.custom, false)
  const res = inspect({ plan: expand({ world, plan: copy.plan }) })
  const v = vintage({ year: 2027, seed: 51 })
  near(res.rice[0].rows.IND.production, world.books.rice.nodes.IND.harvest * harvestFactor({ world, key: 'rice', iso: 'IND', source: v })!)
  near(
    res.rice[13].rows.NGA.production,
    (world.books.rice.nodes.NGA.harvest + res.rice[13].rows.NGA.addedHarvest) * 1.35 - res.rice[13].rows.NGA.fertilizerLoss,
  )
  assert.ok(readSetup({ query: '?calendar=101', world }).warning)
  assert.equal(readSetup({ query: '?calendar=0', world }).plan.seed, undefined)
  for (const edition of editions) expand({ world, plan: initial({ edition }) })
})
test('A low stock trigger waits until next year and never stacks with a stricter export cut', () => {
  const book = small({
    rows: [
      ['A', 20, 0, 10, 5],
      ['B', 0, 10, 0, 1],
    ],
    flows: [['A', 'B', 10000]],
  })
  const rules = { ...reference, brake: 0.5 }
  const shocks: Shock[] = [
    { ...shock, kind: 'production', pct: -25, end: 2027 },
    { ...shock, start: 2028, pct: -75 },
  ]
  const [first, second] = trial({ book, rules, shocks })
  near(first.rows.A.brake, 0)
  near(first.rows.A.closing, 0)
  near(second.delivered.A, 0.25)
  const results = trial({ book, rules, shocks: shocks.slice(0, 1) })
  near(results[1].rows.A.brake, 0.5)
  near(results[2].rows.A.brake, 0)
})

import { compareCalendars, effect } from '../src/simulation/sensitivity.ts'
test('Paired replays match the full world model for both decisions including indirect urea effects', () => {
  const plan = initial({ edition: editions[0] })
  const alternative = { ...plan, rules: { ...plan.rules, reroute: 0 } }
  const matrix = compareCalendars({ trial: { world, plan, alternative, market: 'rice' }, seeds: [1, 42] })
  const path = (p: Plan) => simulate({ world, plan: expand({ plan: { ...p, seed: 42 }, world }) }).rice
  const a = path(plan),
    b = path(alternative)
  for (const [iso, pair] of Object.entries(matrix)) {
    const row = pair[1]
    const changes = b.map((f, i) => f.rows[iso].shortfall - a[i].rows[iso].shortfall)
    near(
      effect(row),
      changes.reduce((s, n) => s + n, 0),
    )
    near(Math.abs(row.peakChange), Math.max(...changes.map(Math.abs)))
    near(row.peakChange, changes[row.peak - 2027])
  }
})
