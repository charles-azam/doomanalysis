import { countries, load } from './data.ts'

type Packed = Record<string, (number | null)[][]>
export const { panels, fields, extra, campaigns, commits, license } = load<{
  panels: Record<number, Packed>
  fields: string[]
  extra: string[]
  campaigns: Record<string, [number, number, string][]>
  commits: Record<number, string>
  license: string
}>('society')

export type SocietyYear = {
  year: number
  activity?: number
  level?: number
  low?: number
  high?: number
  n?: number
  party?: number
  business?: number
  opponents?: number
  power?: number
  powerN?: number
  polarization?: number
  polarizationN?: number
  mobilization?: number
  mobilizationN?: number
}
export type Society = Record<string, SocietyYear[]>

function unpack({ panel }: { panel: Packed }): Society {
  const keys = [...fields, ...extra]
  return Object.fromEntries(
    Object.entries(panel).map(([iso, rows]) => [
      iso,
      rows.map(([year, ...values]) => ({
        year: year!,
        ...Object.fromEntries(values.flatMap((v, i) => (v === null ? [] : [[keys[i], v]]))),
      })),
    ]),
  )
}

export const society = unpack({ panel: panels[16] })

export type Study = 'revised' | 'archive' | 'gap' | 'economy' | 'campaign'
export const rules = ['repeat', 'pooled', 'transition', 'history', 'elite', 'social', 'full', 'economic'] as const
export type Rule = (typeof rules)[number]
export type Origin = {
  iso: string
  target: number
  version: number
  study: Study
  category: number
  repeat: number
  lowHistory: boolean
  history: number[]
  elite: number[]
  social: number[]
  economic: number[]
}
type Resolved = Origin & { event: number }
export type Unresolved = Origin & Pick<Prediction, 'p' | 'train' | 'cutoff'>
export type Prediction = Resolved & {
  p: Record<Exclude<Rule, 'economic'>, number> & { economic?: number }
  train: number
  cutoff: number
  quietBefore?: boolean
  uncertain?: boolean
}

export function origins({ panel, version, study }: { panel: Society; version: number; study: Study }) {
  const cases: Origin[] = []
  for (const [iso, rows] of Object.entries(panel)) {
    const lookup = new Map(rows.map((row) => [row.year, row]))
    const movements = campaigns[iso]
    const gdp = new Map(countries[iso]?.series.gdp_per_capita_growth)
    const cpi = new Map(countries[iso]?.series.inflation)
    for (const current of rows) {
      const { year, activity, level, power, polarization, mobilization } = current
      const prior = lookup.get(year - 1),
        earlier = lookup.get(year - 2)
      if (
        level === undefined ||
        activity === undefined ||
        prior?.activity === undefined ||
        prior.level === undefined ||
        earlier?.activity === undefined ||
        earlier.level === undefined ||
        power === undefined ||
        polarization === undefined ||
        mobilization === undefined ||
        prior.party === undefined ||
        prior.business === undefined
      )
        continue
      const history = [level, prior.level, earlier.level]
      const lowHistory = [activity, prior.activity, earlier.activity].every((a) => a < 3)
      let category = activity
      let repeat = Number(activity >= 3)
      if (study === 'campaign') {
        if (!movements) continue
        const lagged = [year, year - 1, year - 2].map((y) => Number(movements.some(([start]) => start === y)))
        history.push(...lagged)
        repeat = category = lagged[0]
      }
      const economic: number[] = []
      if (study === 'economy') {
        const growth = gdp.get(year),
          prices = cpi.get(year)
        if (growth === undefined || prices === undefined) continue
        economic.push(Math.asinh(growth), Math.asinh(prices))
      }
      cases.push({
        iso,
        study,
        version,
        target: year + 2,
        category,
        repeat,
        lowHistory,
        history,
        elite: [prior.party, prior.business],
        social: [mobilization, power, polarization],
        economic,
      })
    }
  }
  return cases
}

const mean = (v: number[]) => v.reduce((sum, x) => sum + x, 0) / v.length

