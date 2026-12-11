import type { Point } from './format.ts'

type Inputs = {
  highIncome: Point[]
  consumption: Point[]
  population: Point[]
  energyTJ: Record<number, number>
  population2100: number
}

export const goal = { fraction: 0.9, multiple: 5, reference: 2025, year: 2100 } as const

/** Minimum world mean under a per-person floor. Assume all remaining consumption is nonnegative. */
export function abundance({ highIncome, consumption, population, energyTJ, population2100 }: Inputs) {
  const high = new Map(highIncome)
  const people = new Map(population)
  const years = consumption
    .flatMap(([year, mean]) => {
      const rich = high.get(year)
      const n = people.get(year)
      const energy = energyTJ[year]
      if (year > goal.reference || rich == null || n == null || energy == null) return []
      if (![mean, rich, n, energy].every((v) => Number.isFinite(v) && v > 0)) throw new Error('Invalid abundance inputs')
      const total = n * mean
      // MJ per constant international dollar. 1 TJ = 1,000,000 MJ.
      return [{ year, mean, rich, n, total, energy, intensity: (energy * 1e6) / total }]
    })
    .sort((a, b) => a.year - b.year)
  const base = years.at(-1)
  const first = years[0]
  if (!base || !first || first.year >= base.year || !Number.isFinite(population2100) || population2100 <= 0) {
    throw new Error('Need positive population and at least two common years')
  }
  const elapsed = base.year - first.year
  const remaining = goal.year - base.year
  const target = goal.multiple * base.rich
  const floor = goal.fraction * target
  const ratio = floor / base.mean
  const annualGrowth = ratio ** (1 / remaining) - 1
  const historicalGrowth = (base.mean / first.mean) ** (1 / elapsed) - 1
  const historicalIntensity = (base.intensity / first.intensity) ** (1 / elapsed) - 1
  const totalRatio = (ratio * population2100) / base.n
  const breakEven = (1 / totalRatio) ** (1 / remaining) - 1
  const scenarios = [
    { label: 'Unchanged intensity', change: 0 },
    { label: `${first.year}–${base.year} pace`, change: historicalIntensity },
    { label: `Hold energy at ${base.year} use`, change: breakEven },
  ].map(({ label, change }) => {
    const energyRatio = totalRatio * (1 + change) ** remaining
    return { label, change, energyRatio, energyEJ: (energyRatio * base.energy) / 1e6 }
  })
  return {
    years,
    base,
    first,
    elapsed,
    remaining,
    target,
    floor,
    ratio,
    annualGrowth,
    historicalGrowth,
    historicalIntensity,
    population2100,
    totalRatio,
    breakEven,
    scenarios,
  }
}
