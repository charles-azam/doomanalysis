import { instead, kindOf, never, same, type Told } from './consequences.ts'
import { deadOf } from './tolls.ts'
import { hungerOf, inWords, people } from '../../model/century/measure.ts'
import { labelOf } from '../../model/century/notes.ts'
import type { Century, Happening } from '../../model/century/setup.ts'
import type { Words } from '../../model/century/words.ts'

/** One thing that kills more people in one of two histories than in the other. */
export type Entry = {
  text: string; year: number; places: string[]
  /** How many fewer people it kills in the second history: below zero when it kills more. */ fewer: number
  /** The passage that tells it, where the text does. */ at: string | null
}
/** Who is killed and who is not when an event is taken out: in all, by the event itself with what it led to at once, and by the things that move the sum the most. All count how many fewer, and are below zero when there are more. */
export type Ledger = { fewer: number; /** The event as something that never comes, and its dead. */ itself: string; own: number; largest: Entry[] }

/** How many have died since the record began, at its end. */
const deadIn = (run: Century): number => run.world[run.world.length - 1].dead
/** The dead of an event that the record counts one by one. */
const counts = (event: Happening): boolean => ['nuclear-use', 'pandemic', 'epidemic', 'hazard', 'famine', 'ruin', 'interstate-war', 'interstate-rise'].includes(event.type) || (event.type === 'ai' && event.about === 'escape')
const worldwide = new Set<string>(['nuclear-use', 'pandemic', 'ruin', 'ai'])

/**
 * The people killed by fighting inside each country, from a year on. The record keeps only all who were killed in a country in a year, so the dead of famines and disasters are taken off,
 * and the years in which the country was also at war with another, or in which something killed people everywhere, are left out.
 */
function insideOf({ run, from }: { run: Century; from: number }): Map<string, number> {
  const n = run.ids.length, dead = new Map<string, number>(), others = new Map<string, number>()
  const add = ({ iso3, year, count }: { iso3: string; year: number; count: number }): void => { others.set(`${iso3}${year}`, (others.get(`${iso3}${year}`) ?? 0) + count) }
  // The dead of a disaster without a place, such as a great eruption, fall in every country too.
  const everywhere = new Set(run.events.filter((event) => (worldwide.has(event.type) && deadOf({ event: event, run: run }) > 0) || (event.type === 'hazard' && event.places.length === 0 && (event.size ?? 0) >= 1e5)).map((event) => event.year))
  for (const event of run.events) {
    if (event.type === 'hazard' && event.places.length > 0) add({ iso3: event.places[0], year: event.year, count: event.size ?? 0 })
    if (event.type === 'famine') { const famine = hungerOf({ century: run, event: event }); for (let year = famine.from; year <= famine.to; year++) add({ iso3: event.places[0], year: year, count: famine.yearly }) }
  }
  for (let year = Math.max(from, run.from + 1), last = (run.stopped ?? run.to + 1) - 1; year <= last; year++) {
    if (everywhere.has(year)) continue
    run.ids.forEach((iso3, i) => {
      const row = (year - run.from) * n + i
      if (run.series.civil[row] === 0 || run.series.interstate[row] === 2) return
      dead.set(iso3, (dead.get(iso3) ?? 0) + Math.max(0, run.series.killed[row] - (others.get(`${iso3}${year}`) ?? 0)))
    })
  }
  return dead
}

