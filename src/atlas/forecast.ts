import type { Country } from './format.ts'

/** One versioned rule. Training stops in t−2 so a December t−1 forecast never uses an unfinished year. */
export const protocol = {
  id: 'real-gdp-per-person-decline-v1',
  indicator: 'gdp_per_capita_growth',
  code: 'NY.GDP.PCAP.KD.ZG',
  target: 2027,
  created: '2026-12-11',
  firstTest: 2006,
  lastTest: 2025,
  window: 15,
  lag: 2,
  resolutionFrom: '2028-12-01',
} as const

export type Panel = Record<string, Map<number, number>>
export type Prediction = { iso: string; declines: number; local: number; probability: number }
export type Cohort = {
  target: number
  first: number
  last: number
  pooled: number
  totalDeclines: number
  observations: number
  predictions: Prediction[]
}
export type Ledger = { protocol: typeof protocol; release: { date: string; sha256: string }; cohort: Cohort }
export type Result = Prediction & { target: number; pooled: number; persistence: 0 | 1; outcome: 0 | 1 }

export function forecastPanel({ countries }: { countries: Record<string, Country> }): Panel {
  const panel: Panel = {}
  for (const [iso, country] of Object.entries(countries)) {
    if (iso === 'WLD') continue
    const values = new Map<number, number>()
    for (const [year, value] of country.series[protocol.indicator] ?? []) {
      if (!Number.isInteger(year) || !Number.isFinite(value) || values.has(year)) throw new Error('Invalid growth record for ' + iso)
      values.set(year, value)
    }
    panel[iso] = values
  }
  return panel
}

/** Equal influence for a complete local history and the pooled history. No target-year selection. */
export function cohortFor({ panel, target }: { panel: Panel; target: number }): Cohort {
  const last = target - protocol.lag
  const first = last - protocol.window + 1
  const rows: { iso: string; declines: number }[] = []
  for (const [iso, values] of Object.entries(panel)) {
    let count = 0
    let declines = 0
    for (let year = first; year <= last; year++) {
      const growth = values.get(year)
      if (growth === undefined) break
      count++
      if (growth < 0) declines++
    }
    if (count === protocol.window) rows.push({ iso, declines })
  }
  if (!rows.length) throw new Error('No eligible histories for ' + target)
  const totalDeclines = rows.reduce((sum, row) => sum + row.declines, 0)
  const observations = rows.length * protocol.window
  const pooled = totalDeclines / observations
  return {
    target,
    first,
    last,
    pooled,
    totalDeclines,
    observations,
    predictions: rows.map(({ iso, declines }) => {
      const local = declines / protocol.window
      return { iso, declines, local, probability: (pooled + local) / 2 }
    }),
  }
}

export function issue({ countries, release }: { countries: Record<string, Country>; release: Record<string, string> }): Ledger {
  const panel = forecastPanel({ countries })
  return { protocol, release: { date: release.date, sha256: release.sha256 }, cohort: cohortFor({ panel, target: protocol.target }) }
}

/** A missing resolution is counted separately and cannot change the denominator used to fit forecasts. */
export function replay({ panel }: { panel: Panel }) {
  const results: Result[] = []
  let issued = 0
  for (let target: number = protocol.firstTest; target <= protocol.lastTest; target++) {
    const { predictions, pooled, last } = cohortFor({ panel, target })
    issued += predictions.length
    for (const prediction of predictions) {
      const growth = panel[prediction.iso].get(target)
      const lastGrowth = panel[prediction.iso].get(last)
      if (lastGrowth === undefined) throw new Error('Incomplete history included in forecast')
      if (growth !== undefined)
        results.push({ ...prediction, target, pooled, persistence: lastGrowth < 0 ? 1 : 0, outcome: growth < 0 ? 1 : 0 })
    }
  }
  return { results, issued }
}

export function scores({ results }: { results: Result[] }) {
  if (!results.length) throw new Error('No target-year observations')
  const brier = (key: 'probability' | 'local' | 'pooled' | 'persistence') =>
    results.reduce((sum, row) => sum + (row[key] - row.outcome) ** 2, 0) / results.length
  const declines = results.reduce((sum, row) => sum + row.outcome, 0)
  const mean = results.reduce((sum, row) => sum + row.probability, 0) / results.length
  return {
    n: results.length,
    declines,
    rate: declines / results.length,
    mean,
    blended: brier('probability'),
    local: brier('local'),
    pooled: brier('pooled'),
    persistence: brier('persistence'),
  }
}

export function calibration({ results }: { results: Result[] }) {
  const bins: Result[][] = Array.from({ length: 10 }, () => [])
  for (const row of results) bins[Math.min(9, Math.floor(row.probability * 10))].push(row)
  return bins.flatMap((rows, i) => (rows.length ? [{ lower: i * 10, upper: (i + 1) * 10, ...scores({ results: rows }) }] : []))
}
