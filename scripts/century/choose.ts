import { readFileSync, writeFileSync } from 'node:fs'

/**
 * Chooses the futures that are written out in full, so that nobody picks the ones that flatter the engine.
 * The first futures of the ensemble are sorted into groups of alike centuries (k-medoids on life score, gap between the best and the worst
 * runs of a century, income, warming, people, wars, dead and ending), and the most typical future of each group is written.
 * node --experimental-strip-types scripts/century/choose.ts [groups, 16] [among, 2000]
 */
const groups = Number(process.argv[2] ?? 16), among = Number(process.argv[3] ?? 2000)
type Futures = Record<'living' | 'low' | 'high' | 'income' | 'warming' | 'people' | 'dead' | 'wars', number[]> & { first: number; ending: string[] }
const futures = JSON.parse(readFileSync('src/data/century/futures.json', 'utf8')) as Futures
const count = Math.min(among, futures.living.length)
const columns = [futures.living, futures.living.map((_, at) => futures.high[at] - futures.low[at]), futures.income.map(Math.log), futures.warming, futures.people, futures.wars.map((value) => Math.log(1 + value)), futures.dead.map((value) => Math.log(1 + value))].map((column) => {
  const values = column.slice(0, count), sorted = [...values].sort((a, b) => a - b)
  // Middle and width from the ranks, so that a few extreme futures do not flatten the rest; the extremes stay within four widths.
  const middle = sorted[Math.floor(count / 2)], width = Math.max(1e-6, (sorted[Math.floor(count * 0.84)] - sorted[Math.floor(count * 0.16)]) / 2)
  return values.map((value) => Math.max(-4, Math.min(4, (value - middle) / width)))
})
const away = (a: number, b: number): number => Math.sqrt(columns.reduce((sum, column) => sum + (column[a] - column[b]) ** 2, 0) + (futures.ending[a] === futures.ending[b] ? 0 : 4))
const all = Array.from({ length: count }, (_, at) => at)
const nearest = (at: number, centres: number[]): number => centres.reduce((best, centre, k) => (away(at, centre) < away(at, centres[best]) ? k : best), 0)
// The first centre is the future nearest to the middle of them all; each next one is the future furthest from the centres so far.
const centres = [all.reduce((best, at) => (columns.reduce((sum, column) => sum + column[at] ** 2, 0) < columns.reduce((sum, column) => sum + column[best] ** 2, 0) ? at : best), 0)]
while (centres.length < groups) centres.push(all.reduce((best, at) => (away(at, centres[nearest(at, centres)]) > away(best, centres[nearest(best, centres)]) ? at : best), 0))
for (let round = 0; round < 30; round++) {
  const members: number[][] = centres.map(() => [])
  for (const at of all) members[nearest(at, centres)].push(at)
  let moved = false
  members.forEach((group, k) => {
    const total = (at: number): number => group.reduce((sum, other) => sum + away(at, other), 0)
    // Half of the group is enough to try as its centre when it is large.
    const best = group.filter((_, i) => group.length < 200 || i % 2 === 0).reduce((found, at) => { const value = total(at); return value < found.value ? { at: at, value: value } : found }, { at: centres[k], value: total(centres[k]) })
    if (best.at !== centres[k]) { centres[k] = best.at; moved = true }
  })
  if (!moved) break
}
const sizes = centres.map((_, k) => all.filter((at) => nearest(at, centres) === k).length)
const chosen = centres.map((at, k) => ({ seed: futures.first + at, alike: sizes[k], ending: futures.ending[at], living: futures.living[at] / 1000, people: futures.people[at], warming: futures.warming[at] / 100, income: futures.income[at] * 100, wars: futures.wars[at], dead: futures.dead[at] * 10000 })).sort((a, b) => b.alike - a.alike)
console.table(chosen)
writeFileSync('src/data/century/chosen.json', `${JSON.stringify({ among: count, groups: chosen.map(({ seed, alike }) => ({ seed: seed, alike: alike })) })}\n`)
