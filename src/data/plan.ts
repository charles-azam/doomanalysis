import type { QuestionPlan } from '../model/assemble.ts'
import type { RootCause } from '../model/types.ts'
import { causeText, eventText, linkList, questionId, siYears } from './questions.ts'

/** How the stored answers map onto the simulation. */
export const plan: QuestionPlan = {
  siYears: siYears,
  eventYears: { robots: eventText.robots.years, energy: eventText.energy.years, chips: eventText.chips.years },
  links: linkList.map((link) => ({ from: link.from, to: link.to })),
  causes: Object.keys(causeText) as RootCause[],
  id: questionId,
}
