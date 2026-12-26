import { writeFileSync } from 'node:fs'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { century, responses, type Response } from '../../src/model/century/engine.ts'
import { causes, europeInNato, levelOf, causeOf, type Cause, type LevelsFile, type Row } from '../../src/model/century/levels.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import type { Setup } from '../../src/model/century/setup.ts'
import { share } from './pool.ts'
import { stamped } from './stamp.ts'

/**
 * The same futures under each of the three answers of societies: the level each one reaches, what brings it there, and the wars between states. Writes src/data/century/levels.json for the front page and the method.
 * nice node --experimental-strip-types scripts/century/levels.ts [futures, 10000] [workers, 7]
 * With --without after them it runs the same futures without the slow dangers of dangers.ts, and writes only their levels, in levels-without.json. dangers.ts reads both.
 */
const spared = process.argv.includes('--without')
const years = [2030, 2040, 2050, 2060, 2070, 2080, 2090, 2100], until = [2035, 2050, 2100]
type Task = { response: Response; from: number; to: number }
type One = { both: number; dead: number; lost: number; cause: Cause; boom: boolean; reached: number[]; world: { lost: number; inHeat: number; warming: number; income: number }[]; poorer: number | null; score: number; atWar: number[]; wars: [string, number][] }

function one({ setup, seed, response }: { setup: Setup; seed: number; response: Response }): One {
  const run = century({ setup: setup, seed: seed, to: 2100, response: response, spared: spared }), n = run.ids.length, level = levelOf({ run: run }), wars = new Map<string, number>()
  for (const event of run.events) {
    if ((event.type !== 'interstate-war' && event.type !== 'interstate-rise') || event.detail === 'known' || event.places.length < 2) continue
    const sides = [...event.places.slice(0, 2)].sort(), eastern = sides.includes('RUS') && sides.some((iso3) => europeInNato.includes(iso3))
    for (const pair of [sides.join('-'), ...(eastern ? ['NATO-RUS'] : [])]) if (!wars.has(pair)) wars.set(pair, event.year)
  }
  const lived = (year: number): boolean => run.stopped === null || year < run.stopped
  return {
    both: level.both, dead: level.dead, lost: level.lost, cause: causeOf({ run: run }), boom: run.path === 'fast' || run.path === 'explosive',
    reached: years.map((year) => levelOf({ run: { ...run, world: run.world.filter((entry) => entry.year <= year), stopped: run.stopped !== null && run.stopped <= year ? run.stopped : null } }).both),
    world: years.map((year) => { const entry = run.world[year - 2025]; return lived(year) ? { lost: entry.lost, inHeat: entry.inHeat, warming: entry.warming + entry.chill, income: entry.gdp / entry.pop } : { lost: NaN, inHeat: NaN, warming: NaN, income: NaN } }),
    poorer: lived(2070) ? run.ids.filter((_, k) => run.series.gdp[45 * n + k] < run.series.gdp[k]).length : null, score: lived(2100) ? run.world[75].living : NaN,
    atWar: until.map((year) => (lived(year) ? run.ids.filter((_, k) => run.series.civil[(year - 2025) * n + k] === 2).length : NaN)), wars: [...wars],
  }
}
const near = (value: number, digits = 4): number => Number(value.toPrecision(digits))
const thirds = (values: number[]): [number, number, number] => { const row = values.filter((value) => !Number.isNaN(value)).sort((a, b) => a - b); return [0.1, 0.5, 0.9].map((q) => near(row[Math.min(row.length - 1, Math.floor(q * row.length))])) as [number, number, number] }
const mean = (values: number[]): number => { const row = values.filter((value) => !Number.isNaN(value)); return row.reduce((sum, value) => sum + value, 0) / Math.max(1, row.length) }
const counted = (values: number[]): number[] => [1, 2, 3, 4, 5].map((level) => values.filter((value) => value === level).length)

