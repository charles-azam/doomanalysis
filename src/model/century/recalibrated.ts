/** What a correction of the chances of conflict, learned from earlier starts alone, does to later ones (scripts/century/recalibrate.ts). */
export const kinds = ['conflict', 'war'] as const
/** `conflict`: a year with 25 battle deaths inside the country, of those at peace at the start. `war`: a year with 1,000, of those not at war. */
export type Kind = (typeof kinds)[number]
/** One country from one start. `runs` holds the first year of what is asked in each run, `came` that of the record, both 0 for never. */
export type Seen = { kind: Kind; iso3: string; from: number; runs: number[]; came: number; free: boolean }
/** Dollars a person and the liberal democracy index at the start: over both, a country counts as rich and free. */
export const free = { income: 25000, freedom: 0.6 } as const
/** Chances under this are called low. */
export const low = 0.15
type Case = { chance: number; came: boolean }
export type Marks = { expected: number; brier: number; log: number }
export type Taught = { kind: Kind; on: number; by: number[]; countries: number; came: number; learned: { level: number; slope: number }; plain: Marks; corrected: Marks; low: { countries: number; came: number; plain: number; corrected: number } }
export type Counted = Record<Kind, { cases: number; expected: number; came: number }>
export type Recalibrated = { runs: number; taught: Taught[]; free: { income: number; freedom: number; starts: number } & Counted; /** Of the countries under 0.5 on the liberal democracy index at a start, how many reached it in some year up to 2025. */ becoming: { from: number; countries: number; expected: number; came: number }[] }

const sum = (values: readonly number[]): number => values.reduce((all, value) => all + value, 0), short = (value: number, digits: number): number => Number(value.toFixed(digits))
const logit = (p: number): number => Math.log(p / (1 - p)), logistic = (x: number): number => 1 / (1 + Math.exp(-x))
/** The share of runs that saw it by a year, kept off 0 and 1, and whether it came. */
const caseOf = ({ row, until }: { row: Seen; until: number }): Case => ({ chance: (row.runs.filter((year) => year > 0 && year <= until).length + 0.3) / (row.runs.length + 0.6), came: row.came > 0 && row.came <= until })

/** The level and the slope on the log-odds that suit these outcomes best, by Newton's method. */
export function suited({ cases }: { cases: readonly Case[] }): { level: number; slope: number } {
  let level = 0, slope = 1
  for (let step = 0; step < 50; step++) {
    const rows = cases.map((entry) => { const x = logit(entry.chance), p = logistic(level + slope * x); return { x: x, miss: Number(entry.came) - p, weight: p * (1 - p) } })
    const [a, b, d] = [sum(rows.map((row) => row.weight)), sum(rows.map((row) => row.weight * row.x)), sum(rows.map((row) => row.weight * row.x ** 2))]
    const [g, h] = [sum(rows.map((row) => row.miss)), sum(rows.map((row) => row.miss * row.x))], whole = a * d - b * b
    level += (d * g - b * h) / whole
    slope += (a * h - b * g) / whole
  }
  return { level: level, slope: slope }
}
const marksOf = ({ cases }: { cases: readonly Case[] }): Marks => ({
  expected: short(sum(cases.map((entry) => entry.chance)), 1), brier: short(sum(cases.map((entry) => (entry.chance - Number(entry.came)) ** 2)) / cases.length, 4),
  log: short(-sum(cases.map((entry) => Math.log(entry.came ? entry.chance : 1 - entry.chance))) / cases.length, 4),
})
/** One start, plain and corrected by what every start at least `apart` years older got wrong before it. None where no start is old enough. */
export function taughtBy({ rows, on, kind, end, apart = 10 }: { rows: readonly Seen[]; on: number; kind: Kind; end: number; apart?: number }): Taught | null {
  const mine = rows.filter((row) => row.kind === kind), older = mine.filter((row) => row.from <= on - apart)
  if (older.length === 0) return null
  const learned = suited({ cases: older.map((row) => caseOf({ row: row, until: on })) }), plain = mine.filter((row) => row.from === on).map((row) => caseOf({ row: row, until: end }))
  const corrected = plain.map((entry) => ({ ...entry, chance: logistic(learned.level + learned.slope * logit(entry.chance)) })), quiet = plain.map((entry) => entry.chance < low)
  const meanOf = (cases: readonly Case[]): number => { const some = cases.filter((_, at) => quiet[at]); return short(sum(some.map((entry) => entry.chance)) / Math.max(1, some.length), 3) }
  return {
    kind: kind, on: on, by: [...new Set(older.map((row) => row.from))].sort((a, b) => a - b), countries: plain.length, came: plain.filter((entry) => entry.came).length,
    learned: { level: short(learned.level, 3), slope: short(learned.slope, 3) }, plain: marksOf({ cases: plain }), corrected: marksOf({ cases: corrected }),
    low: { countries: quiet.filter(Boolean).length, came: plain.filter((entry, at) => quiet[at] && entry.came).length, plain: meanOf(plain), corrected: meanOf(corrected) },
  }
}
/** The countries that were rich and free at a start, over all starts together. */
export function freed({ rows, end }: { rows: readonly Seen[]; end: number }): Counted {
  return Object.fromEntries(kinds.map((kind) => { const cases = rows.filter((row) => row.kind === kind && row.free).map((row) => caseOf({ row: row, until: end })); return [kind, { cases: cases.length, expected: short(sum(cases.map((entry) => entry.chance)), 1), came: cases.filter((entry) => entry.came).length }] })) as Counted
}

/** The averages over the starts that could learn, for one kind. */
export function pooled({ taught, kind }: { taught: readonly Taught[]; kind: Kind }): { starts: number; plain: Marks; corrected: Marks; better: { brier: number; log: number }; low: { countries: number; came: number; plain: number; corrected: number } } {
  const rows = taught.filter((row) => row.kind === kind), mean = (of: (row: Taught) => number): number => sum(rows.map(of)) / rows.length
  const marks = (which: 'plain' | 'corrected'): Marks => ({ expected: mean((row) => row[which].expected), brier: mean((row) => row[which].brier), log: mean((row) => row[which].log) })
  return {
    starts: rows.length, plain: marks('plain'), corrected: marks('corrected'), better: { brier: rows.filter((row) => row.corrected.brier < row.plain.brier).length, log: rows.filter((row) => row.corrected.log < row.plain.log).length },
    low: { countries: sum(rows.map((row) => row.low.countries)), came: sum(rows.map((row) => row.low.came)), plain: sum(rows.map((row) => row.low.plain * row.low.countries)), corrected: sum(rows.map((row) => row.low.corrected * row.low.countries)) },
  }
}
/** What the test says to a reader of /century/2000/. */
export function correcting({ made }: { made: Recalibrated }): string {
  const { starts, plain, corrected, better } = pooled({ taught: made.taught, kind: 'conflict' }), helps = corrected.brier < plain.brier && better.brier > starts / 2 && better.log > starts / 2 && corrected.brier < 0.97 * plain.brier
  return `Could it have learned this from its own misses? Each start from ${made.taught[0].on} on was corrected by what the starts at least ten years older got wrong. The chances came closer from ${better.brier} of ${starts} starts, and the miss went from ${plain.brier.toFixed(3)} to ${corrected.brier.toFixed(3)}. ${helps ? 'It is not applied, and should be.' : 'That is too little, so nothing is corrected.'}`
}
