import type { Chapter } from './book.ts'
import type { EventType } from './setup.ts'

/** What the page needs to know of an event a text cites. */
export type Cited = { year: number; type: EventType; places: string[] }
/** One passage of a chapter, in the order in which it is read. */
export type Entry = NonNullable<Chapter['set']>[number] & { content: string }

export const marksIn = (text: string): number[] => [...text.matchAll(/\{(\d+)\}/g)].map((found) => Number(found[1]))

const heavy = new Set<EventType>(['nuclear-use', 'pandemic', 'ruin', 'famine'])
/** A first word that holds on to the paragraph before it. */
const holds = /^(The (next|same|other|following|year after|day after|month after)\b|That\b|Those\b|This\b|These\b|Then\b|It\b|They\b|He\b|She\b|Its\b|Their\b|His\b|Her\b|There were now\b|Under those\b|In the same\b|At the same\b|By then\b|Soon\b|Afterwards\b|After (that|it|this)\b|So\b|But\b|And\b|Both\b|Neither\b|We (did|had) (it|not|so)\b|(One|Two|Three|\w+) (year|month|day)s? later\b)/

/**
 * A chapter in the order in which it is read. In a book written by hand the small things of `elsewhere` stand among the paragraphs, by year: never beside
 * the dead of a catastrophe, never before a paragraph that goes on from the one above it, and after the last of them only when they are younger than it.
 * Where a chapter names its own order (`order`), that one holds.
 */
export function orderOf({ chapter, eventOf }: { chapter: Chapter; eventOf: (n: number) => Cited | undefined }): Entry[] {
  const first = (text: string): { n: number; event: Cited } | undefined => {
    for (const n of marksIn(text)) { const event = eventOf(n); if (event) return { n: n, event: event } }
    return undefined
  }
  if (chapter.set) return chapter.paragraphs.map((content, k) => ({ ...chapter.set![k], content: content }))
  const large = chapter.paragraphs.map((content, k) => {
    const found = k === 0 ? undefined : first(content)
    return { found: found, entry: { id: `${chapter.from}-${k}`, year: found?.event.year ?? chapter.from, places: (found?.event.places ?? []).slice(0, 2), kind: k === 0 ? 'decade' : 'event', content: content } satisfies Entry as Entry }
  })
  const grave = (k: number): boolean => { const event = large[k].found?.event; return event !== undefined && heavy.has(event.type) }
  // The gaps that a small thing may stand in, each named by the paragraph after it.
  const gaps = large.map((_, k) => k).filter((k) => k > 0 && !grave(k - 1) && !grave(k) && large[k - 1].found?.n !== large[k].found?.n && !holds.test(large[k].entry.content))
  const open = gaps.length > 0 ? gaps : [Math.min(1, large.length)], end = large.length, last = large[end - 1]
  const small = chapter.elsewhere.map((content, k) => {
    const event = first(content)?.event
    const entry: Entry = { id: `${chapter.from}-e${k}`, year: event?.year ?? chapter.to, places: (event?.places ?? []).slice(0, 2), kind: 'small', content: content }
    const jump = (gap: number): number => Math.max(0, large[gap - 1].entry.year - entry.year) + Math.max(0, entry.year - (large[gap]?.entry.year ?? chapter.to))
    return { entry: entry, gap: last !== undefined && end > 1 && entry.year > last.entry.year && !grave(end - 1) ? end : open.reduce((best, gap) => (jump(gap) <= jump(best) ? gap : best), open[0]) }
  }).sort((a, b) => a.entry.year - b.entry.year)
  const at = (gap: number): Entry[] => small.filter((thing) => thing.gap === gap).map((thing) => thing.entry)
  const all = [...large.flatMap(({ entry }, k) => [...at(k), entry]), ...at(end)], place = (entry: Entry): number => chapter.order!.indexOf(entry.id.slice(5))
  return chapter.order ? [...all].sort((a, b) => place(a) - place(b)) : all
}
