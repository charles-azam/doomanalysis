import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { parseArgs } from 'node:util'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { behind } from './behind.ts'
import { countries } from './countries.ts'
import { arms, type Arm, type Batch, type Counter, type Look } from './counter.ts'
import { drawn, spread } from './ensemble.ts'
import { ends } from './ends.ts'
import { levels, spared } from './levels.ts'
import { marks } from './marks.ts'
import { parts } from './parts.ts'
import { share } from './pool.ts'
import { stamped, type Made } from './stamp.ts'
import { worst } from './worst.ts'

/**
 * Plays the futures of the site once and hands each to every script that counts something on them:
 * ensemble.ts (futures.json, spread.json, middle.json), countries.ts (ahead.json), levels.ts, ends.ts, parts.ts, behind.ts, marks.ts (telling/shares.json) and worst.ts.
 * nice node --experimental-strip-types scripts/century/pass.ts [--futures 10000] [--workers 7] [--folder src/data/century] [--only levels,ends]
 * Two more are asked for by name: `spared` for levels-without.json, the levels without the slow dangers, and `drawn` for middle-drawn.json, the futures by which growth was set.
 * One future takes about two seconds of one core, and the first eight counts play 40,000.
 */
const counters = { spread: spread, countries: countries, levels: levels, ends: ends, parts: parts, behind: behind, marks: marks, worst: worst, spared: spared, drawn: drawn }
type Name = keyof typeof counters
/** The parts of each count are its own: only its `write` reads them. */
const counterOf = (name: Name): Counter<unknown> => counters[name] as Counter<unknown>
const step = 25
type Given = { chosen: Name[]; futures: number }

if (!isMainThread) {
  const { chosen, futures } = workerData as Given, setup = loadSetup({ from: 2025 }), bare = { ...setup, tuned: { ...setup.tuned, outlooks: [] } }
  const open = chosen.map((name) => ({ name: name, needs: counterOf(name).needs(futures), ...counterOf(name).open({ setup: setup }) }))
  parentPort!.on('message', (batch: Batch | 'parts') => {
    if (batch === 'parts') { parentPort!.postMessage(Object.fromEntries(open.map(({ name, part }) => [name, part()]))); return }
    const { arm, first, count } = batch, asked = open.filter(({ needs }) => first <= (needs[arm] ?? 0)).map(({ start }) => start(batch))
    for (let seed = first; seed < first + count; seed++) {
      let looks: Look[] = []
      const run = century({ setup: arm === 'bare' ? bare : setup, seed: seed, to: 2100, ...arms[arm], ...(arm === 'severe' ? { watch: ({ countries: all }) => { looks = all.map(({ at, safe, fear }) => ({ at: at, safe: safe, fear: fear })) } } : {}) })
      for (const add of asked) add({ run: run, seed: seed, looks: looks })
    }
    parentPort!.postMessage(null)
  })
} else {
  const { values: options } = parseArgs({ options: { futures: { type: 'string', default: '10000' }, workers: { type: 'string', default: '7' }, folder: { type: 'string', default: 'src/data/century' }, only: { type: 'string', default: 'spread,countries,levels,ends,parts,behind,marks,worst' } } })
  const chosen = options.only.split(',') as Name[], futures = Math.ceil(Number(options.futures) / step) * step, began = Date.now()
  const needs = chosen.map((name) => counterOf(name).needs(futures))
  const batches = (Object.keys(arms) as Arm[]).flatMap((arm) => Array.from({ length: Math.ceil(Math.max(...needs.map((need) => need[arm] ?? 0)) / step) }, (_, k): Batch => ({ arm: arm, first: 1 + k * step, count: step })))
  const pool = Array.from({ length: Number(options.workers) }, () => new Worker(new URL(import.meta.url), { workerData: { chosen: chosen, futures: futures } satisfies Given }))
  await share<Batch, null>({ pool: pool, tasks: batches, name: 'pass', began: began })
  const found = await Promise.all(pool.map((worker) => new Promise<Record<Name, unknown>>((resolve, reject) => { worker.removeAllListeners(); worker.on('message', resolve); worker.on('error', reject); worker.postMessage('parts') })))
  await Promise.all(pool.map((worker) => worker.terminate()))
  const setup = loadSetup({ from: 2025 })
  for (const name of chosen) {
    const made: Made = name === 'drawn' ? 'drawn' : 'ahead', files = counterOf(name).write({ parts: found.map((part) => part[name]), futures: futures, folder: options.folder, setup: setup })
    if (options.folder === 'src/data/century') stamped({ results: files, of: made })
    console.log(`${name}: ${files.join(', ')}`)
  }
  console.log(`${batches.length * step} futures in ${Math.round((Date.now() - began) / 1000)} s`)
}
