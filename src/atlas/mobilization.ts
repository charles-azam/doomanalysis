import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { commits, extra, fields, logistic, panels } from './society.ts'

export const categories = ['Minimal', 'Low', 'Modest', 'High', 'Very high']
export const rules = ['transition', 'pooled', 'repeat', 'history'] as const
export type Rule = (typeof rules)[number]
export type Activity = { year: number; category?: number; level?: number; low?: number; high?: number; n?: number }
export type Panel = Record<string, Activity[]>
type Origin = { iso: string; year: number; category: number; history: number[] }
export type Forecast = Origin & {
  version: number
  train: number
  totalHigh: number
  prior: number
  priorHigh: number
  p: Record<Rule, number>
}
export type Result = Forecast & { label: number; event?: number }
export type Scored = Result & { event: number }

function extract({ version }: { version: number }): Panel {
  const keys = [...fields, ...extra]
  return Object.fromEntries(Object.entries(panels[version]).map(([iso, rows]) => [
    iso,
    rows.flatMap(row => {
      const field = (name: string) => row[keys.indexOf(name) + 1] ?? undefined
      const category = field('activity'), level = field('level')
      if (category === undefined && level === undefined) return []
      return [{ year: row[0]!, category, level, low: field('low'), high: field('high'), n: field('n') }]
    }),
  ]))
}

export const versions = [11, 12, 13, 14, 15, 16]
export const inputs: Record<number, Panel> = Object.fromEntries(versions.map(version => [version, extract({ version })]))

// All fitted quantities, including the comparison regression, use just one vintage.
export function forecast({ panel, version, year }: { panel: Panel; version: number; year: number }): Forecast[] {
  const train: (Origin & { event: number })[] = []
  const pending: Origin[] = []
  for (const [iso, rows] of Object.entries(panel)) {
    const index = new Map(rows.filter(r => r.year <= year - 2).map(r => [r.year, r]))
    for (const [t, r] of index) {
      const one = index.get(t - 1), two = index.get(t - 2)
      if (r.category === undefined || one?.category === undefined || two?.category === undefined ||
        r.level === undefined || one.level === undefined || two.level === undefined) continue
      const row = { iso, year: t + 2, category: r.category, history: [r.level, one.level, two.level] }
      if (row.year === year) pending.push(row)
      const outcome = index.get(row.year)?.category
      if (outcome !== undefined) train.push({ ...row, event: Number(outcome >= 3) })
    }
  }
  const totalHigh = train.filter(r => r.event).length
  const byCategory = categories.map((_, c) => {
    const sample = train.filter(r => r.category === c)
    return { prior: sample.length, priorHigh: sample.filter(r => r.event).length }
  })
  const pooled = totalHigh / train.length
  const fit = logistic({ features: train.map(r => r.history), events: train.map(r => r.event) })
  return pending.map(row => {
    const { prior, priorHigh } = byCategory[row.category]
    const transition = prior ? priorHigh / prior : pooled
    return {
      ...row, version, train: train.length, totalHigh, prior, priorHigh,
      p: { transition, pooled, repeat: Number(row.category >= 3), history: fit.predict(row.history) },
    }
  })
}

export function resolve({ pending, panel, label }: { pending: Forecast[]; panel: Panel; label: number }): Result[] {
  return pending.map(row => {
    const outcome = panel[row.iso]?.find(r => r.year === row.year)?.category
    return { ...row, label, event: outcome === undefined ? undefined : Number(outcome >= 3) }
  })
}

export function backtest({ archive }: { archive: boolean }) {
  const rows: Result[] = []
  for (let year = archive ? 2022 : 2006; year <= 2025; year++) {
    const version = archive ? year - 2011 : 16
    const label = archive ? version + 2 : 16
    const pending = forecast({ panel: inputs[version], year, version })
    rows.push(...resolve({ pending, panel: inputs[label], label }))
  }
  return rows
}

export const known = (r: Result): r is Scored => r.event !== undefined
export function score({ rows, rule }: { rows: Scored[]; rule: Rule }) {
  if (!rows.length) throw Error('Empty test')
  return rows.reduce((s, r) => s + (r.p[rule] - r.event) ** 2, 0) / rows.length
}

export function reliability({ rows }: { rows: Scored[] }) {
  return categories.map((name, category) => {
    const sample = rows.filter(r => r.category === category)
    const n = sample.length
    const events = sample.filter(r => r.event).length
    return { name, category, n, events, places: new Set(sample.map(r => r.iso)).size,
      expected: n ? sample.reduce((s, r) => s + r.p.transition, 0) / n : undefined,
      actual: n ? events / n : undefined }
  })
}

// The gate is deliberately a test against two elementary benchmarks, not model selection by minimum loss.
export function qualifies({ rows }: { rows: Scored[] }) {
  const brier = score({ rows, rule: 'transition' })
  return brier < score({ rows, rule: 'pooled' }) && brier < score({ rows, rule: 'repeat' })
}

