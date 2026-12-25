import { apart, sideOf, type Apart, type Side } from '../../model/century/hinge.ts'
import { facing, regraded, type Spot } from './facing.ts'
import type { Moment } from '../../model/century/hinges-file.ts'
import type { Century } from '../../model/century/setup.ts'

/** The two histories of an event, a value a year from the first. */
export type Both = { here: number[]; there: number[] }
/** One future with an event and without it: how each country lives, the people alive in millions, and the years a life lasts. */
export type Pair = {
  here: Side; there: Side; apart: Apart; alive: Both; life: Both; stops: { here: number | null; there: number | null }
  /** For each year, the countries with fewer people in one history than in the other, and how many millions: above zero they are missing with the event, below zero without it. */
  missing: [country: number, millions: number][][]
}
/** What tells the two histories of a case apart, people alive or the years a life lasts, in the year in which they differ most. */
export type Shown = { measure: 'lives' | 'years'; year: number; here: number; there: number }
/** A great death of one of the two histories, or of both, written on the chart where it falls. */
export type Mark = { side: 'here' | 'there' | 'both'; year: number; text: string }
/** A year of an account and what happens in it. */
export type Step = { year: number; text: string }
/** An event to take out: its name in plain words, the steps from it to what came of it and those of the history without it, and the people alive in 2100 with and without, in millions. */
export type Case = Moment & {
  title: string; steps: { here: Step[]; there: Step[] }; marks: Mark[]; alive: { here: number; there: number }; shown: Shown
  /** What the event does, in a few words. Empty where the two figures say it. */
  why: string
  /** A sentence for a great death that no cause ties to the event. Empty where one does. */
  loose: string
  /** The event ended a war, and without it the war goes on to something worse. */
  turns: boolean
  /** Where the end of this one history seldom comes back: what made it, in words. Empty for the others. */
  luck: string
  /** The great deaths that both histories hold, in words: a reader sees them on both lines and would ask. */
  shared: string
  /** The record of both histories reaches the end. */
  whole: boolean
}

const aliveIn = (run: Century): number[] => run.world.map((now) => Math.round(now.pop / 1e6))
/** Life expectancy over all people, the middle one of the last five years: a pandemic in a single year says little about a medicine. */
export function lifeIn(run: Century): number[] {
  const count = run.ids.length
  const yearly = run.world.map((_, year) => {
    let everyone = 0, years = 0
    run.ids.forEach((_, i) => { const at = year * count + i; everyone += run.series.pop[at]; years += run.series.pop[at] * run.series.life[at] })
    return years / everyone
  })
  return yearly.map((_, year) => { const last = yearly.slice(Math.max(0, year - 4), year + 1).sort((a, b) => a - b); return Number(last[Math.floor(last.length / 2)].toFixed(2)) })
}
/** Fewer than so many millions are too few to draw. */
const least = 3
const missingIn = ({ run, without }: { run: Century; without: Century }): Pair['missing'] => run.world.map((_, year) => run.ids.flatMap((_, i): [number, number][] => {
  const at = year * run.ids.length + i, millions = Math.round((without.series.pop[at] - run.series.pop[at]) / 1e6)
  return Math.abs(millions) < least ? [] : [[i, millions]]
}))
export const pairOf = ({ run, without }: { run: Century; without: Century }): Pair => ({
  here: sideOf({ run: run }), there: sideOf({ run: without }), apart: apart({ run: run, without: without }),
  alive: { here: aliveIn(run), there: aliveIn(without) }, life: { here: lifeIn(run), there: lifeIn(without) }, stops: { here: run.stopped, there: without.stopped },
  missing: missingIn({ run: run, without: without }),
})

