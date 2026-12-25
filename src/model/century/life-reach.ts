import type { Moment } from './life.ts'
import type { Happening } from './setup.ts'
import type { Words } from './words.ts'

/** Work and money, bread, light and a roof, illness, school, freedom, moving away and a family: the words of a story that somebody who lives there feels in their own days. */
const daily = /\b(wages?|salar(?:y|ies)|pensions?|pensioners|retire(?:ment|d)?|jobs?|jobless|unemploy\w*|working (?:week|day|hours)|strikes?|rents?|tenants?|mortgages?|tax(?:es)?|prices?|subsid(?:y|ies)|benefits?|basic income|savings|banks? (?:closed|shut|failed)|currenc(?:y|ies)|inflation|student loans?|default(?:ed)?|bread|petrol|electricity|power cuts?|blackouts?|(?:tap|running|drinking) water|hospitals?|clinics?|doctors?|nurses?|patients?|vaccin\w*|insurance|medicines?|abortions?|contracepti\w*|divorces?|marr(?:y|ied|iages?)|maternity|paternity|parental leave|child ?care|nursery|schools?|school-leavers|pupils?|exams?|baccalauréat|universit(?:y|ies)|students?|teachers?|conscript\w*|military service|soldiers|police|prisons?|prisoners|arrest\w*|censor\w*|newspapers?|internet|social (?:media|networks)|protest\w*|riot\w*|crowds?|curfew|martial law|state of emergency|elections?|elected|vot(?:e|ed|es|ers|ing)|referendum|constitution|government|citizens?(?:hip)?|passports?|visas?|migrants?|migration|refugees?|emigrat\w*|displaced|evict\w*|housing|asylum|death penalty|truce|weapons|malaria|cholera)\b/i
/** Machines that lift, wash and heal come to everybody's door. A cable, a comet and a landing on Mars do not. */
const close = new Set(['health', 'biology', 'robotics'])

const pastimes = new Set(['sport', 'culture', 'science', 'infrastructure', 'environment']), faraway = new Set(['space', 'transport', 'food', 'materials', 'environment'])
/** News that nobody would remember on their last day: a date of the calendar, a record, a cable, a rocket, a story of the country next door. A whole life holds a few of them, and never as the last news before a death. */
export const isLight = ({ event, iso3, words }: { event: Happening; iso3: string; words: Words }): boolean =>
  event.type === 'scheduled' || event.type === 'scheduled-off' || (event.type === 'thread' && !event.places.includes(iso3)) || (event.type === 'thread' && pastimes.has(words.threads[event.about ?? '']?.kind ?? '')) || (event.type === 'technology' && faraway.has(words.technologies[event.about ?? '']?.kind ?? ''))
/** Whether what an entry says of the reader comes out of its event, and is not what they were doing that week whatever the news. */
export const comesOfIt = (moment: Moment): boolean => !moment.stage && /\b(you|your)\b/i.test(moment.you)
/**
 * Whether an event reaches somebody from this country: their work and money, a war, an illness, their freedom, a move or their family. A date in the calendar,
 * a wine, a record in sport and what a neighbour has built do not, however well they are told.
 */
export function reaches({ event, moment, iso3, words }: { event: Happening; moment: Moment; iso3: string; words: Words }): boolean {
  const here = event.places.includes(iso3)
  switch (event.type) {
    case 'thread': return here && words.threads[event.about ?? '']?.kind !== 'sport' && daily.test(moment.text)
    case 'scheduled': return here && /\b(pension|student loans?)\b/i.test(moment.text)
    case 'scheduled-off': return false
    case 'hazard': return here || (moment.size === 3 && comesOfIt(moment))
    case 'shortage': case 'slump': return comesOfIt(moment)
    case 'technology': return comesOfIt(moment) && close.has(words.technologies[event.about ?? '']?.kind ?? '')
    default: return here || comesOfIt(moment)
  }
}
