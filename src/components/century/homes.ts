/**
 * The town of an office that signs a book, as its `by` names it, and in one line who speaks in the book, where, and of what. The film of the book begins and ends there.
 * `register`: the book is the log, the ledger or the file of an office. The others are letters, a voice, or children.
 */
export type Home = { iso3: string; name: string; point: [number, number]; says: string; /** What kind of book it is, and where, in a few words. */ kind: string; /** How it reads, in one word. */ mood: string; register: boolean }
/** The books that make a reader smile, in the order in which they are offered: before the others. */
export const lighter: number[] = []
/** By the number of the future. No history is written by hand for the futures of today: the twenty of the engine before 26 December 2026 told other futures under the same numbers. */
export const homes: Record<number, Home> = {}