/** The last year that both histories hold. After a record stops there is nothing to set the other one against. */
export const lastOf = ({ pair, from }: { pair: Pair; from: number }): number => Math.min(from + pair.alive.here.length - 1, pair.stops.here ?? Infinity, pair.stops.there ?? Infinity)
const gapsOf = ({ here, there }: Both): number[] => here.map((value, year) => Math.abs(there[year] - value))
/** How far two histories come apart, as a share of the larger one. */
const partOf = (both: Both): number => { const gaps = gapsOf(both), widest = Math.max(...gaps), at = gaps.indexOf(widest); return widest / Math.max(both.here[at], both.there[at]) }
/**
 * A case is told in lives, unless both records reach the end and the length of life differs by a larger share, and by a year or more: then in years of life.
 * It opens on the year of the widest gap, and never on one after a record has stopped. Where lives are told and both globes are in colour, the years within a tenth of that gap count as well, and the one with the most countries in another colour is taken.
 */
export function shownOf({ pair, from }: { pair: Pair; from: number }): Shown {
  const whole = pair.stops.here === null && pair.stops.there === null, measure = whole && partOf(pair.life) > partOf(pair.alive) && Math.max(...gapsOf(pair.life)) >= 1 ? 'years' : 'lives'
  const both = measure === 'years' ? pair.life : pair.alive, gaps = gapsOf(both).slice(0, lastOf({ pair: pair, from: from }) - from + 1), wide = 0.9 * Math.max(...gaps)
  const coloured = pair.here.grades.map((here, year) => (whole && measure === 'lives' ? regraded({ here: here, there: pair.there.grades[year] }) : 0))
  const best = gaps.flatMap((gap, year) => (gap >= wide ? [year] : [])).sort((a, b) => coloured[b] - coloured[a] || gaps[b] - gaps[a] || b - a)[0]
  return { measure: measure, year: from + best, here: both.here[best], there: both.there[best] }
}
/** Whether a reader can see the difference: a hundredth of all people, or a year of life. */
export const visible = ({ measure, here, there }: Shown): boolean => (measure === 'years' ? Math.abs(there - here) >= 1 : Math.abs(there - here) >= 0.01 * Math.max(here, there))

/** Decimals of a billion. A case that moves less than a billion people needs two for its difference to show. */
export const digitsOf = ({ here, there }: { here: number; there: number }): 1 | 2 => (Math.abs(there - here) < 1000 ? 2 : 1)
/** Millions as they are printed, so that the difference of two printed figures is the one shown beside them. */
const printed = ({ millions, digits }: { millions: number; digits: number }): number => (millions < 1000 ? Math.round(millions) : Number((millions / 1000).toFixed(digits)) * 1000)
export function people({ millions, digits = 1 }: { millions: number; digits?: number }): [string, 'billion' | 'million'] {
  const size = Math.abs(millions)
  return size >= 999.5 ? [(size / 1000).toFixed(digits), 'billion'] : [String(Math.round(size)), 'million']
}
/** How many more people are alive without the event, below zero when they are fewer. The list, the running figure and the last one all come from here. */
export const spared = ({ here, there, digits }: { here: number; there: number; digits: number }): number => printed({ millions: there, digits: digits }) - printed({ millions: here, digits: digits })

/** What the score of the page is, said wherever a reader first meets it. */
export const lifeScore = 'Life score: how the living live, from 0 to 100, the average of health, safety, comfort and surroundings over everyone alive. The dead are not counted.'

