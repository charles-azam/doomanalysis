import { keyedScale, figure } from '../society/figures.ts'
import {
  eu,
  periods,
  references,
  type Period,
  type RecordEntry,
  type Citation,
} from '../../data/atlas/relations/lebanon-history.ts'
import type { Total } from './conflict.ts'

export const sessions = [2018, 2022] as const
export type Session = (typeof sessions)[number]
// Select the election that supplied the chamber for the cabinets in the
// chronology. Before the first result here, keep the separate comparison.
export function ballotForYear({ year, fallback }: { year: number; fallback: Session }): Session {
  return year >= 2022 ? 2022 : year >= 2018 ? 2018 : fallback
}
export type List = {
  name: string
  arabic: string
  votes: number
  abroad: number
  seats: number
  page: number
  sponsors: string[]
}
export type Return = {
  page: number
  registered: number
  ballots: number
  invalid: number
  blank: number
  lists: List[]
}
export type District = {
  id: string
  label: string
  components: string
  quota: number[]
  returns: Record<Session, Return>
}
export type Local = {
  districts: District[]
  map: { view: string; beirut: string; paths: Record<string, string>; labels: Record<string, [number, number, number]> }
  refugees: Record<number, number>
  internal: Record<number, number>
  internalZeroFields: number[]
  displacementSource: {
    source: string
    terms: string
    license: string
    refugees: string
    internal: string
    adaptation: string
  }
}
export type Relationship = {
  from: string
  to: string
  directed?: boolean
  date: string
  year: number
  kind: string
  note: string
  source: Citation
  also?: Citation
  participants?: RecordEntry['participants']
  roster?: RecordEntry['roster']
  views?: RecordEntry['views']
  via?: 'support' | 'events' | 'dyad'
  observed?: number[]
  support?: { year: number; id: number; country: 'ISR' | 'LBN' }[]
  against?: string
  caution?: string
  details?: { year: number; best: number; low: number; high: number }[]
  eventPair?: number
  event?: number
}
export type LebanonBook = Local & {
  population: Record<number, number>
  deaths: Record<'LBN' | 'CHE', Record<number, Total>>
  names: Record<string, string>
  actorIds: Record<string, number>
  eventYears: number[]
  ties: Record<string, Relationship[]>
}
export const years = Array.from({ length: periods.at(-1)!.last - periods[0].first + 1 }, (_, i) => i + periods[0].first)
export const includesYear = (period: Period, year: number) => year >= period.first && year <= period.last
export const periodOf = (year: number) => periods.find((p) => includesYear(p, year))
export function namedParticipant({ actor, row }: { actor: string; row: Relationship }) {
  return row.participants?.find((p) => ('person' in p && p.person === actor) || p.party === actor)
}
export function forActor({ actor, rows }: { actor: string; rows: Relationship[] }) {
  return actor ? rows.filter((r) => r.from === actor || r.to === actor || namedParticipant({ actor, row: r })) : rows
}
// Group after filtering. Two roles with the same year or the same recipient
// (e.g. backing and opposing a nomination) must stay on separate lines.
export function timelineRows(rows: readonly Relationship[]) {
  const grouped = new Map<string, { entry: Relationship; actors: string[] }>()
  for (const [i, entry] of rows.entries()) {
    const key = entry.roster ?? String(i)
    const existing = grouped.get(key)
    if (existing) existing.actors.push(entry.from)
    else grouped.set(key, { entry, actors: [entry.from] })
  }
  return [...grouped.values()]
}
// Restrict both December positions to the same six parties the EU mission
// identified in January. Marada and Kataeb are outside that denominator.
export function haririPositions(rows: readonly Relationship[]) {
  const incumbents = new Set(rows.filter((r) => r.roster === 'hariri').map((r) => r.from))
  const overlap = (key: 'diab-pro' | 'diab-opposition') =>
    rows.filter((r) => r.roster === key && incumbents.has(r.from)).map((r) => r.from)
  return {
    backing: overlap('diab-pro'),
    opposition: overlap('diab-opposition'),
    source: rows.find((r) => r.roster === 'diab-pro')?.source,
  }
}
export function opponentSupport({ actor, rows }: { actor: string; rows: Relationship[] }) {
  return actor ? rows.filter((r) => r.against === actor) : []
}
export function activeYears(row: Relationship) {
  return row.observed ?? [row.year]
}
export function nearestObservation({ actor, rows, year }: { actor: string; rows: Relationship[]; year: number }) {
  if (!actor) return year
  const observed = forActor({ actor, rows }).flatMap(activeYears)
  return observed.sort((a, b) => Math.abs(a - year) - Math.abs(b - year) || a - b)[0] ?? year
}
export function yearFor({
  requested,
  period,
  actor,
  ties,
}: {
  requested: number
  period?: string
  actor: string
  ties: LebanonBook['ties']
}) {
  const chosen = periods.find((p) => p.id === period) ?? periodOf(requested)
  const first =
    chosen ?? (actor ? periods.find((p) => forActor({ actor, rows: ties[p.id] }).length) : undefined) ?? periods[0]
  if (includesYear(first, requested) && Number.isInteger(requested)) return requested
  return nearestObservation({ actor, rows: ties[first.id], year: first.snapshot })
}
export function nextActive({ period, actor, ties }: { period: Period; actor: string; ties: LebanonBook['ties'] }) {
  const nearest = periods
    .filter((p) => forActor({ actor, rows: ties[p.id] }).length)
    .sort((a, b) => Math.abs(a.snapshot - period.snapshot) - Math.abs(b.snapshot - period.snapshot))
  return nearest[0] ?? period
}

