import type { SeriesFile } from './atlas-history.ts'
import type { Sense } from './map-steps.ts'

/** A figure the simulation carries on: on record to 2025 and estimated for 2026, then the range of its futures every five years. */
export type AheadCode = 'life' | 'income' | 'people'
export type AheadMeasure = { code: AheadCode; name: string; unit: string; says: string; sense: Sense; edges: number[] }
export type AheadFile = { code: AheadCode; from: number; past: Record<string, number[]>; /** The low, the middle and the high of eight futures in ten, at each of `years`. */ years: number[]; ahead: Record<string, [low: number, middle: number, high: number][]> }

/** What the map draws, whichever file it came from: the figures of every country, year by year, with a gap where there is none. */
export type Point = { year: number; value: number; low?: number; high?: number }
export type Sheet = { code: string; years: number[]; /** The last year on record, or estimated: later ones are simulated. */ until: number; values: Map<string, Point[]>; /** Where the figures are published, by the inputs of a figure worked out here. */ sources: string[] }

export function sheetOfAhead({ file }: { file: AheadFile }): Sheet {
  const values = new Map(Object.entries(file.past).map(([iso3, past]): [string, Point[]] => [iso3, [
    ...past.map((value, at) => ({ year: file.from + at, value: value })),
    ...file.years.flatMap((year, at) => { const [low, middle, high] = file.ahead[iso3][at]; return [{ year: year, value: middle, low: low, high: high }] }),
  ]]))
  const until = file.from + Object.values(file.past)[0].length - 1
  return { code: file.code, years: [...Array.from({ length: until - file.from + 1 }, (_, at) => file.from + at), ...file.years], until: until, values: values, sources: [] }
}
export function sheetOfSeries({ file }: { file: Pick<SeriesFile, 'code' | 'firstYear' | 'lastYear' | 'values' | 'sources'> }): Sheet {
  const values = new Map(Object.entries(file.values).map(([iso3, series]): [string, Point[]] => [iso3, series.flatMap((value, at) => (value == null ? [] : [{ year: file.firstYear + at, value: value }]))]))
  const seen = new Set([...values.values()].flatMap((points) => points.map(({ year }) => year)))
  return { code: file.code, years: [...seen].sort((a, b) => a - b), until: file.lastYear, values: values, sources: file.sources }
}
/** The three countries of more than 300 million people. A map that lacks one of them is hard to read. */
const largest = ['CHN', 'IND', 'USA']
/** The year a map opens on: the last on record in which four fifths of the countries that ever have a figure in one year have one, and in which none of the largest is late. */
export function openingYear({ sheet }: { sheet: Sheet }): number {
  const counts = new Map<number, number>()
  for (const points of sheet.values.values()) for (const { year } of points) counts.set(year, (counts.get(year) ?? 0) + 1)
  const most = Math.max(...counts.values()), full = sheet.years.filter((year) => year <= sheet.until && counts.get(year)! >= 0.8 * most)
  const late = (year: number): boolean => largest.some((id) => pointIn({ sheet: sheet, id: id, year: year }) === undefined && pointIn({ sheet: sheet, id: id, year: year - 1 }) !== undefined)
  return full.findLast((year) => !late(year)) ?? full[full.length - 1]
}
/** The figures that set the classes of colours: ten years, up to the one the map opens on. The small amounts of 1960 would pull the edges down and leave the large countries of today in one class. */
export function recentIn({ sheet }: { sheet: Sheet }): number[] {
  const opening = openingYear({ sheet: sheet })
  return [...sheet.values.values()].flatMap((points) => points.flatMap(({ year, value }) => (year > opening - 10 && year <= opening ? [value] : [])))
}
export const pointIn = ({ sheet, id, year }: { sheet: Sheet; id: string; year: number }): Point | undefined => sheet.values.get(id)?.find((point) => point.year === year)
/** The countries with a figure in one year, the largest first. */
export const rankedIn = ({ sheet, year }: { sheet: Sheet; year: number }): { id: string; value: number }[] =>
  [...sheet.values].flatMap(([id]) => { const point = pointIn({ sheet: sheet, id: id, year: year }); return point === undefined ? [] : [{ id: id, value: point.value }] }).sort((a, b) => b.value - a.value || a.id.localeCompare(b.id))
/** The lines of a small chart: a gap of a few years breaks one, except in the simulated part, which has a figure every five years. */
export function linesOf({ points, until }: { points: readonly Point[]; until: number }): { past: Point[][]; ahead: Point[] } {
  const past: Point[][] = []
  for (const point of points) {
    if (point.year > until) continue
    const last = past.at(-1)
    if (last !== undefined && point.year - last[last.length - 1].year <= 3) last.push(point)
    else past.push([point])
  }
  const later = points.filter((point) => point.year > until), joint = points.findLast((point) => point.year <= until)
  return { past: past, ahead: later.length === 0 || joint === undefined ? [] : [joint, ...later] }
}
