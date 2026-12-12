import frozen from '../../research/astra/national/history.json' with { type: 'json' }
import { shade } from './bands.ts'
import { baseline, baselineEnd, consecutive, drop, horizon, start, type History } from './threshold.ts'

// Retrospective checks on the frozen WDI vintage. No model answers enter evaluate().
const gap = start - baselineEnd - 1
const historyStart = 1960
const firstOrigin = historyStart + 4
const finalOrigin = baselineEnd - gap - horizon
const conditions = [
  { drop: 5, consecutive },
  { drop, consecutive },
  { drop: 15, consecutive },
  { drop, consecutive: 1 },
  { drop, consecutive: 10 },
]

type Window = {
  iso: string
  baselineEnd: number
  mean: number
  threshold: number
  first: number
  last: number
  values: number[]
}

type Example = Omit<Window, 'values'> & {
  lowYear: number
  lowValue: number
  fall: number
  longest: number
  firstYear: number | null
}

function completeWindows({ history }: { history: Record<string, History> }) {
  const windows: Window[] = []
  for (const [iso, series] of Object.entries(history)) {
    for (let end = firstOrigin; end <= finalOrigin; end++) {
      const base = baseline({ series, end })
      if (!base) continue
      const first = end + gap + 1
      const values = Array.from({ length: horizon }, (_, index) => series[first + index])
      if (values.every(Number.isFinite)) windows.push({ iso, baselineEnd: end, ...base, first, last: first + horizon - 1, values })
    }
  }
  return windows
}

function inspect({ row, depth }: { row: Window; depth: number }): Example {
  const { values, ...base } = row
  const threshold = base.mean - depth
  const lowValue = Math.min(...values)
  const lowYear = base.first + values.indexOf(lowValue)
  let streak = 0
  let longest = 0
  let firstYear: number | null = null
  for (const [index, value] of values.entries()) {
    streak = value <= threshold ? streak + 1 : 0
    longest = Math.max(longest, streak)
    if (streak === consecutive && firstYear === null) firstYear = base.first + index + 1 - consecutive
  }
  return { ...base, threshold, lowYear, lowValue, fall: base.mean - lowValue, longest, firstYear }
}

function thresholdChanges({ history }: { history: Record<string, History> }) {
  const byPlace: Record<string, { priorThreshold: number; currentThreshold: number; change: number }> = {}
  for (const [iso, series] of Object.entries(history)) {
    const prior = baseline({ series, end: baselineEnd - 5 })
    const current = baseline({ series, end: baselineEnd })
    if (!prior || !current) continue
    byPlace[iso] = { priorThreshold: prior.threshold, currentThreshold: current.threshold, change: current.threshold - prior.threshold }
  }
  const pairs = Object.values(byPlace)
  return {
    total: pairs.length,
    lower: pairs.filter((p) => p.change < 0).length,
    lowerByOne: pairs.filter((p) => p.change <= -1).length,
    byPlace,
  }
}

// Chosen after inspecting the observations. This split has no role in the issued study.
function exploreBaselines({ history, rows }: { history: Record<string, History>; rows: Example[] }) {
  const minimumMean = 65
  const historical = rows.filter((row) => row.mean >= minimumMean)
  const current = Object.values(history).flatMap((series) => baseline({ series, end: baselineEnd }) ?? [])
  return {
    minimumMean,
    historicalWindows: historical.length,
    historicalHits: historical.filter((row) => row.firstYear !== null).length,
    currentPlaces: current.filter((row) => row.mean >= minimumMean).length,
    currentTotal: current.length,
  }
}

function validate({ rows }: { rows: Example[] }) {
  // At the last possible origin, estimate a pooled frequency from already completed windows only.
  const training = rows.filter((r) => r.last <= finalOrigin)
  const trainingEvents = training.filter((r) => r.firstYear !== null)
  const evaluationSet = rows.filter((r) => r.baselineEnd === finalOrigin)
  const rate = training.length ? trainingEvents.length / training.length : null
  const hits = evaluationSet.filter((r) => r.firstYear !== null).length
  const total = evaluationSet.length
  const brier = (p: number | null) => (total && p !== null ? (hits * (1 - p) ** 2 + (total - hits) * p ** 2) / total : null)
  return {
    baselineEnd: finalOrigin,
    first: finalOrigin + gap + 1,
    last: baselineEnd,
    trainingHits: trainingEvents.length,
    trainingTotal: training.length,
    trainingPlaces: new Set(trainingEvents.map((r) => r.iso)).size,
    trainingRate: rate,
    hits,
    total,
    pooledBrier: brier(rate),
    zeroBrier: brier(0),
  }
}

export function evaluate({ history }: { history: Record<string, History> }) {
  const windows = completeWindows({ history })
  const rows = windows.map((row) => inspect({ row, depth: drop }))
  const sensitivity = conditions.map((condition) => {
    const matches = (condition.drop === drop ? rows : windows.map((row) => inspect({ row, depth: condition.drop }))).filter(
      (r) => r.longest >= condition.consecutive,
    )
    return { ...condition, count: matches.length, total: windows.length, places: new Set(matches.map((r) => r.iso)).size }
  })
  // Each place appears at most once in the examples. Ties use the earliest baseline.
  const firstHits: Record<string, Example & { firstYear: number }> = {}
  const misses: Record<string, Example> = {}
  for (const row of rows) {
    if (row.firstYear === null) continue
    const earliest = firstHits[row.iso]?.firstYear
    if (earliest == null || row.firstYear < earliest) firstHits[row.iso] = { ...row, firstYear: row.firstYear }
  }
  for (const row of rows) {
    if (firstHits[row.iso] || row.longest === 0) continue
    if (!misses[row.iso] || misses[row.iso].fall < row.fall) misses[row.iso] = row
  }
  const origins = Array.from({ length: finalOrigin - firstOrigin + 1 }, (_, index) => {
    const end = firstOrigin + index
    const cases = rows.filter((row) => row.baselineEnd === end)
    return {
      baselineEnd: end,
      first: end + gap + 1,
      last: end + gap + horizon,
      count: cases.filter((r) => r.firstYear !== null).length,
      total: cases.length,
    }
  })
  return {
    sensitivity,
    baselines: thresholdChanges({ history }),
    exploratory: exploreBaselines({ history, rows }),
    firstHits,
    misses,
    origins,
    validation: validate({ rows }),
  }
}

export const evaluation = evaluate({ history: frozen })

// Evaluate agreement across sessions separately from all historical outcomes.
type Answer = { id: string; percent: number | null }
export function repeatability({ places }: { places: { answers: Answer[] }[] }) {
  let total = 0
  let bLower = 0
  let bandChanges = 0
  for (const { answers } of places) {
    const [a, b, c] = ['A', 'B', 'C'].map((id) => answers.find((r) => r.id === id)?.percent)
    if (a == null || b == null || c == null) continue
    total++
    if (b < a && b < c) bLower++
    if (shade(a) !== shade(b) || shade(a) !== shade(c)) bandChanges++
  }
  return { total, bLower, bandChanges }
}
