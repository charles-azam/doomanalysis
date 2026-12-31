/**
 * The predictions for one calendar year: statements that will be true or false when it is over, each with a chance written down before it began.
 * The chance is a reading of the news by Claude, a language model, done twice: the second reader saw the facts and not the first chance. Beside it stand what 10,000 futures of the simulation give, how often it happened before, and what others had published.
 */
export type Source = { title: string; url: string }
export type Fact = { fact: string; publisher: string; url: string; date: string }
export type Topic = { id: string; name: string }
export type Prediction = {
  id: string; topic: string; says: string; why: string
  /** The two readings taken together. */
  chance: number; read: [number, number]
  /** The state of things when it was written. */
  now: string
  /** Who decides, and when the answer is public. */
  decides: Source; known: string
  /** The share of the futures of the simulation in which it happens, where the simulation can say. `counts` says what was counted. */
  sim?: { chance: number; counts: string }
  /** How often it happened in comparable years or cases. */
  record?: { chance: number; says: string; url: string }
  /** What others had published, and what exactly theirs is the chance of. */
  others: { who: string; chance: number; said: string; date: string; url: string }[]
  for: Fact[]; against: Fact[]
}
export type Forecast = { year: number; made: string; futures: number; topics: Topic[]; predictions: Prediction[] }
/** What came, filled in as the year goes. The forecast itself is never touched again. */
export type Came = { id: string; came: boolean; on: string; source: Source }

/** Two chances taken together: the middle of their odds, so that 10% and 50% give 25% and not 30%. */
export function together({ read }: { read: readonly [number, number] }): number {
  const odds = Math.sqrt((read[0] / (1 - read[0])) * (read[1] / (1 - read[1])))
  return odds / (1 + odds)
}

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0)

/** How many come true if the chances are right, and the range that holds in eight cases of ten when one prediction does not hang on another. */
export function expected({ chances }: { chances: number[] }): { middle: number; low: number; high: number } {
  // The exact spread of a sum of coins of different weights, one coin after the other.
  let odds = [1]
  for (const chance of chances) odds = Array.from({ length: odds.length + 1 }, (_, k) => (odds[k] ?? 0) * (1 - chance) + (odds[k - 1] ?? 0) * chance)
  const at = (part: number): number => { let seen = 0; return Math.max(0, odds.findIndex((share) => (seen += share) >= part)) }
  return { middle: sum(chances), low: at(0.1), high: at(0.9) }
}

export type Side = 'chance' | 'sim' | 'record' | 'others'
export const chanceBy = ({ of, side }: { of: Prediction; side: Side }): number | null =>
  side === 'chance' ? of.chance : side === 'others' ? (of.others.length > 0 ? sum(of.others.map(({ chance }) => chance)) / of.others.length : null) : (of[side]?.chance ?? null)

/** The Brier score, the squared distance between a chance and what came, of one side beside the reading on the same predictions: those that are decided and on which that side had a chance. */
export function scored({ forecast, came, side }: { forecast: Forecast; came: readonly Came[]; side: Side }): { of: number; side: number; reading: number } | null {
  const decided = new Map(came.map((entry) => [entry.id, Number(entry.came)]))
  const rows = forecast.predictions.flatMap((of) => { const chance = chanceBy({ of: of, side: side }), result = decided.get(of.id); return chance === null || result === undefined ? [] : [{ side: (chance - result) ** 2, reading: (of.chance - result) ** 2 }] })
  return rows.length === 0 ? null : { of: rows.length, side: sum(rows.map((row) => row.side)) / rows.length, reading: sum(rows.map((row) => row.reading)) / rows.length }
}

/** The chances put in fifths, and what share of each came true: right chances lie on the diagonal. */
export function fifths({ forecast, came }: { forecast: Forecast; came: readonly Came[] }): { from: number; said: number; came: number; of: number }[] {
  const decided = new Map(came.map((entry) => [entry.id, Number(entry.came)]))
  return [0, 0.2, 0.4, 0.6, 0.8].flatMap((from) => {
    const rows = forecast.predictions.filter((of) => decided.has(of.id) && of.chance >= from && (of.chance < from + 0.2 || from === 0.8))
    return rows.length === 0 ? [] : [{ from: from, said: sum(rows.map((of) => of.chance)) / rows.length, came: sum(rows.map((of) => decided.get(of.id)!)) / rows.length, of: rows.length }]
  })
}

/** In whole per cent, but never a certainty: under one in a hundred is said to be so. */
export const said = (chance: number): string => (chance < 0.01 ? 'under 1%' : chance > 0.99 ? 'over 99%' : `${Math.round(100 * chance)}%`)

/** What is wrong with a forecast, in words. Nothing goes out while this list is not empty. */
export function faults({ forecast }: { forecast: Forecast }): string[] {
  const topics = new Set(forecast.topics.map(({ id }) => id)), ids = new Set<string>(), found: string[] = []
  for (const of of forecast.predictions) {
    const say = (wrong: boolean, what: string): void => { if (wrong) found.push(`${of.id}: ${what}`) }
    say(ids.has(of.id), 'twice'); ids.add(of.id)
    say(!topics.has(of.topic), 'no such subject')
    say(!(of.chance > 0 && of.chance < 1), 'a chance is neither nothing nor certain')
    say(!(Math.abs(of.chance - together({ read: of.read })) <= 0.00501), 'the chance is not its two readings taken together')
    for (const chance of [of.sim?.chance, of.record?.chance, ...of.others.map((other) => other.chance)]) say(chance !== undefined && !(chance >= 0 && chance <= 1), 'a chance outside nought to one')
    say(of.says.split(/\s+/).length > 32 || !/\.$/.test(of.says), 'one sentence of 32 words at most')
    say(of.for.length + of.against.length === 0, 'no fact beside the chance')
    say(of.why.trim() === '' || of.now.trim() === '', 'no reason given')
    for (const url of [of.decides.url, of.record?.url, ...of.others.map((other) => other.url), ...of.for.map((fact) => fact.url), ...of.against.map((fact) => fact.url)]) say(url !== undefined && !/^https:\/\/[^\s]+$/.test(url), `not an address: ${url}`)
    for (const { date } of [...of.for, ...of.against, ...of.others]) say(!/^\d{4}(-\d{2}){0,2}$/.test(date) || date > forecast.made, `not a date before the forecast: ${date}`)
  }
  return found
}