// Cholesky solve for the positive definite penalized information matrix.
function solve({ a, b }: { a: number[][]; b: number[] }) {
  for (let i = 0; i < b.length; i++) {
    for (let j = 0; j <= i; j++) {
      let v = a[i][j]
      for (let k = 0; k < j; k++) v -= a[i][k] * a[j][k]
      a[i][j] = i === j ? Math.sqrt(v) : v / a[j][j]
    }
    for (let j = 0; j < i; j++) b[i] -= a[i][j] * b[j]
    b[i] /= a[i][i]
  }
  for (let i = b.length - 1; i >= 0; i--) {
    for (let j = i + 1; j < b.length; j++) b[i] -= a[j][i] * b[j]
    b[i] /= a[i][i]
  }
  return b
}

export function logistic({ features, events }: { features: number[][]; events: number[] }) {
  if (!features.length || features.length !== events.length || !events.includes(1) || !events.includes(0))
    throw Error('A binary training sample with both outcomes is required')
  const center = features[0].map((_, i) => mean(features.map((x) => x[i])))
  const scale = center.map((v, i) => Math.sqrt(mean(features.map((x) => (x[i] - v) ** 2))) || 1)
  const standardize = (x: number[]) => [1, ...x.map((v, i) => (v - center[i]) / scale[i])]
  const X = features.map(standardize)
  const slopes = X[0].map(() => 0)
  const probability = (x: number[]) => {
    let logit = 0
    for (let j = 0; j < x.length; j++) logit += x[j] * slopes[j]
    return 1 / (1 + Math.exp(-logit))
  }
  // Unit L2 penalty on standardized slopes only. The intercept is free.
  for (let step = 0; step < 50; step++) {
    const b = slopes.map((v, j) => (j ? -v : 0))
    const a = slopes.map((_, j) => slopes.map((_, k) => Number(j === k && j > 0)))
    for (let r = 0; r < X.length; r++) {
      const x = X[r],
        p = probability(x)
      for (let j = 0; j < b.length; j++) {
        b[j] += (events[r] - p) * x[j]
        const w = p * (1 - p) * x[j]
        for (let k = 0; k <= j; k++) a[j][k] += w * x[k]
      }
    }
    const change = solve({ a, b })
    for (let j = 0; j < slopes.length; j++) slopes[j] += change[j]
    if (Math.max(...change.map(Math.abs)) < 1e-9)
      return { center, scale, slopes, predict: (x: number[]) => probability(standardize(x)) }
  }
  throw Error('Society fit failed to converge')
}

type Spec = 'history' | 'elite' | 'social' | 'full' | 'economic'
function vector({ row, spec }: { row: Origin; spec: Spec }) {
  return [
    ...row.history,
    ...(spec === 'social' || spec === 'full' || spec === 'economic' ? row.social : []),
    ...(spec === 'elite' || spec === 'full' || spec === 'economic' ? row.elite : []),
    ...(spec === 'economic' ? row.economic : []),
  ]
}

export function fit({ train }: { train: Resolved[] }) {
  const events = train.map((row) => row.event)
  const pooled = mean(events)
  const transitions = new Map(
    [...new Set(train.map((c) => c.category))].map((category) => [
      category,
      mean(train.filter((c) => c.category === category).map((c) => c.event)),
    ]),
  )
  const model = (spec: Spec) => {
    const m = logistic({ features: train.map((row) => vector({ row, spec })), events })
    return (row: Origin) => m.predict(vector({ row, spec }))
  }
  const history = model('history'),
    elite = model('elite'),
    social = model('social'),
    full = model('full')
  const economic = train[0].economic.length ? model('economic') : undefined
  return (row: Origin) => ({
    repeat: row.repeat,
    pooled,
    transition: transitions.get(row.category) ?? pooled,
    history: history(row),
    elite: elite(row),
    social: social(row),
    full: full(row),
    economic: economic?.(row),
  })
}

function outcome({ row, panel }: { row: Origin; panel: Society }) {
  if (row.study === 'campaign')
    return row.target > 2018 ? undefined : Number(campaigns[row.iso].some(([start]) => start === row.target))
  const activity = panel[row.iso]?.find((r) => r.year === row.target)?.activity
  return activity === undefined ? undefined : Number(activity >= 3)
}

