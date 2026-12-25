import { comesRound, measures, type Calendar, type Condition, type Level, type Measure, type Rules } from './dossier.ts'
import type { EventType, Happening } from './setup.ts'

/** When a story of a country can be told, and what made it possible. research/century/engine.md, section 12. */

export type Counted = { ages: Float64Array; pop: number; gdp: number; fertility: number; natural: number; arrivals: number }
const sum = (ages: Float64Array, from: number, to: number): number => { let all = 0; for (let at = from; at < to; at++) all += ages[at]; return all }
const counted: Record<Measure, (c: Counted) => number> = {
  people: (c) => c.pop, children: (c) => sum(c.ages, 0, 15), elders: (c) => sum(c.ages, 65, 101) / sum(c.ages, 0, 15),
  natural: (c) => c.natural, arrivals: (c) => c.arrivals, fertility: (c) => c.fertility, income: (c) => c.gdp,
}
/** Writes down what the stories count at the end of a year. `row` is the place of the year's first country. */
export function tally({ counts, countries, row }: { counts: Record<Measure, Float32Array>; countries: Counted[]; row: number }): void {
  for (const measure of measures) for (let at = 0; at < countries.length; at++) counts[measure][row + at] = counted[measure](countries[at])
}

/** Whether a count stands where the story says. `value` gives the count of a year of this run, and nothing for a year before it. */
export function stands({ level, value, year, cycle }: { level: Level; value: (year: number) => number | undefined; year: number; cycle?: Calendar }): boolean {
  const { over = -Infinity, under = Infinity, against, running = 1, first } = level
  const so = (at: number): boolean => {
    for (let then = at; then > at - running; then--) {
      const now = value(then), before = against === undefined ? 1 : value(then - against)
      if (now === undefined || before === undefined || !(now / before > over && now / before < under)) return false
    }
    return true
  }
  if (!so(year)) return false
  if (first) for (let then = year - 1; value(then) !== undefined; then--) if ((cycle === undefined || comesRound({ calendar: cycle, year: then })) && so(then)) return false
  return true
}

/** The years in which a story can happen. The chance of the file is spread over them. */
export function spanOf({ earliest, latest, cycle }: { earliest: number; latest: number; cycle?: Calendar }): number {
  if (cycle === undefined) return latest - earliest + 1
  let years = 0
  for (let year = earliest; year <= latest; year++) if (comesRound({ calendar: cycle, year: year })) years++
  return years
}

/** The country whose file holds an actor. */
export const homeOf = (actor: string): string => actor.slice(0, 3)
/** Whether nothing that has happened rules the entry out, and all it follows has happened. `done` holds the ids and the shared names of what has. */
export const open = ({ rules: { once, after, before, prize }, done, year }: { rules: Rules; done: ReadonlyMap<string, number>; year: number }): boolean =>
  (once === undefined || !done.has(once)) && (prize === undefined || !done.has(`${prize} ${year}`)) && (after === undefined || after.every((name) => done.has(name))) && (before === undefined || !before.some((name) => done.has(name)))

/**
 * The kinds of event that can make a condition true. A condition that comes slowly, such as a rich country or an old one, has no event behind it.
 * `undone`: the events that make it false again. `within`: for how many years the event still counts, judged. `kinds`: the kinds of story it can stand behind.
 */
type Source = { types: EventType[]; undone?: EventType[]; detail?: string[]; within: number; kinds?: string[] }
const civic = ['politics', 'conflict', 'society', 'culture']
export const sources: Partial<Record<Condition, Source>> = {
  war: { types: ['war-start', 'conflict-rise', 'interstate-war', 'interstate-rise'], within: 40 },
  peace: { types: ['conflict-end'], undone: ['conflict-start', 'war-start', 'interstate-war'], within: 6, kinds: ['politics', 'conflict', 'society'] },
  truce: { types: ['conflict-end', 'interstate-end'], within: 2 },
  settlement: { types: ['move', 'conflict-end'], detail: ['settle', 'agreement'], within: 6 },
  protest: { types: ['move', 'uprising'], detail: ['protest'], within: 2 },
  coup: { types: ['coup'], within: 3 },
  slump: { types: ['slump'], within: 2 },
  debt: { types: ['slump'], within: 6 },
  democracy: { types: ['democracy-rises', 'uprising'], undone: ['democracy-falls', 'coup'], within: 8, kinds: civic },
  autocracy: { types: ['democracy-falls', 'coup'], undone: ['democracy-rises', 'uprising'], within: 8, kinds: civic },
}
/** Conditions of the whole world, by the name under which their event is written down. */
export const worldwide: Partial<Record<Condition, string>> = { warming2: 'warming:2', warming3: 'warming:3', strongAI: 'remote-work', robots: 'robots' }
/** States a country can have been in all along. An event counts for them only when it came while the story was waiting. */
export const standing = new Set<Condition>(['peace', 'democracy', 'autocracy', 'debt'])
/** Kinds of story about nature: no decision, no war and no slump causes them, only warming and what the entry follows. */
export const natural = new Set(['environment', 'climate'])

/** The latest event that made a condition true, among the recent ones of a country. */
export function behind({ condition, recent, year, since = -Infinity, kind }: { condition: Condition; recent: readonly Happening[]; year: number; since?: number; kind?: string }): number | undefined {
  const source = sources[condition]
  if (!source || (kind !== undefined && source.kinds && !source.kinds.includes(kind))) return undefined
  const last = recent.findLast((event) => source.types.includes(event.type) && (event.type === 'uprising' || !source.detail || source.detail.includes(event.detail ?? '')) || source.undone?.includes(event.type))
  return last && source.types.includes(last.type) && year - last.year <= source.within && last.year >= since ? last.n : undefined
}

/** Whether what a story waited for is also its cause: a new technology always, another story for a dozen years, judged. An oil field opens long before it runs dry, and nobody wins a final because of an earlier tournament. */
export function ledTo({ event, year, kind }: { event: Happening; year: number; kind?: string }): boolean {
  return event.type === 'technology' || (kind !== 'sport' && year - event.year <= 12)
}
