import { century } from './engine.ts'
import { gradeOf } from './grades.ts'
import { canCut, labelOf } from './notes.ts'
import type { Century, Happening, Setup } from './setup.ts'
import type { Words } from './words.ts'
import { acting } from './world-files.ts'

/**
 * What one event changes: the same century is run again without it, and the two ends are compared. Every other draw stays as it was, and the
 * replay keeps the world totals of the whole run (`scales`), so the difference holds the event's consequences and nothing else.
 */

/** What a century leaves behind. `living` is the life score over 100: the average over all people of four shares, health, safety, comfort and surroundings. */
export type Outcome = { living: number; dead: number; income: number; people: number }
/** The century with the event, less the century without it. Shares run from -1 to 1, `income` is a ratio less one. */
export type Difference = {
  living: number; dead: number; income: number; people: number
  /** The change in the life score on the average of all years, not only the last: an event that has faded by the end still counts here. */
  along: number
  /** The change in the life score of the places of the event itself, and the part of all changes that lies elsewhere. */
  home: number | null; elsewhere: number
  /** Countries in another of the five grades at the end. */
  regraded: number
  /** Points of life score in 2100, less the people killed for every hundred alive. What hinges are ranked by. */
  pull: number
}
/** One event of a century. `change` is the points of life score, of a hundred, that 2100 gains had it not happened: below zero when its absence makes the end worse. */
export type Hinge = { key: string; n: number; label: string; year: number; change: number
  /** How many fewer people the century kills without it, and how many more are alive at its end: below zero when it is the other way round. */
  spared?: number; alive?: number }

const total = (values: number[]): number => values.reduce((sum, value) => sum + value, 0)
export function outcomeOf({ run, year = run.to }: { run: Century; year?: number }): Outcome {
  const now = run.world[year - run.from]
  return { living: now.living, dead: now.dead, income: now.gdp / now.pop, people: now.pop }
}
/** The life score of each country in a year, from 0 to 1. The five grades are cut from it. Like the world's, it is 0 from the year in which a century stops. That year itself was still lived: with `closing` it keeps its score, in which those killed count as zero. */
export function sharesIn({ run, year, closing = false }: { run: Century; year: number; closing?: boolean }): number[] {
  const { health, safety, comfort, surroundings } = run.series
  const first = (year - run.from) * run.ids.length
  return run.ids.map((_, i) => (run.stopped !== null && (closing ? year > run.stopped : year >= run.stopped) ? 0 : (health[first + i] + safety[first + i] + comfort[first + i] + surroundings[first + i]) / 4))
}

export function differenceOf({ run, without, places }: { run: Century; without: Century; places: string[] }): Difference {
  const a = outcomeOf({ run: run }), b = outcomeOf({ run: without })
  const count = run.ids.length, last = (run.to - run.from) * count
  const here = sharesIn({ run: run, year: run.to }), there = sharesIn({ run: without, year: run.to })
  const moved = run.ids.map((_, i) => Math.abs(here[i] * run.series.pop[last + i] - there[i] * without.series.pop[last + i]))
  const inside = places.flatMap((iso3) => { const i = run.ids.indexOf(iso3); return i < 0 ? [] : [i] })
  const share = (living: number[], pop: Float32Array): number => total(inside.map((i) => living[i] * pop[last + i])) / total(inside.map((i) => pop[last + i]))
  const all = total(moved)
  const living = a.living - b.living, dead = a.dead - b.dead
  return {
    along: total(run.world.map((now, year) => now.living - without.world[year].living)) / (run.world.length - 1),
    living: living, dead: dead, income: a.income / b.income - 1, people: a.people - b.people,
    home: inside.length === 0 ? null : share(here, run.series.pop) - share(there, without.series.pop),
    elsewhere: all === 0 ? 0 : 1 - total(inside.map((i) => moved[i])) / all,
    regraded: here.filter((value, i) => gradeOf({ share: value }) !== gradeOf({ share: there[i] })).length,
    pull: 100 * (living - dead / b.people),
  }
}

