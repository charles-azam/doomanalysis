import type { Country } from './format.ts'

// Fixed before joining the data. See research/v1/conflict-test.md.
export const design = { first: 1994, test: 2006, last: 2025, cutoff: 25, growth: 'gdp_per_capita_growth' } as const
type Measure = 'intra' | 'nonstate'
type Observation = { year: number; power?: number; intra?: number; nonstate?: number }
type Sources = { histories: Record<string, Observation[]>; countries: Record<string, Country> }
type Case = {
  iso: string
  target: number
  past: number[]
  deaths?: number
  growth: number
  power: number
  median: number
  recent: boolean
  decline: boolean
  unequal: boolean
}
type Resolved = Case & { deaths: number; event: number }
export const rules = ['repeat', 'pooled', 'history', 'economic', 'political', 'combined'] as const
type Rule = (typeof rules)[number]
type Estimates = Record<Rule, number>
type Scored = Resolved & Estimates

function medianOf({ values }: { values: number[] }) {
  const sorted = [...values].sort((a, b) => a - b)
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2
}

export function eligible({ histories, countries, measure }: Sources & { measure: Measure }) {
  const panel = Object.entries(histories).flatMap(([iso, series]) => {
    if (iso === 'WLD' || !countries[iso]) return []
    const gdp = countries[iso].series[design.growth] ?? []
    const years = new Map(series.map((row) => [row.year, row]))
    const growth = new Map(gdp)
    if (years.size !== series.length || growth.size !== gdp.length) throw Error('Duplicate year for ' + iso)
    return [{ iso, years, growth }]
  })
  const cases: Case[] = []
  for (let target: number = design.first; target <= design.last; target++) {
    // All places with a power estimate contribute, even when other inputs or the target are missing.
    const values = panel.flatMap((p) => p.years.get(target - 2)?.power ?? [])
    if (!values.length) continue
    const median = medianOf({ values })
    for (const p of panel) {
      const power = p.years.get(target - 2)?.power
      const growth = p.growth.get(target - 1)
      if (power === undefined || growth === undefined) continue
      const past: number[] = []
      for (let year = target - 5; year < target; year++) {
        const deaths = p.years.get(year)?.[measure]
        if (deaths === undefined) break
        past.push(deaths)
      }
      if (past.length !== 5) continue
      const deaths = p.years.get(target)?.[measure]
      if (![power, growth, median, ...past].every(Number.isFinite) || (deaths !== undefined && !Number.isFinite(deaths)))
        throw Error('Invalid observation for ' + p.iso)
      cases.push({
        iso: p.iso,
        target,
        past,
        deaths,
        growth,
        power,
        median,
        recent: past.some((n) => n > 0),
        decline: growth < 0,
        unequal: power < median,
      })
    }
  }
  return cases
}

function fit({ prior }: { prior: Resolved[] }) {
  if (!prior.length) throw Error('Cannot estimate historical rates without previous outcomes')
  const groups = new Map<string, { events: number; n: number }>()
  const keys = ({ recent, decline, unequal }: Case) => [
    'all',
    String(recent),
    recent + '/d/' + decline,
    recent + '/u/' + unequal,
    recent + '/' + decline + '/' + unequal,
  ]
  for (const row of prior) {
    for (const key of keys(row)) {
      const group = groups.get(key) ?? { events: 0, n: 0 }
      group.events += row.event
      group.n++
      groups.set(key, group)
    }
  }
  return (row: Case): Estimates => {
    const [pooled, history, economic, political, combined] = keys(row).map((key) => {
      const group = groups.get(key)
      return group && group.events / group.n
    })
    if (pooled === undefined) throw Error('Missing pooled rate')
    const base = history ?? pooled
    return {
      repeat: 0,
      pooled,
      history: base,
      economic: economic ?? base,
      political: political ?? base,
      combined: combined ?? base,
    }
  }
}

export function replay({ cases, cutoff = design.cutoff }: { cases: Case[]; cutoff?: number }) {
  const prior: Resolved[] = []
  const scored: Scored[] = []
  const ongoing: Resolved[] = []
  let missing = 0
  let missingOngoing = 0
  for (let target: number = design.first; target <= design.last; target++) {
    const batch = cases.filter((row) => row.target === target)
    if (!batch.length) continue
    const predict = target >= design.test ? fit({ prior }) : undefined
    // Freeze rates before scoring any cases from this calendar year.
    for (const row of batch) {
      const active = row.past[4] >= cutoff
      if (row.deaths === undefined) {
        if (predict && active) missingOngoing++
        if (predict && !active) missing++
        continue
      }
      const resolved = { ...row, deaths: row.deaths, event: Number(row.deaths >= cutoff) }
      if (active) {
        if (predict) ongoing.push(resolved)
      } else {
        if (predict) scored.push({ ...resolved, ...predict(row) })
        prior.push(resolved)
      }
    }
  }
  return { scored, ongoing, missing, missingOngoing }
}

