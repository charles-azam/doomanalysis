import { readFileSync, writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { free, freed, kinds, taughtBy, type Kind, type Recalibrated, type Seen } from '../../src/model/century/recalibrated.ts'
import { valueOf, type History } from '../../src/model/century/replay.ts'
import { stamped } from './stamp.ts'

/**
 * Could what is wrong with the chances of conflict have been learned beforehand? Each start from 1990 on is corrected by the level and the slope that would have suited all the starts at least ten years older,
 * each of them stopped in the first year of the start that learns, and scored on what came after. Done for new conflicts and for wars. Then the countries both rich and free are counted alone,
 * and how many countries were expected to become democracies: the wave after 1989 is the largest thing that the old starts missed.
 * node --experimental-strip-types scripts/century/recalibrate.ts [runs, 400] [workers, 2]: writes src/data/century/recalibrated.json
 */
const history = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as History, end = 2025
const starts = [1980, 1985, 1990, 1995, 2000, 2005, 2010]

type Answer = { rows: Seen[]; becoming: Recalibrated['becoming'][number] }
/** A score of 0.5 on the liberal democracy index, as in ensemble.ts. */
const democracy = 0.5
/** Each country that was a state at the start and not yet in what is asked: the first year of it in every run, and on the record. */
function seen({ from, runs }: { from: number; runs: number }): Answer {
  const setup = loadSetup({ from: from }), levels = { conflict: 0, war: 1 } as const satisfies Record<Kind, number>
  const states = setup.start.countries.map((country, at) => ({ country: country, at: at })).filter(({ country }) => country.since === undefined)
  const first = (over: number, at: (year: number) => number): number => { for (let year = from + 1; year <= end; year++) if (at(year) > over) return year; return 0 }
  const rows = kinds.flatMap((kind) => states.filter(({ country }) => country.civil <= levels[kind]).map(({ country, at }) => ({
    at: at, kind: kind, iso3: country.iso3, from: from, runs: [] as number[], free: country.gdp > free.income && country.libdem > free.freedom,
    came: first(levels[kind], (year) => valueOf({ history: history, iso3: country.iso3, name: 'civil', year: year }) ?? 0),
  })))
  const scored = (iso3: string, year: number): number => valueOf({ history: history, iso3: iso3, name: 'libdem', year: year }) ?? 0
  const closed = setup.start.countries.map((country, at) => ({ country: country, at: at })).filter(({ country }) => country.libdem < democracy)
  let became = 0
  for (let seed = 1; seed <= runs; seed++) {
    const { series, ids } = century({ setup: setup, seed: seed, to: end, quiet: true })
    for (const row of rows) row.runs.push(first(levels[row.kind], (year) => series.civil[(year - from) * ids.length + row.at]))
    for (const { at } of closed) became += Number(first(democracy - 1e-6, (year) => series.libdem[(year - from) * ids.length + at]) > 0)
  }
  return {
    rows: rows.map(({ at: _, ...row }) => row),
    becoming: { from: from, countries: closed.length, expected: Number((became / runs).toFixed(1)), came: closed.filter(({ country }) => first(democracy - 1e-6, (year) => scored(country.iso3, year)) > 0).length },
  }
}

if (!isMainThread) parentPort?.postMessage(seen(workerData as { from: number; runs: number }))
else {
  const runs = Number(process.argv[2] ?? 400), workers = Number(process.argv[3] ?? 2), left = [...starts], all: Seen[] = [], becoming: Answer['becoming'][] = []
  const ask = (from: number): Promise<Answer> => new Promise((resolve, reject) => { const worker = new Worker(new URL(import.meta.url), { workerData: { from: from, runs: runs } }); worker.on('message', resolve); worker.on('error', reject) })
  await Promise.all(Array.from({ length: workers }, async () => { for (let from = left.shift(); from !== undefined; from = left.shift()) { const answer = await ask(from); all.push(...answer.rows); becoming.push(answer.becoming) } }))
  const made: Recalibrated = { runs: runs, taught: starts.flatMap((on) => kinds.flatMap((kind) => { const row = taughtBy({ rows: all, on: on, kind: kind, end: end }); return row === null ? [] : [row] })), free: { ...free, starts: starts.length, ...freed({ rows: all, end: end }) }, becoming: becoming.sort((a, b) => a.from - b.from) }
  writeFileSync('src/data/century/recalibrated.json', `${JSON.stringify(made, null, 1)}\n`)
  stamped({ results: ['recalibrated.json'], of: 'past' })
  console.log(JSON.stringify(made))
}
