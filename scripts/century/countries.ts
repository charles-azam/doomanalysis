import { writeFileSync } from 'node:fs'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import type { Ahead, AheadFile, Danger, Track } from '../../src/model/century/ahead.ts'
import { aheadTracks, aheadYears, lifeParts } from '../../src/model/century/ahead.ts'
import { century, type Response } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import type { Century } from '../../src/model/century/setup.ts'
import { stamped } from './stamp.ts'

/**
 * What the futures hold for each country: the middle and the 80% range of its income, life expectancy and people, and how often each danger comes. Writes src/data/century/ahead.json for the pages of the countries.
 * nice node --experimental-strip-types scripts/century/countries.ts [futures, 10000] [workers, 5]
 * Everything is counted under the middle assumption on how societies answer. The first 3,000 futures are then run under the two others, for the range of each danger.
 * About forty minutes for 10,000 futures on eight workers. The numbers of one track in one year are counted in a thousand steps, so a range is right to about half a percent.
 */
const steps = 1000
/** The futures one worker runs: from the first, every `by`th, up to the last. */
type Task = { from: number; by: number; futures: number; others: number }
type Counted = { counts: Uint32Array<ArrayBuffer>; odds: Map<string, number>; /** The same dangers under the two other assumptions. */ sides: Map<string, number>[]; still: number[]; /** How far each part of the life score of each country moves by 2100, summed over the futures where the whole gets worse. */ falls: Float64Array<ArrayBuffer> }

/** The ends of the steps of each track. Income is counted by its logarithm, and people by the logarithm of their number against the start. */
const spans: Record<Track, [number, number]> = { income: [Math.log(50), Math.log(5e7)], life: [15, 115], people: [-7, 3], score: [0, 1] }
const scaled = ({ track, value, start }: { track: Track; value: number; start: number }): number => track === 'life' || track === 'score' ? value : Math.log(track === 'people' ? value / start : value)
const back = ({ track, scaled: value, start }: { track: Track; scaled: number; start: number }): number => track === 'life' || track === 'score' ? value : Math.exp(value) * (track === 'people' ? start : 1)

/** The life score of every country in every year: the average of its four parts, as a country is graded everywhere on the site. */
const scoresOf = ({ run }: { run: Century }): Float32Array => run.series.health.map((health, at) => (health + run.series.comfort[at] + run.series.safety[at] + run.series.surroundings[at]) / 4)

/** The dangers of one future, each said once: `USA|war:CHN`, `USA|fighting`. What is known to have begun before the futures part is left out. */
function dangersOf({ run, score }: { run: Century; score: Float32Array }): Set<string> {
  const said = new Set<string>(), wide = run.ids.length, last = 75 * wide
  for (const event of run.events) {
    if (event.detail === 'known') continue
    const [first, second] = event.places
    // A war between states has killed 1,000 people in a year: at once, or after a clash that grew.
    if (event.type === 'interstate-war' || event.type === 'interstate-rise') { said.add(`${first}|war:${second}`); said.add(`${second}|war:${first}`); said.add(`${first}|war`); said.add(`${second}|war`) }
    if (event.type === 'nuclear-use') for (const iso3 of event.places) said.add(`${iso3}|bomb`)
    if (event.type === 'coup' || event.type === 'famine' || event.type === 'takeover') said.add(`${first}|${event.type}`)
    if (event.type === 'conflict-start' || event.type === 'war-start') said.add(`${first}|divide:${event.about}`)
  }
  for (let at = 2 * wide; at < run.series.civil.length; at++) {
    if (run.series.civil[at] > 0) said.add(`${run.ids[at % wide]}|fighting`)
    if (run.series.civil[at] > 1) said.add(`${run.ids[at % wide]}|civil`)
    if (run.series.killed[at] > 0.01 * run.series.pop[at - wide]) said.add(`${run.ids[at % wide]}|toll`)
  }
  // How it stands in 2100 beside today, in the futures whose record gets there.
  if (run.stopped === null) for (let at = 0; at < wide; at++) {
    if (score[last + at] < score[at]) said.add(`${run.ids[at]}|worse`)
    if (run.series.gdp[last + at] < run.series.gdp[at]) said.add(`${run.ids[at]}|poorer`)
  }
  return said
}

const sides: Response[] = ['mild', 'extreme']
function count({ from, by, futures, others }: Task): Counted {
  const setup = loadSetup({ from: 2025 }), odds = new Map<string, number>(), still = aheadYears.map(() => 0)
  let counts = new Uint32Array(0), falls = new Float64Array(0)
  for (let seed = from; seed <= futures; seed += by) {
    // The very futures of futures.json: the quicker way of running gives as many of everything, but others under the same numbers.
    const run = century({ setup: setup, seed: seed, to: 2100 }), wide = run.ids.length, score = scoresOf({ run: run })
    if (counts.length === 0) { counts = new Uint32Array(wide * aheadYears.length * aheadTracks.length * steps); falls = new Float64Array(wide * lifeParts.length) }
    const series: Record<Track, Float32Array> = { income: run.series.gdp, life: run.series.life, people: run.series.pop, score: score }
    aheadYears.forEach((year, when) => {
      if (run.stopped !== null && year >= run.stopped) return
      still[when]++
      for (let at = 0; at < wide; at++) aheadTracks.forEach((track, which) => {
        const [low, high] = spans[track], value = scaled({ track: track, value: series[track][(year - 2025) * wide + at], start: series[track][at] })
        const step = Math.min(steps - 1, Math.max(0, Math.floor((steps * (value - low)) / (high - low))))
        counts[((at * aheadYears.length + when) * aheadTracks.length + which) * steps + step]++
      })
    })
    if (run.stopped === null) for (let at = 0; at < wide; at++) if (score[75 * wide + at] < score[at]) lifeParts.forEach((part, k) => { falls[at * lifeParts.length + k] += run.series[part][75 * wide + at] - run.series[part][at] })
    for (const danger of dangersOf({ run: run, score: score })) odds.set(danger, (odds.get(danger) ?? 0) + 1)
  }
  const beside = sides.map((response) => {
    const found = new Map<string, number>()
    for (let seed = from; seed <= others; seed += by) {
      const run = century({ setup: setup, seed: seed, to: 2100, response: response })
      for (const danger of dangersOf({ run: run, score: scoresOf({ run: run }) })) found.set(danger, (found.get(danger) ?? 0) + 1)
    }
    return found
  })
  return { counts: counts, odds: odds, sides: beside, still: still, falls: falls }
}

