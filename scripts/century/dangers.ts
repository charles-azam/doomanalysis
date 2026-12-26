import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import dangers from '../../src/data/century/dangers.json' with { type: 'json' }
import { farmLoss, heatDeaths, heatFrom, movedBySea, warmthOf } from '../../src/model/century/dangers.ts'
import { century, responses, type Response } from '../../src/model/century/engine.ts'
import { levelOf } from '../../src/model/century/levels.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { share } from './pool.ts'

/**
 * Tests 15 to 22 of research/century/tests.md: the same draws with and without the missing dangers.
 * nice node --experimental-strip-types scripts/century/dangers.ts [futures, 100] [workers, 8] [one assumption]
 */
type Task = { response: Response; seed: number }
type Side = { dead: number; living: number; level: number; byDead: number; byLost: number; income: number; poorest: number; richest: number }
type Pair = { response: Response; with: Side; without: Side; slow: { size: number; worst: number }[]; heat: number; hot4: number; moved: number; warming: number } | null

const setup = loadSetup({ from: 2025 }), n = setup.start.countries.length
/** Income per head of the tenth of humanity that was poorest, or richest, in 2025: the same countries on both sides. */
const order = setup.start.countries.map((entry, at) => ({ at: at, gdp: entry.gdp, pop: entry.ages.reduce((sum, value) => sum + value, 0) })).sort((a, b) => a.gdp - b.gdp)
const tenth = (row: typeof order): number[] => { const all = row.reduce((sum, entry) => sum + entry.pop, 0), own: number[] = []; let seen = 0; for (const entry of row) { if (seen >= all / 10) break; own.push(entry.at); seen += entry.pop } return own }
const degrees = setup.start.countries.map((entry) => warmthOf(entry.iso3))
const poor = tenth(order), rich = tenth([...order].reverse())

function pair({ response, seed }: Task): Pair {
  const both = [false, true].map((spared) => century({ setup: setup, seed: seed, to: 2100, response: response, spared: spared }))
  if (both.some((run) => run.stopped !== null)) return null
  const [run] = both, last = 75 * n
  const sideOf = (one: (typeof both)[number]): Side => {
    const level = levelOf({ run: one }), of = (own: number[]): number => own.reduce((sum, k) => sum + one.series.pop[last + k] * one.series.gdp[last + k], 0) / own.reduce((sum, k) => sum + one.series.pop[last + k], 0)
    return { dead: one.world[75].dead, living: one.world[75].living, level: level.both, byDead: level.dead, byLost: level.lost, income: one.world[75].gdp / one.world[75].pop, poorest: of(poor), richest: of(rich) }
  }
  const over = run.world[75].warming - heatFrom, people = run.world[75].pop, slow = run.events.filter((event) => event.type === 'epidemic')
  let risen = 0
  for (const entry of run.world.slice(1)) risen += dangers.sea.mmToday / 1000 + (dangers.sea.perDegree / 100) * Math.max(0, entry.warming - run.world[0].warming)
  return {
    response: response, with: sideOf(both[0]), without: sideOf(both[1]), warming: run.world[75].warming,
    slow: slow.map((event) => ({ size: (event.size ?? 0) / run.world[event.year - 2025].pop, worst: 10 * 0.0475 * (event.size ?? 0) / run.world[event.year - 2025].pop })),
    heat: (1e5 * run.ids.reduce((sum, _, k) => sum + run.series.pop[last + k] * (heatDeaths({ temperature: degrees[k], richer: run.series.gdp[last + k] / run.series.gdp[k], over: over }) - heatDeaths({ temperature: degrees[k], richer: run.series.gdp[last + k] / run.series.gdp[k], over: run.world[0].warming - heatFrom })), 0)) / people,
    hot4: (1e5 * run.ids.reduce((sum, _, k) => sum + run.series.pop[last + k] * heatDeaths({ temperature: degrees[k], richer: dangers.heat.incomes, over: 4 }), 0)) / people,
    moved: Object.keys(dangers.sea.countries).reduce((sum, iso3) => sum + movedBySea({ iso3: iso3, risen: risen, response: response }), 0) / 1e6,
  }
}

