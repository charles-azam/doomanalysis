import { quantities, type Quantity } from './replay.ts'

/**
 * The blind test (scripts/century/nested.ts). The versions of the engine were compared on the seven starts, so the one in use was chosen with all outcomes in view. Here each start chooses again, among the same versions, by the misses
 * of the starts at least ten years earlier, stopped in its own first year, and the choice is scored on the years after, which had no part in it. What it cannot undo: the versions themselves were written by people who knew how it went.
 */
type Misses = Record<Quantity, [middle: number, cloud: number]> & { conflict: number }
export type Nested = {
  starts: number[]; end: number
  /** The typical miss of each simple forecast: by start, by the year it is stopped in, by quantity, by rule. */
  rules: Record<string, Record<string, Record<Quantity, Record<string, number>>>>
  /** `misses`: by start and by the year it is stopped in, the typical miss of the middle and of the whole range (CRPS) for each quantity, and the Brier score of the chances of a new conflict. */
  versions: { id: string; name: string; runs: number; misses: Record<string, Record<string, Misses>> }[]
}
export type Blind = {
  /** Each start that has earlier ones to choose by: the version it takes, the scores it was chosen by, and how it did afterwards on each quantity beside the best simple forecast and the version in use. */
  starts: { from: number; by: number[]; version: string; asked: Record<string, number>; after: { id: Quantity; chosen: number; used: number; simple: number; rule: string }[]; conflict: { chosen: number; used: number } }[]
  /** Over all of these: how often each comes closer than the best simple forecast, is level with it within 3%, or further off. */
  chosen: Count; used: Count
  /** The average, over starts and quantities, of its typical miss over that of the best simple forecast. */
  ratio: { chosen: number; used: number }
}
export type Count = { of: number; closer: number; level: number; further: number }

const mean = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length
/** The least of the simple forecasts and its name. */
export const leastOf = (rules: Readonly<Record<string, number>>): [rule: string, miss: number] => Object.entries(rules).reduce((least, entry) => (entry[1] < least[1] ? entry : least))
/** The average of its miss over the best simple forecast's, over some starts and all quantities. */
const scoreOf = ({ nested, version, froms, stop }: { nested: Nested; version: Nested['versions'][number]; froms: readonly number[]; stop: number }): number =>
  mean(froms.flatMap((from) => quantities.map(({ id }) => version.misses[from][stop][id][0] / leastOf(nested.rules[from][stop][id])[1])))
const countOf = (pairs: readonly (readonly [engine: number, simple: number])[]): Count => {
  const closer = pairs.filter(([engine, simple]) => engine < 0.97 * simple).length, further = pairs.filter(([engine, simple]) => engine > simple).length
  return { of: pairs.length, closer: closer, level: pairs.length - closer - further, further: further }
}
export function chosenBlind({ nested, apart = 10 }: { nested: Nested; /** How many years earlier a start must lie to teach another. */ apart?: number }): Blind {
  const used = nested.versions.at(-1)!, { end } = nested
  const starts = nested.starts.flatMap((from): Blind['starts'] => {
    const by = nested.starts.filter((earlier) => earlier <= from - apart)
    if (by.length === 0) return []
    const asked = nested.versions.map((version) => ({ version: version, score: scoreOf({ nested: nested, version: version, froms: by, stop: from }) })), { version } = asked.reduce((best, entry) => (entry.score < best.score ? entry : best))
    return [{
      from: from, by: by, version: version.id, asked: Object.fromEntries(asked.map((entry) => [entry.version.id, Number(entry.score.toFixed(3))])),
      after: quantities.map(({ id }) => { const [rule, simple] = leastOf(nested.rules[from][end][id]); return { id: id, chosen: version.misses[from][end][id][0], used: used.misses[from][end][id][0], simple: simple, rule: rule } }),
      conflict: { chosen: version.misses[from][end].conflict, used: used.misses[from][end].conflict },
    }]
  })
  const rows = starts.flatMap((start) => start.after)
  return {
    starts: starts, chosen: countOf(rows.map((row) => [row.chosen, row.simple])), used: countOf(rows.map((row) => [row.used, row.simple])),
    ratio: { chosen: mean(rows.map((row) => row.chosen / row.simple)), used: mean(rows.map((row) => row.used / row.simple)) },
  }
}

const many = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], word = (count: number): string => many[count] ?? String(count)
/** The result in two sentences: the choice that knew nothing of what came, then the version in use. */
export function blindly({ blind, versions }: { blind: Blind; versions: number }): string {
  const { chosen, used, starts } = blind, apart = Math.round(100 * (1 - blind.ratio.chosen)), side = (count: Count): string => `closer in ${count.closer}, level in ${count.level} and further off in ${count.further}`
  return `Chosen blind, each start takes the one of ${word(versions)} versions of the engine that did best from starts at least ten years older. From ${word(starts.length)} starts it then came closer than the best simple forecast in ${chosen.closer} of ${chosen.of} comparisons, was level in ${chosen.level} and further off in ${chosen.further}. Its miss was ${apart === 0 ? 'as large' : `${Math.abs(apart)}% ${apart > 0 ? 'smaller' : 'larger'}`} on average. The version in use was picked after the scores were seen. On the same ${used.of} it is ${side(used)}.`
}
/** What the choice cannot undo, for a reader who asks how blind it is. */
export const blindUpTo = 'The versions themselves were written by people and a language model who knew how these years went. No choice among them can undo that.'
export const blindNames: Record<Quantity, string> = { gdp: 'income', life: 'life expectancy', child: 'child deaths', fertility: 'births', pop: 'people', co2: 'carbon', libdem: 'democracy' }
/** The rows of the table: each start, the version it takes, and on how many of the quantities each came closer, level and further off. */
export const blindRows = ({ blind }: { blind: Blind }): { from: number; by: number[]; version: string; chosen: Count; used: Count }[] =>
  blind.starts.map(({ from, by, version, after }) => ({ from: from, by: by, version: version, chosen: countOf(after.map((row) => [row.chosen, row.simple])), used: countOf(after.map((row) => [row.used, row.simple])) }))