export const seats = [
  'Sunni',
  'Shia',
  'Druze',
  'Maronite',
  'Greek Catholic',
  'Greek Orthodox',
  'Evangelical',
  'Armenian Catholic',
  'Armenian Orthodox',
  'Minorities',
  'Alawite',
]
export const allocationGroups = [
  { group: 'Christian', columns: [3, 5, 4, 8, 7, 6, 9] },
  { group: 'Muslim', columns: [0, 1, 2, 10] },
]
export const sum = (values: readonly number[]) => values.reduce((n, v) => n + v, 0)
export function totals({ districts, session }: { districts: District[]; session: Session }) {
  const returns = districts.map((d) => d.returns[session])
  const quota = seats.map((_, i) => sum(districts.map((d) => d.quota[i])))
  const lists = returns.flatMap((d) => d.lists)
  const registered = sum(returns.map((d) => d.registered))
  const ballots = sum(returns.map((d) => d.ballots))
  const votes = sum(lists.map((l) => l.votes))
  const abroad = sum(lists.map((l) => l.abroad))
  const noSeats = sum(lists.filter((l) => !l.seats).map((l) => l.votes))
  const count = sum(quota)
  return {
    registered,
    ballots,
    votes,
    abroad,
    noSeats,
    quota,
    seats: count,
    invalid: sum(returns.map((d) => d.invalid)),
    blank: sum(returns.map((d) => d.blank)),
    lists: lists.length,
    winners: lists.filter((l) => l.seats > 0).length,
    weight: registered / count,
    turnout: (100 * ballots) / registered,
    abroadShare: (100 * abroad) / votes,
    noSeatsShare: (100 * noSeats) / votes,
  }
}
export const districtMeasures = {
  weight: ['Registered voters per seat', 'Registered voters ÷ seats', [15000, 22500, 30000, 37500, 45000, 52500]],
  registered: ['Registered voters', 'Includes voters registered abroad', [0, 100000, 200000, 300000, 400000, 500000]],
  turnout: ['Turnout', 'Ballots cast ÷ registered voters', [30, 40, 50, 60, 70]],
  ballots: ['Ballots cast', 'Includes blank and invalid ballots', [0, 50000, 100000, 150000, 200000, 250000]],
  votes: ['Votes for lists', 'Ballots less blank and invalid ballots', [0, 50000, 100000, 150000, 200000, 250000]],
  abroadShare: ['Share cast abroad', 'Overseas list votes ÷ all list votes', [0, 4, 8, 12, 16]],
  abroad: ['List votes cast abroad', 'Votes for lists at overseas polling stations', [0, 5000, 10000, 15000, 20000]],
  noSeatsShare: [
    'Share for lists without a seat',
    'Votes for lists winning no seats here ÷ all list votes',
    [0, 10, 20, 30, 40, 50],
  ],
  noSeats: [
    'Votes for lists without a seat',
    'Votes for lists winning no seats in this district',
    [0, 15000, 30000, 45000, 60000, 75000],
  ],
} as const
export type DistrictKey = keyof typeof districtMeasures
export const districtKeys = Object.keys(districtMeasures) as DistrictKey[]
export function percentage(key: DistrictKey) {
  return key === 'turnout' || key === 'abroadShare' || key === 'noSeatsShare'
}
export function districtValue({ key, value }: { key: DistrictKey; value: number }) {
  return figure({ value, decimals: percentage(key) ? 1 : 0, suffix: percentage(key) ? '%' : '' })
}
export function districtScale(key: DistrictKey) {
  const units: Partial<Record<DistrictKey, string>> = {
    weight: 'Voters per seat',
    registered: 'Registered voters',
    ballots: 'Ballots',
  }
  return keyedScale({
    breaks: districtMeasures[key][2].slice(),
    unit: percentage(key) ? '%' : (units[key] ?? 'List votes'),
  })
}

