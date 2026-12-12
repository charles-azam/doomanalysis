/** All masses in thousand metric tonnes, one grain per local marketing year. */
export type Grain = 'wheat' | 'maize' | 'rice'
export const grains: Grain[] = ['wheat', 'maize', 'rice']
export const grainNames: Record<Grain, string> = { wheat: 'Wheat', maize: 'Maize', rice: 'Rice, milled' }
export const eu27: string[] = [
  'AUT',
  'BEL',
  'BGR',
  'HRV',
  'CYP',
  'CZE',
  'DNK',
  'EST',
  'FIN',
  'FRA',
  'DEU',
  'GRC',
  'HUN',
  'IRL',
  'ITA',
  'LVA',
  'LTU',
  'LUX',
  'MLT',
  'NLD',
  'POL',
  'PRT',
  'ROU',
  'SVK',
  'SVN',
  'ESP',
  'SWE',
]
export function reserveArea({ iso }: { iso: string }) {
  return eu27.includes(iso) ? 'EU27' : iso
}

export type GrainBalance = {
  year: number
  opening: number
  production: number
  imports: number
  exports: number
  use: number
  closing: number
}
export type ReserveData = {
  countries: Record<string, Partial<Record<Grain, GrainBalance[]>>>
  names: Record<string, string>
  source: { release: string; retrieved: string; url: string; sha256: string; status: string }
}

type ReserveInputs = Omit<GrainBalance, 'year' | 'closing' | 'use'> & {
  demand: number
  target: number
  drawFraction?: number
}

/** Honour export commitments first. Count only net draws. No buffer can replace itself. */
export function reserveStep({ opening, production, imports, exports, demand, target, drawFraction = 1 }: ReserveInputs) {
  if (
    ![opening, production, imports, exports, demand, target, drawFraction].every((v) => v >= 0 && Number.isFinite(v)) ||
    drawFraction > 1
  )
    throw Error('Invalid grain flows or accessible stock fraction')
  const fresh = production + imports
  const release = Math.min(opening * drawFraction, Math.max(0, exports + demand - fresh))
  const available = fresh + release
  const shipped = Math.min(exports, available)
  const use = Math.min(demand, available - shipped)
  const addition = Math.max(0, fresh - (exports + demand))
  const closing = opening - release + addition
  const residual = opening + fresh - (shipped + use + closing)
  return {
    closing,
    use,
    release,
    addition,
    shortfall: demand - use,
    exports: shipped,
    unshipped: exports - shipped,
    restockNeed: Math.max(0, target - closing),
    residual,
  }
}

export const reserveProtocol = { first: 2000, last: 2024, fitThrough: 2017, window: 5, maxHorizon: 3 } as const
const consecutive = (rows: GrainBalance[]) =>
  rows.length === reserveProtocol.window && rows.every((r, i) => !i || r.year === rows[i - 1].year + 1)
const average = ({ rows, key }: { rows: GrainBalance[]; key: keyof GrainBalance }) =>
  rows.reduce((sum, row) => sum + row[key], 0) / rows.length

/** Estimate the persistence of harvest deviations. A zero mean gives no usable scale. */
export function fitRecovery({ data, grain, through }: { data: ReserveData; grain: Grain; through: number }) {
  let xx = 0,
    xy = 0,
    n = 0
  for (const country of Object.values(data.countries)) {
    const rows = country[grain] ?? []
    for (let i = reserveProtocol.window; i < rows.length; i++) {
      const current = rows[i]
      if (current.year > through) break
      const past = rows.slice(i - reserveProtocol.window, i)
      const previous = rows[i - 1]
      if (!consecutive(past) || current.year !== previous.year + 1) continue
      const mean = average({ rows: past, key: 'production' })
      if (!mean) continue
      const x = (previous.production - mean) / mean
      const y = (current.production - mean) / mean
      xx += x * x
      xy += x * y
      n++
    }
  }
  if (!xx) throw Error('Insufficient variation in prior harvests')
  return { persistence: Math.max(0, Math.min(1, xy / xx)), n, raw: xy / xx }
}

