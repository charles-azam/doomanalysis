/**
 * Two books are in several hands, and the page sets each in an ink of its own.
 * The night book of All Lights Correct has six. The text names a hand that breaks in ("In red: …"); who keeps an entry follows from its date and from the way it is written.
 * The list of the sale in Back to You Thursday has three. Tama's words on the lots are typed and have no ink; Frankie wrote the rest on her copy, and Mack a few words in pencil ("(M.: …)").
 */
export type Ink = 'blue' | 'green' | 'black' | 'red' | 'pencil' | 'violet'
/** The futures told by these two books. Neither book is on the shelf today, and no future has these numbers. */
export const nightBook = 0, saleList = -1
export const inHands = ({ seed }: { seed: number }): boolean => seed === nightBook || seed === saleList

/** Who keeps the book from which night on, unless the entry is numbered: only the black ink writes in points. */
const keepers: [string, Ink][] = [['2026-01-01', 'blue'], ['2029-11-17', 'green'], ['2030-01-01', 'blue'], ['2031-01-15', 'green'], ['2032-10-11', 'blue'], ['2033-12-01', 'green'], ['2042-11-30', 'black'], ['2042-12-01', 'green'], ['2050-01-01', 'red'], ['2056-10-30', 'pencil']]
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** A passage of the list that goes on from the lot before it, without a number. */
const goesOn = /^So he asked what the cat was called/
/** The ink of an entry. In the night book one without a date is of its year. */
export function inkOf({ seed, content, year }: { seed: number; content: string; year: number }): Ink | null {
  if (seed === saleList) return /^In pencil/.test(content) ? 'pencil' : /^Lot \d+\. /.test(content) || goesOn.test(content) ? null : 'blue'
  const [, day, month, named] = /^(\d{1,2}) ([A-Z][a-z]+) (\d{4})\.\s/.exec(content) ?? []
  if (named !== undefined && /^\S+ \S+ \d{4}\.\s+1\. /.test(content)) return 'black'
  const at = named === undefined ? `${year}-12-31` : `${named}-${String(months.indexOf(month) + 1).padStart(2, '0')}-${day.padStart(2, '0')}`
  return keepers.findLast(([since]) => since <= at)?.[1] ?? 'blue'
}

const strikes = /(\[-[^]*?-\]|\[\+[^]*?\+\])/
/**
 * A text cut where another hand breaks in. In the night book that hand writes to the end, to the next hand, or to the next date; in the list of the sale to the end of its brackets.
 * `ink` is null for whoever began.
 */
export function handsIn({ seed, content, from = null }: { seed: number; content: string; /** The hand that is writing where the text begins, for one line of an entry. */ from?: Ink | null }): { ink: Ink | null; text: string }[] {
  if (seed === saleList) return content.split(strikes).flatMap((part) => (/^\[[-+]/.test(part) ? [part] : part.split(/(\(M\.: [^)]*\))/))).filter((text) => text !== '').map((text) => ({ ink: text.startsWith('(M.: ') ? 'pencil' : from, text: text }))
  // A sentence that an event taken out changed stays in one piece.
  const parts = content.split(strikes), cuts: { ink: Ink | null; text: string }[] = [{ ink: from, text: '' }]
  for (const part of parts) {
    if (/^\[[-+]/.test(part)) { cuts[cuts.length - 1].text += part; continue }
    for (const piece of part.split(new RegExp(`(?=\\b[Ii]n (?:blue|green|black|red|pencil|violet)(?:, [^.:]*)?: )|(?<=[.?!”]\\S*\\s+)(?=\\d{1,2} (?:${months.join('|')})\\b)`))) {
      const hand = /^[Ii]n (blue|green|black|red|pencil|violet)(?:, [^.:]*)?: /.exec(piece)?.[1] as Ink | undefined
      const ink = hand ?? (new RegExp(`^\\d{1,2} (?:${months.join('|')})\\b`).test(piece) ? null : cuts[cuts.length - 1].ink)
      if (ink === cuts[cuts.length - 1].ink) cuts[cuts.length - 1].text += piece
      else cuts.push({ ink: ink, text: piece })
    }
  }
  return cuts.filter((cut) => cut.text !== '')
}
/** What the margin says of a hand: the ink of a keeper, who gives no name, and the name of whoever speaks at the sale. */
export const handSaid = ({ seed, ink }: { seed: number; ink: Ink | null }): string => (seed === saleList ? (ink === null ? 'Tama' : ink === 'pencil' ? 'Mack' : 'Frankie') : ink === 'pencil' ? 'pencil' : `${ink} ink`)
