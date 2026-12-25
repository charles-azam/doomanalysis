import { write, type Book } from './book.ts'
import { seats, seatOf } from './offices.ts'
import type { Century } from './setup.ts'
import { tellingOf } from './telling-code.ts'
import type { Words } from './words.ts'

/**
 * What a reader has had of the histories told by the program, and how the next one is told to them: by an office they have not met, and without the sentences they have read.
 * A reader who has read none gets the telling that the number of the future gives it, the same as everybody.
 */
export type Had = { /** The countries of the offices, in the order in which they were met. */ seats: string[]; /** The short names of the sentences. */ taken: Set<string> }
export const hadNothing = (): Had => ({ seats: [], taken: new Set() })
/**
 * The teller of a future for a reader: that of its number, or the next one on the list that they have not met. Somebody who speaks follows an office that keeps a log, and the other way round, as long as there are some of both.
 * Once they have met them all, the one they met longest ago.
 */
export function seatFor({ seed, met }: { seed: number; met: string[] }): string | null {
  const own = seatOf({ seed: seed }).iso3, at = seats.findIndex(({ iso3 }) => iso3 === own), round = [...seats.slice(at), ...seats.slice(0, at)].map(({ iso3 }) => iso3)
  const speaks = (iso3: string | undefined): boolean => seats.find((seat) => seat.iso3 === iso3)?.speaks === true, last = (iso3: string): number => met.lastIndexOf(iso3), unmet = round.filter((iso3) => last(iso3) < 0)
  const next = (met.length > 0 ? unmet.find((iso3) => speaks(iso3) !== speaks(met.at(-1))) : undefined) ?? unmet[0] ?? round.reduce((best, iso3) => (last(iso3) < last(best) ? iso3 : best))
  return next === own ? null : next
}
/** At how many places the lists of sentences are opened for a reader. The telling that passes over the fewest sentences has the shortest address. */
const turns = 4
export function toldTo({ century, words, had }: { century: Century; words: Words; had: Had }): Book {
  const seat = seatFor({ seed: century.seed, met: had.seats })
  if (seat === null && had.taken.size === 0) return write({ century: century, words: words })
  const all = Array.from({ length: turns }, (_, turn) => write({ century: century, words: words, telling: { seat: seat, turn: turn, without: had.taken } })), passes = (book: Book): number => tellingOf({ code: book.telling }).without.size
  return all.reduce((best, book) => (passes(book) < passes(best) ? book : best))
}
/** A reader has had a history. */
export function haveRead({ had, book }: { had: Had; book: Book }): Had {
  return { seats: [...had.seats, tellingOf({ code: book.telling }).seat ?? seatOf({ seed: book.seed }).iso3], taken: new Set([...had.taken, ...(book.taken ?? [])]) }
}
