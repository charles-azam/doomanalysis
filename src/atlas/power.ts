import { load } from './data.ts'
import { electricityYears, powerDefaults, type PowerBase } from '../simulation/power.ts'

export type PowerReading = {
  year: number
  values: Partial<Record<'capacity' | 'generation' | 'imports' | 'exports' | 'consumption' | 'losses', number>>
  estimates: string[]
}
export type PowerRecords = {
  countries: Record<string, PowerReading[]>
  names: Record<string, string>
  source: { release: string; retrieved: string; sha256: string; url: string }
}
export const power = load<PowerRecords>('power')
export function usableFleet({ values, year }: PowerReading) {
  const { generation, capacity } = values
  const hours = year % 4 === 0 ? 8784 : 8760
  return (
    generation !== undefined &&
    capacity !== undefined &&
    generation > 0 &&
    capacity > 0 &&
    generation <= (capacity * hours) / 1000
  )
}

export function powerBase({
  series,
  year,
  world = false,
}: {
  series: PowerReading[]
  year: number
  world?: boolean
}): PowerBase | undefined {
  const prior = series.find((r) => r.year === year - 5)?.values.capacity
  const row = series.find((r) => r.year === year)
  if (!prior || prior < 0 || !row || !usableFleet(row)) return
  const { capacity, generation, consumption, losses, imports, exports } = row.values
  if (capacity === undefined || generation === undefined) return
  const demand = world
    ? generation
    : consumption !== undefined && losses !== undefined
      ? consumption + losses
      : imports !== undefined && exports !== undefined
        ? generation + imports - exports
        : undefined
  if (demand === undefined || demand <= 0) return
  // Solve the stock equation exactly for a constant annual flow between the two known endpoints.
  const retention = 1 - powerDefaults.retire / 100
  const pipeline = Math.max(
    0,
    (capacity - prior * retention ** 5) / (1 + retention + retention ** 2 + retention ** 3 + retention ** 4),
  )
  const netImports = Math.abs(demand - generation) < 1e-10 ? 0 : demand - generation
  return { year, capacity, generation, demand, netImports, pipeline }
}
export const powerBases: Record<string, PowerBase> = Object.fromEntries(
  Object.entries(power.countries).flatMap(([iso, series]) => {
    const base = powerBase({ series, year: 2025, world: iso === 'WLD' })
    return base ? [[iso, base]] : []
  }),
)

/** Hold out later observations, fixing inherited commissioning rates solely from earlier endpoints. */
export function powerReplay({ countries }: Pick<PowerRecords, 'countries'>) {
  const cases: PowerCase[] = []
  const eligible: Record<number, number> = { 1: 0, 3: 0, 5: 0 }
  for (const [iso, series] of Object.entries(countries)) {
    if (iso === 'WLD') continue
    for (let year = 2015; year <= 2024; year++) {
      const base = powerBase({ series, year })
      const prior = series.find((r) => r.year === year - 5)
      if (!base || !prior || !usableFleet(prior)) continue
      const settings = { ...powerDefaults, build: (100 * base.pipeline) / base.capacity, load: 0 }
      const path = electricityYears({ base, settings, start: year + 1, years: 5 })
      for (const horizon of [1, 3, 5]) {
        if (year + horizon > 2025) continue
        eligible[horizon]++
        const outcome = series.find((r) => r.year === year + horizon)
        if (!outcome || !usableFleet(outcome)) continue
        const current = path[horizon - 1]
        const trend = (key: 'capacity' | 'generation') =>
          Math.max(0, base[key] + ((base[key] - prior.values[key]!) * horizon) / 5)
        cases.push({
          iso,
          year,
          horizon,
          actual: { capacity: outcome.values.capacity!, generation: outcome.values.generation! },
          repeat: { capacity: base.capacity, generation: base.generation },
          model: { capacity: current.capacity, generation: current.generation },
          trend: { capacity: trend('capacity'), generation: trend('generation') },
          knownCapacity: (outcome.values.capacity! * base.generation) / base.capacity,
        })
      }
    }
  }
  return { cases, eligible }
}
type Fleet = { capacity: number; generation: number }
export type PowerCase = {
  iso: string
  year: number
  horizon: number
  actual: Fleet
  repeat: Fleet
  model: Fleet
  trend: Fleet
  knownCapacity: number
}
export function powerScore({ cases, key }: { cases: PowerCase[]; key: keyof Fleet }) {
  const total = cases.reduce((sum, c) => sum + c.actual[key], 0)
  if (!total) return
  const error = (model: 'repeat' | 'model' | 'trend') =>
    cases.reduce((sum, c) => sum + Math.abs(c[model][key] - c.actual[key]), 0) / total
  const knownCapacity =
    key === 'generation' ? cases.reduce((sum, c) => sum + Math.abs(c.knownCapacity - c.actual.generation), 0) / total : undefined
  const better = cases.filter((c) => Math.abs(c.model[key] - c.actual[key]) < Math.abs(c.repeat[key] - c.actual[key])).length
  return { count: cases.length, model: error('model'), repeat: error('repeat'), trend: error('trend'), knownCapacity, better }
}
