import type { Beat, Stop, Volume } from './film.ts'
import { chronicleOf, killedSaid, type Entry } from '../../model/century/chronicle.ts'
import { endedIn, type Ended } from '../../model/century/fights.ts'
import type { Idle } from '../../model/century/idle.ts'
import type { Century, Setup } from '../../model/century/setup.ts'
import type { BookData } from '../../model/century/telling.ts'
import type { Words } from '../../model/century/words.ts'
import type { Struck } from './tolls.ts'

/** What the front page needs of a future to play it on a globe and to draw everything that happens in it. A twentieth of the whole volume. */
export type FrontFilm = {
  seed: number; data: Pick<BookData, 'ids' | 'scenes' | 'stops'>; shades: string; /** The life score of the world, by year from 2025. */ life: number[]
  struck: Struck[]; /** Everything that matters in it, by year. */ entries: Entry[]
  /** How the wars of today end in it. */ ended: Ended[]
}
export function frontFilm({ volume, run, words, idle, setup }: { volume: Volume; run: Century; words: Words; idle: Idle[]; setup: Setup }): FrontFilm {
  const { ids, stops, shades, world, book } = volume.data, ended = endedIn({ run: run, setup: setup })
  return { seed: book.seed, data: { ids: ids, scenes: [], stops: stops }, shades: shades, life: world.life.map(Math.round), struck: volume.struck, entries: chronicleOf({ run: run, words: words, idle: idle, ended: ended }), ended: ended }
}

/** An entry as the globe marks it. */
export const beatOf = ({ entry, rank = 0 }: { entry: Entry; rank?: number }): Beat => ({ n: entry.n, year: entry.year, places: entry.places.slice(0, 2), line: `${[entry.says, killedSaid({ entry: entry })].filter(Boolean).join(', ')}.`, says: entry.says, heavy: rank < 5, rank: rank, weight: entry.weight, told: null })
/** So many events the film stops at, at least so many years apart, and so many of one lane and of one country. */
const most = 14, apart = 2, ofLane = 3, ofOld = 2, ofPlace = 2
/** The events the film stops at. The ends of the wars of today, two at most, take no place of the wars to come. One of each decade, the heaviest that stands apart from the others and is not one more of the same, then the heaviest of what is left. */
export function beatsOf({ entries }: { entries: Entry[] }): Beat[] {
  const ranked = entries.filter(({ year }) => year >= 2027).sort((a, b) => b.weight - a.weight), decadeOf = ({ year }: Entry): number => Math.floor(year / 10), kept: Entry[] = []
  const old = ({ n }: Entry): boolean => n <= -100
  const clear = (one: Entry): boolean => !kept.some(({ year }) => Math.abs(year - one.year) < apart)
  const fresh = (one: Entry): boolean => clear(one) && (old(one) ? kept.filter(old).length < ofOld : kept.filter((other) => other.lane === one.lane && !old(other)).length < ofLane) && kept.filter(({ places }) => places.some((iso3) => one.places.includes(iso3))).length < ofPlace
  // The decades come in the order of their heaviest event. One that has only more of the same still gets its stop.
  for (const decade of new Set(ranked.map(decadeOf))) { const own = ranked.filter((entry) => decadeOf(entry) === decade), one = own.find(fresh) ?? own.find(clear); if (one !== undefined) kept.push(one) }
  for (const one of ranked) if (kept.length < most && fresh(one)) kept.push(one)
  return kept.sort((a, b) => b.weight - a.weight).map((entry, rank) => beatOf({ entry: entry, rank: rank })).sort((a, b) => a.year - b.year)
}
/** The event on which the page of one future opens when its address names a year and the dead of a catastrophe: of those that begin in that year, the one that kills the nearest number. */
export const nearestIn = ({ entries, year, killed }: { entries: Entry[]; year: number; killed: number }): Entry | null =>
  entries.filter((entry) => entry.year === year).reduce<Entry | null>((best, now) => (best === null || Math.abs(now.dead - killed) < Math.abs(best.dead - killed) ? now : best), null)
/** The seconds a year takes on the way from one stop to the next: time to see what else happens in it. */
const pace = 1.25
/** The film as stops: today, each event, and 2100 or the year in which the record breaks off. */
export function frontReel({ film }: { film: FrontFilm }): Stop[] {
  const beats = beatsOf({ entries: film.entries }), until = film.data.stops ?? 2100
  const reel: Stop[] = [{ at: 0, hold: 1.6, year: 2025, places: beats[0]?.places ?? [], beat: null }]
  const add = (stop: Omit<Stop, 'at'>): void => { const last = reel[reel.length - 1]; reel.push({ ...stop, at: last.at + last.hold + pace * (stop.year - last.year) }) }
  for (const beat of beats.filter((entry) => entry.year < until)) add({ hold: 2.2, year: beat.year, places: beat.places, beat: beat })
  const final = beats.find((beat) => beat.year === until) ?? null
  add({ hold: 4.5, year: until, places: final?.places ?? reel[reel.length - 1].places, beat: final })
  return reel
}
