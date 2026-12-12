import { nations, record } from './national.ts'
import { evaluation } from './evaluation.ts'
import { windowResult, type History } from './threshold.ts'

// Each column counts the same places. Never exclude an abstention from just one run.
// The sum is an expected count if the judgments are accurate, never a global probability.
type Inputs = {
  places: { iso: string; median: number | null; answers: { id: string; percent: number | null }[] }[]
  history: Record<string, History>
  ends: number[]
}
export function compareCounts({ places, history, ends }: Inputs) {
  if (!ends.length || new Set(ends).size !== ends.length) throw Error('Missing or duplicated historical dates')
  const counts = ends.map((end) => ({ end, count: 0 }))
  const included: string[] = [],
    excluded: string[] = []
  const sums = { median: 0, A: 0, B: 0, C: 0 }
  for (const p of places) {
    const values = ['A', 'B', 'C'].map((id) => p.answers.find((a) => a.id === id)?.percent)
    const windows = ends.map((end) => (history[p.iso] ? windowResult({ series: history[p.iso], end }) : null))
    if (p.median === null || values.some((v) => v == null) || windows.some((w) => w === null)) {
      excluded.push(p.iso)
      continue
    }
    included.push(p.iso)
    windows.forEach((w, i) => {
      if (w!.firstYear !== null) counts[i].count++
    })
    sums.median += p.median
    sums.A += values[0]!
    sums.B += values[1]!
    sums.C += values[2]!
  }
  const expected = Object.fromEntries(Object.entries(sums).map(([k, v]) => [k, v / 100]))
  return {
    included,
    excluded,
    counts,
    mean: counts.reduce((n, r) => n + r.count, 0) / counts.length,
    maximum: Math.max(...counts.map((r) => r.count)),
    expected,
  }
}
export const benchmark = compareCounts({ places: nations, history: record.history, ends: evaluation.origins.map((r) => r.baselineEnd) })