/** An average effect and the range that holds the true one nine times in ten. */
export type Effect = { mean: number; low: number; high: number }
/** Whether the range leaves out zero. Where it does not, the average may be nothing. */
export const sure = ({ low, high }: Effect): boolean => low > 0 || high < 0
/** Whether later luck turned this one history the other way round from the average. Such a case would tell the opposite of what its event does. */
export const turned = ({ alive, average }: Case): boolean => average !== undefined && Math.sign(spared({ ...alive, digits: digitsOf(alive) })) !== -Math.sign(average.people.mean)
/** Whether another great death comes before the event: a fall on the chart that the event does not explain, and a world already broken when it comes. */
export const preceded = ({ marks, year }: Case): boolean => marks.some((mark) => mark.year < year)
/** How many millions the two histories differ by, in the year they are shown in, or at the end for a case told in years of life. */
const lives = ({ shown, alive }: Case): number => { const { here, there } = shown.measure === 'lives' ? shown : alive; return Math.abs(there - here) }
/** The case to open on: of those that no other great death comes before, the one whose two histories differ by the most people. One told in years of life opens the page only where there is no such case. */
export const openingOf = ({ cases }: { cases: Case[] }): number => cases.map((entry, at) => ({ at: at, against: 2 * Number(preceded(entry)) + Number(entry.shown.measure !== 'lives'), lives: lives(entry) })).sort((a, b) => a.against - b.against || b.lives - a.lives)[0].at
/** What an event took from a year, or gave it: "4.5 billion" "fewer people" "because of it". Fewer people are counted on the side that has them, so that nobody reads a gain in a bomb. Null while the two printed figures are the same. */
export function took({ shown, here, there }: { shown: Shown; here: number; there: number }): { figure: string; words: string; side: 'because of it' | 'without it' } | null {
  if (shown.measure === 'years') {
    const gap = Number(there.toFixed(1)) - Number(here.toFixed(1))
    return Math.abs(gap) < 0.05 ? null : { figure: `${Math.abs(gap).toFixed(1)} years`, words: gap > 0 ? 'less in an average life' : 'more in an average life', side: 'because of it' }
  }
  const digits = digitsOf(shown), gap = spared({ here: here, there: there, digits: digits })
  return Math.abs(gap) < 0.5 ? null : { figure: people({ millions: gap, digits: digits }).join(' '), words: 'fewer people', side: gap > 0 ? 'because of it' : 'without it' }
}
/** The people missing in one of two histories, a country each. Those with less than a hundredth of the whole gap would only hide the map. */
export type Gone = [country: number, millions: number][]
export function missingOf({ pair, at }: { pair: Pair; at: number }): { here: Gone; there: Gone } {
  const gap = pair.alive.there[at] - pair.alive.here[at], large = pair.missing[at].filter(([, millions]) => Math.abs(millions) >= 0.01 * Math.abs(gap))
  return { here: large.filter(([, millions]) => millions > 0), there: large.flatMap(([i, millions]) => (millions < 0 ? [[i, -millions] as [number, number]] : [])) }
}
/** One year of two histories, small enough to go to the page with it: how each country lives, the people alive in millions, and whether a record stopped before it. */
export type YearTwice = {
  year: number; here: string; there: string; alive: { here: number; there: number }; ended: { here: boolean; there: boolean }
  missing: { here: Gone; there: Gone }; turn: [number, number]
}
/** Reads that year from the two histories. `places` are those of the event, where the view goes if nothing differs. */
export function yearTwice({ pair, from, year, spots, places }: { pair: Pair; from: number; year: number; spots: Spot[]; places: string[] }): YearTwice {
  const at = year - from, ended = { here: pair.stops.here !== null && year >= pair.stops.here, there: pair.stops.there !== null && year >= pair.stops.there }
  return {
    year: year, here: pair.here.grades[at], there: pair.there.grades[at], alive: { here: pair.alive.here[at], there: pair.alive.there[at] }, ended: ended,
    missing: ended.here || ended.there ? { here: [], there: [] } : missingOf({ pair: pair, at: at }), turn: facing({ spots: spots, weights: pair.apart.weights, places: places }),
  }
}
/** Whether this one history is a rare one: with other luck after the event, fewer than half of the runs end as it does. The average over the runs then says what the event does, and this history comes second. */
export const seldom = ({ average }: Pick<Case, 'average'>): boolean => average?.again !== undefined && average.again < average.replays / 2
/** Whether the event did it, or luck: how often the same century ended this way with other luck after the event, and what the event changes on average. Empty where nobody has run it again. */
export function chanceOf({ year, average }: Pick<Case, 'year' | 'average'>): string {
  if (average === undefined) return ''
  const { replays, again, people: { mean } } = average, often = again === undefined ? '' : ` It ended this way in ${again === replays ? 'all' : again === 0 ? 'none' : again} of them.`
  return `Was it luck? We ran this century ${replays} times more, with other luck after ${year} each time.${often} On average ${people({ millions: mean }).join(' ')} ${mean < 0 ? 'fewer' : 'more'} people were alive at the end with the event than without it.`
}
