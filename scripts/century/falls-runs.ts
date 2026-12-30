import { writeFileSync } from 'node:fs'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { century, type Response } from '../../src/model/century/engine.ts'
import type { Work } from '../../src/model/century/jobs.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { share } from './pool.ts'

/**
 * The democracies of the engine, read as `depressions.py` reads the record: score and income at the start, work and output lost within four years, and whether the democracy fell within ten.
 * nice node --experimental-strip-types scripts/century/falls-runs.ts <runs> <workers> <file> <from> <first starts, by commas> [work] [assumption]
 */
type Task = { seed: number; from: number; starts: number[]; work: Work; response: Response }
/** Seed, country, start, score, income, rise of the share out of work within four years, logarithm of the output lost, fell, rise of the share out of work within eight years. */
export type Row = [number, string, number, number, number, number, number, number, number]
const setups = new Map<number, ReturnType<typeof loadSetup>>()

function rowsOf({ seed, from, starts, work, response }: Task): Row[] {
  if (!setups.has(from)) setups.set(from, loadSetup({ from: from }))
  const setup = setups.get(from)!, { jobs } = setup, idle = new Map<string, number>()
  const run = century({ setup: setup, seed: seed, to: Math.max(...starts) + 10, quiet: true, work: work, response: response, watch: ({ year, when, countries }) => {
    if (when === 'end' && jobs) for (const c of countries) idle.set(`${c.iso3} ${year}`, jobs.places[c.iso3].office * c.idle.desks + (1 - jobs.places[c.iso3].office) * c.idle.hands)
  } })
  const n = run.ids.length, last = run.stopped ?? Infinity
  return starts.filter((start) => start + 10 < last).flatMap((start) => run.ids.flatMap((iso3, at): Row[] => {
    const of = (series: Float32Array, year: number): number => series[(year - run.from) * n + at], years = (count: number): number[] => Array.from({ length: count }, (_, k) => start + k)
    const score = of(run.series.libdem, start), income = of(run.series.gdp, start)
    if (score < 0.35) return []
    const out = (year: number): number => idle.get(`${iso3} ${year}`) ?? 0
    const rise = (span: number): number => Number((Math.max(...years(span + 1).map(out)) - out(start)).toFixed(4)), drop = Math.log(income / Math.min(...years(5).map((year) => of(run.series.gdp, year))))
    return [[seed, iso3, start, Number(score.toFixed(3)), Math.round(income), rise(4), Number(drop.toFixed(4)), Number(Math.min(...years(11).slice(1).map((year) => of(run.series.libdem, year))) <= score - 0.12), rise(8)]]
  }))
}

if (!isMainThread) parentPort!.on('message', (task: Task) => parentPort!.postMessage(rowsOf(task)))
else {
  const [runs, crew, file, from, starts] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4], Number(process.argv[5]), process.argv[6].split(',').map(Number)]
  const pool = Array.from({ length: crew }, () => new Worker(new URL(import.meta.url)))
  const tasks: Task[] = Array.from({ length: runs }, (_, k) => ({ seed: 1 + k, from: from, starts: starts, work: (process.argv[7] ?? 'drawn') as Work, response: (process.argv[8] ?? 'severe') as Response }))
  writeFileSync(file, JSON.stringify((await share<Task, Row[]>({ pool: pool, tasks: tasks, name: `${from}`, began: Date.now() })).flat()))
  await Promise.all(pool.map((worker) => worker.terminate()))
}
