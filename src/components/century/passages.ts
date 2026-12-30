import type { Chapter } from '../../model/century/book.ts'
import type { Note } from '../../model/century/notes.ts'
import { linesOf } from '../../model/century/lines.ts'
import { marksIn, orderOf, type Entry } from '../../model/century/order.ts'

export { marksIn }
export type Passage = Entry & {
  /** Whether the margin names the year: not at the opening of a decade, and once for a catastrophe told in several paragraphs. */
  dated: boolean
  /** The year that stands beside it, in the margin and under the globe: the one its head names, and else that of its event. */
  shown: number
}
/** A sentence without the numbers of its notes, which change when an event is taken out. */
export const bare = (content: string): string => content.replace(/\{~?\d+\}/g, '')
/** Whether an event taken out left a mark on a text: a struck sentence, a corrected date or a corrected figure. */
export const touched = (content: string): boolean => content.includes('[-')

/** The year that the head of a passage names: "Methoni, 2028. Ten minutes to kick-off", or "Koroni, the year after" the passage above it. */
function headed({ content, before }: { content: string; before: number }): number | null {
  const head = linesOf({ content: content }).find(({ voice }) => voice === 'head')?.text ?? '', year = /\b(20\d\d|2100)\b/.exec(head)?.[1]
  return year !== undefined ? Number(year) : /\bthe year after\b/.test(head) ? before + 1 : null
}
/** The passages of a chapter in the order in which they are read, each with its year and its places. */
export function passagesOf({ chapter, notes }: { chapter: Chapter; notes: Record<string, Note> }): Passage[] {
  const order = orderOf({ chapter: chapter, eventOf: (n) => notes[n] })
  let shown = chapter.from
  return order.map((entry, k): Passage => {
    const before = order[k - 1]
    // The first passage of a chapter bears the first year of its decade, and speaks of its first event.
    const own = entry.kind === 'decade' ? (marksIn(entry.content).map((n) => notes[n]?.year).find((year) => year >= chapter.from && year <= chapter.to) ?? entry.year) : entry.year
    shown = headed({ content: entry.content, before: shown }) ?? own
    return {
      ...entry, content: entry.content.replace(/\{~\d+\}/g, ''),
      // The parts of one paragraph of the program share its name.
      id: /^\d{4}-(?:[ae]?\d+|[oct])$/.test(entry.id) ? entry.id : `${chapter.from}-${k}`,
      dated: entry.kind !== 'decade' && !(entry.kind === 'grave' && before?.kind === 'grave' && before.year === entry.year),
      shown: shown,
    }
  })
}

/** What an address with a year opens: the first passage from that year on (`#2063`), or the line of that year in the list of what else happened (`#also-2037`). */
export function openedAt({ chapters, notes, year, also }: { chapters: Chapter[]; notes: Record<string, Note>; year: number; also: boolean }): { year: number; content: string } | undefined {
  if (also) { const line = chapters.flatMap((chapter) => (chapter.set ? chapter.elsewhere : [])).find((content) => content.startsWith(`${year}:`)); return line === undefined ? undefined : { year: year, content: line } }
  const passage = chapters.flatMap((chapter) => passagesOf({ chapter: chapter, notes: notes })).find(({ shown }) => shown >= year)
  return passage === undefined ? undefined : { year: passage.shown, content: passage.content }
}

/** The passage that tells an event, the one nearest to its own year where there are several. An event told only much later, or not at all, has none. */
export function tellingOf({ passages, n, year }: { passages: Passage[]; /** The number of its note. */ n: number; year: number }): Passage | undefined {
  const far = (passage: Passage): number => Math.abs(passage.year - year)
  return passages.filter((passage) => marksIn(passage.content).includes(n) && far(passage) <= 5).sort((a, b) => far(a) - far(b))[0]
}