function rowOf({ all }: { all: One[] }): Row {
  const pairs = new Map<string, number[]>()
  for (const { wars } of all) for (const [pair, year] of wars) { const row = pairs.get(pair) ?? until.map(() => 0); until.forEach((last, at) => { if (year <= last) row[at]++ }); pairs.set(pair, row) }
  const boom = all.filter((entry) => entry.boom), plain = all.filter((entry) => !entry.boom)
  const part = (those: One[]): Row['boom'] => ({ futures: those.length, levels: counted(those.map(({ both }) => both)), poorer: thirds(those.map(({ poorer }) => poorer ?? NaN)), income: thirds(those.map(({ world }) => world[world.length - 1].income)) })
  return {
    levels: counted(all.map(({ both }) => both)), dead: counted(all.map(({ dead }) => dead)), lost: counted(all.map(({ lost }) => lost)),
    reached: years.map((_, at) => counted(all.map(({ reached }) => reached[at]))),
    causes: Object.fromEntries(causes.map((cause) => [cause, all.filter((entry) => entry.both >= 3 && entry.cause === cause).length])) as Record<Cause, number>,
    boom: part(boom), plain: part(plain), poorer: thirds(all.map(({ poorer }) => poorer ?? NaN)), score: thirds(all.map(({ score }) => score)), atWar: until.map((_, at) => near(mean(all.map(({ atWar }) => atWar[at])), 3)),
    world: Object.fromEntries((['lost', 'inHeat', 'warming', 'income'] as const).map((name) => [name, years.map((_, at) => thirds(all.map(({ world }) => world[at][name])))])) as Row['world'],
    wars: [...pairs].sort((a, b) => b[1][2] - a[1][2]).slice(0, 60).map(([pair, counts]) => [pair, ...counts.map((count) => near(count / all.length, 3))] as [string, number, number, number]),
  }
}

if (!isMainThread) {
  const setup = loadSetup({ from: 2025 })
  parentPort!.on('message', ({ response, from, to }: Task) => parentPort!.postMessage(Array.from({ length: to - from + 1 }, (_, at) => one({ setup: setup, seed: from + at, response: response }))))
} else {
  const futures = Number(process.argv[2] ?? 10000), crew = Number(process.argv[3] ?? 7), folder = spared ? 'src/data/century' : (process.argv[4] ?? 'src/data/century'), step = 50
  const pool = Array.from({ length: crew }, () => new Worker(new URL(import.meta.url), { argv: process.argv.slice(2) }))
  const tasks = responses.flatMap((response) => Array.from({ length: Math.ceil(futures / step) }, (_, at): Task => ({ response: response, from: at * step + 1, to: Math.min(futures, (at + 1) * step) })))
  const answers = await share<Task, One[]>({ pool: pool, tasks: tasks, name: 'levels', began: Date.now() })
  await Promise.all(pool.map((worker) => worker.terminate()))
  const file: LevelsFile = { futures: futures, years: years, until: until, rows: Object.fromEntries(responses.map((response) => [response, rowOf({ all: answers.flatMap((answer, at) => (tasks[at].response === response ? answer : [])) })])) as LevelsFile['rows'] }
  const name = spared ? 'levels-without.json' : 'levels.json'
  writeFileSync(`${folder}/${name}`, `${JSON.stringify(spared ? { futures: futures, levels: Object.fromEntries(responses.map((response) => [response, file.rows[response].levels])) } : file)}\n`)
  if (folder === 'src/data/century') stamped({ results: [name] })
  for (const response of responses) { const row = file.rows[response]; console.log(response, 'levels %', row.levels.map((count) => near((100 * count) / futures, 3)).join(' '), 'by dead', row.dead.map((count) => near((100 * count) / futures, 3)).join(' '), JSON.stringify(row.causes), 'poorer', row.poorer.join(' '), row.wars.slice(0, 12).map((war) => war.join(' ')).join(', ')) }
}
