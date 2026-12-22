import { fuelSources as sources, type Hydrocarbons } from './fuels.ts'
import records from '../../data/atlas/resources/well-prices.json' with { type: 'json' }

export const releases = records.years
export const firstSurvey = records.first
type Price = { name: string; operate: number | null; drill: number | null; source: string }
const summary = ['All responses', 'Permian · all', 'Large firms', 'Small firms']

export function reportedPrices({ reports, year }: { reports: Hydrocarbons['dallas']; year: number }) {
  const release = releases.find((r) => r.year === year)
  const index = year - 2016
  if (!release && year !== 2016) return
  const groups: Price[] = reports.slice(0, 4).flatMap((record, i) => {
    const operate = record.operate[index],
      drill = record.drill[index]
    if (operate == null && drill == null) return []
    // Original survey and retrospective workbook disagree on operating expenses.
    if (year === 2016 && i === 0)
      return [{ name: summary[i], operate: firstSurvey.operate, drill, source: firstSurvey.source }]
    return [{ name: summary[i], operate, drill, source: sources.prices }]
  })
  const regional = release?.rows ?? firstSurvey.rows
  const rows = regional.map((r) => ({
    name: r.name,
    operate: r.operate.mean,
    drill: r.drill.mean,
    source: release?.source ?? sources.prices,
  }))
  return {
    prices: [...groups, ...rows],
    release,
    count: release && {
      operate: release.rows.reduce((s, r) => s + r.operate.n, 0),
      drill: release.rows.reduce((s, r) => s + r.drill.n, 0),
    },
  }
}
