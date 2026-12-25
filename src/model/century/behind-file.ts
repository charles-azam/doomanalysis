/** How often the things behind a note come in all the futures, counted by scripts/century/behind.ts. Every figure is a number of futures out of `futures`. */
export type Counted = {
  futures: number
  /** The years up to which the first of each is counted. */
  years: number[]
  /** For two states, "CHN-TWN" in the order of the alphabet: the futures in which new fighting has started between them by each of those years, and those in which it was or became a war. A pair that is not named fights in fewer than one of 200. */
  fights: Record<string, number[]>; wars: Record<string, number[]>
  /** For each country, the futures in which a famine has started by each of those years. One that is not named has none in 199 of 200. */
  famines: Record<string, number[]>
  /** The disasters that bear no name, as "storm:PAK": the futures in which one has killed at least as many as each of `dead` by 2100. */
  dead: number[]; disasters: Record<string, number[]>
}
/** The two ends of a pair in the order in which the file names them. */
export const pairOf = ({ places }: { places: string[] }): string => places.slice(0, 2).sort().join('-')
