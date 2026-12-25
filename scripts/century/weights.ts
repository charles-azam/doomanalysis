import { writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { drawsOf } from '../../src/model/century/draws.ts'
import { century } from '../../src/model/century/engine.ts'
import { outcomeOf } from '../../src/model/century/hinge.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { withDead } from '../../src/model/century/measure.ts'
import type { Century, Setup } from '../../src/model/century/setup.ts'
import { groups, outcomes, type Weights } from '../../src/model/century/weights-file.ts'
import { stamped } from './stamp.ts'

/**
 * What the outcome of a century rests on. Every future is run again with one group of its chances taken from another future; half the mean
 * squared change over the variance is the share of the spread that would remain if all but that group were known (the total Sobol index, Jansen's estimator).
 * The variance is that of both samples together: the futures as they came and the same futures with that group swapped. Taken from the futures as they came alone,
 * it misses the rare centuries that stop only after the swap, and shares pass 1. The shares sum to more than 1 where groups act together.
 * node --experimental-strip-types scripts/century/weights.ts [futures, 1000] [workers, 3]
 */
const resamples = 1000
const read = (run: Century): number[] => {
  const last = run.world[run.world.length - 1], n = run.ids.length, end = outcomeOf({ run: run })
  let wars = 0
  for (let at = n; at < run.series.civil.length; at++) wars += Number(run.series.civil[at] === 2)
  return [withDead({ life: end.living, dead: end.dead, people: end.people }), Math.log(end.income), end.people / 1e9, last.warming, Math.log(1 + end.dead), wars, Number(run.stopped !== null)]
}
type Part = { setup: Setup; first: number; count: number; futures: number }
/** For each future its own outcomes first, then those with each group swapped. */
if (!isMainThread) {
  const { setup, first, count, futures } = workerData as Part
  parentPort?.postMessage(Array.from({ length: count }, (_, k) => {
    const seed = first + k
    return [read(century({ setup: setup, seed: seed, to: 2100 })), ...groups.map((group) => read(century({ setup: setup, seed: seed, to: 2100, swap: { seed: seed + futures * 7, takes: group.takes } })))]
  }))
} else {
  const futures = Number(process.argv[2] ?? 1000), workers = Number(process.argv[3] ?? 3)
  const began = Date.now(), setup = loadSetup({ from: 2025 })
  const rows = (await Promise.all(Array.from({ length: workers }, (_, w) => {
    const first = 1 + Math.floor((w * futures) / workers), count = Math.floor(((w + 1) * futures) / workers) - Math.floor((w * futures) / workers)
    return new Promise<number[][][]>((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url), { workerData: { setup: setup, first: first, count: count, futures: futures } satisfies Part })
      worker.on('message', resolve)
      worker.on('error', reject)
    })
  }))).flat()
  const draws = drawsOf({ seed: 1 })
  const everyone = rows.map((_, at) => at)
  /** The futures drawn again with replacement, the same ones for every group and outcome. */
  const again = Array.from({ length: resamples }, (_, b) => everyone.map((at) => Math.floor(draws.uniform('bootstrap', at, b) * rows.length)))
  const shareOf = ({ o, g, picked, lasting }: { o: number; g: number; picked: number[]; lasting: boolean }): number => {
    let sum = 0, squares = 0, changes = 0, kept = 0
    for (const at of picked) {
      if (lasting && (rows[at][0][outcomes.length] === 1 || rows[at][g + 1][outcomes.length] === 1)) continue
      kept++
      const a = rows[at][0][o], b = rows[at][g + 1][o]
      sum += a + b; squares += a * a + b * b; changes += (a - b) ** 2
    }
    const count = 2 * kept, variance = squares / count - (sum / count) ** 2
    return variance < 1e-12 ? 0 : changes / count / variance
  }
  const round = (value: number): number => Number(value.toFixed(3))
  const sharesOf = ({ lasting }: { lasting: boolean }): Weights['outcomes'] => Object.fromEntries(outcomes.map((outcome, o) => [outcome, groups.map((group, g) => {
    const spread = again.map((picked) => shareOf({ o: o, g: g, picked: picked, lasting: lasting })).sort((a, b) => a - b)
    return { id: group.id, name: group.name, share: round(shareOf({ o: o, g: g, picked: everyone, lasting: lasting })), low: round(spread[Math.floor(0.05 * resamples)]), high: round(spread[Math.floor(0.95 * resamples)]) }
  }).sort((a, b) => b.share - a.share)])) as Weights['outcomes']
  const weights: Weights = { futures: futures, outcomes: sharesOf({ lasting: false }), stopped: round(rows.filter((row) => row[0][outcomes.length] === 1).length / rows.length), lasting: sharesOf({ lasting: true }) }
  writeFileSync(new URL('../../src/data/century/weights.json', import.meta.url), `${JSON.stringify(weights)}\n`)
  stamped({ results: ['weights.json'] })
  const percent = (value: number): string => (100 * value).toFixed(0)
  for (const part of ['outcomes', 'lasting'] as const) for (const outcome of outcomes) console.log(part, outcome.padEnd(8), weights[part][outcome].map((entry) => `${entry.id} ${percent(entry.share)}% (${percent(entry.low)}–${percent(entry.high)})`).join('  '))
  console.log(`${rows.length * (groups.length + 1)} runs in ${Math.round((Date.now() - began) / 1000)} s`)
}
