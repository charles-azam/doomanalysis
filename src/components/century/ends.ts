import { linesOf } from '../../model/century/lines.ts'
import { sentencesOf, settled } from '../../model/century/revise.ts'
import { bare } from './passages.ts'
import { coloursIn, type Struck } from './tolls.ts'
import type { BookData } from '../../model/century/telling.ts'

/** Countries in another colour: with fewer, two worlds look the same. */
export const few = 5
/** A world in 2100, with what colours it. */
type World = { volume: { data: BookData; struck: Struck[] }; shades: Uint8Array }
/** The two worlds of 2100 in one line, where they look the same and two maps of them would say nothing. Null where they do not. */
export function alikeOf({ was, now }: { was: World; now: World }): string | null {
  const { data } = was.volume, other = now.volume.data
  if (data.stops !== other.stops) return null
  if (data.stops !== null) return `Over half of humanity still dies in ${data.stops}.`
  const [here, there] = [was, now].map(({ volume, shades }) => coloursIn({ shades: shades, struck: volume.struck, count: data.ids.length, year: 2100, stops: null }))
  if (here.filter(({ color }, i) => color !== there[i].color).length >= few) return null
  const figures = ({ world }: BookData): string[][] => [[world.people[75].toFixed(1), ' billion people'], [`$${Math.round(world.income[75] / 365).toLocaleString('en-US')}`, ' a day each'], [String(Math.round(world.life[75])), ' for the life score']]
  const before = figures(data), after = figures(other), changed = after.flatMap(([figure, unit], k) => (figure === before[k][0] ? [] : [`${figure}${unit}, not ${before[k][0]}`]))
  return changed.length === 0 ? `In 2100 the world is the same to the last figure: ${after.slice(0, 2).map((parts) => parts.join('')).join(', ')}.` : `In 2100 the world has hardly moved: ${changed.join('; ')}.`
}

/** A paragraph of a last page: its lines, each in its voice (lines.ts), and in them the sentences that are marked. */
export type Page = { voice: string; parts: { text: string; marked: boolean }[] }[][]
/** Two last pages of one book beside each other, and which sentences are marked in them. */
export type Two = { was: Page; now: Page; marked: 'new' | 'same' | null }

const linesIn = (content: string): { voice: string; sentences: string[] }[] => linesOf({ content: bare(settled(content)) }).map(({ voice, text }) => ({ voice: voice, sentences: sentencesOf(text) }))
const plain = (sentence: string): string => sentence.trim()
/** The last words of a page that the other one does not have: two or three sentences, line by line, each line in its voice. */
export type Last = { voice: string; text: string }[]
/** So many letters say enough, and so many are too many to be read at a glance. */
const enough = 60, much = 210
/** How two last pages end, for the first glance at what an event changed: in each, the last sentences that the other does not hold. */
export function lastOf({ was, now }: { was: string[]; now: string[] }): { was: Last; now: Last } {
  const flat = (page: string[]): { voice: string; line: string; text: string }[] => page.flatMap((content, p) => linesIn(content).flatMap(({ voice, sentences }, k) => sentences.map((text) => ({ voice: voice, line: `${p} ${k}`, text: plain(text) }))))
  const end = ({ of, other }: { of: ReturnType<typeof flat>; other: ReturnType<typeof flat> }): Last => {
    const known = new Set(other.map((entry) => entry.text)), last = of.findLastIndex((entry) => !known.has(entry.text)), kept: Last = []
    let line = '', long = 0
    for (let k = last; k >= 0 && !known.has(of[k].text); k--) {
      if (kept.length > 0 && long >= enough && (long + of[k].text.length > much || k < last - 1)) break
      const { voice, line: own, text } = of[k]
      if (own === line) kept[0] = { voice: voice, text: `${text} ${kept[0].text}` }
      else kept.unshift({ voice: voice, text: text })
      line = own
      long += text.length
    }
    return kept
  }
  const before = flat(was), after = flat(now)
  return { was: end({ of: before, other: after }), now: end({ of: after, other: before }) }
}
/** Where a cue of `glimpses` (book.ts) stands in a page: the paragraph, and its stretch in it. */
function stretchOf({ page, cue }: { page: string[]; cue: string }): { p: number; from: number; to: number } | null {
  const [first, last] = cue.split(' … ')
  for (const [p, text] of page.entries()) {
    const from = text.indexOf(first), end = from < 0 || last === undefined ? from : text.indexOf(last, from + first.length)
    if (from >= 0 && end >= 0) return { p: p, from: from, to: end + (last ?? first).length }
  }
  return null
}
/** What a page shows of itself: the stretches that were chosen for it, line by line, each line in its voice. Null where the page does not have one of them any more. */
export function glimpseOf({ page, cues }: { page: string[]; cues: string[] }): Last | null {
  const texts = page.map((content) => bare(settled(content))), shown: Last = []
  let before: { p: number; to: number } | null = null
  for (const cue of cues) {
    const at = stretchOf({ page: texts, cue: cue })
    if (at === null) return null
    const head = texts[at.p].slice(0, at.from), lines = linesOf({ content: texts[at.p].slice(at.from, at.to) })
    // A stretch that begins in the middle of a reply is still a reply.
    const replies = head.includes('\n') && head.slice(head.lastIndexOf('\n') + 1).startsWith('\t')
    const follows = before !== null && before.p === at.p && texts[at.p].slice(before.to, at.from).trim() === '', gap = before === null || follows ? '' : '… '
    lines.forEach(({ voice, text }, k) => {
      const own = k === 0 && replies ? 'other' : voice, said = `${k === 0 ? gap : ''}${text.trim()}`, last = shown.at(-1)
      if (k === 0 && last?.voice === own) shown[shown.length - 1] = { voice: own, text: `${last.text} ${said}` }
      else shown.push({ voice: own, text: said })
    })
    before = at
  }
  return shown
}
/** A date or a greeting on both pages is no news. */
const telling = (sentence: string): boolean => plain(sentence).split(/\s+/).length >= 5
/**
 * Marks what tells the two apart. Where most sentences stand in both, those that stand in one are marked. A page its author wrote anew shares only a few
 * sentences with the old one, or none: those few are marked then, for a mark on everything would say nothing.
 */
export function twoOf({ was, now }: { was: string[]; now: string[] }): Two {
  const before = was.map(linesIn), after = now.map(linesIn), flat = (page: typeof before): string[] => page.flatMap((lines) => lines.flatMap((line) => line.sentences.map(plain)))
  const old = new Set(flat(before)), fresh = new Set(flat(after)), all = flat(after), same = all.filter((sentence) => old.has(sentence) && telling(sentence)).length
  const marked = same === 0 || same === all.length ? null : same >= all.length / 2 ? 'new' : 'same'
  const page = ({ of, other }: { of: typeof before; other: Set<string> }): Page => of.map((lines) => lines.map(({ voice, sentences }) => ({ voice: voice, parts: sentences.map((text) => ({ text: text, marked: marked === 'same' ? other.has(plain(text)) && telling(text) : marked === 'new' && !other.has(plain(text)) })) })))
  return { was: page({ of: before, other: fresh }), now: page({ of: after, other: old }), marked: marked }
}
