import { vintage, harvestFactor } from './seasons.ts'
import { reserveStep, eu27 } from '../atlas/reserves.ts'
import {
  type Book,
  type Ledger,
  type Place,
  type PersonYear,
  type Plan,
  type Rules,
  type Run,
  type Season,
  type Shock,
  type World,
  calendar,
  isGrain,
  keys,
  firstYear,
  lastYear,
} from './types.ts'

export function demographics({ place, year }: { place: Place; year: number }): PersonYear | undefined {
  const a = place.people
  if (!a || year < 2024 || year > 2050) return
  const i = year <= 2030 ? 0 : year <= 2040 ? 1 : 2
  const t = (year - [2024, 2030, 2040][i]) / [6, 10, 10][i]
  const at = (k: keyof PersonYear) => Math.round(a[i][k] + t * (a[i + 1][k] - a[i][k]))
  return { population: at('population'), adults: at('adults'), children: at('children'), older: at('older') }
}
export function checkPlan({ world, plan }: { world: World; plan: Plan }) {
  const r = plan.rules
  if (plan.seed !== undefined) {
    vintage({ seed: plan.seed, year: firstYear })
    if (!world.harvests) throw Error('Harvest library unavailable')
  }
  if (
    !['home', 'contracts'].includes(r.priority) ||
    !['population', 'fixed'].includes(r.nutrition) ||
    [r.draw, r.reroute, r.sow, r.fertilizer, r.brake ?? 0].some((x) => !Number.isFinite(x) || x < 0 || x > 1)
  )
    throw Error('Invalid response rule')
  for (const [i, s] of plan.shocks.entries()) {
    const n = Object.hasOwn(world.books, s.key) && Object.hasOwn(world.books[s.key].nodes, s.iso) && world.books[s.key].nodes[s.iso]
    if (
      !n ||
      !['production', 'demand', 'exports'].includes(s.kind) ||
      !(s.kind === 'exports' ? n.exports : isGrain(s.key) && (s.kind === 'production' ? n.harvest : n.use))
    )
      throw Error('No matching series for change ' + (i + 1))
    if (!Number.isInteger(s.start) || !Number.isInteger(s.end) || s.start < firstYear || s.end < s.start || s.end > lastYear)
      throw Error('Dates must run from 2027 to 2050.')
    if (!Number.isInteger(s.pct) || !s.pct || s.pct < -100 || s.pct > (s.kind === 'exports' ? 0 : 100))
      throw Error('Use a nonzero change within bounds. Export changes must be cuts.')
    if (
      plan.shocks.slice(0, i).some((b) => b.iso === s.iso && b.key === s.key && b.kind === s.kind && b.end >= s.start && s.end >= b.start)
    )
      throw Error('Two changes to the same series overlap. Adjust the dates.')
  }
}
function fertilizerPressure({ prior, iso, book }: { prior?: Season; iso: string; book: Book }) {
  if (!prior) return 0
  let loss = 0,
    total = 0
  for (const code of iso === 'EU27' ? eu27 : [iso]) {
    const row = prior.rows[code]
    if (row) {
      loss += row.shortfall
      total += book.nodes[code].imports
    }
  }
  return total > 0 ? loss / total : 0
}

type Account = {
  brake: number
  opening: number
  production: number
  target: number
  addedHarvest: number
  fertilizerLoss: number
  cut: number
}
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)
const positive = (v: number, base: number) => (v <= Math.max(1, base) * 1e-10 ? 0 : v)

// After many monotone passes, a nearly closed re-export loop can still circulate a small loss.
// On the already constrained positive routes the next drop is R times the previous drop,
// R[buyer,seller] = route / seller exports. Sum 1, 2, 4, ... ordinary passes by squaring.
// Freeze unconstrained nodes until the next normal pass. Stop before any crosses zero.
function advanceLoop({ book, delivered, drops }: { book: Book; delivered: Record<string, number>; drops: Record<string, number> }) {
  const ids = Object.keys(drops).filter((iso) => delivered[iso] > 0)
  if (!ids.length) return
  const positions = new Map(ids.map((id, i) => [id, i]))
  let matrix = ids.map(() => new Float64Array(ids.length))
  for (const [a, b, v] of book.routes) {
    const j = positions.get(a),
      i = positions.get(b)
    if (i !== undefined && j !== undefined) matrix[i][j] += v / book.nodes[a].exports
  }
  const left = ids.map((iso) => delivered[iso] * book.nodes[iso].exports)
  const loss = ids.map((iso) => drops[iso])
  const dot = (r: Float64Array, x: number[]) => r.reduce((s, v, j) => s + v * x[j], 0)
  let change = matrix.map((r) => dot(r, loss))
  for (let count = 0; count < 48; count++) {
    const extra = matrix.map((r) => dot(r, change))
    if (extra.every((v) => v < 1e-8) || change.some((v, i) => v + extra[i] >= left[i])) break
    change = change.map((v, i) => v + extra[i])
    matrix = matrix.map((row) => {
      const result = new Float64Array(ids.length)
      row.forEach((v, j) => {
        if (v)
          matrix[j].forEach((w, k) => {
            result[k] += v * w
          })
      })
      return result
    })
  }
  ids.forEach((iso, i) => {
    delivered[iso] = Math.max(0, left[i] - change[i]) / book.nodes[iso].exports
  })
}

