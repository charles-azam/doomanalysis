/**
 * What follows if AI can do most work done at a computer by the end of 2027: how fast it spreads, what it brings and what it endangers.
 * The rules and the limits of their tests were written first: research/century/agi.md. Every range here is judged.
 */
import { fromQuantiles } from './draws.ts'

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))
const logistic = (x: number): number => 1 / (1 + Math.exp(-x))

/** The speed of spread that the voices' growth is taken to be about, in years. */
export const usualSpread = 7
/** Years in which the danger falls by a factor e. */
const settling = 25
/** The part of what the record says of graduates out of work that holds, by how societies answer. */
export const stirredBy = { mild: 0, severe: 0.5, extreme: 1 } as const

/**
 * What AI adds to the yearly chance of a man-made epidemic of ten million deaths, by how societies answer. Experts of 2025 put one of 100,000 deaths at 0.3% a year,
 * 1.5% once AI matches a team of virologists, and 0.4% with safeguards in a case close to it (Forecasting Research Institute). Halfway between the two where societies adapt badly (judged).
 * The step from 100,000 to ten million follows the tail that the engine gives such epidemics.
 */
const larger = Math.pow(1e7 / 1e5, -0.6)
export const plagues = { mild: 0.001 * larger, severe: 0.0065 * larger, extreme: 0.012 * larger } as const

/** What ten points of lost work went with in 499 starts of democracies, at an equal loss of output: the logarithm of the odds of a fall within ten years, its error, and the largest rise of unemployment on record (scripts/century/depressions.py). */
export type LostWork = { starts: number; falls: number; odds: number; error: number; largest: number }
/** How many times larger lost work makes the yearly moves that bring a democracy down. `lost` is the share of workers without work, `luck` what this future draws from the margin of the record, `holds` the part of it that holds. Past the largest rise on record it stops. The moves have tails so heavy that a chance goes by the power 1.6 of their size. */
export const fallsBy = ({ record, lost, luck, holds }: { record: LostWork; lost: number; luck: number; holds: number }): number => Math.exp((holds * (record.odds + record.error * luck) * Math.min(lost, record.largest)) / 0.1 / 1.6)
/** The same for ten points of lost income in 507 starts. `usual` is what the rule does to the chance on average in the years of democracies since 1991, over what the slumps it replaces do. */
export type LostIncome = LostWork & { usual: number }
/** How many times larger lost income makes the same moves. `changes` are the yearly changes of the income of households, the latest last: what is lost is how far under the best of those years it stands now. */
export function poorerBy({ record, changes, luck }: { record: LostIncome; changes: readonly number[]; luck: number }): number {
  let sum = 0, lowest = 0
  for (let at = changes.length - 1; at >= 0; at--) { sum += changes[at]; lowest = Math.min(lowest, sum) }
  return Math.exp((((record.odds + record.error * luck) * Math.min(-lowest, record.largest)) / 0.1 - Math.log(record.usual)) / 1.6)
}

export type Agi = {
  /** Years from the arrival until AI has taken half of the office work that it will ever take, in the United States. */
  spread: number
  /** How many times faster trials and building go once AI has spread. */
  builds: number
  /** Years of life that medicine nobody can name today adds each year in the richest countries. */
  finds: number
  /** The part of their pay that those who lose their job to AI and find another never get back, beside what the economy has grown. */
  less: number
}
/** What nobody can know today, drawn once for each future. */
export function agiOf({ uniform }: { uniform: (name: string) => number }): Agi {
  return {
    spread: clamp(fromQuantiles({ u: uniform('agi spread'), p10: 3, p50: usualSpread, p90: 20 }), 1, 60),
    builds: Math.max(1, fromQuantiles({ u: uniform('agi builds'), p10: 1.05, p50: 1.4, p90: 2.5 })),
    finds: Math.max(0, fromQuantiles({ u: uniform('agi finds'), p10: 0, p50: 0.04, p90: 0.15 })),
    less: clamp(fromQuantiles({ u: uniform('agi less'), p10: 0.1, p50: 0.25, p90: 0.6 }), 0, 0.9),
  }
}
/** How far AI has spread, from 0 at the end of the year before it arrives to 1. `since` counts the years from the arrival here. Exactly half is reached after `spread` years, and most of the way is made in twice that time. */
export function spreadBy({ since, spread }: { since: number; spread: number }): number {
  const width = spread / 3
  // The curve starts from nothing a year before the arrival, so its middle is moved a little for half to fall where it is said to.
  let middle = spread
  for (let step = 0; step < 6; step++) { const start = logistic((-1 - middle) / width), half = 0.5 + 0.5 * start; middle = spread - width * Math.log(half / (1 - half)) }
  const start = logistic((-1 - middle) / width)
  return Math.max(0, (logistic((since - middle) / width) - start) / (1 - start))
}
/** What the pace of the spread does to the growth a voice expects: how much of it, and after how many years it peaks. */
export function growthBy({ spread, yearsToPeak }: { spread: number; yearsToPeak: number }): { share: number; yearsToPeak: number } {
  return { share: Math.sqrt(usualSpread / spread), yearsToPeak: Math.max(8, yearsToPeak * Math.sqrt(spread / usualSpread)) }
}
/** The chance in one year of a danger whose chance from `from` to 2100 is `century`: highest at first, lower as rules and habits come. */
export function dangerIn({ year, from, century }: { year: number; from: number; century: number }): number {
  const weight = (at: number): number => Math.exp(-(at - from) / settling)
  let all = 0
  for (let at = from; at <= 2100; at++) all += weight(at)
  return 1 - Math.pow(1 - century, weight(year) / all)
}
