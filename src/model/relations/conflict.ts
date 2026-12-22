import { mapScale, type MagnitudeScale } from '../map-scale.ts'

// Keep every year on one axis. A single extreme observation (Rwanda, 1994)
// otherwise makes tens and thousands of deaths nearly indistinguishable.
export function deathScale({ rate }: { rate: boolean }): MagnitudeScale {
  const ramp = mapScale({ values: [100], unit: '%' })
  const ticks = rate ? [0, 0.1, 1, 10, 100, 500] : [0, 10, 100, 1_000, 10_000, 100_000, 1_000_000]
  const step = rate ? 0.01 : 1
  const top = Math.log1p(ticks[ticks.length - 1] / step)
  const position = (v: number) => Math.min(1, Math.log1p(Math.max(0, v) / step) / top)
  return {
    unit: rate ? 'Per 100,000 · log' : 'Deaths · log',
    position,
    gradient: ramp.gradient,
    shade: (v?: number) => ramp.shade(v == null ? undefined : 100 * position(v)),
    ticks: ticks.map((value) => ({
      value,
      at: position(value),
      label: value.toLocaleString('en-US', { notation: 'compact' }),
    })),
  }
}

export const ucdp = {
  source: 'https://ucdp.uu.se/downloads/',
  deaths: 'https://ucdp.uu.se/downloads/organizedviolencecy/organizedviolencecy-261-csv.zip',
  events: 'https://ucdp.uu.se/downloads/ged/ged261-csv.zip',
  dyad: 'https://ucdp.uu.se/downloads/dyadic/ucdp-dyadic-261-csv.zip',
  support: 'https://ucdp.uu.se/downloads/extsup/ESD/ucdp-esd-ty-181.xlsx',
  agreements: 'https://ucdp.uu.se/downloads/peace/ucdp-peace-agreements-222.xlsx',
  actor: 'https://ucdp.uu.se/actor/',
  clash: 'https://ucdp.uu.se/conflict/',
  eventBook: 'https://ucdp.uu.se/downloads/ged/ged261.pdf',
  deathBook: 'https://ucdp.uu.se/downloads/organizedviolencecy/UCDP_OrganizedViolenceCY_Codebook_261.pdf',
  dyadBook: 'https://ucdp.uu.se/downloads/dyadic/ucdp-dyadic-261.pdf',
  supportBook: 'https://ucdp.uu.se/downloads/extsup/ESD/ucdp-esd-181.pdf',
  agreementBook: 'https://ucdp.uu.se/downloads/peace/ucdp-codebook-peace-agreements-221.pdf',
  population: 'https://data.worldbank.org/indicator/SP.POP.TOTL',
}

export type Total = [
  best: number,
  low: number,
  high: number,
  state: number,
  nonstate: number,
  oneSided: number,
  civilian: number,
  unknown: number,
  population: number | null,
]
export type Totals = Record<string, Record<number, Total>>
export type Incident = [
  type: 1 | 2 | 3,
  dyad: number,
  a: number,
  b: number,
  first: string,
  second: string,
  best: number,
  low: number,
  high: number,
  civil: number,
  unknown: number,
]
export type Events = Record<number, { actors: Incident[]; regions: [string, number][] }>

export type Campaign = {
  id: number
  conflict: number
  year: number
  type: 1 | 2 | 3 | 4
  first: string
  second: string
  aIds: number[]
  bIds: number[]
  a: string[]
  b: string[]
  aTroops: string[]
  bTroops: string[]
  location: string
  geo: string[]
  subject: string
  intensity: 1 | 2
}

export type Support = {
  id: number
  year: number
  location: string
  from: string
  to: string
  against: string
  fromId: number
  toId: number
  againstId: number
  source: string
  targets: string[]
  kinds: string
  coalition: string
}
export type Agreement = { id: number; date: string; name: string; signatories: string; text: string }
export type Actors = Record<number, [short: string, full: string]>
export type History = { campaigns: Campaign[]; support: Support[]; treaties: Agreement[]; actors: Actors }
export type Dossier = History & { events: Events }

export const measures = {
  deaths: 'All direct deaths',
  rate: 'Deaths per 100,000',
  state: 'State-based fighting',
  nonstate: 'Between non-state groups',
  target: 'Attacks on civilians',
  civil: 'Identified civilian deaths',
  unknown: 'Victim status unknown',
}
export type DeathKey = keyof typeof measures
const indexes = { deaths: 0, state: 3, nonstate: 4, target: 5, civil: 6, unknown: 7 } as const
export function deathValue({ key, row }: { key: DeathKey; row?: Total }) {
  if (!row) return
  if (key === 'rate') return row[8] ? (row[0] / row[8]) * 100_000 : undefined
  return row[indexes[key]]
}

