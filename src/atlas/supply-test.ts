/** Fixed before reviewing changes. A retrospective test on one revised vintage. */
export const supplyRule = { percent: 5, history: 5, lag: 3, firstTarget: 2018, lastTarget: 2024 } as const

export type SupplySeries = Record<number, [number, string]>
export type SupplyHistory = {
  countries: Record<string, { name: string; series: SupplySeries }>
  status: Record<string, string>
  source: { url: string; release: string; sha256: string }
  retrieved: string
  url: string
}

export function changeAt({ series, year }: { series: SupplySeries; year: number }) {
  const prior = series[year - 1]?.[0]
  const current = series[year]?.[0]
  if (prior === undefined || current === undefined) return
  if (!(prior > 0 && current > 0 && Number.isFinite(prior) && Number.isFinite(current))) throw Error('Invalid food supply')
  // This release has at most two decimals. Test the inclusive boundary with integer arithmetic.
  const before = Math.round(prior * 100)
  const after = Math.round(current * 100)
  if (before / 100 !== prior || after / 100 !== current) throw Error('Review FAO precision')
  return {
    year, prior, current,
    change: (after - before) / before,
    event: 100 * after <= (100 - supplyRule.percent) * before,
  }
}

export function annualSupply({ countries }: Pick<SupplyHistory, 'countries'>) {
  if ('WLD' in countries) throw Error('Exclude world aggregate from the sample')
  return Object.entries(countries).map(([iso, { name, series }]) => {
    const changes = Object.keys(series).flatMap((key) => {
      const row = changeAt({ series, year: Number(key) })
      return row ? [row] : []
    })
    return { iso, name, series, changes, events: changes.filter((c) => c.event) }
  })
}

type Sample = ReturnType<typeof annualSupply>
type Case = { iso: string; year: number; pooled: number; local: number; persistence: number; outcome: number }

/** Eligibility and pooled frequency depend exclusively on the training data. */
export function supplyReplay({ sample }: { sample: Sample }) {
  const { firstTarget, lastTarget, lag, history } = supplyRule
  return Array.from({ length: lastTarget - firstTarget + 1 }, (_, index) => {
    const year = firstTarget + index
    const through = year - lag
    const from = through - history + 1
    const fitted = sample.flatMap(({ iso, changes }) => {
      const past = changes.filter((c) => c.year >= from && c.year <= through)
      if (past.length !== history) return []
      return [{ iso, changes, events: past.filter((c) => c.event).length, persistence: Number(past[history - 1].event) }]
    })
    const events = fitted.reduce((total, row) => total + row.events, 0)
    const n = fitted.length * history
    if (!n) throw Error('No eligible histories in ' + year)
    const pooled = events / n
    const cases: Case[] = fitted.flatMap((row) => {
      const actual = row.changes.find((c) => c.year === year)
      if (!actual) return []
      return [{ iso: row.iso, year, pooled, local: row.events / history, persistence: row.persistence, outcome: Number(actual.event) }]
    })
    return { year, through, from, events, n, pooled, eligible: fitted.length, cases }
  })
}

export function supplyErrors({ cases }: { cases: Case[] }) {
  if (!cases.length) throw Error('Missing outcomes')
  const brier = (key: 'pooled' | 'local' | 'persistence') =>
    cases.reduce((total, row) => total + (row[key] - row.outcome) ** 2, 0) / cases.length
  const hits = cases.reduce((total, row) => total + row.outcome, 0)
  return { hits, count: cases.length, rate: hits / cases.length, pooled: brier('pooled'), local: brier('local'), persistence: brier('persistence') }
}
