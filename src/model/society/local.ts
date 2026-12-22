import { divisions, localCountries } from '../../data/atlas/society/local.ts'
import { acsDivisions, localUSScope } from '../../data/atlas/society/us-local.ts'
import { indianScope, indiaDivisions } from '../../data/atlas/society/india-local.ts'
import { keyedScale, share } from './figures.ts'
import type { RegionalArea, RegionalSheet } from './regions.ts'

export type LocalBoundaries = Pick<RegionalSheet, 'labels'> & { areas: Omit<RegionalArea, 'values'>[] }

export type LocalSheet = {
  labels: string[]
  strata: string[]
  rows: Record<string, (number | null)[][]>
  quality?: Record<string, [number, boolean]>
  annual?: boolean
  precision?: {
    relative: boolean
    margins: Record<string, (number | null)[][]>
    caution: Record<string, number[][]>
  }
}
export type LocalBook = Record<string, LocalSheet>
export function divisionQuery({
  division,
  view,
  book,
}: {
  division: string
  view: ReturnType<typeof localView>
  book: LocalBook
}) {
  const { topic, group, base, scope, sheet } = view
  const acs = Object.hasOwn(acsDivisions, scope)
  const shared = (acs || Object.hasOwn(indiaDivisions, scope)) && Object.hasOwn(divisions[division].topics, topic)
  const next = {
    division,
    district: (division === 'usa' || division === 'ind') && division !== scope ? scope.slice(2) : null,
    localTopic: shared ? topic : acs ? null : topic,
    localGroup: shared ? group : null,
    localBase: shared ? base : null,
  }
  // Only carry a state-only detailed language to a county map if the survey uses the same label.
  if (scope === 'usa' && topic === 'detail') {
    const index = book.language.labels.indexOf(sheet.labels[group])
    if (index > 0) return { ...next, localTopic: 'language', localGroup: index }
  }
  if (scope === 'usa' && topic === 'fluency') {
    const index = book.english.strata.indexOf(sheet.strata[base])
    if (index >= 0) return { ...next, localTopic: 'english', localBase: index, localGroup: group }
  }
  return next
}
export function localScope({ id, query }: { id: string; query: URLSearchParams }) {
  const options = localCountries[id] ?? []
  // The Indian population survey and historical census have different boundaries.
  const district = query.get('district') ?? (id === 'IND' ? '' : query.get('area')?.split('.')[1]) ?? ''
  const preferred =
    id === 'GBR'
      ? district.startsWith('N')
        ? 'ni'
        : district.startsWith('S')
          ? 'sc'
          : 'ew'
      : id === 'USA'
        ? localUSScope({ district })
        : id === 'IND'
          ? indianScope({ district })
          : ''
  const scope = options.find((k) => k === query.get('division')) ?? options.find((k) => k === preferred) ?? options[0]
  return { scope, options, district }
}

export function localLabel({ label }: { label: string }) {
  return label
    .replace(/^Multi-person household: /, '')
    .replace(/ \(household may include.*$/, '')
    .replace(/ \(at least one person has stated.*$/, '')
    .replace(/^Main language is not English \(English or Welsh in Wales\): /, '')
    .replace(/^Main language is not English: /, '')
    .replace(/ \(whether or not also different identities between generations\)$/, '')
}

export function localValue({
  sheet,
  area,
  base,
  group,
  count,
}: {
  sheet: LocalSheet
  area: string
  base: number
  group: number
  count: boolean
}) {
  const cells = sheet.rows[area]?.[base]
  const n = cells?.[group] ?? undefined
  const total = cells?.[0] ?? undefined
  const pct = share({ count: n, total })
  const margin = sheet.precision?.margins[area]?.[base]?.[group] ?? undefined
  const caution = sheet.precision?.caution[area]?.[base] ?? []
  return {
    n,
    total,
    pct,
    value: count ? n : pct,
    margin,
    caution: caution.includes(group) || caution.includes(0),
    national: area === 'total',
  }
}

export function localScale({
  sheet,
  group,
  count,
  households,
}: {
  sheet: LocalSheet
  group: number
  count: boolean
  households: boolean
}) {
  // Hold the legend constant across age bands and answer bases.
  const all = Object.entries(sheet.rows)
    .filter(([id]) => id !== 'total')
    .flatMap(([, series]) => series)
  const values = all.flatMap((v) =>
    v[group] == null ? [] : [count ? v[group] : (share({ count: v[group], total: v[0] }) ?? 0)],
  )
  const peak = Math.max(0, ...values),
    floor = Math.min(100, ...values)
  if (count)
    return keyedScale({
      unit: households ? 'households' : 'people',
      breaks:
        peak > 200000
          ? [0, 1000, 10000, 50000, 100000, 500000, 1000000]
          : peak > 15000
            ? [0, 100, 1000, 5000, 10000, 25000, 100000]
            : peak > 500
              ? [0, 25, 100, 500, 1000, 5000, 15000]
              : [0, 5, 20, 50, 100, 250, 500],
    })
  return keyedScale({
    unit: households ? '% of households' : '% of group',
    breaks:
      floor > 25 && peak < 73
        ? [0, 30, 40, 45, 50, 55, 60, 75]
        : floor > 30
          ? [0, 50, 80, 90, 95, 98, 100]
          : peak > 55
            ? [0, 5, 15, 30, 50, 75, 100]
            : peak > 15
              ? [0, 1, 3, 7, 15, 30, 60]
              : peak > 3
                ? [0, 0.2, 0.5, 1, 3, 7, 15]
                : peak > 0.5
                  ? [0, 0.05, 0.1, 0.25, 0.5, 1, 3]
                  : peak > 0.08
                    ? [0, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5]
                    : [0, 0.005, 0.01, 0.025, 0.05, 0.1],
  })
}

export function localView({
  scope,
  query,
  book,
  regions,
  district,
}: {
  scope: string
  query: URLSearchParams
  book: LocalBook
  regions: LocalBoundaries
  district: string
}) {
  const config = divisions[scope]
  const topics = Object.keys(config.topics)
  const topic = topics.find((k) => k === query.get('localTopic')) ?? topics[0]
  const measure = config.topics[topic]
  const sheet = book[topic]
  const groupOptions = sheet.labels.map((label, i) => ({ label, short: localLabel({ label }), i })).slice(1)
  const base = Math.max(
    0,
    sheet.strata.findIndex((v, i) =>
      sheet.annual ? v === query.get('localYear') : String(i) === query.get('localBase'),
    ),
  )
  const groups = groupOptions.filter(({ i }) => sheet.rows.total[base][i] != null)
  const selected =
    groups.find((c) => String(c.i) === query.get('localGroup')) ?? groups.find((c) => c.i === measure.main) ?? groups[0]
  const group = selected.i
  const households = topic.endsWith('House')
  const count = query.get('localUnit') === 'count'
  const value = (area: string, k = group, at = base) => localValue({ sheet, area, base: at, group: k, count })
  const rows = regions.areas
    .filter((a) => sheet.rows[a.id])
    .map((area) => ({
      area: { values: [], ...area },
      ...value(area.id),
    }))
  const place =
    rows.find((r) => r.area.id === district) ??
    rows.reduce((best, row) => ((best.total ?? 0) >= (row.total ?? 0) ? best : row))
  const national = value('total')
  const scale = localScale({ sheet, group, count, households })
  return {
    config,
    scope,
    topics,
    topic,
    measure,
    base,
    year: sheet.annual ? Number(sheet.strata[base]) : config.date,
    sheet,
    groups,
    group,
    selected,
    count,
    households,
    value,
    rows,
    place,
    national,
    scale,
  }
}
