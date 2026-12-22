import { mapScale, type MagnitudeScale } from '../map-scale.ts'

export const peacekeepingSources = {
  book: 'https://doi.org/10.7910/DVN/QS5R6Z',
  file: 'https://dataverse.harvard.edu/api/access/datafile/6930631',
  study: 'https://burakgiray.com/research/ideational-commitment/',
  dates: 'https://research.un.org/en/docs/peacekeeping/pkodocs',
  series: 'https://www.unmissions.org/en/peacekeeping/troop-and-police-contributors',
  august:
    'https://monuc.unmissions.org/sites/default/files/2026-12/03-contributions_by_country_and_mission_-_missions_detailed_by_country_august_2026.pdf',
  november: 'https://unifil.unmissions.org/en/unifil-troop-contributing-countries',
}
type Members = Record<number, Record<string, number>>
export type Operation = { area: string; members: Members; zeros: Members }
export type Operations = Record<string, Operation>
export const rosterYears = Array.from({ length: 31 }, (_, i) => 1990 + i)
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const operationName = (name: string) =>
  name === 'UNAVEM' ? 'UNAVEM I–III' : name === 'UNOSOM' ? 'UNOSOM I–II' : name
export const missionLink = (name: string) => peacekeepingSources.dates + '#:~:text=' + encodeURIComponent(name)
export const missionScale: MagnitudeScale = (() => {
  const base = mapScale({ values: [12], unit: '%' })
  return { ...base, unit: 'Months', ticks: base.ticks.map((t) => ({ ...t, label: String(t.value) })) }
})()

// Month zero is January. A year is a 12-bit set of observed months.
// Distinguish an explicit zero from an unreported contributor.
function first(mask: number) {
  return months.findIndex((_, i) => Boolean(mask & (1 << i)))
}
function last(mask: number) {
  return months.findLastIndex((_, i) => Boolean(mask & (1 << i)))
}
export function monthCount(mask: number) {
  let count = 0
  for (let i = 0; i < 12; i++) if (mask & (1 << i)) count++
  return count
}
export function monthText(mask: number) {
  const spans: string[] = []
  for (let i = 0; i < 12; i++) {
    if (!(mask & (1 << i))) continue
    let j = i
    while (j < 11 && mask & (1 << (j + 1))) j++
    spans.push(months[i] + (j > i ? '–' + months[j] : ''))
    i = j
  }
  return spans.join(', ')
}
export function monthLabel(n: number) {
  return months[n % 12] + ' ' + Math.floor(n / 12)
}
export function rosterRecord({ mission, id, year }: { mission: Operation; id: string; year: number }) {
  const present = mission.members[year]?.[id]
  const zero = mission.zeros[year]?.[id]
  if (present == null && zero == null) return undefined
  return {
    count: monthCount(present ?? 0),
    mask: present ?? 0,
    zero: zero ?? 0,
    label: [present && monthText(present), zero && 'Zero reported in ' + monthText(zero)].filter(Boolean).join(' · '),
  }
}
export function filed({ mission, year }: { mission: Operation; year: number }) {
  return [mission.members[year], mission.zeros[year]].reduce(
    (union, record) => Object.values(record ?? {}).reduce((a, b) => a | b, union),
    0,
  )
}
export type Shared = {
  code: string
  area: string
  common: Record<number, number>
  first: number
  last: number
  count: number
}
export type Peacekeeping = { rows: Shared[]; byYear: Record<number, string[]>; latest?: number }
export function pairMissions({ book, id, partner }: { book: Operations; id: string; partner: string }): Peacekeeping {
  const rows: Shared[] = []
  const byYear: Record<number, string[]> = {}
  for (const [code, mission] of Object.entries(book)) {
    const common: Record<number, number> = {}
    let count = 0,
      from = Infinity,
      to = -Infinity
    for (const [key, people] of Object.entries(mission.members)) {
      const mask = (people[id] ?? 0) & (people[partner] ?? 0)
      if (!mask) continue
      const year = Number(key)
      common[year] = mask
      count += monthCount(mask)
      from = Math.min(from, year * 12 + first(mask))
      to = Math.max(to, year * 12 + last(mask))
      if (!byYear[year]) byYear[year] = []
      byYear[year].push(code)
    }
    if (count) rows.push({ code, area: mission.area, common, first: from, last: to, count })
  }
  rows.sort((a, b) => b.count - a.count || a.code.localeCompare(b.code))
  return { rows, byYear, latest: rows.length ? Math.max(...rows.map((r) => Math.floor(r.last / 12))) : undefined }
}

export function dutyLabel({ record, year }: { record: Peacekeeping; year: number }) {
  const operations = record.byYear[year]
  return operations
    ? operations.map(operationName).join(' · ')
    : year > 2020
      ? 'Ends Feb 2020'
      : year < 1990
        ? 'Starts Nov 1990'
        : 'No shared month recorded'
}

// Selected facts read directly from the UN reports. Their personnel counts
// are independent of the historical monthly presence series.
type Detail = { count: number; page: number }
type Snapshot = { operation: string; area: string; details: Record<string, Detail> }
export const highlights: Snapshot[] = [
  { operation: 'UNIFIL', area: 'Lebanon', details: { FRA: { count: 611, page: 13 }, DEU: { count: 186, page: 14 } } },
  {
    operation: 'MINURSO',
    area: 'Western Sahara',
    details: { FRA: { count: 2, page: 13 }, DEU: { count: 3, page: 14 } },
  },
  { operation: 'MONUSCO', area: 'DR Congo', details: { FRA: { count: 4, page: 13 }, DZA: { count: 1, page: 1 } } },
]
export function observedExamples({ id, partner }: { id: string; partner: string }) {
  return highlights.filter((r) => r.details[id] && r.details[partner])
}
