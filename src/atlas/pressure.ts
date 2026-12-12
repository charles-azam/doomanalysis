import { countries, load } from './data.ts'
import { changeAt, type SupplyHistory } from './supply-test.ts'
import { origins, society, logistic } from './society.ts'

export const targets = [2020, 2021, 2022, 2023, 2024, 2025]
export const specifications = ['pooled', 'political', 'economic', 'food', 'interaction'] as const
export type Spec = (typeof specifications)[number]
export const names: Record<Spec, string> = {
  pooled: 'Prior frequency',
  political: 'Political history',
  economic: '+ GDP and prices',
  food: '+ Food supply loss',
  interaction: '+ Links with elite opposition',
}
export function pressureSample() {
  const food = load<SupplyHistory>('supply-history')
  return origins({ panel: society, study: 'revised', version: 16 }).flatMap((r) => {
    const { iso, target } = r
    if (target < 2014 || target > 2025 || !food.countries[iso]) return []
    const year = target - 3
    const supply = changeAt({ series: food.countries[iso].series, year })
    const growth = countries[iso]?.series.gdp_per_capita_growth?.find(([y]) => y === year)?.[1]
    const inflation = countries[iso]?.series.inflation?.find(([y]) => y === year)?.[1]
    if (!supply || growth === undefined || inflation === undefined) return []
    const actual = society[iso].find((v) => v.year === target)?.activity
    const event = actual === undefined ? undefined : Number(actual >= 3)
    return [{ ...r, supply, growth, inflation, event }]
  })
}
type Case = ReturnType<typeof pressureSample>[number]
function features(r: Case, spec: Spec) {
  const political = [...r.history, ...r.social, ...r.elite]
  if (spec === 'political') return political
  const economic = [...political, Math.asinh(r.growth), Math.asinh(r.inflation)]
  if (spec === 'economic') return economic
  const decline = Math.max(0, -100 * r.supply.change)
  return spec === 'food' ? [...economic, decline] : [...economic, decline, ...r.elite.map((x) => x * decline)]
}
export function replayPressure({ sample }: { sample: Case[] }) {
  return targets.flatMap((target) => {
    const train = sample.filter((r) => r.target <= target - 2 && r.event !== undefined)
    const events = train.map((r) => r.event!)
    const rate = events.reduce((a: number, b) => a + b, 0) / events.length
    const rules = specifications.map((spec) => {
      if (spec === 'pooled') return { spec, estimate: () => rate }
      const fit = logistic({ features: train.map((r) => features(r, spec)), events })
      return { spec, estimate: (r: Case) => fit.predict(features(r, spec)) }
    })
    return sample
      .filter((r) => r.target === target)
      .map((r) => ({
        ...r,
        train: events.length,
        p: Object.fromEntries(rules.map(({ spec, estimate }) => [spec, estimate(r)])) as Record<Spec, number>,
      }))
  })
}
export type Attempt = ReturnType<typeof replayPressure>[number]
export type Observation = Attempt & { event: number }
export const known = (r: Attempt): r is Observation => r.event !== undefined
const loss = (r: Observation, k: Spec) => (r.event - r.p[k]) ** 2
export const brier = (rows: Observation[], spec: Spec) => rows.reduce((total, row) => total + loss(row, spec), 0) / rows.length
export function improvement({ rows, period = false }: { rows: Observation[]; period?: boolean }) {
  const delta = brier(rows, 'economic') - brier(rows, 'interaction')
  const totals = new Map<string, number>()
  for (const r of rows) {
    const group = period ? String(Math.floor(r.target / 2)) : r.iso
    totals.set(group, (totals.get(group) ?? 0) + loss(r, 'economic') - loss(r, 'interaction') - delta)
  }
  const n = totals.size
  if (n < 2) throw Error('Too few groups')
  const se = Math.sqrt(([...totals.values()].reduce((s, z) => s + z * z, 0) * n) / (n - 1)) / rows.length
  return { n, delta, se, low: delta - 1.96 * se, high: delta + 1.96 * se }
}
export function severeCases({ attempts }: { attempts: Attempt[] }) {
  const data = load<SupplyHistory>('supply-history')
  return Object.entries(data.countries)
    .flatMap(([iso, area]) =>
      targets.flatMap((target) => {
        const year = target - 3
        const supply = changeAt({ series: area.series, year })
        if (!supply?.event) return []
        const trial = attempts.find((r) => r.target === target && r.iso === iso)
        const v = society[iso]?.find((r) => r.year === target)?.activity
        const reason = trial ? (known(trial) ? 'Scored' : 'No outcome') : 'Incomplete inputs'
        return [{ iso, name: area.name, target, year, supply, v, reason }]
      }),
    )
    .sort((a, b) => a.year - b.year || a.iso.localeCompare(b.iso))
}
