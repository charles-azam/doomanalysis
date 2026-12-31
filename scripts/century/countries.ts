import { writeFileSync } from 'node:fs'
import type { Ahead, AheadFile, Danger, Track } from '../../src/model/century/ahead.ts'
import { aheadTracks, aheadYears, lifeParts } from '../../src/model/century/ahead.ts'
import { today } from '../../src/model/century/clock.ts'
import { century } from '../../src/model/century/engine.ts'
import { nowOf } from '../../src/model/century/now.ts'
import type { Century, Setup } from '../../src/model/century/setup.ts'
import type { Counter } from './counter.ts'

/**
 * What the futures hold for each country: the middle and the 80% range of its income, life expectancy and people, and how often each danger comes. Writes src/data/century/ahead.json for the pages of the countries.
 * pass.ts runs it. Everything is counted under the middle assumption on how societies answer. The first 3,000 futures are then run under the two others, for the range of each danger.
 * The numbers of one track in one year are counted in a thousand steps, so a range is right to about half a percent.
 */
const steps = 1000
type Counted = { counts: Uint32Array<ArrayBuffer>; odds: Map<string, number>; /** The same dangers under the two other assumptions. */ sides: Map<string, number>[]; still: number[]; /** How far each part of the life score of each country moves by 2100, summed over the futures where the whole gets worse. */ falls: Float64Array<ArrayBuffer> }

/** The ends of the steps of each track. Income is counted by its logarithm, and people by the logarithm of their number against the start. */
const spans: Record<Track, [number, number]> = { income: [Math.log(50), Math.log(5e7)], life: [15, 115], people: [-7, 3], score: [0, 1] }
const scaled = ({ track, value, start }: { track: Track; value: number; start: number }): number => track === 'life' || track === 'score' ? value : Math.log(track === 'people' ? value / start : value)
const back = ({ track, scaled: value, start }: { track: Track; scaled: number; start: number }): number => track === 'life' || track === 'score' ? value : Math.exp(value) * (track === 'people' ? start : 1)

/** The life score of every country in every year, as a country is graded everywhere on the site. */
const scoresOf = ({ run }: { run: Century }): Float32Array => run.series.score

/** The dangers of one future, each said once: `USA|war:CHN`, `USA|fighting`. What is known to have begun before the futures part is left out. */
function dangersOf({ run, score }: { run: Century; score: Float32Array }): Set<string> {
  const said = new Set<string>(), wide = run.ids.length, last = (run.to - run.from) * wide, now = (today - run.from) * wide
  for (const event of run.events) {
    if (event.detail === 'known') continue
    const [first, second] = event.places
    // A war between states has killed 1,000 people in a year: at once, or after a clash that grew.
    if (event.type === 'interstate-war' || event.type === 'interstate-rise') { said.add(`${first}|war:${second}`); said.add(`${second}|war:${first}`); said.add(`${first}|war`); said.add(`${second}|war`) }
    if (event.type === 'nuclear-use') for (const iso3 of event.places) said.add(`${iso3}|bomb`)
    if (event.type === 'coup' || event.type === 'famine' || event.type === 'takeover') said.add(`${first}|${event.type}`)
    if (event.type === 'conflict-start' || event.type === 'war-start') said.add(`${first}|divide:${event.about}`)
  }
  for (let at = now + wide; at < run.series.civil.length; at++) {
    if (run.series.civil[at] > 0) said.add(`${run.ids[at % wide]}|fighting`)
    if (run.series.civil[at] > 1) said.add(`${run.ids[at % wide]}|civil`)
    if (run.series.killed[at] > 0.01 * run.series.pop[at - wide]) said.add(`${run.ids[at % wide]}|toll`)
  }
  // How it stands in 2100 beside today. A future that ends counts as worse, as on the front page: left out, it would count as no worse.
  for (let at = 0; at < wide; at++) {
    if (run.stopped !== null || score[last + at] < score[now + at]) said.add(`${run.ids[at]}|worse`)
    if (run.stopped !== null || run.series.gdp[last + at] < run.series.gdp[now + at]) said.add(`${run.ids[at]}|poorer`)
  }
  return said
}