export function frequency({ rows }: { rows: Resolved[] }) {
  const events = rows.reduce((sum, row) => sum + row.event, 0)
  return { n: rows.length, events, rate: rows.length ? events / rows.length : undefined }
}

export function compare({ rows }: { rows: Resolved[] }) {
  const groups = [true, false].map((unequal) => {
    const subset = rows.filter((r) => r.unequal === unequal)
    const decline = frequency({ rows: subset.filter((r) => r.decline) })
    const other = frequency({ rows: subset.filter((r) => !r.decline) })
    const gap = decline.rate === undefined || other.rate === undefined ? undefined : decline.rate - other.rate
    return { unequal, decline, other, gap }
  })
  const [a, b] = groups
  const difference = a.gap === undefined || b.gap === undefined ? undefined : a.gap - b.gap
  return { groups, difference, ...frequency({ rows }) }
}

export function interval({ rows, by }: { rows: Resolved[]; by: 'iso' | 'target' }) {
  const keys = [...new Set(rows.map((r) => r[by]))]
  const { difference } = compare({ rows })
  if (keys.length < 2 || difference === undefined) return
  const estimates: number[] = []
  for (const key of keys) {
    const result = compare({ rows: rows.filter((r) => r[by] !== key) })
    if (result.difference === undefined) return
    estimates.push(result.difference)
  }
  const n = estimates.length
  const mean = estimates.reduce((a, b) => a + b, 0) / n
  const se = Math.sqrt(((n - 1) / n) * estimates.reduce((sum, v) => sum + (v - mean) ** 2, 0))
  return { low: difference - 1.96 * se, high: difference + 1.96 * se }
}

export function score({ rows, rule }: { rows: Scored[]; rule: Rule }) {
  if (!rows.length) throw Error('No observed outcomes for ' + rule)
  const mean = rows.reduce((sum, r) => sum + r[rule], 0) / rows.length
  const brier = rows.reduce((sum, r) => sum + (r[rule] - r.event) ** 2, 0) / rows.length
  return { ...frequency({ rows }), mean, brier }
}

export function calibration({ rows }: { rows: Scored[] }) {
  return [0, 1, 2, 5, 10, 20].flatMap((lower, i, edges) => {
    const upper = edges[i + 1] ?? 100
    const sample = rows.filter((r) => r.combined >= lower / 100 && (upper === 100 || r.combined < upper / 100))
    return sample.length ? [{ lower, upper, ...score({ rows: sample, rule: 'combined' }) }] : []
  })
}

export function evidence({ histories, countries }: Sources) {
  const header = [
    'measure',
    'iso3',
    'target',
    'power_t_minus_2',
    'median_power_t_minus_2',
    'real_gdp_per_capita_growth_pct_t_minus_1',
    ...[5, 4, 3, 2, 1].map((n) => 'deaths_t_minus_' + n),
    'deaths_t',
    'crossing_25',
    ...rules.map((rule) => 'rate_' + rule),
    'license',
    'sources_and_method',
  ]
  const lines = [header.join(',')]
  for (const measure of ['intra', 'nonstate'] as const) {
    const cases = eligible({ histories, countries, measure })
    const index = new Map(replay({ cases }).scored.map((row) => [row.iso + row.target, row]))
    for (const row of cases) {
      const { iso, target, power, median, growth, past, deaths } = row
      const result = index.get(iso + target)
      const event = past[4] < design.cutoff && deaths !== undefined ? Number(deaths >= design.cutoff) : undefined
      lines.push(
        [
          measure,
          iso,
          target,
          power,
          median,
          growth,
          ...past,
          deaths,
          event,
          ...rules.map((rule) => result?.[rule]),
          'CC BY-SA 4.0',
          'https://doomanalysis.com/conflict-test/#calculation',
        ].join(','),
      )
    }
  }
  return lines.join('\r\n') + '\r\n'
}
