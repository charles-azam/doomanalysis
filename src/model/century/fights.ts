import { arcsOf, overIn, underWay, type Arc } from './arcs.ts'
import { deadIn } from './measure.ts'
import type { Century, Happening, Setup } from './setup.ts'

/**
 * The wars of each country in the futures: the civil wars that begin, and how and when the wars of today end.
 * A war is one while it kills 1,000 people or more a year in battle, by the count of UCDP. Hunger and disease come on top, and are counted as famines and as child deaths.
 * Fighting that falls under 1,000 dead a year is over, unless it is back above it within four years. After an agreement, a ceasefire or a victory, what comes next is another war.
 */

/** The dead from which a war is called all-out: what the war of Russia and Ukraine had killed by November 2026 on the same count, 448,054. */
export const allOut = 450_000
/** The dead from which a civil war is one of the deadly ones. Since 1946 there have been about as many as a future holds in as many years. */
export const deadly = 100_000
/** Years within which a war that is over can be said to be settled, or to come back. */
export const back = 10
/** The ways a war of today ends, as a reader tells them apart. The first five are those of a civil war, and the fifth is shared. */
export const ways = {
  deal: 'an agreement or a ceasefire', state: 'the government wins', rebels: 'the rebels win', apart: 'self-rule', fades: 'fighting fades, no deal',
  line: 'a ceasefire', peace: 'a peace with no winner', first: 'the first side wins', second: 'the second side wins', bomb: 'a nuclear weapon', never: 'the world ends first',
} as const
export type Way = keyof typeof ways

type Run = Pick<Century, 'events' | 'ids' | 'stopped' | 'world' | 'from' | 'to'> & { series: Pick<Century['series'], 'civil' | 'fallen'> }
/** The wars between two states that were being fought when the futures part, with what each had killed by then: those of the year of the start, and those that killed 1,000 or more in the year after it. */
export type Old = Record<string, number>
export function oldOf({ setup }: { setup: Pick<Setup, 'pairs' | 'seen'> & { start: Pick<Setup['start'], 'year'> } }): Old {
  const start = String(setup.start.year), seen = Object.fromEntries(Object.entries(setup.seen?.between ?? {}).map(([pair, { dead }]) => [pair, (dead * 12) / 11]))
  const pairs = new Set([...Object.entries(setup.pairs.fighting[start] ?? {}).filter(([, level]) => level === 2).map(([pair]) => pair), ...Object.keys(seen).filter((pair) => seen[pair] >= 1000)])
  return Object.fromEntries([...pairs].map((pair) => [pair, (setup.pairs.spent[start]?.[pair] ?? 0) + (seen[pair] ?? 0)]))
}

/** How many civil wars begin in a row of years, by the same rule: 2 is a year of war, 1 one of less fighting, 0 one of peace. One that is under way in the first year began before it. */
export function beginningsOf({ levels }: { levels: readonly number[] }): number {
  let count = 0, quiet = levels[0] === 2 ? 0 : Infinity
  for (const level of levels) {
    if (level === 2) { if (quiet >= 4) count++; quiet = 0 }
    else quiet = level === 0 ? Infinity : quiet + 1
  }
  return count
}

/** A civil war that begins after the start, by the key of the event that begins it. */
export type Civil = { place: string; key: string; about: string | null; year: number; to: number; dead: number }
/** How one war of today ends: the year in which it is over, null where the record ends first; the year in which it is settled, where that comes later; the first year in which it is back; and whom it kills from the second year on. */
export type Closed = { over: number | null; settled: number | null; way: Way; again: number | null; dead: number | null }
export type Fights = { civil: Civil[]; today: Record<string, Closed> }

const wayOf = ({ arc, sides }: { arc: Arc; sides: string[] }): Way => {
  if (arc.struck) return 'bomb'
  if (arc.between) return arc.end?.detail === 'ceasefire line' ? 'line' : arc.end?.about === undefined ? 'peace' : arc.end.about === sides[0] ? 'first' : 'second'
  // Fighting that has fallen under a war's thousand dead a year is often settled later. Ten years on, it is said to have faded.
  if (arc.end === null || (arc.cool && arc.end.year - arc.cool.year > back)) return 'fades'
  switch (arc.end.detail) {
    case 'agreement': case 'ceasefire': return 'deal'
    case 'government victory': return 'state'
    case 'rebel victory': return 'rebels'
    case 'self-rule': return 'apart'
    default: return 'fades'
  }
}

export function fightsIn({ run, old }: { run: Run; old: Old }): Fights {
  const { ids, from, stopped, series } = run, count = ids.length, until = stopped ?? run.to, second = from + 1
  const inside = ids.filter((_, at) => series.civil[count + at] === 2)
  // The wars between states get a beginning here too.
  const known = (type: Happening['type'], places: string[]): Happening => ({ n: -1, year: from, type: type, key: `known:${places.join('-')}`, places: places, detail: 'known', because: [] })
  const arcs = arcsOf({ events: [...underWay({ run: run }), ...Object.keys(old).map((pair) => known('interstate-war', pair.split('-'))), ...run.events.filter((event) => !(event.type === 'interstate-war' && event.detail === 'known'))], stopped: stopped }), all = arcs.flatMap((arc) => [arc, ...arc.allies])
  const century = run as unknown as Century
  const today = Object.fromEntries(all.filter((arc) => arc.known && (!arc.between ? inside.includes(arc.places[0]) : true)).map((arc): [string, Closed] => {
    const id = arc.places.join('-'), sides = [...arc.places].sort(), end = overIn({ arc: arc }), way = end === null ? 'never' : wayOf({ arc: arc, sides: sides }), again = end === null ? undefined : all.find((other) => !other.known && other.between === arc.between && [...other.places].sort().join('-') === sides.join('-') && other.war.year >= end)
    const dead = !arc.between ? deadIn({ century: century, place: arc.places[0], from: second + 1, to: end ?? until }) : arc.end?.size === undefined ? null : Math.max(0, arc.end.size - (old[id] ?? 0))
    return [id, { over: end, settled: way !== 'fades' && end !== null && arc.end !== null && arc.end.year > end ? arc.end.year : null, way: way, again: again?.war.year ?? null, dead: dead === null ? null : Math.round(dead) }]
  }))
  const civil = arcs.filter((arc) => !arc.known && !arc.between).map((arc): Civil => {
    const [place] = arc.places, to = overIn({ arc: arc }) ?? until
    return { place: place, key: arc.war.key, about: arc.about ?? null, year: arc.war.year, to: to, dead: Math.round(deadIn({ century: century, place: place, from: arc.war.year, to: to })) }
  })
  return { civil: civil, today: today }
}

