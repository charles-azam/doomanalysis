import { expand } from './editions.ts'
import { season } from './solve.ts'
import { calendar, type World, type Plan, type Season } from './types.ts'
import type { Grain } from '../atlas/reserves.ts'
export type Trial = { world: World; plan: Plan; alternative: Plan; market: Grain }
export type Difference = { seed: number; current: number; alternative: number; peak: number; peakChange: number }
export type Matrix = Record<string, Difference[]>
export type Message = { progress: number; matrix?: Matrix }
function branch({ world, plan, market }: { world: World; plan: Plan; market: Grain }) {
  const { shocks, rules } = expand({ plan, world })
  // The lagged urea input is independent of every harvest calendar.
  const urea: Season[] = []
  if (rules.fertilizer) for (const year of calendar) urea.push(season({ book: world.books.urea, world, year, shocks, rules }))
  return (seed: number) => {
    const path: Season[] = []
    for (const [i, year] of calendar.entries())
      path.push(season({ book: world.books[market], world, year, seed, shocks, rules, previous: path.at(-1), urea: urea[i - 1] }))
    return path
  }
}
export function compareCalendars({ trial, seeds, progress }: { trial: Trial; seeds: number[]; progress?: (n: number) => void }): Matrix {
  const { world, plan, alternative, market } = trial
  const before = branch({ world, plan, market }),
    after = branch({ world, plan: alternative, market })
  const matrix: Matrix = {}
  for (const [i, seed] of seeds.entries()) {
    const a = before(seed),
      b = after(seed)
    for (const iso of Object.keys(world.books[market].nodes)) {
      const d: Difference = { seed, current: 0, alternative: 0, peak: calendar[0], peakChange: 0 }
      for (const [j, year] of calendar.entries()) {
        const left = a[j].rows[iso].shortfall,
          right = b[j].rows[iso].shortfall
        d.current += left
        d.alternative += right
        if (Math.abs(right - left) > Math.abs(d.peakChange)) {
          d.peakChange = right - left
          d.peak = year
        }
      }
      ;(matrix[iso] ??= []).push(d)
    }
    progress?.(i + 1)
  }
  return matrix
}
export const effect = (r: Difference) => r.alternative - r.current
export const sign = (r: Difference) => (Math.abs(effect(r)) <= 0.01 ? 0 : Math.sign(effect(r)))
