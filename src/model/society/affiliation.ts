import {
  faithNames,
  labelSets,
  placeLabels,
  type Faith,
  type NamedFaith,
} from '../../data/atlas/society/affiliation.ts'
import { unTable, type CensusBook } from './communities.ts'
import { figure, keyedScale, share } from './figures.ts'

export const archiveRoot = 'https://github.com/factbook/factbook.json'
export const archiveCredit =
  'https://www.cia.gov/stories/story/spotlighting-the-world-factbook-as-we-bid-a-fond-farewell/'
export type RecordSource = 'archive' | 'un'
export type ArchiveProfile = {
  url: string
  date?: string
  year?: number
  scope?: string
  omit?: string
  rows: [string, number | string][]
}
export type Archive = { version: string; profiles: Record<string, ArchiveProfile> }
export type Row = {
  name: string
  faith?: NamedFaith
  pct?: number
  count?: number
  bounded?: string
}
export type Profile = {
  date?: string
  year?: number
  scope?: string
  omit?: string
  href: string
  rows: Row[]
  base?: number
}
export type Affiliations = {
  version: string
  archive: Record<string, Profile>
  un: Record<string, Profile>
}

const lookup = new Map<string, NamedFaith>()
for (const key of Object.keys(labelSets) as NamedFaith[])
  for (const name of labelSets[key]) lookup.set(name.toLowerCase(), key)
// A country’s own reading of a label comes before the shared list.
const local = new Map<string, NamedFaith>()
for (const [place, groups] of Object.entries(placeLabels))
  for (const { faith, labels } of groups) for (const name of labels) local.set(place + '|' + name.toLowerCase(), faith)
export const family = ({ name, place }: { name: string; place: string }) =>
  local.get(place + '|' + name.toLowerCase()) ?? lookup.get(name.toLowerCase())
export function labelNotes({ place, selected, faith }: { place: string; selected: Row[]; faith: Faith }) {
  const names = selected.map((row) => row.name)
  return (placeLabels[place] ?? []).filter(
    (group) => group.faith === faith && group.labels.some((label) => names.includes(label)),
  )
}

// Numeric rows are a selection of named categories. Do not silently roll
// subgroups into totals already published in the same table.
const nested: Record<string, { total: string; children: string[] }> = {
  SGP: { total: 'Christian', children: ['Catholic', 'Other Christians'] },
  KOR: { total: 'Christian', children: ['Protestant', 'Catholic'] },
}
function nationalProfiles({ census }: { census: CensusBook }) {
  const profiles: Record<string, Profile> = {}
  for (const [id, place] of Object.entries(census)) {
    const report = place.religion?.[0]
    if (!report) continue
    const group = report.groups['00']
    const notes = [...group.notes, ...(group.basis?.[3] ?? [])]
    const scope = [...new Set(notes)].map((code) => report.notes[code]).join(' ')
    const base = group.basis?.[1]
    const rows = group.rows.map(([name, count]) => ({
      name,
      count,
      pct: share({ count, total: base }),
      faith: family({ name, place: id }),
    }))
    const record: Profile = { href: unTable('religion'), year: report.year, date: report.date, rows, base, scope }
    if (nested[id]) {
      const { total, children } = nested[id]
      const parent = rows.find((row) => row.name === total)
      const parts = rows.filter((row) => children.includes(row.name))
      if (!parent || parts.length !== children.length || parent.count !== parts.reduce((s, p) => s + p.count, 0))
        throw Error('Review nested religion groups in ' + id)
      record.rows = rows.filter((row) => !children.includes(row.name))
      record.scope = [scope, total + ' includes ' + children.join(' and ') + '.'].filter(Boolean).join(' ')
    }
    const sum = record.rows.reduce((total, row) => total + (row.pct ?? 0), 0)
    if (!base) record.omit = 'The source does not supply a denominator.'
    else if (id === 'NZL') record.omit = 'Multiple responses allowed.'
    else if (Math.abs(sum - 100) > 0.5)
      record.omit = 'These rows cover ' + figure({ value: sum, decimals: 1, suffix: '%' }) + ' of the base.'
    profiles[id] = record
  }
  return profiles
}

export function affiliations({ census, archive }: { census: CensusBook; archive: Archive }): Affiliations {
  const result: Affiliations = { version: archive.version, archive: {}, un: nationalProfiles({ census }) }
  for (const [id, record] of Object.entries(archive.profiles)) {
    const { url, rows, ...rest } = record
    result.archive[id] = {
      ...rest,
      href: archiveRoot + '/blob/' + archive.version + '/' + url,
      rows: rows.map(([name, point]) =>
        typeof point === 'number'
          ? { name, faith: family({ name, place: id }), pct: point }
          : { name, faith: family({ name, place: id }), bounded: point + '%' },
      ),
    }
  }
  return result
}

export type FaithFilter = { faith: Faith; source: RecordSource; since: number; counts: boolean }
export const dates = [0, 2010, 2015, 2020]
export function faithFilter(query: URLSearchParams): FaithFilter {
  const faith = (Object.keys(faithNames) as Faith[]).find((key) => key === query.get('faith')) ?? 'largest'
  const source = query.get('faithSource') === 'un' ? 'un' : 'archive'
  const since = dates.find((d) => String(d) === query.get('since')) ?? 0
  return { faith, source, since, counts: source === 'un' && query.get('faithUnit') === 'count' }
}

export type Subtotal = {
  selected: Row[]
  name: string
  value?: number
  count?: number
  pct?: number
  reason?: string
}

function couldExceed({ bounded, point }: { bounded?: string; point: number }) {
  if (!bounded) return false
  if (bounded.startsWith('<')) return Number(bounded.slice(1, -1)) > point
  const ends = bounded.match(/-(\d+(?:\.\d+)?)%$/)
  if (ends) return Number(ends[1]) >= point
  return true
}

export function subtotal({ profile, filter }: { profile?: Profile; filter: FaithFilter }): Subtotal {
  const { faith, since, counts } = filter
  const blank = { selected: [], name: faithNames[faith] }
  if (!profile) return { ...blank, reason: 'No entry in this source.' }
  if (profile.omit) return { ...blank, reason: profile.omit }
  if (!profile.year || profile.year < since) return { ...blank, reason: 'Outside the selected dates.' }
  const { rows } = profile
  let selected = rows.filter((row) => row.faith === faith)
  let name = blank.name
  if (faith === 'largest') {
    const leader = rows.filter((row) => row.pct != null).sort((a, b) => b.pct! - a.pct!)[0]
    if (!leader || rows.some((row) => couldExceed({ bounded: row.bounded, point: leader.pct! })))
      return { ...blank, reason: 'No exact figure for the largest row.' }
    selected = [leader]
    name = leader.name
  }
  if (!selected.length) return { ...blank, reason: 'No separate row for this selection.' }
  if (selected.some((row) => row.pct == null))
    return { ...blank, reason: 'A selected row gives only a bound or a range.' }
  const count = profile.base ? selected.reduce((sum, row) => sum + row.count!, 0) : undefined
  const pct = profile.base
    ? share({ count, total: profile.base })!
    : Number(selected.reduce((sum, row) => sum + row.pct!, 0).toFixed(4))
  return { name, selected, pct, count, value: counts ? count : pct }
}

export function faithScale({ counts, faith }: FaithFilter) {
  if (counts) return keyedScale({ breaks: [0, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9], unit: 'People' })
  return keyedScale({
    breaks: faith === 'largest' ? [0, 20, 40, 60, 80, 100] : [0, 1, 5, 20, 50, 80, 100],
    unit: '% of base',
  })
}
