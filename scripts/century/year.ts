import { readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import type { Century } from '../../src/model/century/setup.ts'
import type { Forecast } from '../../src/model/year.ts'
import { share } from './pool.ts'

/**
 * What the simulation gives the predictions of src/data/year-2027.json: the share of its futures in which each comes true, for those it can speak of.
 *
 * nice node --experimental-strip-types scripts/century/year.ts [--runs 10000] [--workers 4]          prints the shares beside the ones in the file
 * nice node --experimental-strip-types scripts/century/year.ts --write                              puts them in the file, until the year begins
 *
 * The simulation starts in 2025 and moves by whole years. It does not know the news of December 2026, and the bar is not always the one of the prediction: `counts` says what was counted.
 */
const file = 'src/data/year-2027.json', year = 2027, batch = 100
type Event = Century['events'][number]
type Seen = { /** The events of the year. */ of: (...types: string[]) => Event[]; at: (name: 'civil', year: number, i: number) => number; run: Century; /** Growth of output from the year before: of one country, or of the world. */ growth: (id?: string) => number }

const atWar = ({ seen, one, other }: { seen: Seen; one: string; other: readonly string[] }): boolean => seen.of('interstate-war', 'clash').some(({ places }) => places.includes(one) && places.some((place) => other.includes(place)))
/** Deaths at once in a disaster of one of these kinds. */
const killed = ({ seen, kinds, least }: { seen: Seen; kinds: readonly string[]; least: number }): boolean => seen.of('hazard').some(({ about, size }) => (size ?? 0) >= least && kinds.includes(about ?? ''))
const sahel = ['MLI', 'BFA', 'NER'], quakes = ['great-earthquake', 'tokyo-inland', 'alpine-fault', 'nankai-trough', 'istanbul', 'valparaiso-santiago', 'kuril-trench', 'southern-san-andreas', 'lima', 'hikurangi-wellington', 'tehran', 'himalaya-nepal', 'manila-west-valley', 'cascadia', 'crete-tsunami']
const weather = ['great-storm', 'great-flood', 'indus-monsoon-flood', 'bengal-cyclone', 'himalaya-glacial-lake', 'california-megaflood', 'yangtze-flood', 'seine-paris', 'miami-hurricane', 'porto-alegre-flood', 'libya-storm-dams']
const nato = ['USA', 'CAN', 'GBR', 'FRA', 'DEU', 'ITA', 'ESP', 'PRT', 'NLD', 'BEL', 'LUX', 'DNK', 'NOR', 'SWE', 'FIN', 'ISL', 'EST', 'LVA', 'LTU', 'POL', 'CZE', 'SVK', 'HUN', 'ROU', 'BGR', 'HRV', 'SVN', 'ALB', 'MNE', 'MKD', 'GRC', 'TUR']
const battle = 'The two states fight and at least 25 people die in battle.'

const counted: Record<string, { counts: string; when: (seen: Seen) => boolean }> = {
  'ukraine-ceasefire-holds': { counts: 'The war ends in 2027, by a truce, a treaty or a victory.', when: (seen) => seen.of('interstate-end').some(({ places }) => places.join() === 'RUS,UKR') },
  'sahel-capital-falls': { counts: 'Rebels win the war in Mali, Burkina Faso or Niger in 2027.', when: (seen) => seen.of('conflict-end').some(({ places, detail }) => sahel.includes(places[0]) && detail === 'rebel victory') },
  'india-pakistan-fighting': { counts: battle, when: (seen) => atWar({ seen: seen, one: 'IND', other: ['PAK'] }) },
  'china-taiwan-attack-or-blockade': { counts: 'China attacks. The simulation has no blockade.', when: (seen) => atWar({ seen: seen, one: 'CHN', other: ['TWN'] }) },
  'cambodia-thailand-fighting': { counts: battle, when: (seen) => atWar({ seen: seen, one: 'KHM', other: ['THA'] }) },
  'ethiopia-eritrea-war': { counts: battle, when: (seen) => atWar({ seen: seen, one: 'ERI', other: ['ETH'] }) },
  'us-cuba-strikes': { counts: `${battle.slice(0, -1)}, a higher bar than here. It does not know the strike of 28 December 2026.`, when: (seen) => atWar({ seen: seen, one: 'CUB', other: ['USA'] }) },
  'russia-nato-soldiers-killed': { counts: 'Russia and a state of NATO fight and at least 25 people die in battle, a higher bar than here.', when: (seen) => atWar({ seen: seen, one: 'RUS', other: nato }) },
  'nuclear-weapon-used': { counts: 'A nuclear weapon is used in a war.', when: (seen) => seen.of('nuclear-use').length > 0 },
  'three-coups-one-successful': { counts: 'Coups are tried in at least three countries and one succeeds.', when: (seen) => new Set(seen.of('coup', 'coup-failed').map(({ places }) => places[0])).size >= 3 && seen.of('coup').length > 0 },
  'sahel-coup': { counts: 'A coup succeeds in Mali, Burkina Faso or Niger.', when: (seen) => seen.of('coup').some(({ places }) => sahel.includes(places[0])) },
  'new-civil-war': { counts: 'Fighting inside a country passes 1,000 battle deaths in 2027, where it had not in 2025 or 2026.', when: ({ at, run }) => run.ids.some((_, i) => at('civil', year, i) === 2 && at('civil', year - 1, i) !== 2 && at('civil', year - 2, i) !== 2) },
  'earthquake-10000-dead': { counts: 'An earthquake kills at least 10,000 people.', when: (seen) => killed({ seen: seen, kinds: quakes, least: 10_000 }) },
  'storm-or-flood-10000-dead': { counts: 'A storm or a flood kills at least 10,000 people.', when: (seen) => killed({ seen: seen, kinds: weather, least: 10_000 }) },
  'pandemic-emergency': { counts: 'A pandemic begins.', when: (seen) => seen.of('pandemic').length > 0 },
  'world-growth-2027': { counts: 'World output, at purchasing power, grows by 3.2% or more.', when: ({ growth }) => growth() >= 0.032 },
  'germany-growth-one-percent': { counts: 'Output of Germany grows by 1.0% or more.', when: ({ growth }) => growth('DEU') >= 0.01 },
  'china-official-growth': { counts: 'Output of China grows by 4.5% or more.', when: ({ growth }) => growth('CHN') >= 0.045 },
  'fossil-co2-rises': { counts: 'Carbon dioxide from fuel and cement rises from 2026 to 2027.', when: ({ run }) => run.world.find((entry) => entry.year === year)!.co2 > run.world.find((entry) => entry.year === year - 1)!.co2 },
}
const names = Object.keys(counted)

function see({ run }: { run: Century }): Seen {
  const n = run.ids.length, at = (name: 'civil' | 'pop' | 'gdp', of: number, i: number): number => run.series[name][(of - run.from) * n + i], events = run.events.filter((event) => event.year === year)
  const output = (of: number, id?: string): number => run.ids.reduce((sum, own, i) => (id === undefined || own === id ? sum + at('pop', of, i) * at('gdp', of, i) : sum), 0)
  return { run: run, at: at, of: (...types) => events.filter(({ type }) => types.includes(type)), growth: (id) => output(year, id) / output(year - 1, id) - 1 }
}

if (!isMainThread) {
  const setup = loadSetup({ from: year - 2 })
  parentPort!.on('message', ({ first, count }: { first: number; count: number }) => {
    const came = names.map(() => 0)
    for (let seed = first; seed < first + count; seed++) {
      const seen = see({ run: century({ setup: setup, seed: seed, to: year + 1, quiet: true }) })
      names.forEach((id, k) => { if (counted[id].when(seen)) came[k]++ })
    }
    parentPort!.postMessage(came)
  })
} else {
  const { values } = parseArgs({ options: { runs: { type: 'string', default: '10000' }, workers: { type: 'string', default: '4' }, write: { type: 'boolean', default: false } } })
  const runs = Number(values.runs), forecast = JSON.parse(readFileSync(file, 'utf8')) as Forecast, began = Date.now()
  if (values.write && (new Date().getUTCFullYear() >= year || runs !== forecast.futures)) throw new Error(`The forecast is closed from ${year} on, and holds counts of ${forecast.futures} futures.`)
  const pool = Array.from({ length: Number(values.workers) }, () => new Worker(new URL(import.meta.url)))
  const parts = await share<{ first: number; count: number }, number[]>({ pool: pool, tasks: Array.from({ length: Math.ceil(runs / batch) }, (_, k) => ({ first: 1 + k * batch, count: Math.min(batch, runs - k * batch) })), name: 'year', began: began })
  await Promise.all(pool.map((worker) => worker.terminate()))
  const chances = new Map(names.map((id, k) => [id, parts.reduce((sum, part) => sum + part[k], 0) / runs]))
  for (const [id, chance] of chances) console.log(`${id}: ${chance}, in the file ${forecast.predictions.find((of) => of.id === id)?.sim?.chance ?? 'nothing'}`)
  const unknown = names.filter((id) => !forecast.predictions.some((of) => of.id === id))
  if (unknown.length > 0) throw new Error(`No such prediction: ${unknown.join(', ')}`)
  if (values.write) {
    const predictions = forecast.predictions.map(({ sim: _, others, for: pro, against, ...of }) => ({ ...of, ...(chances.has(of.id) && { sim: { chance: chances.get(of.id)!, counts: counted[of.id].counts } }), others: others, for: pro, against: against }))
    writeFileSync(file, `${JSON.stringify({ ...forecast, predictions: predictions }, null, 1)}\n`)
  }
}
