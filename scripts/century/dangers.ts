import { readFileSync, writeFileSync } from 'node:fs'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import observations from '../../src/data/atlas/observations.json' with { type: 'json' }
import dangers from '../../src/data/century/dangers.json' with { type: 'json' }
import { farmLoss, heatDeaths, heatFrom, movedBySea, slowPart, warmthOf } from '../../src/model/century/dangers.ts'
import { century, responses, type Response } from '../../src/model/century/engine.ts'
import { levelOf, type LevelsFile } from '../../src/model/century/levels.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { share } from './pool.ts'
import { stamped } from './stamp.ts'

/**
 * Tests 15 to 22 of research/century/tests.md: the same draws with and without the missing dangers.
 * nice node --experimental-strip-types scripts/century/dangers.ts [futures, 100] [workers, 8] [one assumption, or --write for src/data/century/dangers-tests.json]
 */
type Task = { response: Response; seed: number }
type Side = { dead: number; living: number; level: number; byDead: number; byLost: number; income: number; poorest: number; richest: number }
type Pair = { response: Response; with: Side; without: Side; slow: { size: number; worst: number }[]; heat: number; hot4: number; moved: number; warming: number; /** Millions killed by 2100: by heat, less those that cold spares, and by slow epidemics. */ hot: number; ill: number } | null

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
  let risen = 0, hot = 0
  for (let at = 2; at <= 75; at++) for (let k = 0; k < n; k++) {
    const own = { temperature: degrees[k], richer: run.series.gdp[at * n + k] / run.series.gdp[k] }
    hot += run.series.pop[at * n + k] * (heatDeaths({ ...own, over: run.world[at - 1].warming - heatFrom }) - heatDeaths({ ...own, over: run.world[0].warming - heatFrom }))
  }
  const ill = slow.reduce((sum, event) => sum + Array.from({ length: 2101 - event.year }, (_, age) => ((event.size ?? 0) / run.world[event.year - 2026].pop) * slowPart({ age: age }) * run.world[event.year + age - 2026].pop).reduce((all, value) => all + value, 0), 0)
  for (const entry of run.world.slice(1)) risen += dangers.sea.mmToday / 1000 + (dangers.sea.perDegree / 100) * Math.max(0, entry.warming - run.world[0].warming)
  return {
    response: response, with: sideOf(both[0]), without: sideOf(both[1]), warming: run.world[75].warming, hot: hot / 1e6, ill: ill / 1e6,
    slow: slow.map((event) => ({ size: (event.size ?? 0) / run.world[event.year - 2025].pop, worst: 10 * 0.0475 * (event.size ?? 0) / run.world[event.year - 2025].pop })),
    heat: (1e5 * run.ids.reduce((sum, _, k) => sum + run.series.pop[last + k] * (heatDeaths({ temperature: degrees[k], richer: run.series.gdp[last + k] / run.series.gdp[k], over: over }) - heatDeaths({ temperature: degrees[k], richer: run.series.gdp[last + k] / run.series.gdp[k], over: run.world[0].warming - heatFrom })), 0)) / people,
    hot4: (1e5 * run.ids.reduce((sum, _, k) => sum + run.series.pop[last + k] * heatDeaths({ temperature: degrees[k], richer: dangers.heat.incomes, over: 4 }), 0)) / people,
    moved: Object.keys(dangers.sea.countries).reduce((sum, iso3) => sum + movedBySea({ iso3: iso3, risen: risen, response: response }), 0) / 1e6,
  }
}

