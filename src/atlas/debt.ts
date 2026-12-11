import release from '../data/atlas/debt.json' with { type: 'json' }

/** Eurostat S13 debt and flows in millions of national currency, ratio in GDP points. */
export type DebtPoint = { year: number; stock: number; ratio: number; gdp: number; balance?: number; interest?: number; break?: boolean }
export const debt: Record<string, DebtPoint[]> = release.countries
export const debtSource = {
  source: release.source,
  url: release.url,
  urls: release.urls,
  retrieved: release.retrieved,
  updated: release.updated,
}
export const yearsAhead = 10
export const rateShock = 0.01

/** Inputs are fractions. A negative gross liability has no interpretation here. */
export function trace({
  start,
  rate,
  growth,
  primary,
  years,
}: {
  start: number
  rate: number
  growth: number
  primary: number
  years: number
}) {
  if (
    ![start, rate, growth, primary].every(Number.isFinite) ||
    growth <= -1 ||
    rate < -1 ||
    start < 0 ||
    !Number.isInteger(years) ||
    years < 0
  ) {
    throw new Error('Invalid debt scenario inputs')
  }
  const path = [start]
  for (let step = 1; step <= years; step++) {
    const next = (path[step - 1] * (1 + rate)) / (1 + growth) - primary
    if (next < 0) break
    path.push(next)
  }
  return path
}

export function debtCase({ rows }: { rows: DebtPoint[] }) {
  const prior = rows.at(-2),
    last = rows.at(-1)
  if (
    !prior ||
    !last ||
    last.year !== prior.year + 1 ||
    last.break ||
    last.balance == null ||
    last.interest == null ||
    prior.stock <= 0 ||
    prior.gdp <= 0 ||
    last.gdp <= 0
  )
    return
  const start = last.ratio / 100
  const growth = last.gdp / prior.gdp - 1
  const rate = last.interest / prior.stock
  const primary = (last.balance + last.interest) / last.gdp
  const stable = (start * (rate - growth)) / (1 + growth)
  const base = trace({ start, primary, growth, rate, years: yearsAhead })
  const shock = trace({ start, primary, growth, rate: rate + rateShock, years: yearsAhead })
  return { prior, last, start, growth, rate, primary, stable, base, shock }
}
