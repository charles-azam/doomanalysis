import { govt, type Incident, type DeathKey } from './conflict.ts'

type Precision = 1 | 2 | 3 | 4 | 5
type Clarity = 1 | 2
export type SourceRow = [
  id: number,
  start: number, // month × 100 + day
  end: number,
  precision: Precision,
  clarity: Clarity,
  dyad: number,
  area: number,
  first: number,
  second: number,
  civil: number,
  unknown: number,
  low: number,
  high: number,
]
export type ArchivePart = Record<number, SourceRow[]>
export type YearFile = { rows: SourceRow[]; actors: Incident[]; regions: string[] }
export type IncidentFile = Record<number, YearFile>
export const withinRecord = (year: number) => Number.isInteger(year) && year >= 1989 && year <= 2025
export const incidentFile = ({ id, year }: { id: string; year: number }) =>
  '/atlas/relations/incidents/' + id + '-' + Math.floor(year / 5) * 5 + '.json'

export const monthName = [
  'All dates',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
  'Across months',
]
export const dateQuality = {
  1: 'Exact day',
  2: 'Within 2–6 days',
  3: 'Known to the week',
  4: 'Within 8–30 days or one month',
  5: 'Over one month',
}
export function timeWindow({ start, end }: { start: number; end: number }) {
  const first = Math.floor(start / 100)
  const last = Math.floor(end / 100)
  const day = (v: number) => v % 100
  const label = (m: number) => monthName[m].slice(0, 3)
  if (start === end) return day(start) + ' ' + label(first)
  if (first === last) return day(start) + '–' + day(end) + ' ' + label(first)
  return day(start) + ' ' + label(first) + '–' + day(end) + ' ' + label(last)
}
export function expandIncidents(file: YearFile) {
  const actors = new Map(file.actors.map((a) => [a[1], a]))
  return file.rows.map(([id, start, end, precision, clarity, dyad, area, first, second, civil, unknown, low, high]) => {
    const pair = actors.get(dyad)!
    const month = Math.floor(start / 100)
    return {
      id,
      start,
      end,
      precision,
      clarity,
      dyad,
      area,
      first,
      second,
      civil,
      unknown,
      low,
      high,
      pair,
      region: file.regions[area],
      best: first + second + civil + unknown,
      // Never distribute coarse records over days or across months.
      month: month === Math.floor(end / 100) ? month : 13,
    }
  })
}
export type Occurrence = ReturnType<typeof expandIncidents>[number]
export function partyLabel(pair: Incident) {
  return govt(pair[4]) + (pair[0] === 3 ? ' → ' : ' vs ') + govt(pair[5])
}
export function namesActor({ pair, actor }: { pair: Incident; actor?: number }) {
  return actor === undefined || pair[2] === actor || pair[3] === actor
}
export type Filters = { event?: number; eventPair?: number; eventArea?: string; eventMonth?: number }
export const noEvent = { event: null, eventPair: null, eventArea: null, eventMonth: null }
export const hasEventChoice = (params: URLSearchParams) => Object.keys(noEvent).some((key) => params.has(key))
export function parseChoice(query: URLSearchParams): Filters {
  const read = (key: string) => {
    const value = query.get(key)
    return value && /^[1-9]\d{0,8}$/.test(value) ? Number(value) : undefined
  }
  const month = read('eventMonth')
  const eventArea = query.get('eventArea')
  return {
    event: read('event'),
    eventPair: read('eventPair'),
    eventArea: eventArea && eventArea.length < 160 ? eventArea : undefined,
    eventMonth: month && month <= 13 ? month : undefined,
  }
}
export function eventHref({
  id,
  year,
  event,
  eventPair,
  eventArea,
  eventMonth,
  actor,
  study,
  measure,
}: Filters & { id: string; year: number; actor?: string; study?: boolean; measure?: DeathKey }) {
  const fields = new URLSearchParams({ country: id, year: String(year) })
  if (event) fields.set('event', String(event))
  if (eventPair) fields.set('eventPair', String(eventPair))
  if (eventArea) fields.set('eventArea', eventArea)
  if (eventMonth) fields.set('eventMonth', String(eventMonth))
  const isStudy = study && id === 'LBN'
  if (isStudy && actor) fields.set('actor', actor)
  if (!isStudy && measure) fields.set('measure', measure)
  return '/societies/' + (isStudy ? 'lebanon' : 'conflict') + '/?' + fields.toString() + '#incidents'
}
export function datesAndDeaths(rows: Occurrence[]) {
  const months = monthName.map((name, month) => ({
    name,
    month,
    total: 0,
    records: 0,
    civil: 0,
    unknown: 0,
    combined: 0,
  }))
  for (const r of rows) {
    for (const i of [0, r.month]) {
      const bucket = months[i]
      bucket.records++
      bucket.total += r.best
      bucket.civil += r.civil
      bucket.unknown += r.unknown
      if (r.clarity === 2) bucket.combined++
    }
  }
  return months
}
export function incidentSelection({ rows, filters, actor }: { rows: Occurrence[]; filters: Filters; actor?: number }) {
  const eligible = actor === undefined ? rows : rows.filter((r) => namesActor({ pair: r.pair, actor }))
  const choice = filters.event ? eligible.find((r) => r.id === filters.event) : undefined
  const pair = filters.eventPair
  const area = filters.eventArea
  const slice = eligible.filter((r) => (!pair || r.dyad === pair) && (!area || r.region === area))
  const months = datesAndDeaths(slice)
  const month = filters.eventMonth && months[filters.eventMonth] ? filters.eventMonth : 0
  const matching = month ? slice.filter((r) => r.month === month) : slice
  return {
    eligible,
    months,
    month,
    pair,
    area,
    matching,
    selected: choice && matching.includes(choice) ? choice : undefined,
  }
}
