import type { Scene } from './story.ts'
import type { Location } from '../atlas/format.ts'
export type Place = Location & { pop?: number[]; income?: number[]; diet?: number[] }
export type Channel = { code: string; origin: string; total: number; buyers: [string, number, number][] }
export type Atlas = {
  places: Record<string, Place>
  goods: Record<string, string>
  markets: Record<string, string>
  routes: Record<string, Channel>
}
export type Annual = { income?: number; diet?: number; pop?: number; flow?: number; share?: number }
export type Result = {
  year: number
  source?: number
  rows: Record<string, Annual>
  both: number
  income: number
  diet: number
  sample: number
  people: number
  eligible: number
  pop: number
  channel?: Channel
}
export const first = 2026
export const final = 2050
export const numberOfRuns = 4096
/** Deterministic Mulberry32. An offset selects one of seven consecutive pairs of years. */
export function sample({ seed }: { seed: number }) {
  let a = seed
  const years: number[] = []
  for (let j = 0; j < 12; j++) {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    const i = 2 * Math.floor((7 * ((t ^ (t >>> 14)) >>> 0)) / 4294967296)
    years.push(2011 + i, 2012 + i)
  }
  return years
}
export function populationAt({ place, year }: { place: Place; year: number }) {
  if (!place.pop) return
  const i = year <= 2030 ? 0 : year <= 2040 ? 1 : 2
  const a = [2024, 2030, 2040][i],
    b = [2030, 2040, 2050][i]
  return Math.round(place.pop[i] + ((place.pop[i + 1] - place.pop[i]) * (year - a)) / (b - a))
}
export function frame({ atlas, scene, source }: { atlas: Atlas; scene?: Scene; source?: number }): Result {
  const year = scene?.year ?? first
  const channel = scene ? atlas.routes[scene.iso + scene.measure] : undefined
  const rows: Record<string, Annual> = {}
  let sample = 0,
    both = 0,
    people = 0,
    eligible = 0,
    income = 0,
    diet = 0,
    pop = 0
  for (const p of Object.values(atlas.places)) {
    const r: Annual = { pop: populationAt({ place: p, year }) }
    pop += r.pop ?? 0
    if (source) {
      r.income = p.income?.[source - 2011]
      r.diet = p.diet?.[source - 2011]
      if (scene?.iso === p.iso) {
        if (scene.measure === 'income' && r.income !== undefined) r.income = scene.change
        if (scene.measure === 'diet' && r.diet !== undefined) r.diet = scene.change
      }
      if (r.income !== undefined && r.diet !== undefined) {
        sample++
        eligible += r.pop ?? 0
        if (r.income <= -5) income++
        if (r.diet <= -5) diet++
        if (r.income <= -5 && r.diet <= -5) {
          both++
          people += r.pop ?? 0
        }
      }
    }
    rows[p.iso] = r
  }
  if (channel && scene)
    for (const [buyer, amount, total] of channel.buyers) {
      if (rows[buyer]) {
        rows[buyer].flow = (amount * scene.change) / 100
        rows[buyer].share = (amount * scene.change) / total
      }
    }
  return { year, source, channel, rows, both, people, eligible, sample, income, diet, pop }
}
export function simulate({ atlas, scenes, seed }: { atlas: Atlas; scenes: Scene[]; seed: number }) {
  const years = sample({ seed })
  return [frame({ atlas }), ...scenes.map((scene, i) => frame({ atlas, scene, source: years[i] }))]
}
/** Draw whole pairs with replacement. Separate from any fictional interventions. */
export function stressRuns({ places }: { places: Place[] }) {
  const counts = Array.from(
    { length: 14 },
    (_, i) => places.filter((p) => p.income && p.diet && p.income[i] <= -5 && p.diet[i] <= -5).length,
  )
  const runs = Array.from({ length: numberOfRuns }, (_, i) => {
    const years = sample({ seed: i + 1 })
    const joint = years.map((y) => counts[y - 2011])
    return { seed: i + 1, peak: Math.max(...joint), sum: joint.reduce((s, n) => s + n, 0) }
  })
  return { counts, runs }
}

/** Ways to draw each total in a uniform independent replay of whole two-year blocks. */
export function replayTotals({ counts, draws = 12 }: { counts: number[]; draws?: number }) {
  if (!counts.length || counts.length % 2 || counts.some((n) => !Number.isSafeInteger(n) || n < 0) || !Number.isInteger(draws) || draws < 0)
    throw new RangeError('Expected counts in pairs and a nonnegative draw count')
  const blocks = counts.flatMap((n, i) => (i % 2 === 0 ? [n + counts[i + 1]] : []))
  if (!Number.isSafeInteger(blocks.length ** draws)) throw new RangeError('Too many sequences for integer arithmetic')
  let ways = [1]
  for (let i = 0; i < draws; i++) {
    const next = Array<number>(ways.length + Math.max(...blocks)).fill(0)
    for (const block of blocks) for (const [total, number] of ways.entries()) next[total + block] += number
    ways = next
  }
  return ways
}
