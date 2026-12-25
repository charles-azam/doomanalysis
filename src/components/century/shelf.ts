import type { SearchBook } from '../../model/atlas-directory.ts'
import type { Book } from '../../model/century/book.ts'
import { blank, gradeOf, grades } from '../../model/century/grades.ts'
import { inWords, withDead } from '../../model/century/measure.ts'
import type { Volume } from './film.ts'
import { homes } from './homes.ts'
import { crowd } from './tolls.ts'

/** One future on the shelf. `worth` is its place from the worst to the best: the life score of 2100 with everyone killed in the century counted as 0 (withDead); below everything when the record stops. */
export type Spine = { seed: number; worth: number; stops: number | null; title: string; line: string }
/** What scripts/century/shelf.ts writes: the spines that stand on the shelf, the worst first, chosen from all the futures. `stopped` counts the futures whose record stops. `check` tells whether the engine has changed since. */
export type ShelfFile = { check: { seed: number; living: number }; futures: number; stopped: number; spines: Spine[] }

/** A book written by hand, as the pages offer it: its title, the town of its office, who tells it, what kind of book it is and how it reads. */
export type Written = {
  seed: number; title: string; town: string; says: string; kind: string; mood: string; /** Whether it is one of the lighter ones. */ light: boolean
  /** What happens to the world in it, and who tells it. */ promise: string; /** Two or three sentences of its own. */ lead: string
  /** The minutes that the whole of it takes, and its short reading. */ minutes: number; short: number
  /** How many other endings its author wrote. */ endings: number
}
/** Its own first line: as many of its first sentences as say something, up to about so many letters. */
export function firstOf({ lead, most = 130 }: { lead: string; most?: number }): string {
  const sentences = lead.match(/.*?[.!?][”’]?(?=\s|$)/gs)?.map((sentence) => sentence.trim()) ?? [lead]
  let first = sentences[0]
  for (const sentence of sentences.slice(1)) { if (first.length >= 60 || first.length + sentence.length > most) break; first = `${first} ${sentence}` }
  return first
}
/** The minutes a text takes at 230 words a minute. */
const minutesIn = (texts: string[]): number => Math.round(texts.join(' ').split(/\s+/).length / 230)
export const minutesOf = ({ book }: { book: Book }): number => minutesIn([book.opening, ...book.chapters.flatMap((chapter) => [chapter.inWhich, ...chapter.paragraphs, ...chapter.elsewhere]), ...book.closing])
/** The passages of a written book by their names, those of the closing among them. */
export const passagesIn = ({ book }: { book: Book }): Map<string, string> => new Map([...book.chapters.flatMap((chapter) => [...chapter.paragraphs.map((text, k): [string, string] => [`${chapter.from}-${k}`, text]), ...chapter.elsewhere.map((text, k): [string, string] => [`${chapter.from}-e${k}`, text])]), ...book.closing.map((text, k): [string, string] => [`end-${k}`, text])])
/** How long its short reading takes. */
export const minutesFor = ({ book }: { book: Book }): number => { const passages = passagesIn({ book: book }); return minutesIn([book.opening, ...(book.short ?? []).map((id) => passages.get(id) ?? '')]) }
/** The place of a future in the order. A record that stops early is worse than one that stops late, and any that stops is worse than all that go on. */
export const worthOf = ({ life, dead, people, stops }: { /** The life score of 2100, out of 100. */ life: number; dead: number; people: number; stops: number | null }): number => (stops === null ? withDead({ life: life, dead: dead, people: people }) : -1000 + stops - 2025)
/** The spine of any other future, once it is opened. */
export function spineOf({ data, tolls }: Pick<Volume, 'data' | 'tolls'>): Spine {
  const last = data.world.life.length - 1, worst = [...tolls].sort((a, b) => b.dead - a.dead)[0]
  return {
    seed: data.book.seed, stops: data.stops, title: data.book.title, worth: worthOf({ life: data.world.life[last], dead: data.dead, people: data.world.people[last] * 1e9, stops: data.stops }),
    line: worst ? `${crowd({ count: worst.dead })} dead in ${worst.year}` : `Output of $${Math.round(data.world.income[last] / 365).toLocaleString('en-US')} a day each in 2100`,
  }
}
/** A book written by hand has a page of its own; the program tells any other in the reader's browser. */
export const pageOf = (seed: number): string => `/century/future/${seed}/`
/** The same page, opened on its short reading. */
export const briefOf = (seed: number): string => `${pageOf(seed)}?short`
/** A book of so many minutes at most opens in full, with its short reading offered second. A longer one opens on its short reading. */
export const opensWhole = ({ minutes }: Pick<Written, 'minutes'>): boolean => minutes <= 16
/** One of the two readings of a book: its length and its address. */
export type Reading = { short: boolean; minutes: number; href: string }
/** The two readings of a book, the one it opens on first. */
export function readingsOf(entry: Pick<Written, 'seed' | 'minutes' | 'short'>): [Reading, Reading] {
  const whole: Reading = { short: false, minutes: entry.minutes, href: pageOf(entry.seed) }, brief: Reading = { short: true, minutes: entry.short, href: briefOf(entry.seed) }
  return opensWhole(entry) ? [whole, brief] : [brief, whole]
}
/** The shelf with the open book in its place. A book from which an event was taken out stands where its new century belongs. */
export const onShelf = ({ spines, open, changed }: { spines: Spine[]; open: Spine; changed: boolean }): Spine[] => (!changed && spines.some((spine) => spine.seed === open.seed) ? spines : [...spines.filter((spine) => spine.seed !== open.seed), open].sort((a, b) => a.worth - b.worth))
/** The cloth of a spine: the colour that the globe gives a country with the same score. Black where the record stops. */
export const clothOf = ({ spine }: { spine: Spine }): string => (spine.stops !== null ? blank : grades[gradeOf({ share: Math.max(0, spine.worth / 100) })].color)
/** White letters on the dark cloths and black ones on the light, whichever is read better. */
export function inkOn({ cloth }: { cloth: string }): string {
  const [r, g, b] = [1, 3, 5].map((at) => { const value = Number.parseInt(cloth.slice(at, at + 2), 16) / 255; return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4 }), light = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return 1.05 / (light + 0.05) > (light + 0.05) / 0.0545 ? '#fff' : '#111'
}
/** Height in hundredths of the shelf: the part of the century that the record holds, for every spine. */
export const tallOf = ({ spine }: { spine: Spine }): number => (spine.stops === null ? 100 : Math.max(8, Math.round((100 * (spine.stops - 2025)) / 75)))
/** What the search of the site holds of each written history: its title, who tells it and where, and how it reads. */
export const searchBooks = ({ written }: { written: Written[] }): SearchBook[] => written.map((entry) => ({ title: entry.title, href: readingsOf(entry)[0].href, iso3: homes[entry.seed]?.iso3 ?? '', kind: entry.kind, words: `${entry.town} ${entry.kind} ${entry.says} ${entry.mood}${entry.light ? ' light funny' : ''} book story novel history read` }))

