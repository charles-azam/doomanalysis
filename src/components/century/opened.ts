import ifs from '../../data/century/ifs.json' with { type: 'json' }
import lucks from '../../data/century/lucks.json' with { type: 'json' }
import type { Hinge } from '../../model/century/hinge.ts'
import { century } from '../../model/century/engine.ts'
import { inOneLine } from '../../model/century/lines.ts'
import { people } from '../../model/century/measure.ts'
import { loadSetup, loadWords } from '../../model/century/load.ts'
import replay from '../../data/century/replay.json' with { type: 'json' }
import { published, writtenBooks } from '../../model/century/published.ts'
import { revise, sentencesOf, settled } from '../../model/century/revise.ts'
import { volumeOf, type Opened } from './film.ts'
import { homes, lighter } from './homes.ts'
import { bare } from './passages.ts'
import type { LucksFile } from './lucks.ts'
import { minutesFor, minutesOf, type Written } from './shelf.ts'
import { coloursIn, deadOf, killedOf, struckIn, tollOf } from './tolls.ts'
import { tell, unpack, type BookData } from '../../model/century/telling.ts'
import type { Replay } from '../../model/century/replay.ts'
import type { Century } from '../../model/century/setup.ts'

/** The histories written in full as their pages open them. Each is played once while the site is built. */
const known = new Map<number, Opened>()
export function openedOf({ seed }: { seed: number }): Opened {
  const found = known.get(seed)
  if (found) return found
  const { data, run } = published({ seed: seed }), killed = (key: string): number => { const event = run.events.find((entry) => entry.key === key); return event === undefined ? 0 : tollOf({ event: event, run: run, book: data.book }) }
  const opened: Opened = { volume: volumeOf({ run: run, data: data, words: loadWords() }), hinges: ((ifs as Record<string, Hinge[]>)[seed] ?? []).map((hinge) => ({ ...hinge, own: killed(hinge.key) })), lucks: (lucks as LucksFile)[seed] ?? {} }
  known.set(seed, opened)
  return opened
}
/** The histories written in full as the shelf, the cards and the ends of the books offer them. */
export const offered = (): Written[] => writtenBooks().map((book): Written => ({
  seed: book.seed, title: bare(book.title), town: homes[book.seed]?.name ?? '', says: homes[book.seed]?.says ?? '', kind: homes[book.seed]?.kind ?? '', mood: homes[book.seed]?.mood ?? '', light: lighter.includes(book.seed),
  promise: bare(book.promise ?? ''), lead: book.lead ?? '', minutes: minutesOf({ book: book }), short: minutesFor({ book: book }), endings: Object.keys(book.endings ?? {}).length,
}))

/** The countries where there was fighting on the last day of 2000, for the way to the game. */
export const foughtIn2000 = (): string[] => (replay as unknown as Replay).starts['2000'].fighting

/** One event taken out of a written history, for the first page: what the event did and the same place of the text, as the book has them and as the reader finds them without the event. */
export type Example = { seed: number; key: string; title: string; /** What a stranger has to know to read the two texts. */ says: string; year: number; event: string; was: Side; now: Side }
/** What happens in the world, the text, and the colour of every country in the year of the event, in the order of the engine. */
type Side = { world: string; text: string; colours: string[] }
/** Where the example is read: from the sentence that begins so, as many sentences in the book, and in the pages its narrator wrote for the change. */
const shown = {
  seed: 1093, begins: 'The late turn waited for the dog', was: 4, now: 4,
  says: 'The night operator of a telephone exchange in Chile rings the family behind a green door every evening, and always hears their dog first.',
  // The log calls her by her hours. Whoever has not read it meets her by her work.
  called: 'late turn', known: 'night operator',
}
/** Both texts are cut from the book by the code that opens its pages, so a change of the engine or of the book changes them too. Where the book no longer holds them the site is not built; the development server leaves the example out. */
export function exampleOf(): Example | null {
  const { volume } = openedOf({ seed: shown.seed }), { book, world, notes } = volume.data, { run } = published({ seed: shown.seed })
  const n = Object.keys(book.after ?? {})[0], event = run.events[Number(n)] as (typeof run.events)[number] | undefined
  const gone = (): null => { if (import.meta.env?.DEV) return null; throw new Error(`The example of the first page is not in future ${shown.seed} any more: “${shown.begins}…”`) }
  // After a change of the engine the numbers of a book point elsewhere until it is carried over. The example is a catastrophe.
  if (event === undefined || deadOf({ event: event, run: run, book: book }) < 1e7) return gone()
  const words = loadWords(), without = century({ setup: loadSetup({ from: 2025 }), seed: shown.seed, to: 2100, removed: new Set([event.key]), scales: run.scales })
  const revised = revise({ book: book, was: run, now: without, words: words, cut: event.key })
  const cut = ({ texts, count }: { texts: string[]; count: number }): string | null => {
    const all = texts.map((text) => sentencesOf(inOneLine(bare(settled(text))))).find((sentences) => sentences.some((sentence) => sentence.startsWith(shown.begins))) ?? []
    const from = all.findIndex((sentence) => sentence.startsWith(shown.begins)), part = all.slice(from, from + count)
    return from < 0 || part.length < count ? null : part.join('').trim().replaceAll(shown.called, shown.known)
  }
  const chapter = revised.chapters.find((entry) => entry.from <= event.year && entry.to >= event.year)!, dead = deadOf({ event: event, run: run, book: book })
  const was = cut({ texts: book.chapters.flatMap((entry) => entry.paragraphs), count: shown.was }), now = cut({ texts: chapter.paragraphs.filter((_, k) => chapter.set?.[k].fate === 'written'), count: shown.now })
  if (was === null || now === null || without.stopped !== null) return gone()
  const coloured = ({ of, data }: { of: Century; data: BookData }): string[] => coloursIn({ shades: unpack({ text: data.shades }), struck: struckIn({ run: of }), count: of.ids.length, year: event.year, stops: data.stops }).map(({ color }) => color)
  return {
    seed: shown.seed, key: event.key, title: bare(book.title), says: shown.says, year: event.year, event: notes[n].label.replace(/ and civilisation ends$/, '').replace(/^AI /, 'an AI '),
    was: { world: `${killedOf({ dead: dead, left: world.people[event.year - run.from] * 1e9 })} people die.`, text: was, colours: coloured({ of: run, data: volume.data }) },
    // The same people as above, so that nobody takes the figure for a mistake.
    now: { world: `Those ${people(dead)} people live on, and the century reaches 2100.`, text: now, colours: coloured({ of: without, data: tell({ century: without, words: words, book: revised }) }) },
  }
}
