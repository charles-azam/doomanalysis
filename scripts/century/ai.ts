import { writeFileSync } from 'node:fs'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { arms, turmoils, type AiCountry, type Arms, type AiFile, type Spread, type Turmoil } from '../../src/model/century/ai-file.ts'
import { century, responses, type Response } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import type { EventType, Setup } from '../../src/model/century/setup.ts'
import { share } from './pool.ts'
import { stamped } from './stamp.ts'

/**
 * The world of 2028, 2031 and 2036 if AI can do most people's work by the end of 2027: the same futures with every job kept, with the jobs gone, and with the jobs gone and graduates out of work who stir up unrest. Writes src/data/century/ai.json for the page.
 * nice node --experimental-strip-types scripts/century/ai.ts [futures, 10000] [workers, 7]
 */
const years = [2028, 2031, 2036], last = years[years.length - 1]
const kinds: Partial<Record<EventType, Turmoil>> = { coup: 'coup', 'coup-failed': 'coup', 'conflict-start': 'fight', 'war-start': 'fight', 'democracy-falls': 'fall', uprising: 'uprising' }
type Task = { response: Response; from: number; to: number }
/** One future: for each arm the count of each kind of turmoil by each year, and for each country what it has seen by the last. */
type One = { workers: number[]; out: number[]; counts: Arms<number[][]>; seen: Arms<Set<string>>; places: { out: number[][]; untaxed: number[][]; income: Record<'kept' | 'lost', number[][]> } }

function one({ setup, seed, response }: { setup: Setup; seed: number; response: Response }): One {
  const jobs = setup.jobs!.places
  const result: One = { workers: [], out: [], counts: { kept: [], lost: [], angry: [] }, seen: { kept: new Set(), lost: new Set(), angry: new Set() }, places: { out: [], untaxed: [], income: { kept: [], lost: [] } } }
  for (const arm of arms) {
    const failed = new Map<string, number>()
    const run = century({ setup: setup, seed: seed, to: last, response: response, work: arm === 'kept' ? 'kept' : 'assumed', calm: arm !== 'angry', watch: ({ year, when, countries }) => {
      if (when !== 'end') return
      for (const c of countries) if (c.debtYear === year && !failed.has(c.iso3)) failed.set(c.iso3, year)
      if (!years.includes(year) || arm === 'angry') return
      result.places.income[arm].push(countries.map((c) => Math.exp(c.mu)))
      if (arm === 'kept') return
      const out = countries.map((c) => { const { office } = jobs[c.iso3]; return office * c.idle.desks + (1 - office) * c.idle.hands })
      result.places.out.push(out); result.places.untaxed.push(countries.map((c) => c.untaxed))
      result.workers.push(countries.reduce((sum, c) => sum + c.pop * jobs[c.iso3].workers, 0)); result.out.push(countries.reduce((sum, c, at) => sum + c.pop * jobs[c.iso3].workers * out[at], 0))
    } })
    // The turmoil of 2027 is in both arms: AI takes the first jobs at its end.
    const met = run.events.flatMap((event) => { const kind = kinds[event.type]; return kind && event.detail !== 'known' && event.year > 2027 ? [{ kind: kind, iso3: event.places[0], year: event.year }] : [] })
    for (const [iso3, year] of failed) if (year > 2027) met.push({ kind: 'default', iso3: iso3, year: year })
    result.counts[arm] = turmoils.map((kind) => years.map((year) => met.filter((entry) => entry.kind === kind && entry.year <= year).length))
    for (const { kind, iso3 } of met) result.seen[arm].add(`${iso3}|${kind}`)
  }
  return result
}

const near = (value: number, digits = 3): number => Number(value.toPrecision(digits))
const mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length)
const spread = (values: number[]): Spread => { const row = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b); return [0.1, 0.5, 0.9].map((part) => near(row[Math.min(row.length - 1, Math.floor(part * row.length))])) as Spread }

if (!isMainThread) {
  const setup = loadSetup({ from: 2025 })
  parentPort!.on('message', ({ response, from, to }: Task) => parentPort!.postMessage(Array.from({ length: to - from + 1 }, (_, at) => one({ setup: setup, seed: from + at, response: response }))))
} else {
  const futures = Number(process.argv[2] ?? 10000), crew = Number(process.argv[3] ?? 7), step = 50, began = Date.now(), setup = loadSetup({ from: 2025 })
  const pool = Array.from({ length: crew }, () => new Worker(new URL(import.meta.url))), world = {} as AiFile['world'], countries: Record<string, AiCountry> = {}
  for (const response of responses) {
    const tasks: Task[] = Array.from({ length: Math.ceil(futures / step) }, (_, at) => ({ response: response, from: at * step + 1, to: Math.min(futures, (at + 1) * step) }))
    const all = (await share<Task, One[]>({ pool: pool, tasks: tasks, name: response, began: began })).flat()
    // A future that stops before a year has no figure for it.
    const by = (value: (entry: One) => number[]): Spread[] => years.map((_, at) => spread(all.map((entry) => value(entry)[at])))
    world[response] = {
      out: by((entry) => entry.out.map((people) => people / 1e6)), share: by((entry) => entry.out.map((people, at) => people / entry.workers[at])),
      counts: Object.fromEntries(turmoils.map((kind, k) => [kind, Object.fromEntries(arms.map((arm) => [arm, years.map((_, at) => near(mean(all.map((entry) => entry.counts[arm][k][at]))))]))])) as AiFile['world'][Response]['counts'],
    }
    if (response === 'severe') for (const [i, { iso3 }] of setup.start.countries.entries()) {
      const middle = (rows: (entry: One) => number[][]): number[] => years.map((_, at) => spread(all.flatMap((entry) => (rows(entry)[at] ? [rows(entry)[at][i]] : [])))[1])
      countries[iso3] = {
        office: setup.jobs!.places[iso3].office, surveyed: setup.jobs!.places[iso3].year, out: middle((entry) => entry.places.out), untaxed: middle((entry) => entry.places.untaxed),
        income: { kept: middle((entry) => entry.places.income.kept), lost: middle((entry) => entry.places.income.lost) },
        by: Object.fromEntries(turmoils.map((kind) => [kind, Object.fromEntries(arms.map((arm) => [arm, near(mean(all.map((entry) => Number(entry.seen[arm].has(`${iso3}|${kind}`)))))]))])) as AiCountry['by'],
      }
    }
  }
  const file: AiFile = { futures: futures, years: years, world: world, countries: countries }
  writeFileSync('src/data/century/ai.json', `${JSON.stringify(file)}\n`)
  stamped({ results: ['ai.json'] })
  console.log(JSON.stringify(world, null, 1))
  await Promise.all(pool.map((worker) => worker.terminate()))
}
