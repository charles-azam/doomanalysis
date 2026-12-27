/** What scripts/century/hinges.ts writes and the hinges page reads. Points are of the life score, out of 100: the average over all people of the score of their country, from six parts: health, safety, income, air, law and liberties. Dead and people are in millions; income is in per cent. */

/** An average over futures, its standard error, and the range that holds eight futures in ten. */
export type Middle = { mean: number; error: number; low: number; high: number }
export type Change = {
  replays: number; living: Middle; dead: Middle; income: Middle; people: Middle
  /** Points on the average of all years, not only the last. */
  along: Middle
  /** Points, less the people killed for every hundred alive in 2100. What rows are ordered by. */
  pull: Middle
  /** Points in the place where it happened, the part of all changes that lies elsewhere, countries in another grade, and the share of replays that moved less than a tenth of a point and a million lives. */
  home: Middle | null; elsewhere: number; regraded: number; still: number
}
export type Line = {
  id: string; title: string
  family: 'event' | 'good' | 'technology' | 'area' | 'country' | 'divide' | 'path' | 'slow' | 'growth'
  /** The share of futures that hold it, and how many a future holds on average. */
  often: number; each: number
  /** What one of them changes, and what all of them in a century change together. Null where no future held one. */
  change: Change | null; all: Change | null
  decade: Part | null; place: Part | null
  /** For a slow thing: the value it was held at, and how likely that value or one beyond it is. */
  held: string | null; chance: number | null
  /** For a slow thing that every country shares: what else 2100 is like, over the futures that reach 2100 with it held and without. */
  levels?: Levels
  /** The engine's number for it was set by hand: no record and no published range gives it. */
  byHand?: boolean
}
/** Changes in 2100. People in millions, births a woman, income a person in per cent, degrees, and countries with a conflict that year. */
export type Levels = { replays: number; people: Middle; births: Middle; income: Middle; warming: Middle; conflicts: Middle }
/** The decade, country or pair of countries ('CHN-IND') that most of the change comes from: its share of the change, and the replays behind it. */
export type Part = { name: string; share: number; replays: number }
/** An average, and the range that holds the true one nine times in ten. */
export type Average = { mean: number; low: number; high: number }
/** What an event changes on average: the same future up to its year, then other luck, the same with the event and without it. Units are those of the moment. `fewer` is the share of these pairs in which fewer people live in 2100 with the event, and `again` the number of them in which the event changed the people of 2100 the same way as in its own history and at least half as much. */
export type Averages = { replays: number; living: Average; dead: Average; income: Average; people: Average; pull: Average; fewer: number; again?: number }
/** One event of one future, to be played with and without. Its figures are those of this one history; `average` is added by scripts/century/hinges-average.ts. */
export type Moment = { average?: Averages; seed: number; removed: string[]; kind: string; year: number; places: string[]; label: string; living: number; dead: number; income: number; people: number; regraded: number; pull: number }
export type Hinges = {
  futures: number; replays: number; runs: number; countryFiles: number
  check: { seed: number; living: number; people: number }
  /**
   * One small conflict taken out in each of these futures: the countries more than two borders away whose record of fighting then changed, when the replay keeps
   * the world totals of the whole run and when it works out its own, and in how many futures the latter happened.
   */
  far: { futures: number; kept: number; own: number; moved: number }
  /** People in a large country, and years of civil war in a long one. */
  large: number; longWar: number
  /** Events of all kinds in an average future, and the share of them that moved the end by less than a tenth of a point and a million lives when taken out alone. */
  events: number; still: number
  lines: Line[]
  spread: { id: string; title: string; replays: number; low: number; middle: number; high: number; deviation: number }[]
  strongest: Moment[]
}
