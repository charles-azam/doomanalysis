export const weekLength = 336
export type PowerTrace = {
  load: number[]
  solar: number[]
  wind: number[]
  hydro: number[]
  nuclear: number[]
  pump: number[]
  exchange: number[]
  exclude: number[]
}
export type EnergyBalance = { start: number; demand: number; renewable: number; week: number; observed: number }
export function dates({ year, index, clock = false }: { year: number; index: number; clock?: boolean }) {
  // Civil time labels, not elapsed UTC. RTE provides 48 numbered slots per date.
  return new Date(Date.UTC(year, 0, 1, 0, index * 30)).toLocaleString('en-GB', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    ...(clock ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}
export function balance(row: EnergyBalance) {
  const multiplier = row.demand / row.renewable
  const load = row.week / 2e6
  const generated = row.observed / 2e6
  const supplied = generated * multiplier
  return {
    multiplier,
    load,
    generated,
    supplied,
    gap: load - supplied,
    annual: row.demand / 2e6,
    annualObserved: row.renewable / 2e6,
  }
}
export function weekAt({ profile, start, multiplier }: { profile: PowerTrace; start: number; multiplier: number }) {
  if (start < 0 || start + weekLength > profile.load.length || !Number.isInteger(start)) return
  if (profile.exclude.some((t) => start < t + 48 && start + weekLength > t)) return
  const rows = profile.load.slice(start, start + weekLength).map((value, i) => {
    const at = start + i
    const load = value / 1000
    const wind = profile.wind[at] / 1000
    const solar = profile.solar[at] / 1000
    const actual = wind + solar
    const scaled = actual * multiplier
    const gap = load - scaled
    return {
      at,
      load,
      wind,
      solar,
      actual,
      scaled,
      gap,
      nuclear: profile.nuclear[at] / 1000,
      hydro: profile.hydro[at] / 1000,
      exchange: profile.exchange[at] / 1000,
      pump: profile.pump[at] / 1000,
    }
  })
  const sum = (field: (r: (typeof rows)[number]) => number) => rows.reduce((s, r) => s + field(r) / 2000, 0)
  const peak = rows.reduce((p, r, i) => (r.gap > rows[p].gap ? i : p), 0)
  let run = 0
  let consecutive = 0
  let draw = 0
  let storage = 0
  for (const r of rows) {
    run = r.gap > 0 ? run + 0.5 : 0
    consecutive = Math.max(consecutive, run)
    // Starting full, spill surplus only once full again. A TWh is 2,000 half-hour GW readings.
    draw = Math.max(0, draw + r.gap / 2000)
    storage = Math.max(storage, draw)
  }
  return {
    rows,
    peak,
    consecutive,
    storage,
    load: sum((r) => r.load),
    actual: sum((r) => r.actual),
    scaled: sum((r) => r.scaled),
    deficit: sum((r) => Math.max(0, r.gap)),
    surplus: sum((r) => Math.max(0, -r.gap)),
    nuclear: sum((r) => r.nuclear),
    hydro: sum((r) => r.hydro),
    exchange: sum((r) => r.exchange),
    pump: sum((r) => r.pump),
    hours: rows.filter((r) => r.gap > 0).length / 2,
  }
}
export function gapSeries({ profile, multiplier }: { profile: PowerTrace; multiplier: number }) {
  const delta = profile.load.map((load, i) => load - (profile.solar[i] + profile.wind[i]) * multiplier)
  let sum = delta.slice(0, weekLength).reduce((s, v) => s + v, 0)
  return delta.slice(0, delta.length - weekLength + 1).map((_, i) => {
    if (i > 0) sum += delta[i + weekLength - 1] - delta[i - 1]
    if (profile.exclude.some((start) => i < start + 48 && i + weekLength > start)) return null
    return sum / 2e6
  })
}

/** Perfectly efficient store for a repeating, energy-matched year.
 * Shift the cumulative balance so the lowest state is empty. */
export function cyclicStorage({ profile, multiplier }: { profile: PowerTrace; multiplier: number }) {
  const levels = [0]
  let low = 0,
    high = 0,
    charge = 0,
    discharge = 0
  for (let i = 0; i < profile.load.length; i++) {
    const net = ((profile.wind[i] + profile.solar[i]) * multiplier - profile.load[i]) / 1000
    levels.push(levels[i] + net / 2000)
    if (levels[i + 1] < levels[low]) low = i + 1
    if (levels[i + 1] > levels[high]) high = i + 1
    charge = Math.max(charge, net)
    discharge = Math.max(discharge, -net)
  }
  if (Math.abs(levels[levels.length - 1]) > 1e-8) return
  const floor = levels[low]
  return { capacity: levels[high] - floor, low, high, charge, discharge, levels: levels.map((n) => n - floor) }
}
