import { censusScope, latestScale, tableFacts, type CensusPanel, type CensusRecord, type Topic } from './communities.ts'
import { figure, keyedScale, share } from './figures.ts'

export type CensusUnit = 'year' | 'count' | 'share'
export type CensusMatch = {
  year?: number
  match: boolean
  count?: number
  base?: number
  share?: number
  scope?: string
  caution?: string
}
export function censusUnit({ label, query }: { label: string; query: URLSearchParams }): CensusUnit {
  if (!label) return 'year'
  const unit = query.get('censusUnit')
  return unit === 'share' || unit === 'year' ? unit : 'count'
}

// Keep one exact response, using the whole area and both sexes. No translation,
// synonym matching, sums of categories, or filling from an earlier return.
export function censusMatch({ panel, label }: { panel?: CensusPanel; label: string }): CensusMatch {
  if (!panel) return { match: false }
  const year = panel.dates[0]
  if (!label) return { year, match: true }
  const i = panel.labels.indexOf(label)
  if (i < 0) return { match: false }
  const data = panel.latest
  if (!data) return { year, match: true, caution: 'Several returns' }
  const { base, scope, caution } = data
  const count = data.household ? undefined : data.counts[i]
  const percentage = caution ? undefined : share({ count, total: base })
  return { year, match: true, scope, count, share: percentage, base: data.household ? undefined : base, caution }
}

export function censusHistory({
  reports,
  label,
  id,
  topic,
}: {
  reports: CensusRecord[]
  label: string
  id: string
  topic: Topic
}) {
  return reports.map((report) => {
    const group = report.groups['00']
    const facts = tableFacts({ group, id, topic, year: report.year })
    const row = group.rows.find(([name]) => name === label)
    const count = facts.household ? undefined : row?.[1]
    return {
      report,
      scope: censusScope({ report, topic }),
      count,
      base: facts.household ? undefined : facts.total,
      share: facts.caution ? undefined : share({ count, total: facts.denominator }),
      caution: row ? facts.caution : 'No exact row',
    }
  })
}

export function censusScale({ unit }: { unit: CensusUnit }) {
  if (unit === 'year') return latestScale()
  return unit === 'share'
    ? keyedScale({ breaks: [0, 0.1, 1, 5, 20, 50, 100], unit: '% of reported base' })
    : keyedScale({ breaks: [0, 1000, 10000, 100000, 1000000, 10000000, 100000000, 1000000000], unit: 'Reported count' })
}
export function censusValue({ unit, value }: { unit: CensusUnit; value?: number }) {
  if (value == null) return '—'
  if (unit === 'year') return String(value)
  return unit === 'share' ? figure({ value, decimals: 2, suffix: '%' }) : figure({ value, abbreviated: true })
}
