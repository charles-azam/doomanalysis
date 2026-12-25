import { readFileSync, writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import type { Setup } from '../../src/model/century/setup.ts'
import { stamped } from './stamp.ts'

/**
 * What the long decline of conflict rests on. Rich countries fight less than poor ones; whether a country also fights less as it grows richer the record cannot say (`shares` in fit.py).
 * The same futures run with none of that slope for a country that develops, with the slope found within countries over time (fit.md), and with the share that each century draws.
 * Written for each: how many countries hold a conflict in 2050 and in 2100, with the range of eight futures in ten. A future that has stopped by then is left out.
 * nice node --experimental-strip-types scripts/century/slope.ts [futures, 300] [workers, 3]
 */
type Part = { shares: number[] | null; first: number; count: number }
type Counted = { y2050: number | null; y2100: number | null }
const years = [2050, 2100] as const
/** The setup with one share for every century, or as it is. */
function withShare({ setup, shares }: { setup: Setup; shares: number[] | null }): Setup {
  if (shares === null) return setup
  const { rates } = setup.rates
  return { ...setup, rates: { ...setup.rates, rates: { ...rates, onset: { ...rates.onset, shares: shares }, rise: { ...rates.rise, shares: shares }, coup: { ...rates.coup, shares: shares } } } }
}
if (!isMainThread) {
  const { shares, first, count } = workerData as Part, setup = withShare({ setup: loadSetup({ from: 2025 }), shares: shares })
  parentPort?.postMessage(Array.from({ length: count }, (_, k): Counted => {
    const run = century({ setup: setup, seed: first + k, to: 2100, quiet: true }), n = run.ids.length
    const [y2050, y2100] = years.map((year) => (run.stopped !== null && run.stopped <= year ? null : run.series.civil.subarray((year - run.from) * n, (year - run.from + 1) * n).reduce((sum, level) => sum + Number(level > 0), 0)))
    return { y2050: y2050, y2100: y2100 }
  }))
} else {
  const futures = Number(process.argv[2] ?? 300), workers = Number(process.argv[3] ?? 3)
  /** The slopes of new conflicts on the logarithm of income, between countries and within one over time. */
  const slopeOf = (said: string): number => Number(readFileSync('research/century/fit.md', 'utf8').split('\n').find((line) => line.startsWith(`| ${said}`))!.split('|')[2])
  const across = slopeOf('the country\u2019s mean'), within = slopeOf('the distance from')
  const drawn = loadSetup({ from: 2025 }).rates.rates.onset.shares!, usual = drawn.reduce((sum, chance, tenth) => sum + (chance * tenth) / 10, 0) / drawn.reduce((sum, chance) => sum + chance, 0)
  const range = (values: (number | null)[]): number[] => { const kept = values.filter((value) => value !== null).sort((a, b) => a - b); return [0.1, 0.5, 0.9].map((q) => kept[Math.floor(q * (kept.length - 1))]) }
  const slopes: { name: string; slope: number; y2050: number[]; y2100: number[] }[] = []
  for (const { name, slope, shares } of [
    { name: 'No effect: a country that grows rich fights as before', slope: 0, shares: [0] },
    { name: 'As within countries over time', slope: within, shares: [within / across] },
    { name: 'As used: drawn for each century', slope: Number((across * usual).toFixed(2)), shares: null },
  ]) {
    const rows = (await Promise.all(Array.from({ length: workers }, (_, w) => {
      const first = Math.floor((w * futures) / workers), count = Math.floor(((w + 1) * futures) / workers) - first
      return new Promise<Counted[]>((resolve, reject) => { const worker = new Worker(new URL(import.meta.url), { workerData: { shares: shares, first: first, count: count } satisfies Part }); worker.on('message', resolve); worker.on('error', reject) })
    }))).flat()
    slopes.push({ name: name, slope: slope, y2050: range(rows.map((row) => row.y2050)), y2100: range(rows.map((row) => row.y2100)) })
    console.log(JSON.stringify(slopes.at(-1)))
  }
  writeFileSync('src/data/century/slope.json', `${JSON.stringify({ futures: futures, slopes: slopes })}\n`)
  stamped({ results: ['slope.json'] })
}
