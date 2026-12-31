import { today } from './clock.ts'

/** What the 10,000 futures hold for one country, as scripts/century/countries.ts counts it. */
/** Today, then every five years. */
export const aheadYears = [today, ...Array.from({ length: 15 }, (_, at) => 2030 + 5 * at)]
export const aheadTracks = ['income', 'life', 'people', 'score'] as const
/** The parts of a life score, by the names of the engine: people who reach seventy, who have over $20 a day, who feel safe and who breathe bearable air, then the rule of law and the liberties of its people. */
export const lifeParts = ['health', 'comfort', 'safety', 'surroundings', 'law', 'liberty'] as const
export type Track = (typeof aheadTracks)[number]
/** Of ten futures one lies under the first number, and one over the last. Futures whose record has ended by then are left out. */
export type Range = [low: number, middle: number, high: number]
export type Danger = 'fighting' | 'civil' | 'coup' | 'bomb' | 'famine' | 'takeover' | /** A war with any other state. */ 'war' | /** A year in which more than one in a hundred of its people are killed. */ 'toll' | /** A lower life score in 2100 than today, and a lower income. */ 'worse' | 'poorer'
export type Ahead = Record<Track, Range[]> & {
  /** The share of the futures in which each comes at least once, from 2027. */
  dangers: Record<Danger, number>
  /** The lowest and the highest share under the three assumptions on how societies answer. */
  across: Record<Danger, [low: number, high: number]>
  /** The states it is likeliest to fight, with the share of the futures. */
  wars: [iso3: string, share: number, low: number, high: number][]
  /** The share of the futures in which each of its divides turns into fighting. */
  divides: Record<string, number>
  /** Where life gets worse: how far each of its parts moves by 2100, on average over those futures. */
  falls: number[]
}
export type AheadFile = { futures: number; /** Futures run under each of the two other assumptions, for the ranges alone. */ others: number; /** How many futures still have a record in each of the years. */ still: number[]; countries: Record<string, Ahead> }
