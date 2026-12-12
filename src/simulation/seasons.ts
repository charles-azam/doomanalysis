import { grains, type Grain, type ReserveData } from '../atlas/reserves.ts'
import { calendar, type World } from './types.ts'

export const firstHarvest = 2002
export const lastHarvest = 2022
export type Library = Partial<Record<Grain, Record<string, (number | null)[]>>>
export function archiveHarvests({ data }: { data: ReserveData }): Library {
  const lib: Library = {}
  for (const key of grains) {
    const regions: Record<string, (number | null)[]> = {}
    for (const [iso, record] of Object.entries(data.countries)) {
      const rows = record[key]
      if (!rows) continue
      const values = new Map(rows.map((r) => [r.year, r.production]))
      regions[iso] = Array.from({ length: lastHarvest - firstHarvest + 1 }, (_, i) => {
        const y = i + firstHarvest
        const span = [-2, -1, 0, 1, 2].flatMap((d) => (values.has(y + d) ? [values.get(y + d)!] : []))
        if (span.length !== 5) return null
        const normal = span.sort((a, b) => a - b)[2]
        return normal ? values.get(y)! / normal : null
      })
    }
    lib[key] = regions
  }
  return lib
}
// Uniformly index the 19 eligible three-year starts. All markets use the same schedule.
export function vintage({ seed, year }: { seed: number; year: number }) {
  if (!Number.isInteger(seed) || seed < 1 || seed > 100 || !calendar.includes(year)) throw Error('Invalid harvest calendar')
  const index = year - calendar[0]
  let x = seed + Math.floor(index / 3) * 101
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return firstHarvest + (((x ^ (x >>> 16)) >>> 0) % (lastHarvest - firstHarvest - 1)) + (index % 3)
}
export function harvestFactor({ world, key, iso, source }: { world: World; key: Grain; iso: string; source: number }) {
  return world.harvests?.[key]?.[iso]?.[source - firstHarvest] ?? undefined
}