/** How many endings a book has beside its own, one for each event that can be taken out of it (book.ts). */
export const endingsSaid = ({ count }: { count: number }): string => `${count === 1 ? 'another ending' : `${inWords(count)} other endings`}`
/** The letters on a spine, in rem: their size, and what a letter and a line of them take. */
const letter = { size: 0.82, wide: 0.47, line: 0.88 } as const
/** A title set in as few lines as the height of its spine holds, and how wide the spine is for them. A thick book has a long title. */
export function letteringOf({ title, high }: { title: string; /** The free height of the spine, in rem. */ high: number }): { lines: string[]; wide: number } {
  const most = Math.floor(high / letter.wide), words = title.split(' ')
  /** The words in lines of at most so many letters, or null when one word is longer. */
  const within = (limit: number): string[] | null => words.reduce<string[] | null>((lines, word) => {
    if (lines === null || word.length > limit) return null
    const last = lines.at(-1)
    return last !== undefined && last.length + 1 + word.length <= limit ? [...lines.slice(0, -1), `${last} ${word}`] : [...lines, word]
  }, [])
  const least = within(most) ?? words
  // The narrowest measure that still gives as many lines, so that they come out alike in length.
  const even = Array.from({ length: most }, (_, k) => within(k + 1)).find((lines) => lines !== null && lines.length <= least.length) ?? least
  return { lines: even, wide: Math.max(2, even.length * letter.line + 0.6) }
}
