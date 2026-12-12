import { countries, load, places } from '../atlas/data.ts'
import { annualSupply, type SupplyHistory } from '../atlas/supply-test.ts'
import type { Measure, Plot } from './story.ts'

type Totals = Record<string, number>
export const exportsByYear = load<{
  release: string
  sha256: string
  years: Record<number, Record<string, Totals>>
}>('analogues')

export function exportPairs({ before, after }: { before: Totals; after: Totals }) {
  // Select before checking the later release. An absent exporter never makes room for rank 21.
  return Object.entries(before)
    .filter(([, value]) => value > 0)
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'en'))
    .slice(0, 20)
    .map(([iso, prior], index) => {
      const current = after[iso] > 0 ? after[iso] : undefined
      const change = current === undefined ? undefined : (100 * (current - prior)) / prior
      return { iso, rank: index + 1, prior, current, change }
    })
}

export function exportHistory({ code }: { code: string }) {
  const { years } = exportsByYear
  return [2023, 2024].map(year => ({
    year, rows: exportPairs({ before: years[year - 1][code], after: years[year][code] }),
  }))
}

function observedChanges({ measure }: { measure: Measure }) {
  if (measure === 'income') {
    return places.flatMap(({ iso }) =>
      (countries[iso].series.gdp_per_capita_growth ?? []).flatMap(([year, rate]) =>
        year >= 2011 && year <= 2024 ? [rate] : []))
  }
  if (measure === 'diet') {
    return annualSupply(load<SupplyHistory>('supply-history')).flatMap(({ changes }) =>
      changes.flatMap(({ year, prior, current }) => {
        if (year < 2011 || year > 2024) return []
        const before = Math.round(prior * 100)
        return [(100 * (Math.round(current * 100) - before)) / before]
      }))
  }
  return exportHistory({ code: measure }).flatMap(({ rows }) =>
    rows.flatMap(r => r.change === undefined ? [] : [r.change]))
}

export type Analogue = { events: number; n: number; label: string; period: string; unit: string }

/** Only the cutoff comes from a plot. No authored observation enters the historical sample. */
export function analogues({ plots }: { plots: Plot[] }): Record<string, Analogue> {
  const results: Record<string, Analogue> = {}
  const samples = new Map<Measure, number[]>()
  for (const plot of plots) {
    for (const [, , , , measure, change] of plot.scenes) {
      const key = measure + '@' + change
      if (results[key]) continue
      const sample = samples.get(measure) ?? observedChanges({ measure })
      if (!sample.length || !Number.isFinite(change)) throw Error('Invalid comparison ' + key)
      samples.set(measure, sample)
      const trade = measure !== 'income' && measure !== 'diet'
      const name = measure === 'income' ? 'Real GDP per person' :
        measure === 'diet' ? 'Dietary energy supply per person' : 'Export value'
      const direction = change === 0 ? 'flat or up' : (change > 0 ? 'up' : 'down') + ' ≥' + Math.abs(change) + '%'
      results[key] = {
        events: sample.filter(v => change < 0 ? v <= change : v >= change).length,
        n: sample.length,
        label: name + ' ' + direction + (trade ? ' · HS ' + measure : ''),
        period: trade ? '2022–2024' : '2011–2024',
        unit: trade ? 'exporter-years' : 'place-years',
      }
    }
  }
  return results
}
