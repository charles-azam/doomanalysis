export type History = Record<number, number>
export const drop = 10
export const consecutive = 5
export const horizon = 24
export const baselineEnd = 2024
export const start = 2027
export const finish = start + horizon - 1
const years = (first: number, n: number) => Array.from({ length: n }, (_, i) => first + i)
export function baseline({ series, end }: { series: History; end: number }) {
  const readings = years(end - 4, 5).map((y) => series[y])
  if (!readings.every(Number.isFinite)) return null
  const mean = readings.reduce((a, b) => a + b, 0) / readings.length
  return { mean, threshold: mean - drop }
}

// For the historical comparison, require all baseline and all target years.
// The two-year reporting gap between them has no role in the event definition.
export function windowResult({ series, end }: { series: History; end: number }) {
  const base = baseline({ series, end })
  if (!base) return null
  const period = years(end + start - baselineEnd, horizon)
  let run = 0
  let firstYear: number | null = null
  for (const year of period) {
    if (!Number.isFinite(series[year])) return null
    run = series[year] <= base.threshold ? run + 1 : 0
    if (run === consecutive && firstYear === null) firstYear = year - consecutive + 1
  }
  return { ...base, end, firstYear }
}

export function precedent({ history }: { history: Record<string, History> }) {
  const sample = Object.entries(history).map(([iso, series]) => {
    const windows = years(1964, baselineEnd - (finish - baselineEnd) - 1964 + 1).flatMap((end) => windowResult({ series, end }) ?? [])
    const hits = windows.filter((w) => w.firstYear !== null)
    return { iso, total: windows.length, count: hits.length, example: hits[0] ?? null }
  })
  return {
    total: sample.reduce((n, r) => n + r.total, 0),
    count: sample.reduce((n, r) => n + r.count, 0),
    places: sample.filter((r) => r.total > 0).length,
    matches: sample.filter((r) => r.count > 0),
    byPlace: Object.fromEntries(sample.map((r) => [r.iso, r])),
  }
}