const sides = ['mild', 'extreme'] as const, most = 3000
const opened: Counter<Counted>['open'] = () => {
  const odds = new Map<string, number>(), still = aheadYears.map(() => 0), beside = sides.map(() => new Map<string, number>())
  let counts = new Uint32Array(0), falls = new Float64Array(0)
  const met = ({ run, table }: { run: Century; table: Map<string, number> }): void => { for (const danger of dangersOf({ run: run, score: scoresOf({ run: run }) })) table.set(danger, (table.get(danger) ?? 0) + 1) }
  return {
    start: ({ arm }) => ({ run }) => {
      if (arm !== 'severe') { met({ run: run, table: beside[sides.indexOf(arm as (typeof sides)[number])] }); return }
      const wide = run.ids.length, score = scoresOf({ run: run })
      if (counts.length === 0) { counts = new Uint32Array(wide * aheadYears.length * aheadTracks.length * steps); falls = new Float64Array(wide * lifeParts.length) }
      const series: Record<Track, Float32Array> = { income: run.series.gdp, life: run.series.life, people: run.series.pop, score: score }
      aheadYears.forEach((year, when) => {
        if (run.stopped !== null && year >= run.stopped) return
        still[when]++
        for (let at = 0; at < wide; at++) aheadTracks.forEach((track, which) => {
          const [low, high] = spans[track], value = scaled({ track: track, value: series[track][(year - run.from) * wide + at], start: series[track][at] })
          const step = Math.min(steps - 1, Math.max(0, Math.floor((steps * (value - low)) / (high - low))))
          counts[((at * aheadYears.length + when) * aheadTracks.length + which) * steps + step]++
        })
      })
      const now = (today - run.from) * wide, last = (run.to - run.from) * wide
      if (run.stopped === null) for (let at = 0; at < wide; at++) if (score[last + at] < score[now + at]) lifeParts.forEach((part, k) => { falls[at * lifeParts.length + k] += run.series[part][last + at] - run.series[part][now + at] })
      met({ run: run, table: odds })
    },
    part: () => ({ counts: counts, odds: odds, sides: beside, still: still, falls: falls }),
  }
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

export const countries: Counter<Counted> = {
  needs: (futures) => ({ severe: futures, mild: Math.min(most, futures), extreme: Math.min(most, futures) }), open: opened,
  write: ({ parts, futures, folder, setup }) => written({ parts: parts, futures: futures, folder: folder, setup: setup }),
}
function written({ parts, futures, folder, setup }: { parts: Counted[]; futures: number; folder: string; setup: Setup }): string[] {
  const others = Math.min(most, futures)
  const now = nowOf({ setup: setup }), startPeople = century({ setup: setup, seed: 1, to: setup.start.year, quiet: true }).series.pop
  // A worker that came to no future of the middle assumption has counted nothing.
  const held = parts.filter((part) => part.counts.length > 0), counts = held[0].counts
  for (const part of held.slice(1)) for (let at = 0; at < counts.length; at++) counts[at] += part.counts[at]
  const odds = new Map<string, number>(), falls = held[0].falls.map((_, at) => held.reduce((sum, part) => sum + part.falls[at], 0))
  for (const part of parts) for (const [danger, times] of part.odds) odds.set(danger, (odds.get(danger) ?? 0) + times)
  const besides = sides.map((_, side) => { const all = new Map<string, number>(); for (const part of parts) for (const [danger, times] of part.sides[side]) all.set(danger, (all.get(danger) ?? 0) + times); return all })
  const still = aheadYears.map((_, when) => parts.reduce((sum, part) => sum + part.still[when], 0)), round = (value: number): number => Number(value.toPrecision(4))
  const seriesOf = { income: 'gdp', life: 'life', people: 'pop', score: 'score' } as const satisfies Record<Track, keyof Century['series']>
  const countries = Object.fromEntries(now.ids.map((iso3, at): [string, Ahead] => {
    const tracks = Object.fromEntries(aheadTracks.map((track, which) => [track, aheadYears.map((year, when): [number, number, number] => {
      if (year === today) { const middle = round(now.of({ series: seriesOf[track], at: at })); return [middle, middle, middle] }
      const from = ((at * aheadYears.length + when) * aheadTracks.length + which) * steps, row = counts.subarray(from, from + steps), [low, high] = spans[track]
      return [0.1, 0.5, 0.9].map((share) => round(back({ track: track, scaled: low + (high - low) * under({ row: row, all: still[when], share: share }), start: startPeople[at] }))) as [number, number, number]
    })])) as Record<Track, [number, number, number][]>
    const of = (danger: string): number => round((odds.get(`${iso3}|${danger}`) ?? 0) / futures)
    const acrossOf = (danger: string): [number, number] => { const all = [of(danger), ...besides.map((side) => round((side.get(`${iso3}|${danger}`) ?? 0) / others))]; return [Math.min(...all), Math.max(...all)] }
    const named = (kind: string): [string, number][] => [...odds.keys()].filter((key) => key.startsWith(`${iso3}|${kind}:`)).map((key): [string, number] => [key.slice(key.indexOf(':') + 1), of(key.slice(4))]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    return [iso3, { ...tracks, dangers: { fighting: of('fighting'), civil: of('civil'), coup: of('coup'), bomb: of('bomb'), famine: of('famine'), takeover: of('takeover'), war: of('war'), toll: of('toll'), worse: of('worse'), poorer: of('poorer') }, across: Object.fromEntries((['fighting', 'civil', 'coup', 'bomb', 'famine', 'takeover', 'war', 'toll', 'worse', 'poorer'] as Danger[]).map((danger) => [danger, acrossOf(danger)])) as Ahead['across'], wars: named('war').slice(0, 5).map(([other, share]): [string, number, number, number] => [other, share, ...acrossOf(`war:${other}`)]), divides: Object.fromEntries(named('divide')), falls: lifeParts.map((_, k) => Number((falls[at * lifeParts.length + k] / Math.max(1, odds.get(`${iso3}|worse`) ?? 0)).toFixed(3))) }]
  }))
  const file: AheadFile = { futures: futures, others: others, still: still, countries: countries }
  writeFileSync(`${folder}/ahead.json`, JSON.stringify(file) + '\n')
  return ['ahead.json']
}