export function testYear({
  panel,
  resolution,
  candidates,
  year,
  gap,
}: {
  panel: Society
  resolution: Society
  candidates: Origin[]
  year: number
  gap: boolean
}) {
  const cutoff = year - (gap ? 5 : 2)
  const train: Resolved[] = []
  for (const row of candidates) {
    if (row.target > cutoff) continue
    const event = outcome({ row, panel })
    if (event !== undefined) train.push({ ...row, event })
  }
  const predict = fit({ train })
  const scored: Prediction[] = []
  const missing: Unresolved[] = []
  for (const row of candidates) {
    if (row.target !== year || (gap && !row.lowHistory)) continue
    const p = predict(row)
    const event = outcome({ row, panel: resolution })
    if (event === undefined) {
      missing.push({ ...row, p, train: train.length, cutoff })
      continue
    }
    // Outcome-only diagnostics. Neither condition affects fitting or scoring eligibility.
    const result = resolution[row.iso].find((r) => r.year === year)
    const before = resolution[row.iso].find((r) => r.year === year - 1)?.activity
    const quietBefore = before === undefined ? undefined : before < 3
    const uncertain =
      result?.low === undefined || result.high === undefined ? undefined : result.low < 3 && result.high >= 3
    scored.push({ ...row, cutoff, train: train.length, event, p, quietBefore, uncertain })
  }
  return { scored, missing }
}

export function evaluate({ study }: { study: Study }) {
  const scored: Prediction[] = []
  const missing: Unresolved[] = []
  const revised = study === 'archive' ? [] : origins({ panel: society, version: 16, study })
  for (let year = study === 'archive' ? 2022 : 2006; year <= (study === 'campaign' ? 2018 : 2025); year++) {
    const version = year - 2011
    const panel = study === 'archive' ? unpack({ panel: panels[version] }) : society
    const resolution = study === 'archive' ? unpack({ panel: panels[version + 2] }) : society
    const candidates = study === 'archive' ? origins({ panel, version, study }) : revised
    const test = testYear({ panel, resolution, candidates, year, gap: study === 'gap' })
    scored.push(...test.scored)
    missing.push(...test.missing)
  }
  return { scored, missing }
}

function read(row: Prediction, rule: Rule) {
  const p = row.p[rule]
  if (p === undefined || !Number.isFinite(p)) throw Error('Rule outside test sample')
  return p
}
const loss = (row: Prediction, rule: Rule) => (read(row, rule) - row.event) ** 2
export function score({ rows, rule }: { rows: Prediction[]; rule: Rule }) {
  if (!rows.length) throw Error('No eligible observations')
  return {
    n: rows.length,
    events: rows.reduce((s, row) => s + row.event, 0),
    expected: mean(rows.map((row) => read(row, rule))),
    observed: mean(rows.map((row) => row.event)),
    brier: mean(rows.map((row) => loss(row, rule))),
  }
}

export function interval({
  rows,
  base,
  candidate,
  group,
}: {
  rows: Prediction[]
  base: Rule
  candidate: Rule
  group: 'country' | 'period'
}) {
  const changes = rows.map((r) => loss(r, base) - loss(r, candidate))
  const delta = mean(changes)
  const sums = new Map<string, number>()
  rows.forEach((r, i) => {
    const key = group === 'country' ? r.iso : String(Math.floor(r.target / 2))
    sums.set(key, (sums.get(key) ?? 0) + changes[i] - delta)
  })
  const n = sums.size
  if (n < 2) throw Error('At least two clusters required')
  const se = Math.sqrt((n / (n - 1)) * [...sums.values()].reduce((s, v) => s + v * v, 0)) / rows.length
  return { n, delta, se, low: delta - 1.96 * se, high: delta + 1.96 * se }
}

export function calibration({ rows, rule }: { rows: Prediction[]; rule: Rule }) {
  const edges = [0, 0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 1]
  return edges.slice(1).map((max, i) => {
    const min = edges[i]
    const band = rows.filter((r) => read(r, rule) >= min && (max === 1 || read(r, rule) < max))
    return { min, max, values: band.length ? score({ rows: band, rule }) : undefined }
  })
}

export const studies: Study[] = ['revised', 'archive', 'gap', 'campaign', 'economy']
export function countryYears({ iso }: { iso: string }) {
  const records = new Map(society[iso].map((r) => [r.year, r]))
  const growth = new Map(countries[iso].series.gdp_per_capita_growth)
  const prices = new Map(countries[iso].series.inflation)
  return Array.from({ length: 37 }, (_, i) => {
    const year = 1989 + i
    const row: SocietyYear = records.get(year) ?? { year }
    return { ...row, growth: growth.get(year), prices: prices.get(year) }
  })
}
