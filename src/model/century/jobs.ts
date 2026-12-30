/**
 * What follows when AI does the work of an office: jobs that go, pay that households lose, taxes that states lose, and graduates out of work.
 * The rules and their tests were written first: research/century/ai-work.md. The shares of office jobs and the odds come from scripts/century/jobs.py.
 */
const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))
const logistic = (x: number): number => 1 / (1 + Math.exp(-x))

export type Unrest = 'coup' | 'fighting' | 'fall' | 'rise'
export const unrests: readonly Unrest[] = ['coup', 'fighting', 'fall', 'rise']
export type Jobs = {
  sources: { title: string; publisher: string; url: string; licence: string; read: string }[]
  /** The share of office jobs by the logarithm of income, for countries with neither a survey since 2015 nor an estimate of the ILO, and how many have each. */
  line: { slope: number; base: number; surveyed: number; modelled: number }
  /** Graduates out of work, as a share of graduates: the spread and the middle of the record, its highest hundredth, and the logarithm of the odds of each kind of unrest that one spread more goes with. */
  graduates: { spread: number; middle: number; most: number; odds: Record<Unrest, { said: string; years: number; events: number; odds: number; error: number }> }
  places: Record<string, { /** Managers, professionals, technicians and clerks, as a share of all jobs. */ office: number; /** The year it is of, and where it comes from. */ year: number | null; how: 'survey' | 'modelled' | 'income'; /** Graduates out of work. */ idle: number | null; /** People in work for each person alive. */ workers: number }>
}
/**
 * `drawn`: AI learns office work in the year this future draws, and the jobs follow. `assumed`: it has by the end of 2027, the assumption of the site, and the jobs of the richest countries are gone a year later.
 * `kept`: the same AI, and everyone keeps their job.
 * `agi`: it can by the end of 2027 and spreads at a pace each future draws (agi.ts). `agi-kept`: the same, and everyone keeps their job.
 */
export type Work = 'drawn' | 'assumed' | 'kept' | 'agi' | 'agi-kept'
export const assumedYear = 2027

/** How this future loses its jobs. All but the assumption is judged. */
export type Pace = { /** The share of office jobs that AI takes in the end. */ most: number; /** Years from the day AI can do the work to the day half of those jobs are gone, and how sharp the turn is. */ delay: number; width: number; /** The share of those out of work who find other work in a year. */ back: number; /** What output loses in a year for each part of it that households no longer earn. */ slump: number }

/** Of the jobs of an office, the share that is gone. `since` counts the years from the day AI could do the work here. */
export const goneBy = ({ since, pace }: { since: number; pace: Pace }): number => pace.most * logistic((since - pace.delay) / pace.width)
/** What office workers earn of all pay: each earns half as much again as another worker. Judged. */
export const payOf = ({ office }: { office: number }): number => (1.5 * office) / (1.5 * office + 1 - office)
/** What states raise on work, as a share of output: from 2% in the poorest countries to 16% in the richest, the average of the OECD. */
export const taxOnWork = ({ gdp }: { gdp: number }): number => 0.02 + 0.14 * clamp(Math.log(gdp / 2500) / Math.log(45_000 / 2500), 0, 1)
/** What the state gives back of lost pay, by how societies answer: less where it is poor. Judged. */
export const givenBack = { mild: 0.65, severe: 0.45, extreme: 0.25 } as const
/** The part of what households live on that comes from work, and the part of the lost taxes that a state raises on the owners of the machines instead. Judged. */
export const fromWork = 0.65, taxedAgain = 0.3

/** What a country loses while a share `desks` of its office workers and a share `hands` of the others have no work: parts of household income and of output. */
export function lossOf({ office, desks, hands, gdp, response }: { office: number; desks: number; hands: number; gdp: number; response: keyof typeof givenBack }): { household: number; tax: number; raised: number } {
  const pay = payOf({ office: office }), lost = pay * desks + (1 - pay) * hands, raised = taxOnWork({ gdp: gdp })
  const helped = givenBack[response] * clamp(Math.log(gdp / 1500) / Math.log(40_000 / 1500), 0, 1)
  return { household: fromWork * lost * (1 - helped), tax: raised * lost * (1 - taxedAgain), raised: raised }
}
/** By how many spreads of the record graduates out of work have grown. It stops at the highest on record: past it nobody knows. */
export function surplusOf({ jobs, iso3, desks }: { jobs: Jobs; iso3: string; desks: number }): number {
  const { spread, middle, most } = jobs.graduates, before = jobs.places[iso3]?.idle ?? middle
  return clamp(desks * (1 - before), 0, Math.max(0, most - before)) / spread
}
