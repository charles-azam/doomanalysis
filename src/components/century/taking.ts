import { consequencesOf, toldIn, type Consequences } from './consequences.ts'
import { volumeOf, type Volume } from './film.ts'
import { homes } from './homes.ts'
import { ledgerOf, type Ledger } from './ledger.ts'
import { nearbyOf, type Nearby } from './nearby.ts'
import { marksIn, passagesOf, type Passage } from './passages.ts'
import { play, wordData, wordsFor } from './runtime.ts'
import { again, placesOf, retell, type Book } from '../../model/century/book.ts'
import { labelOf } from '../../model/century/notes.ts'
import { placesFor, revise } from '../../model/century/revise.ts'
import type { Century } from '../../model/century/setup.ts'
import { tell, type BookData } from '../../model/century/telling.ts'
import type { Words } from '../../model/century/words.ts'

/** An event taken out of a history. */
export type Cut = { key: string; label: string; year: number }
/** A history without the events that a reader took out, one after the other. */
export type Taken = Volume & {
  /** In the order in which they were taken out. An event can be one that only came because an earlier one had gone. */
  cuts: Cut[]
  /** The history just before the last of them went, and what its going changed. */
  before: BookData; consequences: Consequences
  /** Who is killed and who is not because of it, and the countries it changed most. */
  ledger: Ledger; nearby: Nearby[]
  /** The passage the reader was in, or the first that told the event: the result opens under it. */
  from: string | null
  /** In a book told by the program: the passages that told the event, left in place and struck out, and the chapter they stand in. */
  chapter: number; told: Passage[]
}

const passagesIn = ({ data }: { data: BookData }): { from: number; passages: Passage[] }[] => data.book.chapters.map((chapter) => ({ from: chapter.from, passages: passagesOf({ chapter: chapter, notes: data.notes }) }))

/** The book of a century from which one more event has gone. The narrator of a written book goes on from the page as it was written; the program goes on from the page the reader has. */
async function rewrite({ written, page, whole, was, now, cuts, words }: {
  /** The book as its author wrote it, and as the reader has it now. */ written: Book; page: Book
  /** The century of the written book, the one before this event went, and the one after. */ whole: Century; was: Century; now: Century
  cuts: Cut[]; words: Words
}): Promise<{ book: Book; words: Words }> {
  if (written.author !== 'claude') {
    const plan = again({ before: page, was: was, century: now, words: words }), near = await wordsFor({ places: placesOf({ choices: plan }) })
    return { book: retell({ before: page, plan: plan, century: now, words: near, year: cuts[cuts.length - 1].year }), words: near }
  }
  // An ending written for one event says nothing of a century without two.
  const book: Book = cuts.length > 1 ? { ...written, endings: undefined, after: undefined } : written
  const near = await wordsFor({ places: placesFor({ book: book, was: whole, now: now, words: words }) })
  const first = whole.events.filter((event) => cuts.some((cut) => cut.key === event.key)).sort((a, b) => a.year - b.year)[0]
  return { book: revise({ book: book, was: whole, now: now, words: near, cut: first.key }), words: near }
}

/** Takes events out of a history, one after the other. An event the history does not hold is passed over; null when none is left. */
export async function takeOut({ whole, keys, at }: { whole: Volume; keys: string[]; /** The passage the reader takes the last one out of. */ at?: string }): Promise<Taken | null> {
  const seed = whole.data.book.seed, words = await wordData(), century = await play({ seed: seed })
  let was = century, page = whole.data, taken: Taken | null = null
  for (const key of keys) {
    const event = was.events.find((entry) => entry.key === key)
    if (event === undefined) continue
    const cuts: Cut[] = [...(taken?.cuts ?? []), { key: key, label: labelOf({ event: event, words: words }), year: event.year }], cut = cuts[cuts.length - 1]
    const now = await play({ seed: seed, removed: cuts.map((entry) => entry.key) })
    const next = await rewrite({ written: whole.data.book, page: page.book, whole: century, was: was, now: now, cuts: cuts, words: words })
    const data = tell({ century: now, words: next.words, book: next.book })
    const holds = (passage: Passage): boolean => (at === undefined ? marksIn(passage.content).includes(event.n) : passage.id === at)
    const place = passagesIn({ data: page }).find((entry) => entry.passages.some(holds)), start = place?.passages.find(holds)
    // A passage the program had put into a written book may be gone with the event: the result then opens under the last one before it.
    const near = passagesIn({ data: data }).flatMap((entry) => entry.passages), had = passagesIn({ data: page }).flatMap((entry) => entry.passages), stays = whole.data.book.author !== 'claude' || near.some((passage) => passage.id === start?.id)
    const told = toldIn({ was: was, now: now, before: had, after: near }), consequences = consequencesOf({ was: was, now: now, cut: cut, words: next.words, told: told })
    taken = {
      ...volumeOf({ run: now, data: data, words: next.words }), cuts: cuts, before: page, consequences: consequences, nearby: nearbyOf({ was: was, now: now, cut: cut, places: event.places, own: consequences.own, names: next.words.names, tied: consequences.tied, home: homes[seed]?.iso3 ?? null }), ledger: ledgerOf({ was: was, now: now, cut: cut, words: next.words, told: told }),
      from: start === undefined ? null : stays ? start.id : (near.findLast((passage) => passage.kind !== 'decade' && passage.year <= cut.year)?.id ?? null), chapter: place?.from ?? 0,
      // With the rest of its catastrophe.
      told: start === undefined ? [] : (place?.passages ?? []).filter((passage) => passage === start || (start.kind === 'grave' && passage.kind === 'grave' && passage.year === start.year)),
    }
    was = now
    page = data
  }
  return taken
}
