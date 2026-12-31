import { gradeOf, grades } from '../../../model/century/grades.ts'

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
