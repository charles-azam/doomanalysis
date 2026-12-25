import { readFileSync, writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { drawsOf } from '../../src/model/century/draws.ts'
import { century } from '../../src/model/century/engine.ts'
import { outcomeOf, type Outcome } from '../../src/model/century/hinge.ts'
import type { Average, Averages, Hinges } from '../../src/model/century/hinges-file.ts'
import { loadSetup, loadWords } from '../../src/model/century/load.ts'
import type { Setup } from '../../src/model/century/setup.ts'
import { report } from './hinges-report.ts'
import { share } from './pool.ts'
import { stamped } from './stamp.ts'

/**
 * What each of the strongest events of hinges.json changes on average. One history says little: luck long after the event can decide its end.
 * So the future is run again as it was up to and including the year of the event, with the luck of another seed after it, once with the event
 * and once without. Both have the same new luck, and the second keeps the world totals of the first. What is drawn once for a whole century stays.
 * Adds `average` to each event in hinges.json and writes research/century/hinges.md again.
 * node --experimental-strip-types scripts/century/hinges-average.ts [replays of each pair, 200] [workers, 4] [folder of hinges.json]
 */

type Task = { seed: number; year: number; removed: string[]; lucks: number[] }
type Pair = { with: Outcome; without: Outcome }
/** The seeds of the other luck lie far from those of the futures. */
const elsewhere = 1_000_000
/** The second half of a bell-curve draw is made at this distance from its year (draws.ts). */
const half = 100_003
const resamples = 2000

if (!isMainThread) {
  const setup = workerData as Setup
  // Null where the event no longer happens: the engine or its data has changed since hinges.json was written.
  parentPort?.on('message', ({ seed, year, removed, lucks }: Task) => parentPort?.postMessage(lucks.map((luck): Pair | null => {
    const swap = { seed: luck, takes: (_process: string, _place: string | number, at: number) => at % half > year }
    const run = century({ setup: setup, seed: seed, to: 2100, swap: swap })
    if (!run.events.some((event) => event.key === removed[0] && event.year === year)) return null
    return { with: outcomeOf({ run: run }), without: outcomeOf({ run: century({ setup: setup, seed: seed, to: 2100, swap: swap, removed: new Set(removed), scales: run.scales }) }) }
  })))
} else {
  const replays = Number(process.argv[2] ?? 200), workers = Number(process.argv[3] ?? 4), folder = process.argv[4]
  const began = Date.now(), setup = loadSetup({ from: 2025 }), path = `${folder ?? 'src/data/century'}/hinges.json`
  const hinges = JSON.parse(readFileSync(path, 'utf8')) as Hinges
  const pool = Array.from({ length: workers }, () => new Worker(new URL(import.meta.url), { workerData: setup }))
  const size = 5, batches = Math.ceil(replays / size)
  const tasks = hinges.strongest.flatMap((moment) => Array.from({ length: batches }, (_, at): Task => ({
    seed: moment.seed, year: moment.year, removed: moment.removed, lucks: Array.from({ length: Math.min(size, replays - at * size) }, (_, k) => elsewhere + at * size + k),
  })))
  const answers = await share<Task, (Pair | null)[]>({ pool: pool, tasks: tasks, name: 'pairs', began: began })
  await Promise.all(pool.map((worker) => worker.terminate()))

  const draws = drawsOf({ seed: 1 })
  const everyone = Array.from({ length: replays }, (_, at) => at)
  /** The pairs drawn again with replacement, the same ones for every event and figure. */
  const again = Array.from({ length: resamples }, (_, b) => everyone.map((at) => Math.floor(draws.uniform('bootstrap', at, b) * replays)))
  const round = (value: number): number => Number(value.toPrecision(3))
  const averageOf = ({ of }: { of: (picked: number[]) => number }): Average => {
    const spread = again.map(of).sort((a, b) => a - b)
    return { mean: round(of(everyone)), low: round(spread[Math.floor(0.05 * resamples)]), high: round(spread[Math.floor(0.95 * resamples)]) }
  }
  const averagesOf = ({ pairs, own }: { pairs: Pair[]; /** What the event changed in its own history, in millions of people. */ own: number }): Averages => {
    const mean = (value: (pair: Pair) => number): Average => { const values = pairs.map(value); return averageOf({ of: (picked) => picked.reduce((sum, at) => sum + values[at], 0) / picked.length }) }
    // Income is the average with the event over the average without it, so that a few ruined worlds do not swamp it.
    const total = (picked: number[], side: keyof Pair): number => picked.reduce((sum, at) => sum + pairs[at][side].income, 0)
    return {
      replays: pairs.length, living: mean((pair) => 100 * (pair.with.living - pair.without.living)), dead: mean((pair) => (pair.with.dead - pair.without.dead) / 1e6),
      income: averageOf({ of: (picked) => 100 * (total(picked, 'with') / total(picked, 'without') - 1) }), people: mean((pair) => (pair.with.people - pair.without.people) / 1e6),
      pull: mean((pair) => 100 * (pair.with.living - pair.without.living - (pair.with.dead - pair.without.dead) / pair.without.people)),
      fewer: Number((pairs.filter((pair) => pair.with.people < pair.without.people).length / pairs.length).toFixed(2)),
      again: pairs.filter((pair) => (Math.sign(own) * (pair.with.people - pair.without.people)) / 1e6 >= Math.abs(own) / 2).length,
    }
  }
  const strongest = hinges.strongest.map((moment, at) => {
    const pairs = answers.slice(at * batches, (at + 1) * batches).flat().filter((pair) => pair !== null)
    if (pairs.length < replays) { console.warn(`${moment.year} ${moment.label}, future ${moment.seed}: no longer happens. Run hinges.ts first.`); return { ...moment, average: undefined } }
    const average = averagesOf({ pairs: pairs, own: moment.people })
    console.log(`${moment.year} ${moment.label}, future ${moment.seed}: ${moment.people} million people in its own history, ${average.people.mean} on average (${average.people.low} to ${average.people.high}), as much again in ${average.again} of ${average.replays}`)
    return { ...moment, average: average }
  })
  const file: Hinges = { ...hinges, strongest: strongest }
  writeFileSync(path, `${JSON.stringify(file)}\n`)
  writeFileSync(`${folder ?? 'research/century'}/hinges.md`, report({ hinges: file, names: loadWords().names }))
  if (folder === undefined) stamped({ results: ['hinges-average'] })
  console.log(`${2 * replays * hinges.strongest.length} runs in ${Math.round((Date.now() - began) / 1000)} s`)
}
