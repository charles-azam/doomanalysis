/** GW of capacity, TWh of annual energy. Rates in percentage points. */
export type PowerSettings = {
  load: number
  build: number
  delay: number
  retire: number
  growth: number
  /** Optional output of commissioned capacity as % of continuous full output. */
  utilization?: number
}
export const powerDefaults: PowerSettings = { load: 10, build: 5, delay: 3, retire: 2, growth: 1 }
export type PowerBase = {
  year: number
  capacity: number
  generation: number
  netImports: number
  demand: number
  pipeline: number
}
export function powerLink({ iso, settings }: { iso: string; settings: PowerSettings }) {
  const params = new URLSearchParams({ country: iso })
  for (const [k, v] of Object.entries(settings)) if (v !== undefined) params.set(k, String(v))
  return '/power/?' + params.toString()
}

/** One vintage of pre-existing projects. Annual starts enter the queue at the start of the year.
 * Retire only plant already operating. All commissioned GW deliver a full model year. */
export function electricityYears({
  base,
  settings,
  start,
  years,
}: {
  base: PowerBase
  settings: PowerSettings
  start: number
  years: number
}) {
  const { load, build, delay, retire, growth, utilization } = settings
  if (
    ![load, build, delay, retire, growth].every(Number.isFinite) ||
    load < 0 ||
    build < 0 ||
    growth < -100 ||
    !Number.isInteger(delay) ||
    delay < 0 ||
    delay > 50 ||
    retire < 0 ||
    retire > 100 ||
    (utilization !== undefined && !(utilization >= 0 && utilization <= 100)) ||
    !Number.isInteger(years) ||
    years < 1 ||
    years > 100 ||
    !Number.isInteger(start)
  )
    throw Error('Invalid power scenario')
  if (
    !(base.capacity > 0 && base.generation > 0 && base.demand > 0 && base.pipeline >= 0) ||
    !Object.values(base).every(Number.isFinite) ||
    Math.abs(base.generation + base.netImports - base.demand) > 1e-6
  )
    throw Error('Invalid power baseline')
  const observedYield = base.generation / base.capacity
  const newYield = utilization === undefined ? observedYield : (8.76 * utilization) / 100
  // Three equal inherited cohorts. Changing the lead time of new starts cannot enlarge this pipeline.
  const queue = Array<number>(powerDefaults.delay).fill(base.pipeline)
  let original = base.capacity,
    additions = 0
  return Array.from({ length: years }, (_, index) => {
    const opening = original + additions
    const started = (base.capacity * build) / 100
    queue[delay] = (queue[delay] ?? 0) + started
    const commissioned = queue.shift() ?? 0
    const retired = (opening * retire) / 100
    original *= 1 - retire / 100
    additions = additions * (1 - retire / 100) + commissioned
    const capacity = original + additions
    const generation = original * observedYield + additions * newYield
    const compute = ((base.demand * load) / 100) * Math.min(1, (index + 1) / 5)
    const existing = base.demand * (1 + growth / 100) ** (index + 1)
    const demand = existing + compute
    const netImports = Math.max(-generation, base.netImports)
    const available = generation + netImports
    const gap = Math.max(0, demand - available)
    const surplus = Math.max(0, available - demand)
    return {
      year: start + index,
      opening,
      capacity,
      started,
      commissioned,
      retired,
      original,
      additions,
      queued: queue.reduce((sum, n) => sum + n, 0),
      generation,
      existing,
      demand,
      compute,
      available,
      gap,
      surplus,
      netImports,
      unshipped: netImports - base.netImports,
    }
  })
}
export function powerPath({ base, settings = powerDefaults }: { base: PowerBase; settings?: PowerSettings }) {
  return electricityYears({ base, settings, start: 2027, years: 24 })
}

/** Generation is affine in the annual starts rate. Solve separately at every horizon. */
export function buildThresholds({ base, settings }: { base: PowerBase; settings: PowerSettings }) {
  const zero = powerPath({ base, settings: { ...settings, build: 0 } })
  const unit = powerPath({ base, settings: { ...settings, build: 1 } })
  const forYear = zero.map((row, i) => {
    const deficit = row.demand - row.generation - base.netImports
    const gain = unit[i].generation - row.generation
    const need = (amount: number) => (amount <= 1e-10 ? 0 : gain <= 1e-10 ? null : amount / gain)
    return { year: row.year, rate: need(deficit), double: need(2 * base.demand + row.compute - row.generation - base.netImports) }
  })
  const blocked = forYear.find((r) => r.rate === null)?.year
  const final = forYear[forYear.length - 1]
  return { blocked, annual: blocked ? null : Math.max(...forYear.map((r) => r.rate!)), final: final.rate, double: final.double }
}

export function readPowerSettings({ query }: { query: URLSearchParams }): PowerSettings {
  const numeric = (key: keyof PowerSettings, min: number, max: number) => {
    const raw = query.get(key)
    const n = Number(raw)
    return raw?.trim() && n >= min && n <= max && (key !== 'delay' || Number.isInteger(n)) ? n : undefined
  }
  const utilization = numeric('utilization', 0, 100)
  return {
    load: numeric('load', 0, 1000) ?? powerDefaults.load,
    build: numeric('build', 0, 100) ?? powerDefaults.build,
    delay: numeric('delay', 0, 50) ?? powerDefaults.delay,
    retire: numeric('retire', 0, 100) ?? powerDefaults.retire,
    growth: numeric('growth', -50, 25) ?? powerDefaults.growth,
    ...(utilization !== undefined ? { utilization } : {}),
  }
}