export const kinds = ['', 'State-based', 'Non-state', 'One-sided']
export const campaignTypes = [
  '',
  'Outside a state’s territory',
  'Interstate',
  'Internal',
  'Internal with foreign troops',
]
export const aidKinds: Record<string, string> = {
  x: 'Troops',
  p: 'Troop presence',
  y: 'Infrastructure or joint operations',
  w: 'Weapons',
  m: 'Materiel and logistics',
  t: 'Training and expertise',
  f: 'Funding',
  i: 'Intelligence',
  l: 'Access to territory',
  o: 'Other',
  u: 'Unspecified',
}
export function aidLabels(kinds: string) {
  return Array.from(kinds, (key) => aidKinds[key]).join(' · ')
}

export function rangeLabel({ best, low, high }: { best: number; low: number; high: number }) {
  const f = (v: number) => v.toLocaleString('en-US')
  if (low > best || high < best) return 'Low ' + f(low) + ' · high ' + f(high) + '¹'
  return low === high ? 'Same low and high' : f(low) + '–' + f(high)
}

export function govt(name: string) {
  return name.replaceAll('Government of ', '')
}

export function actorName({ actors, id, name }: { actors: Actors; id: number; name: string }) {
  const alias = actors[id]
  // Names in older releases can differ. Keep the original in that case.
  return alias && alias[0] === name && alias[1] !== name ? alias[1] : name
}

export function stateRole({ id, row }: { id: string; row: Campaign }) {
  if (row.a.includes(id)) return 'a'
  if (row.b.includes(id)) return 'b'
  if (row.aTroops.includes(id)) return 'aTroops'
  if (row.bTroops.includes(id)) return 'bTroops'
  return undefined
}

export function roleLabel({ id, row }: { id: string; row: Campaign }) {
  const role = stateRole({ id, row })
  if (role === 'a' || role === 'b') return 'Primary party'
  if (role === 'aTroops' || role === 'bTroops') return 'Troops for ' + govt(role === 'aTroops' ? row.first : row.second)
  return row.geo.includes(id) ? 'Disputed authority or territory' : 'Territory at issue'
}

// Two states may be primary parties, members of the same mission, or listed
// on opposite sides in a conflict with many parties. A territory has no role
// as a government unless the record explicitly identifies one.
export function pairRole({ id, partner, row }: { id: string; partner: string; row: Campaign }) {
  const left = stateRole({ id, row }),
    right = stateRole({ id: partner, row })
  if (left && right) {
    if (left[0] === right[0]) return 'Same side'
    if (left.length === 1 && right.length === 1) return 'Opposing primary parties'
    return 'Opposite sides'
  }
  const inLocation = (place: string) => row.geo.includes(place) || (row.subject === 'Palestine' && place === 'PSE')
  if ((left && inLocation(partner)) || (right && inLocation(id))) return 'Territory at issue'
  return undefined
}

export function directAid({ row, id, partner }: { row: Support; id: string; partner: string }) {
  return (row.source === id && row.targets.includes(partner)) || (row.source === partner && row.targets.includes(id))
}

export function spans(years: number[]) {
  const sorted = [...new Set(years)].sort((a, b) => a - b)
  const periods: [number, number][] = []
  for (const year of sorted) {
    const prev = periods.at(-1)
    if (prev && prev[1] + 1 === year) prev[1] = year
    else periods.push([year, year])
  }
  return periods.map(([a, b]) => (a === b ? String(a) : a + '–' + b)).join(', ')
}

export function groupYears<T extends { year: number }>({ rows, key }: { rows: readonly T[]; key: (r: T) => string }) {
  const grouped = new Map<string, { key: string; row: T; years: number[]; records: T[] }>()
  for (const row of rows) {
    const group = key(row)
    const previous = grouped.get(group)
    if (!previous) grouped.set(group, { key: group, row, years: [row.year], records: [row] })
    else {
      previous.years.push(row.year)
      previous.records.push(row)
      if (row.year > previous.row.year) previous.row = row
    }
  }
  return [...grouped.values()].sort((a, b) => b.row.year - a.row.year)
}

export function aidGroups(rows: Support[]) {
  const grouped = groupYears({
    rows,
    key: (r) => [r.fromId, r.toId, r.againstId, r.kinds, r.location, r.coalition].join('|'),
  })
  for (const { records } of grouped) records.sort((a, b) => a.year - b.year)
  return grouped
}

export function archiveHref({ id, year, support }: { id: string; year: number; support?: number }) {
  const query = new URLSearchParams({ country: id, records: String(year) })
  if (year >= 1989) query.set('year', String(year))
  if (support != null) query.set('find', 'ESD ' + support)
  return '/societies/conflict/?' + query.toString() + '#records'
}

export function supportId(query: string) {
  const match = /^esd\s+(\d+)$/i.exec(query.trim())
  return match ? Number(match[1]) : undefined
}
