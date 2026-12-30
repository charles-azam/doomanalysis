import type { Response } from './engine.ts'
import type { Jobs } from './jobs.ts'

/** What scripts/century/ai.ts counts: the same futures twice, with every job kept and with the jobs that AI takes as it spreads (agi.ts, jobs.ts). */
export const arms = ['kept', 'lost'] as const
export type Arm = (typeof arms)[number]
export type Arms<Value> = Record<Arm, Value>
export type Turmoil = 'coup' | 'fight' | 'fall' | 'uprising' | 'default'
export const turmoils: readonly Turmoil[] = ['coup', 'fight', 'fall', 'uprising', 'default']
/** The middle, and the ends of eight futures in ten. */
export type Spread = [low: number, middle: number, high: number]
export type AiCountry = {
  /** The share of office jobs, and where it comes from. */
  office: number; how: Jobs['places'][string]['how']
  /** By year: the share of workers whose job AI took and who have found no other, the taxes the state no longer raises as a share of output, and the middle income in dollars a day. The middle of all futures. */
  out: number[]; untaxed: number[]; income: { kept: number[]; lost: number[] }
  /** The share of futures in which each comes by the last year. */
  by: Record<Turmoil, Arms<number>>
}
export type AiFile = {
  futures: number; years: number[]
  /** All countries together, by the three ways societies answer: people out of work in millions, and how often each kind of turmoil comes by each year. */
  world: Record<Response, { out: Spread[]; share: Spread[]; counts: Record<Turmoil, Arms<number[]>> }>
  /** Under the middle way. */
  countries: Record<string, AiCountry>
}
