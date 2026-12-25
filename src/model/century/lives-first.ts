import kept from '../../data/century/first-lives.json' with { type: 'json' }
import type { Person } from './life.ts'

/** Which of the histories written in full a reader's first life is told in, by country and year of birth: scripts/century/first-lives.ts. */
export type FirstLives = {
  /** How many of all the futures break off before 2100. */
  futures: number; stopped: number
  /** The histories written in full, and the first year of each stretch of births. */
  seeds: number[]; from: number[]
  /** One letter for each stretch: the history, in the order of `seeds`. */
  of: Record<string, string>
}
const { seeds, from, of, ...counts } = kept as FirstLives
export const firstFuture = ({ born, iso3 }: Person): number => seeds[parseInt(of[iso3][from.findLastIndex((year) => year <= born)], 36)]
/** How rare it is that a record breaks off. */
export const breaksOff = `${counts.stopped.toLocaleString('en-US')} of the ${counts.futures.toLocaleString('en-US')} futures break off before 2100.`
