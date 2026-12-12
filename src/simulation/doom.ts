import { grains, eu27, type Grain, type ReserveData } from '../atlas/reserves.ts'
import { address, editions, expand } from './editions.ts'
import { demographics, season } from './solve.ts'
import { reference, adaptive, type Season, type World, type Plan, type Rules } from './types.ts'

export const cuts = [10, 20, 30, 40, 50, 60, 80, 100]
export const policies = [
  { title: 'No draw', rules: { ...reference, draw: 0 } },
  { title: 'Use stocks', rules: reference },
  { title: 'Home first', rules: { ...reference, priority: 'home' } },
  { title: 'Adapt', rules: adaptive },
] satisfies { title: string; rules: Rules }[]
export const targetYears = [2029, 2030, 2031]
export const windowYears = Array.from({ length: 10 }, (_, i) => 2027 + i)
export type Area = { iso: string; residents: number }
type GrainRun = Record<Grain, Season[]>

export function areasFor({ world }: { world: World }): Area[] {
  return Object.keys(world.books.rice.nodes)
    .flatMap((iso) => {
      if (eu27.includes(iso) || !grains.every((g) => world.books[g].nodes[iso]?.use > 0)) return []
      const residents = demographics({ place: world.places[iso], year: 2030 })?.population
      return residents ? [{ iso, residents }] : []
    })
    .sort((a, b) => b.residents - a.residents)
}

export function grainPlan({ cut, rules }: { cut: number; rules: Rules }): Plan {
  return { rules, shocks: grains.map((key) => ({ key, iso: 'ALL', kind: 'production', start: 2027, end: 2031, pct: -cut })) }
}

export function replayLink({
  plan,
  focus = 'KEN',
  market = 'rice',
  year = 2029,
}: {
  plan: Plan
  focus?: string
  market?: Grain
  year?: number
}) {
  const edition = editions.find((e) => e.id === 'blank')!
  return '/simulate/' + address({ edition, plan, market, focus, year, custom: true })
}

/** Only grain production changes. Urea has no effect, so skip unrelated markets and later years. */
export function grainRun({ world, plan }: { world: World; plan: Plan }): GrainRun {
  if (plan.rules.fertilizer || plan.shocks.some((s) => s.kind !== 'production' || !grains.some((g) => g === s.key)))
    throw Error('Only uncoupled grain production shocks are supported')
  const { shocks, rules } = expand({ world, plan })
  const run: GrainRun = { rice: [], wheat: [], maize: [] }
  for (const key of grains)
    for (const year of windowYears) {
      run[key].push(season({ world, book: world.books[key], year, shocks, rules, previous: run[key].at(-1) }))
    }
  return run
}

const population = (rows: Area[]) => rows.reduce((sum, row) => sum + row.residents, 0)
const meets = (gap: number) => gap >= 0.2 - 1e-10
const grainMap = <T>(fn: (key: Grain) => T) => ({ rice: fn('rice'), wheat: fn('wheat'), maize: fn('maize') })

export function assess({ areas, run }: { areas: Area[]; run: GrainRun }) {
  const cases = areas.map((area) => {
    const minimum = grainMap((key) =>
      Math.min(
        ...targetYears.map((year) => {
          const row = run[key][year - 2027].rows[area.iso]
          if (!row || row.target <= 0) throw Error('Missing comparable area or use target')
          return row.shortfall / row.target
        }),
      ),
    )
    return { ...area, minimum, hit: grains.every((g) => meets(minimum[g])) }
  })
  const hit = cases.filter((row) => row.hit)
  const timeline = windowYears.map((year, index) => {
    const rows = (iso: string) => grains.map((g) => run[g][index].rows[iso])
    const exposed = areas.filter((a) => rows(a.iso).every((r) => meets(r.shortfall / r.target)))
    const belowUse = hit.filter((a) => rows(a.iso).some((r) => r.shortfall > 0))
    const belowStock = hit.filter((a) => grains.some((g) => run[g][index].rows[a.iso].closing + 1e-4 < run[g][0].rows[a.iso].opening))
    return { year, exposed: population(exposed), belowUse: belowUse.length, belowStock: belowStock.length }
  })
  return {
    cases,
    people: population(hit),
    n: hit.length,
    timeline,
    byGrain: grainMap((g) => population(cases.filter((c) => meets(c.minimum[g])))),
  }
}

export function experiment({ world }: { world: World }) {
  const areas = areasFor({ world })
  const grid = cuts.map((cut) => ({
    cut,
    results: policies.map((policy) => {
      const plan = grainPlan({ cut, rules: policy.rules })
      const run = grainRun({ world, plan })
      return { plan, ...assess({ areas, run }) }
    }),
  }))
  return { areas, covered: population(areas), grid }
}

/** Compare historical domestic use with the preceding observed baseline, independently by grain. */
export function analogues({ data }: { data: ReserveData }) {
  return Array.from({ length: 20 }, (_, i) => {
    const start = 2000 + i
    const cases = Object.entries(data.countries).flatMap(([iso, area]) => {
      const levels = grainMap((g) => (area[g] ?? []).filter((r) => r.year >= start && r.year <= start + 5).map((r) => r.use))
      if (eu27.includes(iso) || !grains.every((g) => levels[g].length === 6 && levels[g][0] > 0)) return []
      const hits = grainMap((g) => levels[g].slice(3).every((use) => 100 * use <= 80 * levels[g][0]))
      return [{ iso, hits, all: grains.every((g) => hits[g]) }]
    })
    return {
      start,
      n: cases.length,
      all: cases.filter((c) => c.all).map((c) => c.iso),
      byGrain: grainMap((g) => cases.filter((c) => c.hits[g]).length),
    }
  })
}