/** Lives: with fewer, the total of a century has not moved, as on the page of the hinges, and the page gives no sum. */
export const moves = 1e6
/** A change in the sum that is worth a line: a thousand people at the least, and a twentieth of the largest. Two are named, and up to four while a quarter of the sum has no name. */
const least = 1000, part = 0.05, usual = 2, most = 4, unnamed = 0.25
/** What taking an event out does to the number of people killed. `was` holds the event, and `now` is the same history without it. */
export function ledgerOf({ was, now, cut, words, told }: { was: Century; now: Century; cut: { key: string; year: number }; words: Words; told?: Told }): Ledger {
  const taken = was.events.find((event) => event.key === cut.key)!, stays = new Set(now.events.map((event) => event.key))
  const name = (iso3: string): string => words.names[iso3] ?? iso3
  /** What the event led to at once goes with it, and is counted with it: each war by its own dead, and a catastrophe with all the dead of its year, a year at a time as in tollOf. */
  const itsOwn = [taken, ...was.events.filter((event) => event.because.includes(taken.n) && event.year - taken.year <= 2 && !stays.has(event.key))], years = new Map<number, number>()
  const wars = itsOwn.filter((event) => kindOf(event) === 'war'), summed = (all: number[]): number => all.reduce((sum, dead) => sum + dead, 0)
  for (const event of itsOwn) if (!wars.includes(event)) years.set(event.year, Math.max(years.get(event.year) ?? 0, deadOf({ event: event, run: was })))
  const own = summed([...years.values(), ...wars.map((event) => deadOf({ event: event, run: was }))]), skip = new Set(itsOwn.map((event) => event.key))
  const killers = ({ run }: { run: Century }): { event: Happening; dead: number }[] => run.events.filter((event) => event.year >= cut.year && counts(event) && !skip.has(event.key)).map((event) => ({ event: event, dead: deadOf({ event: event, run: run }) })).filter(({ dead }) => dead > 0)
  const before = killers({ run: was }), after = killers({ run: now })
  /** The same thing in the other history: under the same key, or of the same kind and between the same within six years. */
  const twin = ({ event, among }: { event: Happening; among: { event: Happening; dead: number }[] }): { event: Happening; dead: number } | undefined => among.find((other) => other.event.key === event.key) ?? among.find((other) => same(other.event, event) && Math.abs(other.event.year - event.year) <= 6)
  const passage = ({ event, comes }: { event: Happening; comes: boolean }): string | null => (comes ? told?.comes : told?.never)?.get(event.n) ?? null
  const entries: Entry[] = []
  for (const { event, dead } of before) {
    const other = twin({ event: event, among: after })
    if (other === undefined) entries.push({ text: gone({ event: event, words: words }), year: event.year, places: event.places.slice(0, 2), fewer: dead, at: passage({ event: event, comes: false }) })
    else if (other.dead !== dead) entries.push({ text: `${called({ event: other.event, words: words })} kills ${people(other.dead) === people(dead) ? `a few ${other.dead > dead ? 'more' : 'fewer'}, for ${other.dead > dead ? 'more' : 'fewer'} are alive` : `${people(other.dead)}, not ${people(dead)}`}.`, year: other.event.year, places: event.places.slice(0, 2), fewer: dead - other.dead, at: passage({ event: other.event, comes: true }) })
  }
  for (const { event, dead } of after) {
    if (twin({ event: event, among: before }) !== undefined) continue
    const again = kindOf(event) === kindOf(taken) && kindOf(event) !== '' && [...event.places].sort().join() === [...taken.places].sort().join()
    entries.push({ text: comes({ event: event, run: now, words: words, again: again }), year: event.year, places: event.places.slice(0, 2), fewer: -dead, at: passage({ event: event, comes: true }) })
  }
  // Fighting inside a country has no count of its own events: each country is one line.
  const inside = { was: insideOf({ run: was, from: cut.year }), now: insideOf({ run: now, from: cut.year }) }, civil = (event: Happening): boolean => ['civil war', 'fighting'].includes(kindOf(event))
  for (const iso3 of new Set([...inside.was.keys(), ...inside.now.keys()])) {
    const change = (inside.was.get(iso3) ?? 0) - (inside.now.get(iso3) ?? 0), here = change > 0 ? was : now, there = change > 0 ? now : was
    const started = here.events.filter((event) => event.year >= cut.year && event.places[0] === iso3 && civil(event) && event.key !== taken.key && !there.events.some((other) => other.key === event.key || (other.places[0] === iso3 && civil(other) && Math.abs(other.year - event.year) <= 6))).sort((a, b) => Number(kindOf(b) === 'civil war') - Number(kindOf(a) === 'civil war'))[0]
    const itself = change > 0 && civil(taken) && taken.places[0] === iso3
    entries.push({
      text: itself ? never({ event: taken, words: words }) : started === undefined ? `The fighting in ${name(iso3)} kills ${change > 0 ? 'fewer' : 'more'}.` : change > 0 ? never({ event: started, words: words }) : instead({ event: started, run: now, words: words }),
      year: started?.year ?? cut.year, places: [iso3], fewer: change, at: started === undefined ? null : passage({ event: started, comes: change < 0 }),
    })
  }
  // Heat kills as many as live in it, so it changes whenever the number of people or their riches do. The record holds its dead beside those of slow epidemics, which have lines of their own.
  const slowly = (run: Century): number => run.series.slow.reduce((sum, dead) => sum + dead, 0) - summed(run.events.filter((event) => event.type === 'epidemic').map((event) => deadOf({ event: event, run: run }))), heat = slowly(was) - slowly(now)
  if (heat !== 0) entries.push({ text: `Heat kills ${heat > 0 ? 'fewer' : 'more'}.`, year: cut.year, places: [], fewer: heat, at: null })
  const sorted = entries.sort((a, b) => Math.abs(b.fewer) - Math.abs(a.fewer)), top = Math.max(own, Math.abs(sorted[0]?.fewer ?? 0))
  const fewer = Math.round(deadIn(was) - deadIn(now)), worth = sorted.filter((entry) => Math.abs(entry.fewer) >= Math.max(least, part * top)).slice(0, most).map((entry) => ({ ...entry, fewer: Math.round(entry.fewer) }))
  const left = (count: number): number => Math.abs(worth.slice(0, count).reduce((sum, entry) => sum - entry.fewer, fewer - Math.round(own)))
  const count = worth.findIndex((_, k) => k >= usual && left(k) < unnamed * Math.abs(fewer))
  return { fewer: fewer, itself: gone({ event: taken, words: words }), own: Math.round(own), largest: count < 0 ? worth : worth.slice(0, count) }
}

