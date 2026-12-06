import { causeIds, generator, type Future, type FutureEvent } from './futures.ts'
import type { LivingKey } from '../data/living.ts'
import type { RootCause } from './types.ts'

/**
 * Puts places into a future. Each catastrophe gets the place where it starts, drawn from Jev's answer to "where
 * does the chain of events start" for its cause; each country gets how a woman of the low or middle class lives
 * there in 2100, drawn from Jev's answer for that country, given how the world ends and whether a catastrophe of
 * level 2 or worse struck it.
 * The draws use the future's own number, so future 48,213 has the same places for everyone. Nothing here changes
 * how often anything happens: the simulation decided that.
 */

/** Where a catastrophe starts: its name on the page and the countries it names (ISO numeric codes). */
export type Scene = { name: string; places: string[] }
/** A figure of today from one of Wikipedia's country lists, the words of a law (`text`: "Prohibited"), or (`quote`) a sentence where the article has no table. */
export type CountryFigure = { label: string; value: number | null; unit: string | null; text: string | null; quote: string | null; her: boolean; local: boolean }
export type CountryOdds = {
  numeric: string
  name: string
  /** Where the globe puts it: longitude, latitude. */
  point: [number, number]
  population: number
  /** The life evaluation of the World Happiness Report, 0 to 10, and its rank, when Wikipedia's table gives one. */
  happiness: number | null
  happinessRank: number | null
  figures: CountryFigure[]
  /** Her life today: the chance of each grade, in `Dressing.grades` order. Null when Jev was not asked. */
  today: number[] | null
  /** In 2100, for each world outcome and whether the country was struck (`decline_struck`): the chance of each grade. */
  odds: Record<string, number[]> | null
}
export type Dressing = { scenes: Partial<Record<RootCause, { options: Scene[]; weights: number[] }>>; countries: CountryOdds[]; grades: LivingKey[]; happinessCount: number }
export type DressedEvent = FutureEvent & { scene: Scene | null }
/** How her life ends up in one country (null when Jev was not asked about it; unlivable everywhere when humanity is doomed), and the worst catastrophe that struck it, if any. */
export type Fate = { numeric: string; grade: LivingKey | null; struck: DressedEvent | null }
export type DressedFuture = { events: DressedEvent[]; fates: Fate[] }

const pick = ({ weights, draw }: { weights: number[]; draw: number }): number => {
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  let left = draw * total
  for (let index = 0; index < weights.length; index++) {
    left -= weights[index]
    if (left < 0) return index
  }
  return weights.length - 1
}

/**
 * Jev answers in steps of 1% and gives about 1% to most grades it does not believe. A grade under `floor` is not
 * drawn, so a future does not show a collapsed world where one country is great, or Ethiopia as great in 2100.
 */
export const floor = 0.03
export function withoutFloor({ shares }: { shares: number[] }): number[] {
  const kept = shares.map((share) => (share < floor ? 0 : share))
  return kept.some((share) => share > 0) ? kept : shares
}

export function dressFuture({ future, dressing }: { future: Future; dressing: Dressing }): DressedFuture {
  // Another stream than the simulation's, from the same number.
  const random = generator({ seed: future.seed * 7919 + 17 })
  const events = future.events.map((event): DressedEvent => {
    const scenes = (causeIds as string[]).includes(event.kind) ? dressing.scenes[event.kind as RootCause] : undefined
    if (scenes === undefined || event.level < 1 || scenes.options.length === 0) return { ...event, scene: null }
    return { ...event, scene: scenes.options[pick({ weights: scenes.weights, draw: random() })] }
  })
  // A country is struck by the worst catastrophe of level 2 or more whose place names it.
  const struckBy = new Map<string, DressedEvent>()
  for (const event of events) {
    if (event.level < 2 || event.scene === null) continue
    for (const place of event.scene.places) {
      const known = struckBy.get(place)
      if (known === undefined || event.level > known.level) struckBy.set(place, event)
    }
  }
  const fates = dressing.countries.map((country): Fate => {
    const struck = struckBy.get(country.numeric) ?? null
    const draw = random()
    if (future.outcome === 'doom') return { numeric: country.numeric, grade: 'unlivable', struck: struck }
    const odds = country.odds?.[`${future.outcome}_${struck === null ? 'spared' : 'struck'}`]
    return { numeric: country.numeric, grade: odds === undefined ? null : dressing.grades[pick({ weights: withoutFloor({ shares: odds }), draw: draw })], struck: struck }
  })
  return { events: events, fates: fates }
}

/** Her life today as one number, 0 (great) to 4 (unlivable): the grades weighted by their chances. */
export const todayScore = ({ today }: { today: number[] }): number => today.reduce((sum, share, index) => sum + share * index, 0)

/** The most likely grade of a set of chances, and its chance. */
export function likeliest({ shares, grades }: { shares: number[]; grades: LivingKey[] }): { grade: LivingKey; share: number } {
  const best = shares.reduce((top, share, index) => (share > shares[top] ? index : top), 0)
  return { grade: grades[best], share: shares[best] }
}
