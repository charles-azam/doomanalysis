import { parentPort } from 'node:worker_threads'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import type { Tuned } from '../../src/model/century/setup.ts'

/** One future from 2025 for the last steps of tune.ts, and what they read of it. */
export type Errand = { tuned: Tuned; seed: number; to: number; /** Leaves out the futures where AI explodes. */ calm?: boolean; /** Without the five slow dangers. */ spared?: boolean }
export type Brief = { stopped: number | null; /** Income per person in 2025, 2050 and 2100, as far as the run goes. */ income: Record<number, number>; strait: number; shares: Record<string, number[]> }

const setup = loadSetup({ from: 2025 })
parentPort!.on('message', ({ tuned, seed, to, calm = false, spared = false }: Errand) => {
  const of = { setup: { ...setup, tuned: tuned }, seed: seed, quiet: true, work: 'drawn', spared: spared } as const
  if (calm && century({ ...of, to: 2026 }).path === 'explosive') { parentPort!.postMessage(null); return }
  const run = century({ ...of, to: to })
  parentPort!.postMessage({
    stopped: run.stopped, income: Object.fromEntries([2025, 2050, 2100].filter((year) => year <= to).map((year) => [year, run.world[year - 2025].gdp / run.world[year - 2025].pop])),
    strait: run.straitWeight, shares: Object.fromEntries(Object.entries(run.nuclearShares).map(([name, row]) => [name, [...row]])),
  } satisfies Brief)
})
