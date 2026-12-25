import { firstYear, historyStart, lastYear, type Economy, type Series } from '../data/atlas/metrics.ts'
import { years } from './atlas-present.ts'

/** One measure for every place, 1960 to the latest year. Served at /atlas/series/{code}.json. */
export type SeriesFile = {
  code: string
  title: string
  unit: string
  formula?: string
  sources: string[]
  release?: string
  firstYear: number
  lastYear: number
  /** Published readings that the measure itself rules out, left out of `values`. */
  withheld: Record<string, number[]>
  world?: Series
  values: Record<string, Series>
}

/** What the page must know before it loads the earlier years: how many places report each year before 2015,
 * from the first year with any, and the lowest and highest reading of the whole record. */
export type Coverage = Record<string, { from: number; places: number[]; low: number; high: number }>

export const seriesPath = ({ code }: { code: string }) =>
  '/atlas/series/' + (code.startsWith('total:') ? code.slice(6) + '.total' : code) + '.json'

/** Places with a reading, by year, over the whole record. */
export function reporting({ rows, code, coverage }: { rows: Economy[]; code: string; coverage: Coverage }) {
  const early = coverage[code]
  const counts = new Map<number, number>()
  early?.places.forEach((n, i) => {
    if (n) counts.set(early.from + i, n)
  })
  years.forEach((year, i) => {
    const n = rows.filter((row) => row.series[code]?.[i] != null).length
    if (n) counts.set(year, n)
  })
  return counts
}

/** The recent years on the axis of the whole record. The gap says nothing about the years it covers. */
export function padded(series?: Series): Series | undefined {
  return series && [...Array<null>(firstYear - historyStart).fill(null), ...series]
}

/** Years to label on an axis: the selected one always, and none that would touch it.
 * `close` marks the labels that a phone has no room for. */
export function axisYears({ from, to, selected }: { from: number; to: number; selected: number }) {
  const span = to - from
  const step = span <= 14 ? 1 : span <= 30 ? 5 : 10
  const room = step === 1 ? 1 : span / 14
  const marks: number[] = []
  for (let year = Math.ceil(from / step) * step; year <= to; year += step) marks.push(year)
  if (marks[0] - from >= room) marks.unshift(from)
  if (to - marks.at(-1)! >= room) marks.push(to)
  // The label of the first or the last year is moved inwards, to stay within the chart.
  const free = step > 1 && (selected === from || selected === to) ? 1.4 * room : room
  const kept = marks.filter((year) => Math.abs(year - selected) >= free)
  return [...kept, selected]
    .sort((a, b) => a - b)
    .map((year) => ({
      year,
      close:
        year !== selected &&
        (step === 1
          ? (year - selected) % 2 !== 0
          : Math.abs(year - selected) < 2 * room || (year % step !== 0 && kept.some((k) => k !== year && Math.abs(k - year) < 2 * room))),
    }))
}

/** The available year nearest to a point of the axis. */
export function nearestYear({ years, target }: { years: number[]; target: number }) {
  return years.reduce((best, year) => (Math.abs(year - target) < Math.abs(best - target) ? year : best), years[0])
}

export const decades = (list: number[]) => {
  const groups = new Map<number, number[]>()
  for (const year of list) {
    const decade = Math.floor(year / 10) * 10
    groups.set(decade, [...(groups.get(decade) ?? []), year])
  }
  return [...groups]
}

export const recordYears = Array.from({ length: lastYear - historyStart + 1 }, (_, i) => historyStart + i)