// Dispersion of the paired mean loss reduction, clustered by place or adjacent test-year pairs.
export function difference({ rows, rule, period }: { rows: Scored[]; rule: Rule; period: boolean }) {
  const gain = score({ rows, rule }) - score({ rows, rule: 'transition' })
  const sums = new Map<string, number>()
  for (const r of rows) {
    const key = period ? String(Math.floor(r.year / 2)) : r.iso
    const d = (r.p[rule] - r.event) ** 2 - (r.p.transition - r.event) ** 2
    sums.set(key, (sums.get(key) ?? 0) + d - gain)
  }
  const k = sums.size
  if (k < 2) throw Error('Too few groups')
  const se = Math.sqrt([...sums.values()].reduce((s, x) => s + x ** 2, 0) * k / (k - 1)) / rows.length
  return { gain, se, k }
}

export function issue() {
  if (![false, true].every(archive => qualifies({ rows: backtest({ archive }).filter(known) })))
    throw Error('Transition benchmark failed the release test')
  const panel = inputs[16]
  return {
    date: '2026-12-12', target: 2027, label: 18, rule: 'transition',
    variable: 'v2csantimv_ord', high: [3, 4], minimumExperts: 5,
    version: 16, commit: commits[16], sha256: createHash('sha256').update(JSON.stringify(panel)).digest('hex'),
    credit: 'Doom Analysis, derived from V-Dem v16 (CC BY-SA 4.0). https://doomanalysis.com/mobilization/#method',
    forecasts: forecast({ panel, year: 2027, version: 16 }),
  }
}
export type Register = ReturnType<typeof issue>
export const digest = '0a2e6fac7b1a9e17a151f81f8b2bbafa9496b4e39a48a36d0d870b77f59d42bf'
export function locked() {
  const raw = readFileSync('src/data/atlas/mobilization-2027.json', 'utf8')
  if (createHash('sha256').update(raw).digest('hex') !== digest) throw Error('Forecast register changed')
  return raw
}
export const register = () => JSON.parse(locked()) as Register

// Future input is a strict projection of the first v18 release. Never refit or add eligible places here.
export function settle({ text, version }: { text: string; version: number }) {
  const book = register()
  if (version !== book.label) throw Error('Expected the first V-Dem v18 release')
  const [header, ...lines] = text.trimEnd().split(/\r?\n/)
  if (header !== 'country_text_id,year,v2csantimv_ord,v2csantimv_nr') throw Error('Unexpected outcome columns')
  const panel: Panel = {}
  for (const line of lines) {
    const [iso, year, value, n, ...rest] = line.split(',')
    if (!/^[A-Z]{3}$/.test(iso) || year !== String(book.target) || rest.length ||
      !/^(?:NA|[0-4])$/.test(value) || !/^(?:NA|[0-9]+)$/.test(n) || Object.hasOwn(panel, iso))
      throw Error('Invalid or duplicate outcome ' + line)
    const category = value !== 'NA' && Number(n) >= book.minimumExperts ? Number(value) : undefined
    panel[iso] = [{ year: book.target, category }]
  }
  const rows = resolve({ pending: book.forecasts, panel, label: version })
  const scored = rows.filter(known)
  if (!scored.length) throw Error('No eligible outcomes')
  return {
    version, registerSha256: digest, outcomesSha256: createHash('sha256').update(text).digest('hex'),
    scored: scored.length, high: scored.filter(r => r.event).length,
    missing: rows.filter(r => !known(r)).map(r => r.iso),
    brier: Object.fromEntries(rules.map(rule => [rule, score({ rows: scored, rule })])),
    byCategory: reliability({ rows: scored }),
    calibration: Object.fromEntries(rules.map(rule => [rule, calibration({ rows: scored, rule })])),
    outcomes: rows.map(r => ({ iso: r.iso, event: r.event ?? null })),
  }
}

export function calibration({ rows, rule }: { rows: Scored[]; rule: Rule }) {
  const edges = [0, 0.01, 0.05, 0.2, 0.5, 0.8, 1]
  return edges.slice(1).map((upper, i) => {
    const lower = edges[i]
    const sample = rows.filter(r => r.p[rule] >= lower && (r.p[rule] < upper || upper === 1))
    const events = sample.filter(r => r.event).length
    return { lower, upper, n: sample.length, events,
      expected: sample.length ? sample.reduce((s,r) => s + r.p[rule], 0) / sample.length : undefined,
      actual: sample.length ? events / sample.length : undefined }
  })
}

export function missingBounds({ rows, rule }: { rows: Result[]; rule: Rule }) {
  let low = 0, high = 0
  for (const r of rows) {
    const values = (known(r) ? [r.event] : [0, 1]).map(e => (r.p[rule] - e) ** 2 - (r.p.transition - e) ** 2)
    low += Math.min(...values)
    high += Math.max(...values)
  }
  return { low: low / rows.length, high: high / rows.length }
}
