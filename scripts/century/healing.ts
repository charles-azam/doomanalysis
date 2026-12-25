import { readFileSync, writeFileSync } from 'node:fs'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { stamped } from './stamp.ts'

/**
 * What a fall of output leaves behind for thirty years, on the record and in futures, and how many countries lose half of their income. No test of research/century/tests.md asks this: it looks ten years ahead.
 * It showed a rule that never let countries recover, and gave the one in use. Writes src/data/century/healing.json in about a minute.
 * nice node --experimental-strip-types scripts/century/healing.ts
 */
type Range = [low: number, middle: number, high: number]
export type Healing = {
  /** Income against the average country, in hundredths of a logarithm, so many years after a fall of output over 7% with none in the five years before. */
  after: { years: number[]; record: number[]; futures: number[]; falls: number }
  /** Growth a year against the average country, where income is a fifth or more under its best of twenty years, by the years since that best one. */
  under: { ages: [number, number][]; record: number[] }
  /** Countries under half of the income they began with. */
  half: { runs: number; until: number; starts: { from: number; came: number; made: Range }[] }
  /** The same in futures where societies adapt, so many years on: shares of countries under a half and a fifth, on the record and in futures. */
  far: { years: number; record: [number, number]; futures: [number, number]; runs: number }
}
const years = [0, 5, 10, 15, 20, 30], ages: [number, number][] = [[5, 9], [10, 14], [15, 19]], steep = -Math.log(1 / (1 - 0.07)), runs = 60, span = 65, until = 2024, starts = [1980, 1990, 2000]
const mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length
const at = (values: number[], share: number): number => [...values].sort((a, b) => a - b)[Math.round(share * (values.length - 1))]
const under = (kept: number[], share: number): number => kept.filter((value) => value < share).length / kept.length

/** The growth of each country in each year, less the average of all in that year. */
function beside(gdp: number[][]): { own: number[][]; more: number[][] } {
  const own = gdp.map((line) => line.map((value, t) => (t === 0 ? 0 : Math.log(value / line[t - 1])))), usual = gdp[0].map((_, t) => mean(own.map((line) => line[t])))
  return { own: own, more: own.map((line) => line.map((value, t) => value - usual[t])) }
}
function paths(gdp: number[][]): number[][] {
  const { own, more } = beside(gdp), found: number[][] = years.map(() => [])
  own.forEach((line, place) => line.forEach((value, t) => {
    if (t < 6 || value >= steep || line.slice(t - 5, t).some((before) => before < steep)) return
    years.forEach((span, k) => { if (t + span < line.length) found[k].push(100 * more[place].slice(t, t + span + 1).reduce((sum, one) => sum + one, 0)) })
  }))
  return found
}
function growthUnder(gdp: number[][]): number[] {
  const { more } = beside(gdp), found: number[][] = ages.map(() => [])
  gdp.forEach((line, place) => { for (let t = 20; t + 1 < line.length; t++) {
    const window = line.slice(t - 19, t + 1), best = Math.max(...window), age = 19 - window.lastIndexOf(best), k = ages.findIndex(([from, to]) => age >= from && age <= to)
    if (k >= 0 && Math.log(best / line[t]) > 0.2) found[k].push(100 * more[place][t + 1])
  } })
  return found.map(mean)
}

if (!isMainThread) {
  const { from, seeds } = workerData as { from: number; seeds: number[] }, setup = loadSetup({ from: from }), found: number[][] = years.map(() => []), half: number[] = [], kept: number[] = []
  for (const seed of seeds) {
    const run = century({ setup: setup, seed: seed, to: from < 2025 ? until : 2100, quiet: true, response: 'mild' }), wide = run.ids.length, line = (place: number): number[] => run.world.map((_, t) => run.series.gdp[t * wide + place])
    if (run.stopped !== null) continue
    const gdp = run.ids.map((_, place) => line(place))
    if (from < 2025) half.push(gdp.filter((own) => own[own.length - 1] < own[0] / 2).length)
    else { paths(gdp).forEach((values, k) => { found[k].push(...values) }); kept.push(...gdp.map((own) => own[span] / own[0])) }
  }
  parentPort!.postMessage({ found: found, half: half, kept: kept })
} else {
  type Part = { found: number[][]; half: number[]; kept: number[] }
  const work = ({ from, seeds }: { from: number; seeds: number[] }): Promise<Part> => new Promise((resolve, reject) => { const worker = new Worker(new URL(import.meta.url), { workerData: { from: from, seeds: seeds } }); worker.on('message', resolve); worker.on('error', reject) })
  const known = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as { from: number; countries: Record<string, { gdp: (number | null)[] }> }
  const record = Object.values(known.countries).map(({ gdp }) => gdp).filter((line): line is number[] => line.every((value) => value !== null))
  const seeds = Array.from({ length: runs }, (_, k) => k + 1), [past, future] = await Promise.all([Promise.all(starts.map((from) => work({ from: from, seeds: seeds }))), Promise.all([0, 1, 2].map((part) => work({ from: 2025, seeds: seeds.filter((seed) => seed % 3 === part) })))])
  const came = paths(record), kept = future.flatMap((part) => part.kept), lasting = record.map((line) => line[line.length - 1] / line[line.length - 1 - span])
  const file: Healing = {
    after: { years: years, record: came.map(mean), futures: years.map((_, k) => mean(future.flatMap((part) => part.found[k]))), falls: came[0].length },
    under: { ages: ages, record: growthUnder(record) },
    half: { runs: runs, until: until, starts: starts.map((from, k) => ({ from: from, came: record.filter((line) => line[until - known.from] < line[from - known.from] / 2).length, made: [at(past[k].half, 0.1), at(past[k].half, 0.5), at(past[k].half, 0.9)] })) },
    far: { years: span, record: [under(lasting, 0.5), under(lasting, 0.2)], futures: [under(kept, 0.5), under(kept, 0.2)], runs: kept.length / record.length },
  }
  writeFileSync('src/data/century/healing.json', `${JSON.stringify(file, (_, value: unknown) => (typeof value === 'number' ? Number(value.toPrecision(4)) : value), 1)}\n`)
  stamped({ results: ['healing.json'] })
  console.log(JSON.stringify(file, null, 1))
}