/** Greatest feasible shipment vector at contractual route shares, including re-export cycles.
 * Every pass can only lower deliveries. Test feasibility in quantities, including the boundary.
 */
function clear({
  book,
  accounts,
  rules,
  boundaryCut,
}: {
  boundaryCut: number
  book: Book
  accounts: Record<string, Account>
  rules: Rules
}) {
  const nodes = Object.values(book.nodes)
  const delivered: Record<string, number> = {},
    incoming: Record<string, number> = {}
  for (const n of nodes) delivered[n.iso] = 1 - accounts[n.iso].cut
  const drops: Record<string, number> = {}
  for (let iteration = 1; iteration <= 500; iteration++) {
    for (const n of nodes) incoming[n.iso] = (1 - boundaryCut) * Math.max(0, n.imports - n.knownIn)
    for (const [a, b, v] of book.routes) incoming[b] += v * delivered[a]
    let violation = 0
    if (isGrain(book.key))
      for (const n of nodes) {
        if (!n.exports) continue
        const { opening, production, target } = accounts[n.iso]
        const available = opening * rules.draw + production + incoming[n.iso]
        const max = Math.max(0, available - (rules.priority === 'home' ? target : 0))
        const planned = n.exports * delivered[n.iso]
        if (iteration >= 128 && delivered[n.iso] < 1 - accounts[n.iso].cut) drops[n.iso] = Math.max(0, planned - max)
        if (planned - max > 1e-6) {
          violation = Math.max(violation, planned - max)
          delivered[n.iso] = max / n.exports
        }
      }
    if (!violation) return { delivered, incoming, iterations: iteration }
    if (iteration >= 128 && iteration % 4 === 0) advanceLoop({ book, delivered, drops })
  }
  throw new Error('Shipment balance did not converge for ' + book.key)
}

/** A single round. All buyers compete for the same supplier capacity.
 * Never re-export a replacement. A grain supplier physically pays from disposable stocks.
 */
function replace({
  book,
  accounts,
  rules,
  delivered,
  incoming,
}: {
  book: Book
  accounts: Record<string, Account>
  rules: Rules
  delivered: Record<string, number>
  incoming: Record<string, number>
}) {
  const extra: Record<number, number> = {},
    purchased: Record<string, number> = {},
    sold: Record<string, number> = {}
  const capacity: Record<string, number> = {},
    needs: Record<string, number> = {},
    alternative: Record<string, number> = {},
    requests: Record<string, number> = {}
  for (const n of Object.values(book.nodes)) {
    const id = n.iso
    const { production, opening, target } = accounts[id]
    const cap = rules.reroute * n.exports
    const gap = positive(n.imports - incoming[id], n.imports)
    needs[id] = isGrain(book.key)
      ? Math.min(gap, Math.max(0, n.stock + target + delivered[id] * n.exports - production - incoming[id] - opening))
      : gap
    capacity[id] =
      delivered[id] < 1
        ? 0
        : isGrain(book.key)
          ? Math.min(cap, Math.max(0, production + opening * rules.draw + incoming[id] - target - n.exports))
          : cap
    purchased[id] = sold[id] = alternative[id] = requests[id] = 0
  }
  if (rules.reroute > 0) {
    for (const [a, b, v] of book.routes) if (capacity[a] > 0) alternative[b] += v
    for (const [i, [a, b, v]] of book.routes.entries()) {
      if (!capacity[a] || !needs[b]) continue
      const request = v * Math.min(0.5, needs[b] / alternative[b])
      requests[a] += request
      extra[i] = request
    }
    for (const [i, [a, b]] of book.routes.entries()) {
      if (!extra[i]) continue
      extra[i] *= Math.min(1, capacity[a] / requests[a])
      purchased[b] += extra[i]
      sold[a] += extra[i]
    }
  }
  return { extra, purchased, sold }
}