/** Points of life score that an event could move, guessed from its kind and from how many people it reaches. Only decides which events are tried first. */
function guess({ event, run, setup }: { event: Happening; run: Century; setup: Setup }): number {
  const first = (event.year - run.from) * run.ids.length
  const people = run.world[event.year - run.from].pop
  const reached = total(event.places.map((iso3) => { const i = run.ids.indexOf(iso3); return i < 0 ? 0 : run.series.pop[first + i] })) / people
  const left = (run.to - event.year) / (run.to - run.from)
  const killed = (100 * (event.size ?? 0)) / people
  switch (event.type) {
    case 'ruin': return 100
    case 'ai': return event.about === 'escape' ? 5 + killed : 0
    case 'nuclear-use': return 5 + killed
    case 'pandemic': return 0.3 + killed * 1.2
    case 'hazard': case 'famine': return killed + reached * 0.2
    case 'takeover': return 6 * reached
    // An alarm between two nuclear powers is what their weapons are used in.
    case 'interstate-war': case 'interstate-rise': return event.detail === 'alarm' ? 5 : 0.5 * reached
    case 'technology': {
      const technology = setup.technologies.find((entry) => entry.id === event.about), effects = technology ? acting({ technology: technology }) : {}
      return left * (Math.abs(effects.growth ?? 0) * 0.8 + Math.abs(effects.cleanPower ?? 0) * 0.6 + Math.abs(effects.lifeExpectancy ?? 0) * 0.3 + Math.abs(effects.childDeaths ?? 0) * 0.6)
    }
    case 'war-start': case 'conflict-rise': return 2.5 * reached
    case 'conflict-start': return 2 * reached
    case 'conflict-end': return 1.5 * reached
    case 'slump': return event.places.length === 0 ? 0.6 * left + 0.2 : 0.6 * reached * left
    case 'democracy-falls': case 'democracy-rises': case 'uprising': case 'coup': return 0.5 * reached
    case 'shortage': return 0.1 * left * ((event.size ?? 1) - 1)
    default: return 0
  }
}
/** The events of a century most likely to matter, the likeliest first. At most `each` that began in one country: its later ones mostly repeat what its first ones change. */
export function weightiest({ run, setup, most, each = 3 }: { run: Century; setup: Setup; most: number; each?: number }): Happening[] {
  const taken = new Map<string, number>()
  return run.events
    .filter((event) => canCut({ event: event }))
    .map((event) => ({ event: event, weight: guess({ event: event, run: run, setup: setup }) }))
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .filter(({ event }) => {
      if (event.places.length === 0 || event.type === 'technology') return true
      const count = (taken.get(event.places[0]) ?? 0) + 1
      taken.set(event.places[0], count)
      return count <= each
    })
    .slice(0, most)
    .map(({ event }) => event)
}

/**
 * The moments one century turns on. Takes out each of its weightiest events in turn, runs the century again and ranks them by how much the end
 * changes: by the life score, and by the people it killed. One run for each event tried, about a tenth of a second each. Events that move
 * the score of 2100 by less than a twentieth of a point are left out.
 */
export function hingesOf({ setup, words, seed, to = 2100, most = 24, run = century({ setup: setup, seed: seed, to: to }) }: { setup: Setup; words: Words; seed: number; to?: number; most?: number; run?: Century }): Hinge[] {
  return weightiest({ run: run, setup: setup, most: most })
    .map((event) => ({ event: event, difference: differenceOf({ run: run, without: century({ setup: setup, seed: seed, to: to, removed: new Set([event.key]), scales: run.scales }), places: event.places }) }))
    .filter(({ difference }) => Math.abs(100 * difference.living) >= 0.05)
    .sort((a, b) => Math.abs(b.difference.pull) - Math.abs(a.difference.pull))
    .map(({ event, difference }) => ({ key: event.key, n: event.n, label: labelOf({ event: event, words: words }), year: event.year, change: -100 * difference.living, spared: Math.round(difference.dead), alive: Math.round(-difference.people) }))
}

/** One of the two histories as the globes draw it: life score and millions killed, a value a year from the first, and a grade from 0 to 4 for each country. */
export type Side = { living: number[]; dead: number[]; grades: string[] }
export function sideOf({ run }: { run: Century }): Side {
  const outcomes = run.world.map((now) => outcomeOf({ run: run, year: now.year }))
  return {
    living: outcomes.map((outcome) => Math.round(1000 * outcome.living) / 10), dead: outcomes.map((outcome) => Math.round(outcome.dead / 1e5) / 10),
    grades: run.world.map((now) => sharesIn({ run: run, year: now.year, closing: true }).map((share) => gradeOf({ share: share })).join('')),
  }
}
/** The life score of each country at the end of both histories, and its people times the gap between the two: what the globes turn to. */
export type Apart = { here: number[]; there: number[]; weights: number[] }
export function apart({ run, without }: { run: Century; without: Century }): Apart {
  const last = (run.to - run.from) * run.ids.length
  const here = sharesIn({ run: run, year: run.to }), there = sharesIn({ run: without, year: run.to })
  const points = (shares: number[]): number[] => shares.map((share) => Math.round(100 * share))
  return { here: points(here), there: points(there), weights: run.ids.map((_, i) => Math.round((Math.abs(here[i] - there[i]) * without.series.pop[last + i]) / 1e4)) }
}
