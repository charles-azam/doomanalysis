import { levelsFromThresholds, type Stored } from './ask.ts'
import { causeIds, eventIds, type Answers, type Calm, type EventId, type LinkEnd, type Regime } from './futures.ts'
import type { RootCause } from './types.ts'

/** The ids the questions are stored under, and what each answer feeds in the simulation. */
export type QuestionPlan = {
  siYears: number[]
  eventYears: Record<EventId, number[]>
  links: { from: LinkEnd; to: LinkEnd }[]
  /** The causes in the order a "where does it start" answer stores them. */
  causes: RootCause[]
  id: {
    si: (year: number) => string
    event: (event: EventId, regime: Regime, year: number) => string
    levels: (regime: Regime) => string
    cause: (level: number, regime: Regime) => string
    standard: (regime: Regime, calm: Calm) => string
    link: (from: LinkEnd, to: LinkEnd, side: 'yes' | 'no') => string
  }
}

const regimes: Regime[] = ['with', 'without']
const calms: Calm[] = ['calm', 'level2', 'level3']
const dangerLevels = [1, 2, 3, 4, 5]

/**
 * Each cause's danger levels, from the chance that each level is reached whatever the cause (`overall`, levels 0
 * to 5) and, for each level 1 to 5, the share of each cause in where the chain of events starts (`shares`).
 * The causes split the yearly chance of each level in those shares, so that together they reach it exactly as
 * often as the overall answer says: a cause reaches level k with chance 1 − (1 − overall)^share.
 */
export function splitLevels({ overall, shares }: { overall: number[]; shares: Record<RootCause, number>[] }): Record<RootCause, number[]> {
  const reached = dangerLevels.map((level) => Math.min(0.9999, overall.slice(level).reduce((a, b) => a + b, 0)))
  return Object.fromEntries(
    causeIds.map((cause) => [cause, levelsFromThresholds({ reached: reached.map((chance, index) => 1 - Math.pow(1 - chance, shares[index][cause] ?? 0)) })]),
  ) as Record<RootCause, number[]>
}

/** The ids of the answers the simulation needs and does not have. */
export function missingAnswers({ stored, plan }: { stored: Record<string, Stored>; plan: QuestionPlan }): string[] {
  const ids = [
    ...plan.siYears.map((year) => plan.id.si(year)),
    ...eventIds.flatMap((event) => regimes.flatMap((regime) => plan.eventYears[event].map((year) => plan.id.event(event, regime, year)))),
    ...regimes.flatMap((regime) => [plan.id.levels(regime), ...dangerLevels.map((level) => plan.id.cause(level, regime))]),
    ...regimes.flatMap((regime) => calms.map((calm) => plan.id.standard(regime, calm))),
    ...plan.links.flatMap((link) => (['yes', 'no'] as const).map((side) => plan.id.link(link.from, link.to, side))),
  ]
  return ids.filter((id) => stored[id] === undefined)
}

/** Each cause's danger levels in one regime, from the stored answers. */
export function causeLevels({ stored, plan, regime }: { stored: Record<string, Stored>; plan: QuestionPlan; regime: Regime }): Record<RootCause, number[]> {
  const shares = dangerLevels.map((level) => Object.fromEntries(plan.causes.map((cause, index) => [cause, stored[plan.id.cause(level, regime)].value[index]])) as Record<RootCause, number>)
  return splitLevels({ overall: stored[plan.id.levels(regime)].value, shares: shares })
}

/** The stored answers arranged as the simulation reads them. Throws if one is missing. */
export function toAnswers({ stored, plan }: { stored: Record<string, Stored>; plan: QuestionPlan }): Answers {
  const missing = missingAnswers({ stored: stored, plan: plan })
  if (missing.length > 0) throw new Error(`no answer for ${missing.join(', ')}`)
  const yes = (id: string): number => stored[id].value[0]
  const levels = Object.fromEntries(regimes.map((regime) => [regime, causeLevels({ stored: stored, plan: plan, regime: regime })])) as Record<Regime, Record<RootCause, number[]>>
  return {
    si: plan.siYears.map((year) => ({ year: year, chance: yes(plan.id.si(year)) })),
    levels: Object.fromEntries(causeIds.map((cause) => [cause, { with: levels.with[cause], without: levels.without[cause] }])) as Answers['levels'],
    events: Object.fromEntries(eventIds.map((event) => [event, Object.fromEntries(regimes.map((regime) => [regime, plan.eventYears[event].map((year) => ({ year: year, chance: yes(plan.id.event(event, regime, year)) }))]))])) as Answers['events'],
    standards: Object.fromEntries(regimes.map((regime) => [regime, Object.fromEntries(calms.map((calm) => [calm, stored[plan.id.standard(regime, calm)].value]))])) as Answers['standards'],
    links: plan.links.map((link) => ({ from: link.from, to: link.to, ifYes: yes(plan.id.link(link.from, link.to, 'yes')), ifNo: yes(plan.id.link(link.from, link.to, 'no')) })),
  }
}
