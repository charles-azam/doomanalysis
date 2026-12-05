import type { Stored } from './ask.ts'
import { causeIds, eventIds, type Answers, type Calm, type EventId, type LinkEnd, type Regime } from './futures.ts'
import type { RootCause } from './types.ts'

/** The ids the questions are stored under, and what each answer feeds in the simulation. */
export type QuestionPlan = {
  siYears: number[]
  eventYears: Record<EventId, number[]>
  links: { from: LinkEnd; to: LinkEnd }[]
  id: {
    si: (year: number) => string
    event: (event: EventId, regime: Regime, year: number) => string
    level: (cause: RootCause, regime: Regime) => string
    standard: (regime: Regime, calm: Calm) => string
    link: (from: LinkEnd, to: LinkEnd, side: 'yes' | 'no') => string
  }
}

const regimes: Regime[] = ['with', 'without']
const calms: Calm[] = ['calm', 'level2', 'level3']

/** The ids of the answers the simulation needs and does not have. */
export function missingAnswers({ stored, plan }: { stored: Record<string, Stored>; plan: QuestionPlan }): string[] {
  const ids = [
    ...plan.siYears.map((year) => plan.id.si(year)),
    ...eventIds.flatMap((event) => regimes.flatMap((regime) => plan.eventYears[event].map((year) => plan.id.event(event, regime, year)))),
    ...causeIds.flatMap((cause) => regimes.map((regime) => plan.id.level(cause, regime))),
    ...regimes.flatMap((regime) => calms.map((calm) => plan.id.standard(regime, calm))),
    ...plan.links.flatMap((link) => (['yes', 'no'] as const).map((side) => plan.id.link(link.from, link.to, side))),
  ]
  return ids.filter((id) => stored[id] === undefined)
}

/** The stored answers arranged as the simulation reads them. Throws if one is missing. */
export function toAnswers({ stored, plan }: { stored: Record<string, Stored>; plan: QuestionPlan }): Answers {
  const missing = missingAnswers({ stored: stored, plan: plan })
  if (missing.length > 0) throw new Error(`no answer for ${missing.join(', ')}`)
  const yes = (id: string): number => stored[id].value[0]
  return {
    si: plan.siYears.map((year) => ({ year: year, chance: yes(plan.id.si(year)) })),
    levels: Object.fromEntries(causeIds.map((cause) => [cause, Object.fromEntries(regimes.map((regime) => [regime, stored[plan.id.level(cause, regime)].value]))])) as Answers['levels'],
    events: Object.fromEntries(eventIds.map((event) => [event, Object.fromEntries(regimes.map((regime) => [regime, plan.eventYears[event].map((year) => ({ year: year, chance: yes(plan.id.event(event, regime, year)) }))]))])) as Answers['events'],
    standards: Object.fromEntries(regimes.map((regime) => [regime, Object.fromEntries(calms.map((calm) => [calm, stored[plan.id.standard(regime, calm)].value]))])) as Answers['standards'],
    links: plan.links.map((link) => ({ from: link.from, to: link.to, ifYes: yes(plan.id.link(link.from, link.to, 'yes')), ifNo: yes(plan.id.link(link.from, link.to, 'no')) })),
  }
}