export function season({
  world,
  book,
  year,
  shocks,
  rules,
  previous,
  seed,
  urea,
}: {
  world: World
  book: Book
  year: number
  shocks: Shock[]
  rules: Rules
  previous?: Season
  seed?: number
  urea?: Season
}): Season {
  const active = shocks.filter((s) => s.key === book.key && s.start <= year && year <= s.end)
  const accounts: Record<string, Account> = {}
  const nodes = Object.values(book.nodes)
  const grain = isGrain(book.key)
  const source = seed ? vintage({ seed, year }) : undefined
  for (const n of nodes) {
    const iso = n.iso
    const change = (kind: Shock['kind']) => (active.find((s) => s.iso === iso && s.kind === kind)?.pct ?? 0) / 100
    const place = world.places[iso]
    let intensity = 1
    if (grain && rules.nutrition === 'population' && place?.people)
      intensity = demographics({ place, year })!.population / place.people[0].population
    const prior = previous?.rows[iso]
    const opening = prior?.closing ?? n.stock
    const addedHarvest = prior?.sown ?? 0
    const shock = active.find((s) => s.iso === iso && s.kind === 'production')
    const ratio = shock
      ? 1 + shock.pct / 100
      : source && isGrain(book.key)
        ? (harvestFactor({ world, key: book.key, iso, source }) ?? 1)
        : 1
    const gross = (n.harvest + addedHarvest) * ratio
    const fertilizerLoss =
      grain && rules.fertilizer ? gross * rules.fertilizer * fertilizerPressure({ prior: urea, iso, book: world.books.urea }) : 0
    const intervention = -change('exports')
    const brake = grain && n.exports && opening < n.stock / 2 ? Math.max(0, (rules.brake ?? 0) - intervention) : 0
    accounts[iso] = {
      brake,
      opening,
      production: gross - fertilizerLoss,
      target: n.use * intensity * (1 + change('demand')),
      addedHarvest,
      cut: intervention + brake,
      fertilizerLoss,
    }
  }
  const boundaryCut = -(active.find((s) => s.global && s.kind === 'exports')?.pct ?? 0) / 100
  const { delivered, incoming, iterations } = clear({ book, accounts, rules, boundaryCut })
  const { extra, purchased, sold } = replace({ book, accounts, rules, delivered, incoming })
  const rows: Record<string, Ledger> = {}
  let lost = 0,
    replaced = 0,
    shortfall = 0,
    direct = 0,
    secondary = 0,
    residual = 0
  const exposure: Record<string, number> = {}
  const constrained: Record<string, number> = {}
  for (const [a, b, v] of book.routes) {
    const ceiling = 1 - accounts[a].cut
    if (accounts[a].cut) exposure[b] = (exposure[b] ?? 0) + v * accounts[a].cut
    if (delivered[a] < ceiling) constrained[b] = (constrained[b] ?? 0) + v * (ceiling - delivered[a])
  }
  for (const n of nodes) {
    const id = n.iso
    const { opening, production, target, addedHarvest, fertilizerLoss } = accounts[id]
    const policy = (exposure[id] ?? 0) + boundaryCut * Math.max(0, n.imports - n.knownIn)
    const propagated = constrained[id] ?? 0
    const loss = policy + propagated
    const imports = incoming[id] + purchased[id]
    const exports = n.exports * delivered[id] + sold[id]
    const balance = grain
      ? reserveStep({ opening, production, imports, exports, demand: target, target: n.stock, drawFraction: rules.draw })
      : { use: imports, shortfall: target - imports, closing: 0, restockNeed: 0, unshipped: 0, residual: 0 }
    const missing = positive(balance.shortfall, target)
    const sown = Math.min(rules.sow * n.harvest, positive(balance.restockNeed + missing, n.stock + n.use))
    rows[id] = {
      iso: id,
      brake: accounts[id].brake,
      opening,
      production,
      imports,
      exports,
      target,
      use: balance.use,
      closing: Math.min(n.capacity, balance.closing),
      unallocated: Math.max(0, balance.closing - n.capacity),
      lost: loss,
      replaced: purchased[id],
      extraSales: sold[id],
      shortfall: missing,
      direct: policy,
      secondary: propagated,
      incomingLoss: positive(loss - purchased[id], n.imports),
      addedHarvest,
      sown,
      fertilizerLoss,
    }
    lost += loss
    replaced += purchased[id]
    shortfall += missing
    direct += policy
    secondary += propagated
    residual = Math.max(residual, Math.abs(balance.residual), Math.abs(balance.unshipped))
  }
  const error = Math.abs(sum(Object.values(sold)) - replaced)
  if (residual > 1e-4 || error > 1e-4 + replaced * 1e-12 || Math.abs(lost - direct - secondary) > 1e-4 + lost * 1e-10)
    throw Error(
      'Flow mismatch in ' + book.key + ' ' + year + ' balance ' + residual + ' shipments ' + error + ' cuts ' + (lost - direct - secondary),
    )
  return { year, boundaryCut, rows, lost, replaced, shortfall, direct, secondary, iterations, residual, delivered, extra }
}
export function simulate({ world, plan }: { world: World; plan: Plan }): Run {
  checkPlan({ world, plan })
  const run = Object.fromEntries(keys.map((key) => [key, [] as Season[]])) as Run
  for (const [index, year] of calendar.entries())
    for (const key of keys) {
      const previous = run[key].at(-1)
      if (!isGrain(key) && previous && plan.shocks.every((s) => s.key !== key || (s.start !== year && s.end + 1 !== year))) {
        run[key].push({ ...previous, year })
        continue
      }
      run[key].push(
        season({
          world,
          book: world.books[key],
          year,
          seed: plan.seed,
          shocks: plan.shocks,
          rules: plan.rules,
          previous,
          urea: run.urea[index - 1],
        }),
      )
    }
  return run
}