/** What can be said while they are still being played. */
export function luckSoFar({ fewer, year, again, left }: { fewer: number; year: number; again: number[]; left: number }): string {
  const count = again.length, asks = `Is it luck? The years after ${year} are being played ${inWords(count + left)} more times with other luck.`
  if (count === 0) return asks
  const alike = again.filter((value) => Math.sign(value) === Math.sign(fewer) && Math.abs(value) >= 10).length, first = count === 1 ? 'the first' : `the first ${inWords(count)}`
  return `${asks} ${fewer > 0 ? 'Fewer' : 'More'} people are killed in ${alike === 0 ? 'none so far' : count === 1 ? first : `${alike === count ? 'all' : inWords(alike)} of ${first}`}.`
}
/** What the same years say when they are played again with other luck: whether the event or luck decides the sum, how often it goes the same way, and by how much in the middle of them all. */
export function luckOf({ fewer, year, again }: { /** In the history on the page. */ fewer: number; /** The year of the event. */ year: number; /** With other luck, each time. */ again: number[] }): string | null {
  const all = [...again].sort((a, b) => a - b), count = all.length
  if (count === 0) return null
  const middle = (all[Math.floor((count - 1) / 2)] + all[Math.floor(count / 2)]) / 2, way = Math.sign(fewer), wayOf = (value: number): string => (value > 0 ? 'fewer' : 'more')
  const alike = all.filter((value) => Math.sign(value) === way && Math.abs(value) >= 10).length, share = (middle * way) / Math.abs(fewer)
  const head = share >= 0.8 && share <= 1.25 && alike >= 0.9 * count ? 'This is not luck.' : share >= 0.5 && alike >= 0.7 * count ? 'Luck decides a part of this.' : 'Most of this is luck.'
  const often = alike === count ? 'every time' : `in ${alike === 0 ? 'none' : inWords(alike)} of them`
  return `${head} Played ${inWords(count)} more times from ${year} with other luck, this century kills ${wayOf(way)} people ${often}${Math.abs(middle) < 500 ? '' : `: ${people(Math.abs(middle))} ${wayOf(middle)} in a typical one`}.`
}

/** A named disaster or an escape as the head of a sentence: "The great earthquake of the Nankai Trough in 2066". */
function called({ event, words }: { event: Happening; words: Words }): string {
  const label = labelOf({ event: event, words: words }), lower = `${label.charAt(0).toLowerCase()}${label.slice(1)}`
  switch (kindOf(event)) {
    case 'war': return `The war between ${event.places.slice(0, 2).map((iso3) => words.names[iso3] ?? iso3).join(' and ')} in ${event.year}`
    case 'nuclear': return `The nuclear attack between ${event.places.slice(0, 2).map((iso3) => words.names[iso3] ?? iso3).join(' and ')} in ${event.year}`
    case 'pandemic': return `The pandemic of ${event.year}`
    case 'epidemic': return `The slow epidemic of ${event.year}`
    case 'machines': return `The machine that escapes in ${event.year}`
    default: return /^The /.test(label) ? `${label} in ${event.year}` : `The ${lower} in ${event.year}`
  }
}
function gone({ event, words }: { event: Happening; words: Words }): string {
  const kind = kindOf(event)
  return kind === 'war' || event.type === 'hazard' ? `${called({ event: event, words: words })} never comes.` : never({ event: event, words: words })
}
/** What comes, without its dead, which stand beside it. */
function comes({ event, run, words, again }: { event: Happening; run: Century; words: Words; again: boolean }): string {
  const text = event.type === 'hazard' ? `${called({ event: event, words: words }).replace(/ in \d+$/, '')} comes in ${event.year}.` : instead({ event: event, run: run, words: words }).replace(/, and [\d.,]+( \w+)? die\.$/, '.')
  return again ? `${text.slice(0, -1)} instead.` : text
}
