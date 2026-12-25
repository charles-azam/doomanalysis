import type { Famines, History, Soon } from './replay.ts'
import type { Century } from './setup.ts'
import { groups, type Group } from './widen.ts'

/**
 * The numbers of the world over three years: what a future gives them, what the record gave them, and what a simple rule makes of the 25 years before.
 * The forecast of 2027 to 2029 (bets.ts) and the same question put to every start in the past (replay.ts) count them here, by one rule.
 */
export const soonIds = ['active 1', 'active 2', 'active 3', 'start', 'coup', 'famine', 'fights', 'wars', 'growth', 'carbon'] as const
export type SoonId = (typeof soonIds)[number]
export const span = 3
/** Whole numbers that cannot fall below zero. */
export const isCount = ({ id }: { id: string }): boolean => !['growth', 'carbon', 'warming'].includes(id)

/** Fights that start or grow between two states. An ally who joins is the same conflict, as in the record. */
const isFight = (type: string): boolean => type === 'clash' || type === 'interstate-war'
const isWar = (type: string): boolean => type === 'interstate-war' || type === 'interstate-rise'

/** One future over the three years from `first`. `base`: the year that carbon is compared with. */
export function countedIn({ run, first, base }: { run: Century; first: number; base: number }): Record<SoonId, number> {
  const n = run.ids.length, last = first + span - 1, civil = (year: number, i: number): number => run.series.civil[(year - run.from) * n + i]
  const over = (value: (i: number) => number): number => run.ids.reduce((sum, _, i) => sum + value(i), 0)
  const active = (year: number): number => over((i) => Number(civil(year, i) > 0)), years = Array.from({ length: span }, (_, k) => first + k)
  const events = run.events.filter((event) => event.year >= first && event.year <= last && event.detail !== 'ally' && event.detail !== 'alarm')
  const placed = (types: readonly string[]): number => new Set(events.filter((event) => types.includes(event.type) && (event.type !== 'famine' || (event.size ?? 0) >= 1e5)).map((event) => `${event.places[0]} ${event.year}`)).size
  const at = (year: number): Century['world'][number] => run.world[year - run.from]
  return {
    'active 1': active(first), 'active 2': active(first + 1), 'active 3': active(last),
    start: over((i) => years.filter((year) => civil(year, i) > 0 && civil(year - 1, i) === 0).length),
    coup: placed(['coup', 'coup-failed']), famine: placed(['famine']),
    fights: events.filter((event) => isFight(event.type)).length, wars: events.filter((event) => isWar(event.type)).length,
    growth: (100 * Math.log(at(last).gdp / at(first - 1).gdp)) / span, carbon: 100 * (at(last).co2 / at(base).co2 - 1),
  }
}

/** The same numbers in the record. Output and carbon are those of the countries with a figure in both years. */
export function recordedIn({ history, famines, first, base }: { history: History; famines: Famines; first: number; base: number }): Record<SoonId, number> {
  const countries = Object.values(history.countries), last = first + span - 1, years = Array.from({ length: span }, (_, k) => first + k)
  const at = (own: (typeof countries)[number], name: string, year: number): number => own[name][year - history.from] ?? 0
  const active = (year: number): number => countries.filter((own) => at(own, 'civil', year) > 0).length
  const during = (list: readonly number[]): number => list.filter((year) => year >= first && year <= last).length
  const grown = (value: (own: (typeof countries)[number], year: number) => number, from: number): number => {
    const both = countries.filter((own) => value(own, from) > 0 && value(own, last) > 0), sum = (year: number): number => both.reduce((all, own) => all + value(own, year), 0)
    return sum(last) / sum(from)
  }
  return {
    'active 1': active(first), 'active 2': active(first + 1), 'active 3': active(last),
    start: years.reduce((sum, year) => sum + countries.filter((own) => at(own, 'civil', year) > 0 && at(own, 'civil', year - 1) === 0).length, 0),
    coup: years.reduce((sum, year) => sum + countries.filter((own) => at(own, 'coups', year) > 0).length, 0),
    famine: during(famines.began.map(([, year]) => year)), fights: during(history.began.map(([year]) => year)), wars: during(history.wars.map(([year]) => year)),
    growth: (100 * Math.log(grown((own, year) => at(own, 'gdp', year) * at(own, 'pop', year), first - 1))) / span, carbon: 100 * (grown((own, year) => at(own, 'co2', year), base) - 1),
  }
}

/**
 * The simple rule: all that three years did within the 25 years up to `last`, sorted, and nothing after it. The windows overlap, as 25 years hold only eight apart.
 * Countries in conflict start from `fighting` and move as they moved over every stretch of one, two and three years. `ahead`: years from the base of carbon to the end.
 */