if (!isMainThread) parentPort!.on('message', (task: Task) => parentPort!.postMessage(pair(task)))
else {
  const futures = Number(process.argv[2] ?? 100), crew = Number(process.argv[3] ?? 8), pool = Array.from({ length: crew }, () => new Worker(new URL(import.meta.url)))
  const asked = responses.filter((response) => process.argv[4] === undefined || process.argv[4] === response)
  const tasks = asked.flatMap((response) => Array.from({ length: futures }, (_, at): Task => ({ response: response, seed: at + 1 })))
  const answers = (await share<Task, Pair>({ pool: pool, tasks: tasks, name: 'pairs', began: Date.now() })).filter((entry): entry is NonNullable<Pair> => entry !== null)
  await Promise.all(pool.map((worker) => worker.terminate()))
  const mid = (row: number[], q = 0.5): number => [...row].sort((a, b) => a - b)[Math.floor(q * row.length)], three = (row: number[], digits = 3): string => [0.1, 0.5, 0.9].map((q) => Number(mid(row, q).toPrecision(digits))).join(' / '), part = (row: boolean[]): string => `${((100 * row.filter(Boolean).length) / row.length).toFixed(1)}%`
  const mean = (row: number[]): number => row.reduce((sum, value) => sum + value, 0) / row.length
  const quarter = (row: typeof order): number => { const all = row.reduce((sum, entry) => sum + entry.pop, 0); let seen = 0, dead = 0; for (const entry of row) { if (seen >= all / 4) break; dead += entry.pop * heatDeaths({ temperature: degrees[entry.at], richer: dangers.heat.incomes, over: 4 }); seen += entry.pop } return (1e5 * dead) / seen }
  console.log(`15 heat at +4 °C, today’s people: world ${((1e5 * order.reduce((sum, entry) => sum + entry.pop * heatDeaths({ temperature: degrees[entry.at], richer: dangers.heat.incomes, over: 4 }), 0)) / order.reduce((sum, entry) => sum + entry.pop, 0)).toFixed(1)}, poorest quarter ${quarter(order).toFixed(1)}, richest ${quarter([...order].reverse()).toFixed(1)} per 100,000`)
  console.log(`19 India’s farm output in 2075: ${responses.map((response) => `${(100 * farmLoss({ iso3: 'IND', year: 2075, response: response })).toFixed(1)}%`).join(', ')} lower`)
  for (const response of asked) {
    const own = answers.filter((entry) => entry.response === response), slow = own.flatMap((entry) => entry.slow), change = (key: 'income' | 'poorest' | 'richest' | 'living'): string => three(own.map((entry) => 100 * (entry.with[key] / entry.without[key] - 1)))
    console.log(`\n${response}: ${own.length} pairs, warming ${three(own.map((entry) => entry.warming))}`)
    console.log(`16 heat in 2100, per 100,000: ${three(own.map((entry) => entry.heat))}`)
    console.log(`15 at +4 °C with the people of 2100: ${three(own.map((entry) => entry.hot4))}`)
    console.log(`17 slow epidemic in ${part(own.map((entry) => entry.slow.length > 0))}; kills ${three(slow.map((entry) => 100 * entry.size))}% of humanity, ${(100 * Math.max(0, ...slow.map((entry) => entry.worst))).toFixed(2)}% in the worst ten years of all`)
    console.log(`18 income % world ${change('income')}, poorest tenth ${change('poorest')}, richest ${change('richest')}`)
    console.log(`20 moved by the sea, millions: ${three(own.map((entry) => entry.moved))}, ${mean(own.filter((entry) => entry.warming >= mid(own.map(({ warming }) => warming))).map((entry) => entry.moved)).toFixed(1)} in the warmer half and ${mean(own.filter((entry) => entry.warming < mid(own.map(({ warming }) => warming))).map((entry) => entry.moved)).toFixed(1)} in the cooler, all from ${Math.min(...own.map((entry) => entry.moved)).toFixed(1)} to ${Math.max(...own.map((entry) => entry.moved)).toFixed(1)}`)
    console.log(`21 more dead in ${part(own.map((entry) => entry.with.dead > entry.without.dead))}, by ${three(own.map((entry) => (entry.with.dead - entry.without.dead) / 1e6))} million; life score % ${change('living')}, on average ${mean(own.map((entry) => 100 * (entry.with.living / entry.without.living - 1))).toFixed(3)}; level 3 or worse ${part(own.map((entry) => entry.without.level >= 3))} → ${part(own.map((entry) => entry.with.level >= 3))}, by dead ${part(own.map((entry) => entry.without.byDead >= 3))} → ${part(own.map((entry) => entry.with.byDead >= 3))}, by lost living ${part(own.map((entry) => entry.without.byLost >= 3))} → ${part(own.map((entry) => entry.with.byLost >= 3))}; ${own.filter((entry) => entry.without.level < 3 && entry.with.level >= 3).length} futures reach level 3 with them and ${own.filter((entry) => entry.without.level >= 3 && entry.with.level < 3).length} no longer do`)
  }
}