/** A war of today in one future: its countries, those it killed in 2026 so far by the count of UCDP, and how it ends. */
export type Ended = Closed & { places: string[]; killed: number }
/** The wars that killed 1,000 or more in 2026 and how each ends in one future, those that kill most first. */
export function endedIn({ run, setup }: { run: Run; setup: Pick<Setup, 'pairs' | 'seen'> & { start: Pick<Setup['start'], 'year'> } }): Ended[] {
  const { today } = fightsIn({ run: run, old: oldOf({ setup: setup }) }), { seen } = setup
  return Object.entries(today).map(([id, closed]): Ended => { const places = id.split('-'); return { ...closed, places: places, killed: (places.length === 2 ? seen?.between[[...places].sort().join('-')] : seen?.inside[id])?.dead ?? 0 } })
    .filter(({ killed }) => killed >= 1000).sort((a, b) => b.killed - a.killed)
}
/** How a war of today ends, in words: the side that wins by its name. */
export const waySaid = ({ way, places, name }: { way: Way; places: string[]; name: (iso3: string) => string }): string => (way === 'first' || way === 'second' ? `${name([...places].sort()[way === 'first' ? 0 : 1])} wins` : ways[way])

type Range = [low: number, middle: number, high: number]
export type CivilOdds = {
  /** Futures with a new civil war there by each of the years of `by`, and with an all-out one by the last. */
  by: number[]; allOut: number
  /** What it is fought over, by the number of futures, the most often first. */
  about: [id: string, futures: number][]
}
export type EndOdds = {
  /** Futures in which it is still being fought at the end of each year, from the second year after the start. */
  on: number[]; over: Range; ways: Partial<Record<Way, number>>; /** Futures in which it is back within ten years of its end. */ again: number; dead: Range
}
export type FightsFile = { years: number[]; first: number; /** New civil wars in the average future: all, the deadly ones and the all-out ones. */ each: [all: number, deadly: number, allOut: number]; civil: Record<string, CivilOdds>; today: Record<string, EndOdds> }

const near = (value: number, digits = 3): number => Number(value.toPrecision(digits))
export function fightsOf({ seen, ids, years, from, to }: { seen: Fights[]; ids: string[]; /** The years by which new civil wars are counted. */ years: readonly number[]; from: number; to: number }): FightsFile {
  const range = (values: number[]): Range => { const row = [...values].sort((a, b) => a - b); return [0.1, 0.5, 0.9].map((at) => (row.length === 0 ? 0 : near(row[Math.min(row.length - 1, Math.floor(at * row.length))], 4))) as Range }
  const mean = (least: number): number => near(seen.reduce((sum, { civil }) => sum + civil.filter(({ dead }) => dead >= least).length, 0) / seen.length)
  const wars = new Map<string, Civil[][]>(ids.map((iso3) => [iso3, []]))
  for (const { civil } of seen) { const here = new Map<string, Civil[]>(); for (const war of civil) here.set(war.place, [...(here.get(war.place) ?? []), war]); for (const [iso3, own] of here) wars.get(iso3)?.push(own) }
  const first = from + 2
  return {
    years: [...years], first: first, each: [mean(0), mean(deadly), mean(allOut)],
    civil: Object.fromEntries([...wars].map(([iso3, futures]) => {
      const about = new Map<string, number>()
      for (const own of futures) for (const id of new Set(own.flatMap((war) => (war.about === null ? [] : [war.about])))) about.set(id, (about.get(id) ?? 0) + 1)
      return [iso3, { by: years.map((year) => futures.filter((own) => own.some((war) => war.year <= year)).length), allOut: futures.filter((own) => own.some(({ dead }) => dead >= allOut)).length, about: [...about].sort((a, b) => b[1] - a[1]).slice(0, 2) }]
    })),
    today: Object.fromEntries([...new Set(seen.flatMap(({ today }) => Object.keys(today)))].map((id) => {
      const own = seen.flatMap(({ today }) => (today[id] === undefined ? [] : [today[id]])), counted: Partial<Record<Way, number>> = {}
      for (const { way } of own) counted[way] = (counted[way] ?? 0) + 1
      return [id, { on: Array.from({ length: to - first + 1 }, (_, k) => own.filter(({ over }) => over === null || over > first + k).length), over: range(own.map(({ over }) => over ?? to + 1)), ways: counted, again: own.filter(({ over, again }) => over !== null && again !== null && again - over <= back).length, dead: range(own.flatMap(({ dead }) => (dead === null ? [] : [dead]))) }]
    })),
  }
}
