import { writeFileSync } from 'node:fs'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { agiOf, growthBy } from '../../src/model/century/agi.ts'
import { drawsOf } from '../../src/model/century/draws.ts'
import { century, type Response } from '../../src/model/century/engine.ts'
import type { Work } from '../../src/model/century/jobs.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { share } from './pool.ts'

/**
 * What each future holds when AGI has come by the end of 2027, beside the same future with the date it draws and with every job kept. One line of facts for each run, to be counted afterwards.
 * nice node --experimental-strip-types scripts/century/agi-runs.ts <futures> <workers> <file> [first future] [assumption] [arms, by commas]
 */
type Task = { seed: number; work: Work; response: Response }
const marks = [2026, 2030, 2035, 2040, 2050, 2075, 2100], big = 5e6

function facts({ setup, task }: { setup: ReturnType<typeof loadSetup>; task: Task }) {
  const { seed, work, response } = task, jobs = setup.jobs!, draws = drawsOf({ seed: seed })
  const agi = agiOf({ uniform: (name) => draws.uniform(name, 0, 0) }), voice = setup.readings![Math.floor(draws.uniform('reading', 0, 0) * setup.readings!.length)]
  const years: Record<number, { gdp: number; usa: number; idle: number; idleRich: number; idleUsa: number; poorest: number; pay: number; tax: number }> = {}
  const taken: number[] = [], usa: number[] = [], longest: number[] = []
  const rich = new Set(setup.start.countries.filter((c) => c.libdem > 0.5 && c.gdp > 25_000).map((c) => c.iso3)), old = new Map<string, number>()
  const run = century({ setup: setup, seed: seed, to: 2100, response: response, work: work, watch: ({ year, when, countries }) => {
    if (when !== 'end') return
    const us = countries.find((c) => c.iso3 === 'USA')!
    taken.push(us.taken.desks); usa.push(us.gdp); longest.push(Math.max(...countries.filter((c) => c.pop > big).map((c) => c.life)))
    if (!marks.includes(year)) return
    const idleOf = (c: (typeof countries)[number]): number => jobs.places[c.iso3].office * c.idle.desks + (1 - jobs.places[c.iso3].office) * c.idle.hands
    const over = (some: readonly (typeof countries)[number][], value: (c: (typeof countries)[number]) => number): number => { let sum = 0, all = 0; for (const c of some) { const workers = c.pop * jobs.places[c.iso3].workers; sum += workers * value(c); all += workers } return sum / Math.max(1, all) }
    const wealthy = countries.filter((c) => rich.has(c.iso3))
    years[year] = { gdp: countries.reduce((sum, c) => sum + c.pop * c.gdp, 0), usa: us.gdp, idle: over(countries, idleOf), idleRich: over(wealthy, idleOf), idleUsa: idleOf(us), poorest: 0, pay: over(wealthy, (c) => c.unpaid), tax: over(wealthy, (c) => c.untaxed) }
  } })
  const kinds: Record<string, number> = {}, fallen = new Set<string>()
  for (const event of run.events) { kinds[event.type] = (kinds[event.type] ?? 0) + 1; if (event.type === 'democracy-falls' && event.year > 2027 && event.year <= 2037 && rich.has(event.places[0])) fallen.add(event.places[0]); if (event.type === 'technology') old.set(event.key.slice(11), event.year) }
  const n = run.ids.length, alive = (year: number): boolean => run.stopped === null || year < run.stopped
  const at = Object.fromEntries(marks.filter(alive).map((year) => {
    const w = run.world.find((entry) => entry.year === year)!, row = (year - run.from) * n
    let people = 0, life = 0, child = 0
    for (let i = 0; i < n; i++) { people += run.series.pop[row + i]; life += run.series.pop[row + i] * run.series.life[row + i]; child += run.series.pop[row + i] * Number(run.series.gdp[row + i] < 3000) }
    return [year, { ...years[year], living: w.living, behind: w.behind, life: life / people, poorest: child / people, warming: w.warming, lost: w.lost, pop: w.pop }]
  }))
  const pace = (rows: number[], span: number): number => { let best = -1; for (let i = 0; i + span < rows.length; i++) best = Math.max(best, Math.log(rows[i + span] / rows[i]) / span); return best }
  const boost = (voice.growthBoost.explosive / 100) * Math.exp(0.35 * draws.normal('ai boost', 0, 0)), { share: part, yearsToPeak } = growthBy({ spread: agi.spread, yearsToPeak: voice.growthBoost.yearsToPeak })
  const most = 0.6 + 0.35 * draws.uniform('jobs most', 0, 0), halfAt = taken.findIndex((value) => value >= most / 2)
  return {
    seed: seed, work: work, response: response, path: run.path, ...agi, voice: { escape: voice.lossOfControl.explosive, misuse: voice.misuse.explosive }, stopped: run.stopped, ending: run.ending, living: run.world[run.world.length - 1].living,
    struck: run.world.find((w) => alive(w.year) && w.killed10 >= 0.1)?.year ?? null, at: at, adds2026: boost * part * (2 / yearsToPeak),
    taken2026: taken[2026 - run.from - 1] ?? 0, taken2027: taken[2027 - run.from - 1] ?? 0, half: halfAt < 1 ? null : run.from + halfAt + (most / 2 - taken[halfAt - 1]) / (taken[halfAt] - taken[halfAt - 1]),
    best10: pace(usa.slice(0, run.stopped === null ? undefined : run.stopped - run.from - 1), 10), longer: longest.length >= 30 && alive(2055) ? (longest[2055 - run.from - 1] - longest[2030 - run.from - 1]) / 25 : null,
    escape: run.events.find((event) => event.about === 'escape')?.year ?? null, takeovers: run.events.filter((event) => event.type === 'takeover' && event.about === 'ai').map((event) => event.year), fallen: fallen.size / rich.size, kinds: kinds, learned: Object.fromEntries(old),
  }
}
export type Facts = ReturnType<typeof facts>

if (!isMainThread) {
  const setup = loadSetup({ from: 2025 })
  parentPort!.on('message', (task: Task) => parentPort!.postMessage(facts({ setup: setup, task: task })))
} else {
  const [futures, crew, file, first, response, chosen] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4], Number(process.argv[5] ?? 1), (process.argv[6] ?? 'severe') as Response, (process.argv[7] ?? 'drawn,agi,agi-kept').split(',') as Work[]]
  const pool = Array.from({ length: crew }, () => new Worker(new URL(import.meta.url)))
  const tasks: Task[] = Array.from({ length: futures }, (_, k) => chosen.map((work) => ({ seed: first + k, work: work, response: response }))).flat()
  writeFileSync(file, JSON.stringify(await share<Task, Facts>({ pool: pool, tasks: tasks, name: response, began: Date.now() })))
  await Promise.all(pool.map((worker) => worker.terminate()))
}
