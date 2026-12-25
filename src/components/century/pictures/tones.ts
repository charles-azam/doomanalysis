import { gradeOf, grades } from '../../../model/century/grades.ts'

/** The five colours of a life score, each at the middle of its grade, from the best to the worst. */
const anchors = grades.map((grade, k) => ({ at: 100 * (k === 0 ? 0.9 : k === grades.length - 1 ? 0.25 : (grade.from + grades[k - 1].from) / 2), color: grade.color }))
const parts = (color: string): number[] => [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16))
/** A life score as a colour: that of its grade in the middle of the grade, and between two of them in between. */
export function toneOf({ score }: { score: number }): string {
  const next = anchors.findIndex((anchor) => score >= anchor.at)
  if (next <= 0) return next === 0 ? anchors[0].color : anchors[anchors.length - 1].color
  const [high, low] = [anchors[next - 1], anchors[next]], part = (score - low.at) / (high.at - low.at), [a, b] = [parts(low.color), parts(high.color)]
  return `#${a.map((value, k) => Math.round(value + (b[k] - value) * part).toString(16).padStart(2, '0')).join('')}`
}

/**
 * The people alive at each of the five grades of life, in billions: a row a grade, the best first, and in it a number a year. In the year in which a record stops, the
 * people who are left stand where their country stood the year before.
 */
export function crowdsOf({ bytes, pop, count, stops }: { /** The life score of every country in every year, as the globe has it (telling.ts). */ bytes: Uint8Array; /** The people of every country in every year. */ pop: ArrayLike<number>; count: number; stops: number | null }): number[][] {
  const years = bytes.length / count, end = stops === null ? years - 1 : stops - 2025
  const rows = grades.map(() => Array.from({ length: end + 1 }, () => 0))
  for (let k = 0; k <= end; k++) for (let i = 0; i < count; i++) {
    const row = (stops !== null && k === end ? k - 1 : k) * count + i, byte = bytes[row]
    rows[byte === 127 ? grades.length - 1 : gradeOf({ share: (byte & 127) / 100 })][k] += pop[k * count + i] / 1e9
  }
  return rows.map((row) => row.map((value) => Number(value.toFixed(2))))
}