export function reservePath({
  history,
  persistence,
  cut = 0,
  duration = 1,
  drawFraction = 1,
  years = 5,
}: {
  history: GrainBalance[]
  persistence: number
  cut?: number
  duration?: number
  drawFraction?: number
  years?: number
}) {
  const past = history.slice(-reserveProtocol.window)
  if (
    !consecutive(past) ||
    ![cut, persistence].every((v) => v >= 0 && v <= 1) ||
    !Number.isInteger(years) ||
    years < 1 ||
    !Number.isInteger(duration) ||
    duration < 1
  )
    throw Error('Expected five consecutive grain balances and bounded assumptions')
  const last = past[past.length - 1]
  const normal = average({ rows: past, key: 'production' })
  const target = last.closing
  let opening = target,
    previous = last.production
  return Array.from({ length: years }, (_, i) => {
    const production = (normal + persistence * (previous - normal)) * (i < duration ? 1 - cut : 1)
    const result = reserveStep({
      opening,
      production,
      imports: last.imports,
      exports: last.exports,
      demand: last.use,
      target,
      drawFraction,
    })
    const row = { year: last.year + i + 1, opening, production, imports: last.imports, ...result }
    opening = row.closing
    previous = row.production
    return row
  })
}

type Quantity = 'production' | 'closing' | 'use'
type Measures = Pick<GrainBalance, Quantity>
export type ReserveCase = {
  iso: string
  grain: Grain
  origin: number
  horizon: number
  decline: boolean
  actual: Measures
  model: Measures
  repeat: Measures
  mean: Measures
  conditional: Measures
}

/** Coefficients frozen before testing. Each origin rolls forward without seeing realised inputs.
 * The separate diagnostic supplies actual harvests and trade to isolate the allocation rule. */
export function reserveReplay({ data, grain }: { data: ReserveData; grain: Grain }) {
  const fit = fitRecovery({ data, grain, through: reserveProtocol.fitThrough })
  const cases: ReserveCase[] = []
  const eligible = Array<number>(reserveProtocol.maxHorizon).fill(0)
  for (const [iso, country] of Object.entries(data.countries)) {
    const rows = country[grain] ?? []
    for (let i = reserveProtocol.window - 1; i < rows.length; i++) {
      const origin = rows[i]
      if (origin.year < reserveProtocol.fitThrough || origin.year >= reserveProtocol.last) continue
      const history = rows.slice(i + 1 - reserveProtocol.window, i + 1)
      if (!consecutive(history)) continue
      const path = reservePath({ history, persistence: fit.persistence, years: reserveProtocol.maxHorizon })
      const mean = {
        production: average({ rows: history, key: 'production' }),
        use: average({ rows: history, key: 'use' }),
        closing: average({ rows: history, key: 'closing' }),
      }
      const previous = rows[i - 1]
      const decline = previous.production > 0 && origin.production * 100 <= previous.production * 80
      let opening = origin.closing
      let resolved = true
      for (let h = 1; h <= reserveProtocol.maxHorizon && origin.year + h <= reserveProtocol.last; h++) {
        eligible[h - 1]++
        const actual = rows[i + h]
        if (!actual || actual.year !== origin.year + h) resolved = false
        if (!resolved) continue
        const conditional = reserveStep({
          opening,
          production: actual.production,
          imports: actual.imports,
          exports: actual.exports,
          demand: origin.use,
          target: origin.closing,
        })
        opening = conditional.closing
        cases.push({
          iso,
          grain,
          origin: origin.year,
          horizon: h,
          decline,
          actual,
          model: path[h - 1],
          repeat: origin,
          mean,
          conditional: { ...conditional, production: actual.production },
        })
      }
    }
  }
  return { fit, cases, eligible }
}

/** Weight by total observed mass. All forecasts use identical rows, including zero outcomes. */
export function reserveErrors({ cases, key }: { cases: ReserveCase[]; key: Quantity }) {
  const total = cases.reduce((sum, row) => sum + row.actual[key], 0)
  if (!total) return
  const error = (method: 'model' | 'repeat' | 'mean' | 'conditional') =>
    cases.reduce((sum, row) => sum + Math.abs(row[method][key] - row.actual[key]), 0) / total
  return {
    n: cases.length,
    total,
    model: error('model'),
    repeat: error('repeat'),
    mean: error('mean'),
    conditional: key === 'production' ? undefined : error('conditional'),
  }
}