if (!isMainThread) parentPort!.on('message', (task: Task) => parentPort!.postMessage(pair(task)))
else {
  const futures = Number(process.argv[2] ?? 100), crew = Number(process.argv[3] ?? 8), pool = Array.from({ length: crew }, () => new Worker(new URL(import.meta.url)))
  const asked = responses.filter((response) => process.argv[4] === undefined || process.argv[4] === '--write' || process.argv[4] === response)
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

  if (process.argv[4] === '--write') {
    const own = (response: Response): NonNullable<Pair>[] => answers.filter((entry) => entry.response === response), each = (says: (own: NonNullable<Pair>[]) => string): string => responses.map((response) => says(own(response))).join(', ')
    const signed = (value: number, digits = 1): string => `${value < 0 ? '\u2212' : ''}${Math.abs(value).toFixed(digits)}`, percent = (row: boolean[]): number => (100 * row.filter(Boolean).length) / row.length, all = (holds: (own: NonNullable<Pair>[]) => boolean): boolean => responses.every((response) => holds(own(response)))
    const least = (group: typeof order): number => (1e5 * group.reduce((sum, entry) => sum + entry.pop * heatDeaths({ temperature: degrees[entry.at], richer: dangers.heat.incomes, over: 4 }), 0)) / group.reduce((sum, entry) => sum + entry.pop, 0)
    const hot = [least(order), quarter(order), quarter([...order].reverse())], changed = (key: 'income' | 'poorest' | 'richest'): number => mid(own('severe').map((entry) => 100 * (entry.with[key] / entry.without[key] - 1)))
    // What farms make, in dollars of today, since food is sold at the prices of the world.
    const lately = (row: (number | null)[] | undefined): number => row?.findLast((value) => value !== null) ?? 0
    const farms = observations.rows.filter((row) => row.id !== 'WLD').map((row) => { const series = row.series as Record<string, (number | null)[] | undefined>; return { iso3: row.id, makes: lately(series['NV.AGR.TOTL.ZS']) * lately(series['NY.GDP.MKTP.CD']) } })
    const food = (response: Response): number => (100 * farms.reduce((sum, { iso3, makes }) => sum + makes * farmLoss({ iso3: iso3, year: 2075, response: response }), 0)) / farms.reduce((sum, { makes }) => sum + makes, 0), india = responses.map((response) => 100 * farmLoss({ iso3: 'IND', year: 2075, response: response }))
    const ill = answers.map((entry) => entry.slow.length > 0), sizes = answers.flatMap((entry) => entry.slow.map(({ size }) => 100 * size)), moved = answers.map((entry) => entry.moved)
    const warmer = all((row) => { const middle = mid(row.map(({ warming }) => warming)); return mean(row.filter((entry) => entry.warming >= middle).map((entry) => entry.moved)) > mean(row.filter((entry) => entry.warming < middle).map((entry) => entry.moved)) })
    // The levels are read on all the futures of the site: one future more or less decides on a few hundred.
    const read = <T>(name: string): T => JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as T, now = read<LevelsFile>('levels'), before = read<{ futures: number; levels: Record<Response, number[]> }>('levels-without')
    if (now.futures !== before.futures) throw new Error('levels.json and levels-without.json count different futures')
    const worse = (levels: number[]): number => (100 * (levels[2] + levels[3] + levels[4])) / now.futures, moves = responses.map((response) => ({ response: response, without: worse(before.levels[response]), with: worse(now.rows[response].levels) }))
    const past = [1980, 1995, 2010].flatMap((from) => [1, 2].map((seed) => { const [one, two] = [false, true].map((spared) => century({ setup: loadSetup({ from: from }), seed: seed, to: 2025, spared: spared })); return one.series.gdp.every((value, at) => value === two.series.gdp[at]) && one.series.pop.every((value, at) => value === two.series.pop[at]) }))
    const lines = [
      { id: '15', asks: 'Deaths from heat less those from cold, at four degrees more, for the people of today', needs: '60 to 86 a year per 100,000, above zero in the poorest quarter of humanity and below in the richest', says: `${hot[0].toFixed(0)}, with ${hot[1].toFixed(0)} in the poorest quarter and ${signed(hot[2], 0)} in the richest`, good: hot[0] >= 60 && hot[0] <= 86 && hot[1] > 0 && hot[2] < 0 },
      { id: '16', asks: 'The same in 2100, in the middle future', needs: '2 to 12 per 100,000', says: each((row) => mid(row.map((entry) => entry.heat)).toFixed(1)), good: all((row) => { const middle = mid(row.map((entry) => entry.heat)); return middle >= 2 && middle <= 12 }) },
      { id: '17', asks: 'A slow epidemic by 2100', needs: 'in 40 to 60% of futures, and the middle one kills 0.3 to 1.2% of humanity', says: `in ${percent(ill).toFixed(0)}%, and kills ${mid(sizes).toFixed(2)}%`, good: percent(ill) >= 40 && percent(ill) <= 60 && mid(sizes) >= 0.3 && mid(sizes) <= 1.2 },
      { id: '18', asks: 'Output in 2100 with lost nature, if societies adapt badly', needs: '1.5 to 3.0% lower, 7 to 13% for the poorest tenth of humanity and 0.3 to 1.5% for the richest', says: `${signed(changed('income'))}%, ${signed(changed('poorest'))}% and ${signed(changed('richest'))}%`, good: ([['income', 1.5, 3], ['poorest', 7, 13], ['richest', 0.3, 1.5]] as const).every(([key, low, high]) => -changed(key) >= low && -changed(key) <= high) },
      { id: '19', asks: 'What farms make in 2075 as wells give out', needs: '3 to 12% lower in India, at most 3% lower in the world', says: `India ${india.map((value) => signed(-value)).join(', ')}%, the world ${responses.map((response) => signed(-food(response))).join(', ')}%`, good: india.every((value) => value >= 3 && value <= 12) && responses.every((response) => food(response) <= 3) },
      { id: '20', asks: 'People moved by the sea by 2100, in the ten countries that lose most', needs: '7 to 54 million in every future, more where it is warmer', says: `${Math.min(...moved).toFixed(1)} to ${Math.max(...moved).toFixed(1)} million, ${warmer ? 'more' : 'not more'} where it is warmer`, good: Math.min(...moved) >= 7 && Math.max(...moved) <= 54 && warmer },
      { id: '21', asks: 'The same futures with these dangers and without', needs: 'more dead in 90% of pairs, a lower life score, and level 3 or worse no rarer', says: `more dead in ${each((row) => `${percent(row.map((entry) => entry.with.dead > entry.without.dead)).toFixed(0)}%`)}; level 3 or worse ${moves.map((entry) => `${entry.without.toFixed(1)} \u2192 ${entry.with.toFixed(1)}%`).join(', ')} of ${now.futures.toLocaleString('en-US')} futures`, good: all((row) => percent(row.map((entry) => entry.with.dead > entry.without.dead)) >= 90 && mean(row.map((entry) => entry.with.living / entry.without.living)) < 1) && moves.every((entry) => entry.with >= entry.without) },
      { id: '22', asks: 'A run from a past start', needs: 'the same to the last digit', says: `the same in ${past.filter(Boolean).length} of ${past.length}`, good: past.every(Boolean) },
    ]
    const middle = own('severe'), range = (row: number[]): number[] => [0.1, 0.5, 0.9].map((q) => Number(mid(row, q).toPrecision(6)))
    const found = { response: 'severe', futures: middle.length, more: range(middle.map((entry) => (entry.with.dead - entry.without.dead) / 1e6)), level: moves.filter((entry) => entry.response === 'severe').flatMap((entry) => [entry.without, entry.with]).map((value) => Number(value.toFixed(1))), slow: { share: Number(percent(middle.map((entry) => entry.slow.length > 0)).toFixed(0)), dead: range(middle.filter((entry) => entry.slow.length > 0).map((entry) => entry.ill)) }, heat: range(middle.map((entry) => entry.hot)), income: range(middle.map((entry) => 100 * (entry.with.income / entry.without.income - 1))), poorest: range(middle.map((entry) => 100 * (entry.with.poorest / entry.without.poorest - 1))), india: Number(india[1].toFixed(1)), food: Number(food('severe').toFixed(1)), moved: range(middle.map((entry) => entry.moved)) }
    writeFileSync('src/data/century/dangers-tests.json', `${JSON.stringify({ futures: futures, lines: lines, found: found }, null, 1)}\n`)
    stamped({ results: ['dangers-tests.json'] })
    console.log(lines.map((line) => `${line.good ? 'pass' : 'FAIL'} ${line.id} ${line.asks} | ${line.needs} | ${line.says}`).join('\n'), JSON.stringify(found))
  }
}