/** The value under which a share of the counted futures lies, along a straight line inside its step. */
function under({ row, all, share }: { row: Uint32Array; all: number; share: number }): number {
  let before = 0
  for (let step = 0; step < steps; step++) {
    if (before + row[step] >= share * all && row[step] > 0) return (step + (share * all - before) / row[step]) / steps
    before += row[step]
  }
  return 1
}

if (!isMainThread) parentPort!.postMessage(count(workerData as Task))
else {
  const futures = Number(process.argv[2] ?? 10_000), crew = Number(process.argv[3] ?? 5), others = Math.min(3000, futures), began = Date.now()
  const parts = await Promise.all(Array.from({ length: crew }, (_, at) => new Promise<Counted>((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { from: at + 1, by: crew, futures: futures, others: others } satisfies Task })
    worker.on('message', resolve)
    worker.on('error', reject)
  })))
  const first = century({ setup: loadSetup({ from: 2025 }), seed: 1, to: 2026, quiet: true }), counts = parts[0].counts
  for (const part of parts.slice(1)) for (let at = 0; at < counts.length; at++) counts[at] += part.counts[at]
  const odds = new Map<string, number>(), falls = parts[0].falls.map((_, at) => parts.reduce((sum, part) => sum + part.falls[at], 0))
  for (const part of parts) for (const [danger, times] of part.odds) odds.set(danger, (odds.get(danger) ?? 0) + times)
  const besides = sides.map((_, side) => { const all = new Map<string, number>(); for (const part of parts) for (const [danger, times] of part.sides[side]) all.set(danger, (all.get(danger) ?? 0) + times); return all })
  const still = aheadYears.map((_, when) => parts.reduce((sum, part) => sum + part.still[when], 0)), round = (value: number): number => Number(value.toPrecision(4))
  const startOf: Record<Track, Float32Array> = { income: first.series.gdp, life: first.series.life, people: first.series.pop, score: scoresOf({ run: first }) }
  const countries = Object.fromEntries(first.ids.map((iso3, at): [string, Ahead] => {
    const tracks = Object.fromEntries(aheadTracks.map((track, which) => [track, aheadYears.map((year, when): [number, number, number] => {
      const start = startOf[track][at]
      if (year === 2025) return [round(start), round(start), round(start)]
      const from = ((at * aheadYears.length + when) * aheadTracks.length + which) * steps, row = counts.subarray(from, from + steps), [low, high] = spans[track]
      return [0.1, 0.5, 0.9].map((share) => round(back({ track: track, scaled: low + (high - low) * under({ row: row, all: still[when], share: share }), start: start }))) as [number, number, number]
    })])) as Record<Track, [number, number, number][]>
    const of = (danger: string): number => round((odds.get(`${iso3}|${danger}`) ?? 0) / futures)
    const acrossOf = (danger: string): [number, number] => { const all = [of(danger), ...besides.map((side) => round((side.get(`${iso3}|${danger}`) ?? 0) / others))]; return [Math.min(...all), Math.max(...all)] }
    const named = (kind: string): [string, number][] => [...odds.keys()].filter((key) => key.startsWith(`${iso3}|${kind}:`)).map((key): [string, number] => [key.slice(key.indexOf(':') + 1), of(key.slice(4))]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    return [iso3, { ...tracks, dangers: { fighting: of('fighting'), civil: of('civil'), coup: of('coup'), bomb: of('bomb'), famine: of('famine'), takeover: of('takeover'), war: of('war'), toll: of('toll'), worse: of('worse'), poorer: of('poorer') }, across: Object.fromEntries((['fighting', 'civil', 'coup', 'bomb', 'famine', 'takeover', 'war', 'toll', 'worse', 'poorer'] as Danger[]).map((danger) => [danger, acrossOf(danger)])) as Ahead['across'], wars: named('war').slice(0, 5).map(([other, share]): [string, number, number, number] => [other, share, ...acrossOf(`war:${other}`)]), divides: Object.fromEntries(named('divide')), falls: lifeParts.map((_, k) => Number((falls[at * lifeParts.length + k] / Math.max(1, odds.get(`${iso3}|worse`) ?? 0)).toFixed(3))) }]
  }))
  const file: AheadFile = { futures: futures, others: others, still: still, countries: countries }
  writeFileSync('src/data/century/ahead.json', JSON.stringify(file) + '\n')
  if (futures === 10_000) stamped({ results: ['ahead.json'] })
  console.log(`${futures} futures, ${Math.round((Date.now() - began) / 1000)} s`)
}
