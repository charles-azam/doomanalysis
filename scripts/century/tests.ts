import { readFileSync, writeFileSync } from 'node:fs'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { century, responses, type Response } from '../../src/model/century/engine.ts'
import { levelOf } from '../../src/model/century/levels.ts'
import { loadSetup } from '../../src/model/century/load.ts'

/** The tests of research/century/tests.md that futures can answer: 1 to 9 and 11 to 14. `node tests.ts [futures] [workers] [--write]`. */
type Place = { gdp: number[]; civil: number[]; coups: number[] }
type Task = { from: number; seed: number; response: Response; warmer: number }
type Row = Task & { places: Place[] | null; poorer: number | null; atWar: number; stateWars: number; income: number; living: number; warming: number; both: number; dead: number; lost: number; deadMost: number; lostMost: number; storms: [number, number]; stopped: number | null; path: string; low: number; lostAt: number[] }
const [futures = 120, crew = 6] = process.argv.slice(2).filter((word) => !word.startsWith('--')).map(Number)
const starts = [1980, 1985, 1990, 1995, 2000, 2005, 2010]

function row(task: Task): Row {
  const run = century({ setup: setupOf(task.from), seed: task.seed, to: task.from < 2025 ? 2025 : 2100, quiet: true, response: task.response, warmer: task.warmer }), n = run.ids.length, s = run.series
  const years = run.stopped === null ? run.world.length : Math.max(1, run.stopped - run.from), level = levelOf({ run: run })
  const coups = run.ids.map(() => Array.from({ length: years }, () => 0))
  for (const event of run.events) if ((event.type === 'coup' || event.type === 'coup-failed') && event.year - run.from < years) coups[run.ids.indexOf(event.places[0])][event.year - run.from]++
  const line = (series: ArrayLike<number>, k: number): number[] => Array.from({ length: years }, (_, y) => series[y * n + k])
  const places = task.seed <= 45 && task.warmer === 0 && task.from === 2025 ? run.ids.map((_, k) => ({ gdp: line(s.gdp, k).map(Math.round), civil: line(s.civil, k), coups: coups[k] })) : null
  const after = task.from < 2025 ? 2025 - task.from : 45
  let war = 0
  for (let y = 1; y < years; y++) for (let k = 0; k < n; k++) war += Number(s.civil[y * n + k] === 2)
  const wild = (from: number, to: number): number => run.events.filter((event) => event.year >= from && event.year <= to && (event.type === 'famine' || (event.type === 'hazard' && (event.about === 'great-storm' || event.about === 'great-flood')))).length / Math.max(1, Math.min(to, run.from + years - 1) - from + 1)
  const last = run.world[years - 1]
  return { ...task, places: places, poorer: years > after ? run.ids.filter((_, k) => s.gdp[after * n + k] < s.gdp[k]).length : null, atWar: war / Math.max(1, years - 1), stateWars: run.events.filter((event) => event.type === 'interstate-war' && event.detail !== 'known').length, income: last.gdp / last.pop, living: last.living, warming: last.warming, both: level.both, dead: level.dead, lost: level.lost, deadMost: level.deadMost, lostMost: level.lostMost, storms: [wild(2026, 2050), run.stopped === null ? wild(2075, 2100) : NaN], stopped: run.stopped, path: run.path, low: run.world.find(({ year }) => year === 2050)?.inHeat ?? 0, lostAt: [2025, 2050, 2075, 2100].map((year) => (run.stopped === null || year < run.stopped ? run.world[year - run.from]?.lost ?? NaN : NaN)) }
}
const setups = new Map<number, ReturnType<typeof loadSetup>>()
function setupOf(from: number): ReturnType<typeof loadSetup> { const known = setups.get(from); if (known) return known; const made = loadSetup({ from: from }); setups.set(from, made); return made }

const mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length
const quantile = (values: number[], share: number): number => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(share * values.length))]
/** The count of tests 1 to 7, the same for the record and for futures. */
export function study(worlds: Place[][]): Record<string, number> {
  const losses: Record<string, number[]> = { conflict: [], coup: [], fall: [] }, hits: Record<string, [number, number]> = {}
  for (const places of worlds) {
    const T = places[0].gdp.length
    if (T < 40) continue
    const growth = places.map(({ gdp }) => gdp.map((value, t) => (t === 0 ? 0 : Math.log(value / gdp[t - 1])))), usual = Array.from({ length: T }, (_, t) => mean(growth.map((line) => line[t])))
    const none = (line: number[], t: number, span: number, bad: (value: number) => boolean): boolean => !line.slice(t - span, t).some(bad)
    const kinds = { conflict: places.map(({ civil }) => civil.map((value, t) => t >= 6 && value >= 1 && none(civil, t, 5, (x) => x >= 1))), coup: places.map(({ coups }) => coups.map((value, t) => t >= 6 && value > 0 && none(coups, t, 3, (x) => x > 0))), fall: growth.map((line) => line.map((value, t) => t >= 6 && value < -0.07 && none(line, t, 5, (x) => x < -0.07))) }
    const names = ['conflict', 'coup', 'fall'] as const
    for (const name of names) kinds[name].forEach((line, at) => line.forEach((is, t) => { if (is && t + 10 < T) losses[name].push(growth[at].slice(t, t + 11).reduce((sum, value, k) => sum + value - usual[t + k], 0)) }))
    const thirds = Array.from({ length: T }, (_, t) => { const order = places.map((_, at) => at).sort((a, b) => places[a].gdp[t] - places[b].gdp[t]), third: number[] = []; order.forEach((at, rank) => { third[at] = Math.floor((3 * rank) / places.length) }); return third })
    const soon = (name: (typeof names)[number], at: number, t: number): boolean => [1, 2, 3].some((d) => kinds[name][at][t + d])
    for (const b of names) {
      const base = new Map<string, [number, number]>()
      for (let t = 8; t < T - 3; t++) for (let at = 0; at < places.length; at++) {
        if (names.some((name) => [0, 1, 2].some((d) => kinds[name][at][t - d]))) continue
        const key = `${thirds[t][at]}:${Math.floor(t / 15)}`, entry = base.get(key) ?? [0, 0]
        base.set(key, [entry[0] + Number(soon(b, at, t)), entry[1] + 1])
      }
      for (const a of names) if (a !== b) for (let t = 8; t < T - 3; t++) for (let at = 0; at < places.length; at++) if (kinds[a][at][t]) {
        const usualOdds = base.get(`${thirds[t][at]}:${Math.floor(t / 15)}`)
        if (!usualOdds) continue
        const entry = hits[`${a} to ${b}`] ?? [0, 0]
        hits[`${a} to ${b}`] = [entry[0] + Number(soon(b, at, t)), entry[1] + usualOdds[0] / usualOdds[1]]
      }
    }
  }
  return { ...Object.fromEntries(Object.entries(losses).map(([name, values]) => [`after ${name}`, 100 * mean(values)])), ...Object.fromEntries(Object.entries(hits).map(([name, [got, usual]]) => [name, got / usual])) }
}

