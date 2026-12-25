import { numberOf } from './measure.ts'

/**
 * How one future is told to one reader. The number of a future gives it an office and its sentences, the same for everybody. A reader who has met that office before gets another one, and
 * no sentence that they have read: what was passed over for them stands in the address as a code, so that whoever opens the link reads the same text.
 */
export type Telling = {
  /** The country of the office that tells it, or null for the one that its number gives it. */
  seat: string | null
  /** At which of ten places the lists of sentences are opened. */
  turn: number
  /** The sentences that this telling passes over, by their short names. */
  without: ReadonlySet<string>
}
/** The telling that the number of a future gives it. Its code is “0”. */
export const firstTelling: Telling = { seat: null, turn: 0, without: new Set() }
const long = 4
/** The short name of a sentence of the files, whatever stands in its gaps. */
export const nameOf = (text: string): string => (numberOf(text) % 36 ** long).toString(36).padStart(long, '0')
/** “0”, “MLI”, “MLI3”, “0-1f3k9a2b”: the office, the place at which the lists are opened, and the sentences that are passed over. */
export const codeOf = ({ seat, turn, without }: Telling): string => `${seat ?? 0}${turn === 0 ? '' : seat === null ? `.${turn}` : turn}${without.size === 0 ? '' : `-${[...without].sort().join('')}`}`
/** Reads a code. What is none counts as the first telling. */
export function tellingOf({ code }: { code: string | null | undefined }): Telling {
  const found = /^(0|[A-Z]{3})\.?(\d)?(?:-((?:[a-z0-9]{4})+))?$/.exec(code ?? '')
  return found === null ? firstTelling : { seat: found[1] === '0' ? null : found[1], turn: Number(found[2] ?? 0), without: new Set(found[3]?.match(/.{4}/g) ?? []) }
}
