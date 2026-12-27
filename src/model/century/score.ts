/**
 * How life is in a country, from 0 to 1: the geometric mean of the shares of its people who have health, safety, income and decent air, and of V-Dem’s indices of law and of liberties.
 * A part under a tenth counts as a tenth. A geometric mean lets no strong part make up for a terrible one. The rules it was chosen by: research/century/life-score.md.
 */
export const partsOfScore = ['health', 'safety', 'comfort', 'surroundings', 'law', 'liberty'] as const
export type PartOfScore = (typeof partsOfScore)[number]
export const leastPart = 0.1
export function scoreOf({ parts, calm = 1 }: {
  /** A part that nobody measured is left out. Safety is that of peace. */
  parts: readonly (number | null)[]
  /** What a war leaves of the safety of peace. It weighs on the whole, by its square root: judged. */
  calm?: number
}): number {
  const known = parts.filter((part): part is number => part !== null)
  return Math.exp(known.reduce((sum, part) => sum + Math.log(Math.max(leastPart, part)), 0) / known.length) * Math.sqrt(calm)
}
/** What V-Dem says of each country in 2025, and how both parts have moved with democracy (scripts/century/rights.py). */
export type Rights = {
  source: { title: string; publisher: string; url: string; licence: string; read: string }; year: number
  moves: Record<'law' | 'liberty', { decades: number; democracy: number; democracyError: number; war: number; warError: number; left: number }>
  /** Places that V-Dem does not score: read off their democracy. */
  fromDemocracy: string[]
  /** Neither a survey nor a count of murders of the last ten years says how safe people are here. */
  unasked: string[]
  /** Countries at war whose survey of safety is older than the war. */
  before: string[]
  places: Record<string, { law: number; liberty: number }>
}
