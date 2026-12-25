import { chosen, placesOf, write, type Book } from '../../model/century/book.ts'
import { haveRead, seatFor, toldTo, type Had } from '../../model/century/deal.ts'
import { frameOf } from '../../model/century/offices.ts'
import type { Century } from '../../model/century/setup.ts'
import { tellingOf } from '../../model/century/telling-code.ts'
import type { Words } from '../../model/century/words.ts'

/**
 * What this browser has read of the histories told by the program. A future that it opens for the first time is told by an office it has not met, without a sentence it has had (deal.ts).
 * How it was told stands in the address as `telling`, so that a link gives everybody the same text, and is kept here, so that the same number opens the same text again.
 */
type Kept = { /** Each future that was read, and the code of its telling, in the order in which they were read. */ books: [seed: number, code: string][]; seats: string[]; /** The short names of the sentences, one after the other. */ taken: string }
const key = 'century-told', short = 4
/** How many books and how many sentences are kept: those of some two hundred histories. */
const most = { books: 400, names: 9000 }
/** Nothing where the page is drawn on the server, which has no reader. */
const kept = (): Kept => { const found = typeof localStorage === 'undefined' ? null : localStorage.getItem(key); return found === null ? { books: [], seats: [], taken: '' } : (JSON.parse(found) as Kept) }
const had = (): Had => { const { seats, taken } = kept(); return { seats: seats, taken: new Set(taken.match(/.{4}/g) ?? []) } }
/** The tellings that this page has dealt, read or not. */
const dealt = new Map<number, string>()

/** How a future is told in this browser, once that is settled: the code for its address. */
export const codeIn = ({ seed }: { seed: number }): string | null => dealt.get(seed) ?? kept().books.find(([entry]) => entry === seed)?.[1] ?? null
/** An address of a told future, with the telling that this page has dealt. */
export function withTelling({ address, seed }: { address: string; seed: number }): string {
  const [path, rest = ''] = address.split('?'), query = new URLSearchParams(rest), code = query.has('future') && !query.has('telling') ? codeIn({ seed: seed }) : null
  if (code === null) return address
  query.set('telling', code)
  return `${path}?${query.toString()}`
}
/** The history of a future: as the address asks for it, as this browser had it before, or as it is told to a reader who has read what this browser has. */
export async function toldHere({ century, words, wordsFor, code }: { century: Century; words: Words; wordsFor: (asked: { places: string[] }) => Promise<Words>; code: string | null }): Promise<{ book: Book; words: Words }> {
  const seed = century.seed, settled = code ?? codeIn({ seed: seed }), reader = had()
  const telling = settled === null ? { seat: seatFor({ seed: seed, met: reader.seats }), turn: 0, without: new Set<string>() } : tellingOf({ code: settled })
  const own = await wordsFor({ places: placesOf({ choices: chosen({ century: century, words: words, telling: telling }) }) })
  const book = settled === null ? toldTo({ century: century, words: own, had: reader }) : write({ century: century, words: own, telling: telling })
  dealt.set(seed, book.telling ?? '0')
  return { book: book, words: own }
}
/** Notes that a history has been read here. A second reading changes nothing. */
export function keepTold({ book }: { book: Book }): void {
  if (book.telling === undefined || book.taken === undefined) return
  const before = kept()
  if (before.books.some(([seed]) => seed === book.seed)) return
  const { seats } = haveRead({ had: { seats: before.seats, taken: new Set() }, book: book })
  localStorage.setItem(key, JSON.stringify({ books: [...before.books, [book.seed, book.telling] as [number, string]].slice(-most.books), seats: seats.slice(-most.books), taken: `${before.taken}${book.taken.join('')}`.slice(-most.names * short) } satisfies Kept))
}
/** The office that told a future here, or that its number gives it. */
export const officeOf = ({ seed }: { seed: number }): string => tellingOf({ code: codeIn({ seed: seed }) }).seat ?? frameOf({ seed: seed })