// SAGE counts votes for lists, including those cast abroad. The EU annex
// identifies seat winners but includes blank ballots in its 2022 denominator.
export function districtReading({
  result,
  key,
  session,
  page,
}: {
  result: ReturnType<typeof totals>
  key: DistrictKey
  session: Session
  page?: number
}) {
  const value = result[key]
  const listVotes = ['votes', 'abroad', 'abroadShare', 'noSeats', 'noSeatsShare'].includes(key)
  const nationalPage = session === 2018 ? 79 : key === 'turnout' ? 46 : key === 'ballots' ? 75 : 70
  const fractions: Partial<Record<DistrictKey, [number, number]>> = {
    weight: [result.registered, result.seats],
    turnout: [result.ballots, result.registered],
    abroadShare: [result.abroad, result.votes],
    noSeatsShare: [result.noSeats, result.votes],
  }
  return {
    value,
    display: districtValue({ key, value }),
    basis: fractions[key]?.map((value) => figure({ value })).join(' ÷ '),
    href: listVotes ? references.polling : eu(session, page ?? nationalPage).href,
  }
}
export function districtMark({ district, session, key }: { district: District; session: Session; key: DistrictKey }) {
  const result = totals({ districts: [district], session })
  const reading = districtReading({ result, key, session, page: district.returns[session].page })
  // Unlike the colour key for turnout and voters per seat, bars start at zero.
  const bar = (100 * reading.value) / districtMeasures[key][2].at(-1)!
  return { ...district, ...result, ...reading, bar }
}
export type DistrictMark = ReturnType<typeof districtMark>

export function reportedYears({ deaths }: { deaths: Record<number, Total> }) {
  const rows = Object.values(deaths)
  return { observed: rows.length, positive: rows.filter((r) => r[0] > 0).length, best: sum(rows.map((r) => r[0])) }
}

// Keys are labels in the EU mission's two result tables. "Independent" or
// "Newly Emerging Forces" are categories, never organizations on a joint list.
export const parties = {
  FPM: 'Free Patriotic Movement',
  FM: 'Future Movement',
  LF: 'Lebanese Forces',
  PSP: 'Progressive Socialist Party',
  Amal: 'Amal',
  Hezbollah: 'Hezbollah',
  Kataeb: 'Kataeb',
  Marada: 'Marada',
  Tashnag: 'Tashnag',
  SSNP: 'Syrian Social Nationalist Party',
  LDP: 'Lebanese Democratic Party',
  Ahbash: 'Ahbash',
  Baath: 'Baath',
}
export type PartyCode = keyof typeof parties
export const partyCodes = Object.keys(parties) as PartyCode[]
export const linkedActor: Partial<Record<string, PartyCode>> = {
  fpm: 'FPM',
  future: 'FM',
  modernLF: 'LF',
  psp: 'PSP',
  amal: 'Amal',
  hezbollah: 'Hezbollah',
  kataeb: 'Kataeb',
  marada: 'Marada',
  ssnp: 'SSNP',
}
export function sharedLists({ districts, party }: { districts: District[]; party: PartyCode }) {
  const others = partyCodes.filter((other) => other !== party)
  return others
    .map((other) => {
      const shared = (session: Session) =>
        districts.filter((d) =>
          d.returns[session].lists.some((l) => l.sponsors.includes(party) && l.sponsors.includes(other)),
        )
      const previous = shared(2018)
      const current = shared(2022)
      return { other, previous, current, total: previous.length + current.length }
    })
    .filter((r) => r.total)
}