export function simpleSoon({ history, famines, fighting, last, ahead }: { history: History; famines: Famines; fighting: number; last: number; ahead: number }): Record<SoonId, number[]> {
  /** One value for every window of so many years. `before` is the year before the window. The list of famines may end earlier. */
  const each = (years: number, value: (before: number) => number, end = last): number[] => { const back = Math.min(25, end - history.from); return Array.from({ length: back - years + 1 }, (_, k) => value(end - back + k)).sort((a, b) => a - b) }
  const seen = (before: number): Record<SoonId, number> => recordedIn({ history: history, famines: famines, first: before + 1, base: before })
  const three = (id: SoonId, end = last): number[] => each(span, (before) => seen(before)[id], end)
  const active = (year: number): number => Object.values(history.countries).filter((own) => (own.civil[year - history.from] ?? 0) > 0).length
  const moved = (years: number): number[] => each(years, (before) => fighting + active(before + years) - active(before))
  return {
    'active 1': moved(1), 'active 2': moved(2), 'active 3': moved(3), start: three('start'), coup: three('coup'), famine: three('famine', Math.min(last, famines.last)), fights: three('fights'), wars: three('wars'),
    growth: three('growth'), carbon: each(ahead, (before) => recordedIn({ history: history, famines: famines, first: before + 1 + ahead - span, base: before }).carbon),
  }
}

/** Conflicts, coups, and fights and wars between states. The rest are famines, growth and carbon. They are never counted together: one would hide the other. */
const violent = new Set(['active 1', 'active 2', 'active 3', 'start', 'coup', 'fights', 'wars'])
export const kindOf = ({ id }: { id: string }): Group => (violent.has(id) ? 'violence' : 'rest')
/** How the forecast is widened by what the past starts missed in their first three years. `held` of `of` numbers lay inside as they were, `after` with the factor. */
export type Widened = { factor: number; of: number; held: number; after: number }
/** `own`: how many of its own runs a range holds. */
export type Stretch = Record<Group, Widened> & { starts: number[]; own: number }
type Past = { from: number; soon: readonly Soon[] }
/** A value moved away from the middle. A count stays a whole number and never falls below zero. */
export function moveOut({ id, value, middle, factor }: { id: string; value: number; middle: number; factor: number }): number {
  const moved = middle + factor * (value - middle)
  return isCount({ id: id }) ? Math.max(0, Math.round(moved)) : moved
}
/** The smallest factor, to a hundredth, at which the 80% ranges hold eight truths in ten. One for violence and one for the rest: seven starts hold too few cases for one for each number. Never under 1. */
export function stretchOf({ past }: { past: readonly Past[] }): Stretch {
  const all = past.flatMap((start) => start.soon)
  const [violence, rest] = groups.map((group): Widened => {
    const rows = all.filter((row) => kindOf(row) === group)
    const held = (factor: number): number => rows.filter(({ id, truth, low, middle, high }) => truth >= moveOut({ id: id, value: low, middle: middle, factor: factor }) && truth <= moveOut({ id: id, value: high, middle: middle, factor: factor })).length
    let hundredths = 100
    while (hundredths < 500 && held(hundredths / 100) < 0.8 * rows.length) hundredths++
    return { factor: hundredths / 100, of: rows.length, held: held(1), after: held(hundredths / 100) }
  })
  return { violence: violence, rest: rest, starts: past.map((start) => start.from).sort((a, b) => a - b), own: Number((all.reduce((sum, row) => sum + row.own, 0) / all.length).toFixed(3)) }
}
/** What the ranges of this forecast held when the same was asked of the past, violence and the rest apart. */
export function triedBefore({ past }: { past: readonly Past[] }): string {
  const { violence, rest, starts } = stretchOf({ past: past }), rows = past.flatMap((start) => start.soon)
  const [ruled, other] = groups.map((group) => rows.filter((row) => kindOf(row) === group && row.truth >= row.simple.low && row.truth <= row.simple.high).length)
  return `The same numbers, all but warming, were asked of the first three years after ${past.length} past starts, ${starts[0]} to ${starts.at(-1)}. The ranges held ${violence.held} of ${violence.of} counts of conflicts, coups and wars, and ${rest.held} of ${rest.of} of famines, growth and carbon. The aim is eight in ten. The ranges of simple rules held ${ruled} and ${other}.`
}
const told: Record<Group, string> = { violence: 'conflicts, coups and wars', rest: 'famines, growth and carbon' }
export function stretched({ stretch }: { stretch: Record<Group, Pick<Widened, 'factor'>> }): string {
  const wider = groups.filter((group) => stretch[group].factor > 1)
  if (wider.length === 0) return 'So the ranges here are not widened.'
  return `So the ranges here are ${wider.map((group) => `${stretch[group].factor} times as wide as the simulation gave them for ${told[group]}`).join(', and ')}${wider.length === groups.length ? '' : `, and as it gave them for ${told[groups.find((group) => !wider.includes(group))!]}`}.`
}