if (!isMainThread) parentPort!.postMessage((workerData as Task[]).map(row))
else {
  const seeds = Array.from({ length: futures }, (_, at) => at + 1)
  const tasks: Task[] = [...responses.flatMap((response) => seeds.flatMap((seed) => [{ from: 2025, seed: seed, response: response, warmer: 0 }, ...(seed <= futures / 2 ? [{ from: 2025, seed: seed, response: response, warmer: 1 }] : [])])), ...starts.flatMap((from) => seeds.slice(0, Math.max(60, futures / 2)).map((seed) => ({ from: from, seed: seed, response: 'mild' as const, warmer: 0 })))]
  const rows = (await Promise.all(Array.from({ length: crew }, (_, at) => new Promise<Row[]>((resolve, reject) => { const worker = new Worker(new URL(import.meta.url), { workerData: tasks.filter((_, k) => k % crew === at), argv: process.argv.slice(2) }); worker.on('message', resolve); worker.on('error', reject) })))).flat()
  const history = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as { from: number; countries: Record<string, { gdp: (number | null)[]; civil: (number | null)[]; coups: (number | null)[] }>; began: [number, string][] }
  const record = study([Object.values(history.countries).filter(({ gdp }) => gdp.every((value) => value)).map(({ gdp, civil, coups }) => ({ gdp: gdp as number[], civil: civil.map((x) => x ?? 0), coups: coups.map((x) => x ?? 0) }))])
  const limits: Record<string, [number, number]> = { 'after conflict': [-18.2, -7.6], 'after coup': [-13.8, -4.7], 'after fall': [-30.3, -22.3], 'conflict to coup': [1.64, 3.4], 'conflict to fall': [1.1, 2.18], 'fall to conflict': [0.93, 2.1], 'fall to coup': [0.96, 1.95] }
  const of = (response: Response, warmer = 0): Row[] => rows.filter((entry) => entry.from === 2025 && entry.response === response && entry.warmer === warmer).sort((a, b) => a.seed - b.seed)
  const studies = Object.fromEntries(responses.map((response) => [response, study(of(response).flatMap(({ places }) => (places ? [places] : [])))]))
  const lines: [string, string, boolean][] = Object.entries(limits).map(([name, [low, high]], at) => [`${at + 1} ${name}: record ${record[name].toFixed(2)}, ${low} to ${high}`, responses.map((response) => studies[response][name].toFixed(2)).join(' / '), studies.mild[name] >= low && studies.mild[name] <= high])
  const poorer = of('mild').flatMap((entry) => (entry.poorer === null ? [] : [entry.poorer])), from1980 = rows.filter((entry) => entry.from === 1980).flatMap((entry) => (entry.poorer === null ? [] : [entry.poorer]))
  lines.push(['8a countries poorer in 2070: 20 to 40', responses.map((response) => quantile(of(response).flatMap((entry) => (entry.poorer === null ? [] : [entry.poorer])), 0.5)).join(' / '), quantile(poorer, 0.5) >= 20 && quantile(poorer, 0.5) <= 40])
  lines.push(['8b from 1980 to 2025: 30 inside', `${quantile(from1980, 0.1)} to ${quantile(from1980, 0.9)}, middle ${quantile(from1980, 0.5)}`, quantile(from1980, 0.1) <= 30 && quantile(from1980, 0.9) >= 30])
  let kept = 0
  const told: string[] = []
  for (const from of starts) {
    const mine = rows.filter((entry) => entry.from === from), years = Array.from({ length: 2025 - from }, (_, k) => from + 1 + k - history.from)
    const war = mean(years.map((t) => Object.values(history.countries).filter(({ civil }) => civil[t] === 2).length)), pairs = (JSON.parse(readFileSync('src/data/century/replay.json', 'utf8')) as { totals?: unknown }) && history.began.filter(([year]) => year > from).length
    const inside = (values: number[], truth: number): boolean => quantile(values, 0.1) <= truth && truth <= quantile(values, 0.9)
    const [a, b] = [inside(mine.map((entry) => entry.atWar), war), inside(mine.map((entry) => entry.stateWars), pairs)]
    kept += Number(a)
    told.push(`${from}: at war ${quantile(mine.map((entry) => entry.atWar), 0.1).toFixed(1)}-${quantile(mine.map((entry) => entry.atWar), 0.9).toFixed(1)} came ${war.toFixed(1)}${a ? '' : ' OUT'}; wars between states ${quantile(mine.map((entry) => entry.stateWars), 0.1)}-${quantile(mine.map((entry) => entry.stateWars), 0.9)}, fights filed ${pairs}${b ? '' : ' ?'}`)
  }
  lines.push([`9 countries at war, inside in ${kept} of 7`, told.join('\n     '), kept >= 5])
  for (const response of responses) {
    const plain = of(response).filter((entry) => entry.seed <= futures / 2), hot = of(response, 1), pairs = plain.map((entry, at) => [entry, hot[at]] as const).filter(([a, b]) => a.stopped === null && b.stopped === null)
    const share = mean(pairs.map(([a, b]) => Number(b.income < a.income))), change = mean(pairs.map(([a, b]) => b.living - a.living))
    lines.push([`11 one degree warmer, ${response}`, `poorer in ${(100 * share).toFixed(0)}% of ${pairs.length}, life score ${(100 * change).toFixed(1)}, income ${(100 * (Math.exp(mean(pairs.map(([a, b]) => Math.log(b.income / a.income)))) - 1)).toFixed(0)}%`, share >= 0.9 && change < 0])
    const early = mean(of(response).map((entry) => entry.storms[0])), late = mean(of(response).flatMap((entry) => (Number.isNaN(entry.storms[1]) ? [] : [entry.storms[1]])))
    lines.push([`12 storms, floods and famines a year, ${response}`, `${early.toFixed(2)} then ${late.toFixed(2)}`, late > early])
  }
  const share = (response: Response, least: number, by: 'both' | 'dead' | 'lost'): number => mean(of(response).map((entry) => Number(entry[by] >= least)))
  lines.push(['14 level 3 or worse', responses.map((response) => `${(100 * share(response, 3, 'both')).toFixed(1)}%`).join(' / '), share('mild', 3, 'both') <= share('severe', 3, 'both') && share('severe', 3, 'both') <= share('extreme', 3, 'both')])
  for (const [name, says, good] of lines) console.log(good ? 'pass' : 'FAIL', name, '|', says)
  for (const response of responses) {
    const mine = of(response), alive = mine.filter((entry) => entry.stopped === null)
    console.log(response, 'levels', [1, 2, 3, 4, 5].map((level) => (100 * mean(mine.map((entry) => Number(entry.both === level)))).toFixed(1)).join(' '), '| by dead', [1, 2, 3, 4, 5].map((level) => (100 * mean(mine.map((entry) => Number(entry.dead === level)))).toFixed(1)).join(' '), '| lost', [0, 1, 2, 3].map((at) => (100 * quantile(alive.map((entry) => entry.lostAt[at]), 0.5)).toFixed(1)).join(' '), '| income', Math.round(quantile(alive.map((entry) => entry.income), 0.5)), Math.round(quantile(alive.map((entry) => entry.income), 0.1)), '| warming', quantile(alive.map((entry) => entry.warming), 0.5).toFixed(2), '| score', (100 * quantile(alive.map((entry) => entry.living), 0.5)).toFixed(0))
  }
  if (process.argv.includes('--write')) writeFileSync('src/data/century/tests.json', `${JSON.stringify({ futures: futures, lines: lines.map(([name, says, good]) => ({ name: name, says: says, good: good })) }, null, 1)}\n`)
}
