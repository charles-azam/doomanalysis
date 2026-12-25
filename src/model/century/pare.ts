import { capital } from './measure.ts'

/**
 * A line of a told history without what the reader has beside it. The margin of a passage gives its year, so the sentence need not; and where the passage before
 * it was set in the same small town, nobody would name the town again. Both work on a line before its gaps are filled, so that a line can be known by its words.
 */

/** Verbs that stand before their subject after “In {year}”, and sentences that would no longer say anything. */
const turned = /^In \{year\},? (came|began|went|died|fell|lay|stood|followed)\b/
const stays = /\b(was|is|only|not until|year) in \{year\}|\bIt was in \{year\}/
const spans = 'much|most|day|end|weeks|months|month|start|course|rest|half|Thursday|Sunday|quarter'
export function withoutYear(text: string): string {
  if (!text.includes('{year}') || turned.test(text) || stays.test(text)) return text
  const bare = text
    // What stands above an entry, a hearing or a small ad.
    .replace(/^(?:Act|Hearing) of \{year\}[.,] /, '')
    .replace(/^(Rule|Notice) of \{year\}(?=[:,])/, '$1')
    .replace(/^\{year\}[.,] /, '')
    .replace(/^([^.!?\n]*?)(?:, \{year\}| \(\{year\}\))(?=[.:])/, '$1')
    .replace(/^New in the edition of \{year\}/, 'New in this edition')
    .replace(/\bbegan in \{year\} and ended in \{end\}/g, 'lasted until {end}')
    .replace(/, in \{year\}(?=[.;:])/g, '')
    .replace(/,? on a day in \{year\}(?=[,.])/g, '')
    .replace(/^In the (spring|summer|autumn|winter) of \{year\},? /, 'That $1 ')
    .replace(/\bthe (spring|summer|autumn|winter) of \{year\}/g, 'that $1')
    .replace(new RegExp(`\\b(${spans}) of \\{year\\}`, 'g'), '$1 of the year')
    .replace(/\b([Tt]he (?:new )?(?:pandemic|epidemic|virus|disease|disaster|slump|famine|harvests?|war)) of \{year\}/g, '$1')
    .replace(/^In \{year\},? /, '')
    .replace(/(?<=[.!?][”’]?) In \{year\},? /g, ' That year ')
    // A comma stays behind a clause that opens the sentence and goes where it would part a subject from its verb.
    .replace(/([^.!?]*), in \{year\},/g, (_, before: string) => (/^[”’ ]*(When|After|Once|If|As|While|Since|Until|By|At|On|In|For|With)\b/.test(before) ? `${before},` : before))
    .replace(/ in \{year\}, (when|after|before|because|for|with|as|at|and|over)\b/g, (_, word: string) => (word === 'and' || word === 'over' ? `, ${word}` : ` ${word}`))
    .replace(/ in \{year\}(?=[ ,.;:]|$)/g, '')
  return capital(bare)
}

/** The town at the end of the name of an office: “The Cable Cars, Chiatura”. */
export const townOf = (name: string): string => name.split(', ').at(-1)!
const near = 'in|at|of|from|near|above|round|behind|on|north of'
const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** The words that an office uses of its own place, its yard, its owners, its buses: after them the name of the town goes. After any other, a hotel, a nobody, it goes as well, unless the sentence would lose its end. */
export function ownWords({ lines, town }: { lines: string[]; town: string }): Set<string> {
  const times = new Map<string, number>(), at = new RegExp(`([\\p{L}’-]+) (?:${near}) ${escaped(town)}(?![\\p{L}])`, 'gu')
  for (const line of lines) for (const [, word] of line.matchAll(at)) times.set(word, (times.get(word) ?? 0) + 1)
  return new Set([...times].filter(([word, count]) => count >= 3 && !/^(up|down|back|out|in|day|came|people|nobody|everybody|villages?|town|wall|century)$/i.test(word)).map(([word]) => word))
}
/** “The upper line”, “his corner”: a thing of the place that the reader knows to be there. */
const definite = /\b(the|his|her|its|their|each|every)( [\p{L}’-]+){1,3}$/iu
export function withoutTown({ text, town, own }: { text: string; town: string; own: Set<string> }): string {
  if (/^Radio /.test(town)) return text.replace(new RegExp(`\\b(desk|slips|announcer|announcements|news) (?:in|at|on|of) ${escaped(town)}(?! station)`, 'g'), '$1')
  return text.replace(new RegExp(`(?<=([\\p{L}’-]+)) (${near}) ${escaped(town)}(?![\\p{L}’])`, 'gu'), (whole, before: string, how: string, at: number) => (own.has(before) || definite.test(text.slice(0, at)) ? '' : how === 'in' || how === 'at' ? (/^(be|is|are|was|were)$/.test(before) ? ' there' : '') : whole))
}
/** The four ways in which a line of an office can stand in a book. */
export function formsOf({ text, town, own }: { text: string; town: string; own: Set<string> }): string[] {
  const short = withoutTown({ text: text, town: town, own: own })
  return [...new Set([text, withoutYear(text), short, withoutYear(short)])]
}
