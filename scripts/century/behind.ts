import { writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { pairOf, type Counted } from '../../src/model/century/behind-file.ts'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import type { Century } from '../../src/model/century/setup.ts'
import { stamped } from './stamp.ts'

/**
 * Counts how often each pair of states fights, each country starves and each is struck by a great disaster, for the panel that says why something happened: behind.json.
 * nice node --experimental-strip-types scripts/century/behind.ts [futures, 1000] [workers, 2]
 */
const years = [2030, 2040, 2050, 2060, 2070, 2080, 2090, 2100], dead = [1000, 3000, 10_000, 30_000, 100_000, 200_000]
type Table = Record<string, number[]>
type Tables = Record<'fights' | 'wars' | 'famines' | 'disasters', Table>

/** Adds one future to the tables: the year of the first of each thing, and the largest of each disaster. */
function count({ run, tables }: { run: Century; tables: Tables }): void {
  const first = { fights: new Map<string, number>(), wars: new Map<string, number>(), famines: new Map<string, number>() }, worst = new Map<string, number>()
  const saw = (table: Map<string, number>, id: string, year: number): void => { if (!table.has(id)) table.set(id, year) }
  for (const event of run.events) {
    if (event.detail === 'known') continue
    if (event.type === 'clash' || event.type === 'interstate-war') saw(first.fights, pairOf({ places: event.places }), event.year)
    if (event.type === 'interstate-war' || event.type === 'interstate-rise') saw(first.wars, pairOf({ places: event.places }), event.year)
    if (event.type === 'famine') saw(first.famines, event.places[0], event.year)
    if (event.type === 'hazard' && event.about?.startsWith('great-')) { const id = `${event.about.slice(6)}:${event.places[0]}`; worst.set(id, Math.max(worst.get(id) ?? 0, event.size ?? 0)) }
  }
  for (const name of ['fights', 'wars', 'famines'] as const) for (const [id, year] of first[name]) { const row = (tables[name][id] ??= years.map(() => 0)); years.forEach((until, k) => { row[k] += Number(year <= until) }) }
  for (const [id, size] of worst) { const row = (tables.disasters[id] ??= dead.map(() => 0)); dead.forEach((least, k) => { row[k] += Number(size >= least) }) }
}
const empty = (): Tables => ({ fights: {}, wars: {}, famines: {}, disasters: {} })

if (!isMainThread) {
  const { first, futures } = workerData as { first: number; futures: number }
  const setup = loadSetup({ from: 2025 }), tables = empty()
  for (let k = 0; k < futures; k++) count({ run: century({ setup: setup, seed: first + k, to: 2100 }), tables: tables })
  parentPort?.postMessage(tables)
} else {
  const futures = Number(process.argv[2] ?? 1000), workers = Number(process.argv[3] ?? 2)
  const parts = await Promise.all(Array.from({ length: workers }, (_, w) => {
    const first = Math.floor((w * futures) / workers), last = Math.floor(((w + 1) * futures) / workers)
    return new Promise<Tables>((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url), { workerData: { first: 1 + first, futures: last - first } })
      worker.on('message', resolve)
      worker.on('error', reject)
    })
  }))
  /** One table of all the parts, in the order of the alphabet, without what fewer than one future in 200 holds. */
  const all = (name: keyof Tables): Table => {
    const sum: Table = {}
    for (const part of parts) for (const [id, row] of Object.entries(part[name])) sum[id] = row.map((value, k) => value + (sum[id]?.[k] ?? 0))
    return Object.fromEntries(Object.entries(sum).filter(([, row]) => Math.max(...row) >= futures / 200).sort(([a], [b]) => (a < b ? -1 : 1)))
  }
  const counted: Counted = { futures: futures, years: years, fights: all('fights'), wars: all('wars'), famines: all('famines'), dead: dead, disasters: all('disasters') }
  writeFileSync('src/data/century/behind.json', `${JSON.stringify(counted)}\n`)
  stamped({ results: ['behind.json'] })
  console.log(`${futures} futures: ${Object.keys(counted.fights).length} pairs that fight, ${Object.keys(counted.famines).length} countries with a famine, ${Object.keys(counted.disasters).length} disasters of a country, in src/data/century/behind.json`)
}
