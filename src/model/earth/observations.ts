export type RecordValue = readonly [number, string]
export type Snapshot = Record<string, Record<string, RecordValue>>
export type SeriesBook = Record<string, Record<number, RecordValue>>
export type Archive = Record<string, SeriesBook>
export type Edition = {
  variables: Record<string, (string | number)[]>
  flags: Record<string, string>
  original: Record<string, string>
}
export type Row = { id: string; name: string; numeric: string; point?: [number, number] }
export type Sample = { value: number; flag: string; code: string }
export const datasetFile = (book: string, key: string | number) => '/atlas/earth/' + book + '/' + key + '.json'
export function series({
  records,
  code,
  start,
  end,
}: {
  records?: SeriesBook
  code: string
  start: number
  end: number
}) {
  return Array.from({ length: end - start + 1 }, (_, i) => records?.[code]?.[start + i]?.[0])
}
export function lookup({
  records,
  code,
  year,
}: {
  records?: SeriesBook
  code: string
  year: number
}): Sample | undefined {
  const v = records?.[code]?.[year]
  return v ? { code, value: v[0], flag: v[1] } : undefined
}
export function quantity(value?: number, precision = 3) {
  if (value == null || !Number.isFinite(value)) return '—'
  if (value === 0) return '0'
  if (Math.abs(value) < 0.00001) return value.toExponential(2)
  return value.toLocaleString('en', {
    maximumSignificantDigits: Math.max(precision, Math.ceil(Math.log10(Math.abs(value) + 0.001))),
  })
}
export function changeDates({ from, to }: { from: number; to: number }) {
  return Array.from({ length: to - from + 1 }, (_, i) => to - i)
}
export function latestYear({ records, code, cutoff }: { records?: SeriesBook; code: string; cutoff: number }) {
  const row = records?.[code]
  if (!row) return
  const years = Object.keys(row)
    .map(Number)
    .filter((n) => n <= cutoff)
  return years.length ? Math.max(...years) : undefined
}
