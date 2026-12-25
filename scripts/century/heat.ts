import { writeFileSync } from 'node:fs'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import type { Century } from '../../src/model/century/setup.ts'
import { stamped } from './stamp.ts'

/**
 * What the cost of warming takes from the world's income in 2100: each future is run a second time with a cost of nothing for each degree, and the two are compared.
 * Futures that a machine or a war stops are left out. Writes src/data/century/heat.json, which the guide reads.
 * nice node --experimental-strip-types scripts/century/heat.ts [futures, 200] [file]
 */
export type Heat = {
  futures: number
  /** The share of futures that end richer with the cost than without it. */
  richer: number
  /** By warming in 2100: how many futures, their middle warming, and the share of income lost: one in ten under, middle, one in ten over. */
  bands: { from: number; to: number | null; futures: number; warming: number; lost: [number, number, number] }[]
}
const count = Number(process.argv[2] ?? 200), file = process.argv[3] ?? 'src/data/century/heat.json'
const setup = loadSetup({ from: 2025 }), free = { ...setup, numbers: { ...setup.numbers, 'damage-world': { low: 0, value: 0, high: 0 } } }
const at = (values: readonly number[], share: number): number => { const sorted = [...values].sort((a, b) => a - b); return Number(sorted[Math.floor(share * sorted.length)].toPrecision(4)) }
const income = (run: Century): number => { const last = run.world[run.world.length - 1]; return last.gdp / last.pop }

const pairs = Array.from({ length: count }, (_, k) => k + 1).flatMap((seed) => {
  const [run, without] = [setup, free].map((each) => century({ setup: each, seed: seed, to: 2100, quiet: true }))
  return run.stopped !== null || without.stopped !== null ? [] : [{ warming: run.world[75].warming, lost: 1 - income(run) / income(without) }]
})
const edges = [0, 2, 2.5, 3], bands = edges.flatMap((from, k): Heat['bands'] => {
  const to = edges[k + 1] ?? null, mine = pairs.filter((pair) => pair.warming >= from && (to === null || pair.warming < to))
  return mine.length === 0 ? [] : [{ from: from, to: to, futures: mine.length, warming: at(mine.map((pair) => pair.warming), 0.5), lost: [0.1, 0.5, 0.9].map((share) => at(mine.map((pair) => pair.lost), share)) as [number, number, number] }]
})
const heat: Heat = { futures: pairs.length, richer: Number((pairs.filter((pair) => pair.lost < 0).length / pairs.length).toFixed(4)), bands: bands }
writeFileSync(file, `${JSON.stringify(heat)}\n`)
stamped({ results: ['heat.json'] })
console.log(JSON.stringify(heat, null, 1))
