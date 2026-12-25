import { writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import type { Middle } from '../../src/model/century/middle-file.ts'
import type { Century } from '../../src/model/century/setup.ts'
import { gatherer, middleOf, report, type Gathered } from './middle.ts'
import { stamped } from './stamp.ts'

/**
 * Runs the futures numbered 1 to N once and keeps what the pages need of all of them:
 * futures.json, one line of figures for each future, spread.json, what they hold for each country, and middle.json, what the method page and the guide say of the world (middle.ts).
 * nice node --experimental-strip-types scripts/century/ensemble.ts [futures, 10000] [workers, 6] [folder, src/data/century]
 */
const decades = [2030, 2040, 2050, 2060, 2070, 2080, 2090, 2100]
const measures = ['gdp', 'life', 'pop', 'libdem', 'share', 'fertility'] as const
type Line = { seed: number; living: number; low: number; high: number; income: number; warming: number; people: number; dead: number; wars: number; ending: string; path: string }
type Part = { lines: Line[]; cloud: Float32Array; ever: Uint16Array; middle: Gathered; bare: Gathered }
/** Futures run once more with nothing added to growth, to show what the fitted rule gives alone. */
const bareFutures = 1000
/** What a country lives through: which of these it has seen by the end of each decade. */
const kinds = ['civil war', 'war with a state', 'coup', 'stops being a democracy', 'becomes a democracy', 'peace treaty'] as const

const cellOf = ({ run, measure, at }: { run: Century; measure: (typeof measures)[number]; at: number }): number =>
  measure === 'share' ? (run.series.health[at] + run.series.safety[at] + run.series.comfort[at] + run.series.surroundings[at]) / 4 : run.series[measure][at]

if (!isMainThread) {
  const { first, count, again } = workerData as { first: number; count: number; again: number }
  const setup = loadSetup({ from: 2025 })
  const n = setup.start.countries.length
  const lines: Line[] = []
  const cloud = new Float32Array(count * decades.length * measures.length * n)
  const ever = new Uint16Array(decades.length * kinds.length * n)
  const middle = gatherer({ setup: setup, count: count })
  for (let k = 0; k < count; k++) {
    const run = century({ setup: setup, seed: first + k, to: 2100 })
    middle.add({ run: run, k: k })
    const last = run.world[run.world.length - 1]
    let wars = 0
    for (let at = n; at < run.series.civil.length; at++) wars += Number(run.series.civil[at] === 2)
    lines.push({ seed: first + k, living: last.living, low: last.livingLow, high: last.livingHigh, income: last.gdp / last.pop, warming: last.warming, people: last.pop, dead: last.dead, wars: wars, ending: run.ending, path: run.path })
    decades.forEach((year, d) => measures.forEach((measure, m) => { for (let i = 0; i < n; i++) cloud[(((k * decades.length + d) * measures.length) + m) * n + i] = cellOf({ run: run, measure: measure, at: (year - 2025) * n + i }) }))
    const seen = new Set<string>()
    const mark = (iso3: string, kind: (typeof kinds)[number], year: number): void => {
      const i = run.ids.indexOf(iso3)
      decades.forEach((until, d) => { const id = `${i}|${kind}|${d}`; if (i >= 0 && year <= until && !seen.has(id)) { seen.add(id); ever[(d * kinds.length + kinds.indexOf(kind)) * n + i]++ } })
    }
    for (const event of run.events) {
      if (event.type === 'war-start' || event.type === 'conflict-rise') mark(event.places[0], 'civil war', event.year)
      if (event.type === 'interstate-war' || event.type === 'interstate-rise') for (const iso3 of event.places) mark(iso3, 'war with a state', event.year)
      if (event.type === 'coup') mark(event.places[0], 'coup', event.year)
      if (event.type === 'conflict-end' && event.detail === 'agreement') mark(event.places[0], 'peace treaty', event.year)
    }
    // A democracy scores 0.5 or more on V-Dem's liberal democracy index; it has stopped being one below 0.4.
    run.ids.forEach((iso3, i) => {
      let was = run.series.libdem[i] >= 0.5
      for (let year = 2026; year <= 2100; year++) {
        const now = run.series.libdem[(year - 2025) * n + i]
        if (was && now < 0.4) { was = false; mark(iso3, 'stops being a democracy', year) } else if (!was && now >= 0.5) { was = true; mark(iso3, 'becomes a democracy', year) }
      }
    })
    if (k % 50 === 49) parentPort?.postMessage(50)
  }
  const { tuned } = setup, alone = { ...setup, tuned: { ...tuned, outlooks: [] } }, bare = gatherer({ setup: alone, count: again })
  for (let k = 0; k < again; k++) bare.add({ run: century({ setup: alone, seed: first + k, to: 2100 }), k: k })
  parentPort?.postMessage({ lines: lines, cloud: cloud, ever: ever, middle: middle.gathered, bare: bare.gathered } satisfies Part, [cloud.buffer, ever.buffer, ...[middle, bare].flatMap(({ gathered }) => [...gathered.columns.values()].map((column) => column.buffer))])
} else {
  const futures = Number(process.argv[2] ?? 10000), workers = Number(process.argv[3] ?? 6), folder = process.argv[4] ?? 'src/data/century'
  const setup = loadSetup({ from: 2025 }), ids = setup.start.countries.map((country) => country.iso3)
  const n = ids.length
  let done = 0
  const parts = await Promise.all(Array.from({ length: workers }, (_, w) => {
    const first = 1 + Math.floor((w * futures) / workers), count = Math.floor(((w + 1) * futures) / workers) - Math.floor((w * futures) / workers)
    return new Promise<Part>((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url), { workerData: { first: first, count: count, again: Math.min(count, Math.ceil(bareFutures / workers)) } })
      worker.on('message', (message: number | Part) => { if (typeof message === 'number') { done += message; if (done % 1000 === 0) console.log(`${done} of ${futures}`) } else resolve(message) })
      worker.on('error', reject)
    })
  }))
  const lines = parts.flatMap((part) => part.lines)
  const pack = (f: (line: Line) => number): number[] => lines.map((line) => Math.round(f(line)))
  writeFileSync(`${folder}/futures.json`, `${JSON.stringify({
    futures: futures, first: 1,
    // Per thousand, dollars, hundredths of a degree, millions of people, tens of thousands of dead, country-years.
    living: pack((l) => l.living * 1000), low: pack((l) => l.low * 1000), high: pack((l) => l.high * 1000), income: pack((l) => l.income / 100), warming: pack((l) => l.warming * 100), people: pack((l) => l.people / 1e6), dead: pack((l) => l.dead / 1e4), wars: pack((l) => l.wars),
    ending: lines.map((l) => l.ending), path: lines.map((l) => l.path),
  })}\n`)
  const quantile = (values: Float32Array, q: number): number => values[Math.min(values.length - 1, Math.floor(q * values.length))]
  const countries = Object.fromEntries(ids.map((iso3, i) => {
    const spread = Object.fromEntries(measures.map((measure, m) => [measure, decades.map((_, d) => {
      const values = new Float32Array(futures)
      let at = 0
      for (const part of parts) for (let k = 0; k < part.lines.length; k++) values[at++] = part.cloud[(((k * decades.length + d) * measures.length) + m) * n + i]
      values.sort()
      return [0.1, 0.5, 0.9].map((q) => Number(quantile(values, q).toPrecision(4)))
    })]))
    const ever = Object.fromEntries(kinds.map((kind, k) => [kind, decades.map((_, d) => Number((parts.reduce((sum, part) => sum + part.ever[(d * kinds.length + k) * n + i], 0) / futures).toFixed(4)))]))
    return [iso3, { ...spread, ever: ever }]
  }))
  writeFileSync(`${folder}/spread.json`, `${JSON.stringify({ futures: futures, decades: decades, hundredths: [10, 50, 90], countries: countries })}\n`)
  const { plain, all, tame } = middleOf({ setup: setup, parts: parts.map((part) => part.bare) })
  const middle: Middle = { ...middleOf({ setup: setup, parts: parts.map((part) => part.middle) }), ...(plain && all ? { bare: { tame: tame, plain: plain, all: all } } : {}) }
  writeFileSync(`${folder}/middle.json`, `${JSON.stringify(middle)}\n`)
  if (folder === 'src/data/century') stamped({ results: ['futures.json', 'spread.json', 'middle.json'] })
  console.log(`${report({ middle: middle })}\n${futures} futures written to ${folder}`)
}
