import { figure, keyedScale } from './figures.ts'
import { chapterPath } from '../atlas-sections.ts'
import { dataPeriod } from '../earth/exposure.ts'

export const internalData = {
  producer: 'https://www.internal-displacement.org/database/displacement-data/',
  release:
    'https://github.com/owid/etl/blob/a0383dd5e808936186e8f785f83c3600048cbf9d/snapshots/idmc/2026-10-27/internal_displacement.csv.dvc',
  csv: 'https://snapshots.owid.io/84/de647c75b418d15e5eb93cbf33a152',
  terms: 'https://www.internal-displacement.org/terms-of-use/',
  license: 'https://creativecommons.org/licenses/by/3.0/igo/',
  revisions:
    'https://api.internal-displacement.org/sites/default/files/2026-09/2026-IDMC-Historical%20data%20revision-technical%20note.pdf',
  events: 'https://data.humdata.org/dataset/idmc_internal_displacement_conflict-violence_disasters',
  xlsx: 'https://data.humdata.org/dataset/0b1c4dc1-6ae5-4e2d-8e32-2111d0e10697/resource/2f892d19-a7c9-4b09-be62-fd865fabb80d/download/idmc_gidd_disasters_internal_displacement_data-12.xlsx',
  population: 'https://data.worldbank.org/indicator/SP.POP.TOTL',
}
export const populationLink = ({ id, year }: { id: string; year: number }) =>
  'https://api.worldbank.org/v2/country/' + id + '/indicator/SP.POP.TOTL?date=' + year + '&format=json'

export const hazards = {
  all: 'All hazards',
  flood: 'Flood',
  storm: 'Storm',
  wildfire: 'Wildfire',
  earthquake: 'Earthquake',
  drought: 'Drought',
  extreme: 'Extreme Temperature',
  mass: 'Mass Movement',
  volcanic: 'Volcanic activity',
  erosion: 'Erosion',
  waves: 'Wave action',
  sea: 'Sea level Rise',
  mixed: 'Mixed disasters',
}
export type Hazard = keyof typeof hazards
export type HazardRow = [
  count: number,
  title: string,
  start: string,
  group: string,
  hazard: string,
  subtype: string,
  line: number,
]
export type HazardProfile = Record<number, HazardRow[]>
export type HazardBook = Record<string, HazardProfile>
export type HazardYear = Partial<Record<Hazard, number>>
export type HazardTotals = Record<string, Record<number, HazardYear>>
export type DisplacementRow = [
  year: number,
  conflict: number | null,
  disaster: number | null,
  conflictMoves: number | null,
  disasterMoves: number | null,
]
export type DisplacementBook = {
  years: number[]
  names: Record<string, string>
  rows: Record<string, DisplacementRow[]>
  populations: Record<string, (number | null)[]>
}
export type InternalIndex = DisplacementBook & { archived: HazardTotals }
export type Cause = 'conflict' | 'disaster'
export type InternalFilters = {
  cause: Cause
  measure: 'moves' | 'people'
  year: number
  rate: boolean
  hazard?: Hazard
}

export function hazardTotals(events: HazardBook): HazardTotals {
  const index: HazardTotals = {}
  const lookup = new Map((Object.keys(hazards) as Hazard[]).map((k) => [hazards[k], k]))
  for (const [id, place] of Object.entries(events)) {
    const local: Record<number, HazardYear> = {}
    for (const [date, records] of Object.entries(place)) {
      const row: HazardYear = {}
      for (const [n, , , , hazard] of records) {
        const key = lookup.get(hazard)
        if (!key || key === 'all') throw Error('Review disaster type ' + hazard)
        row[key] = (row[key] ?? 0) + n
        row.all = (row.all ?? 0) + n
      }
      local[Number(date)] = row
    }
    index[id] = local
  }
  return index
}

export function displacementFilter(query: URLSearchParams): InternalFilters {
  const hazard = (Object.keys(hazards) as Hazard[]).find((k) => query.get('hazard') === k)
  const cause = !hazard && query.get('cause') === 'conflict' ? 'conflict' : 'disaster'
  const measure = !hazard && query.get('measure') === 'people' ? 'people' : 'moves'
  const latest = hazard ? 2024 : 2025
  const requested = query.get('displacedYear')
  const year =
    requested && /^\d{4}$/.test(requested) && Number(requested) >= 2008 && Number(requested) <= latest
      ? Number(requested)
      : latest
  return { cause, measure, year, hazard, rate: query.get('displacedUnit') === 'rate' }
}

// These links lead to separate exposure measures. The flood study is a
// single population overlay and the burned-area time series ends in 2020.
export function hazardLink({ id, filter }: { id: string; filter: InternalFilters }) {
  const { hazard, year } = filter
  const base = chapterPath({ id, key: 'exposure' })
  if (hazard === 'flood') return { href: base + '#flood', label: 'Flood exposure · 2020' }
  const risk =
    hazard === 'drought' ? 'spei03' : hazard === 'wildfire' ? 'burn' : hazard === 'extreme' ? 'tmax35' : undefined
  if (!risk) return
  const date = Math.min(year, dataPeriod(risk).end)
  const topic = risk === 'burn' ? 'Burned area' : risk === 'tmax35' ? 'Days ≥ 35 °C' : 'Seasonal drought'
  return { href: base + '&risk=' + risk + '&year=' + date, label: topic + ' · ' + date }
}

type Observation = { data: InternalIndex; id: string; filter: InternalFilters }
export function annualCell({ data, id, filter }: Observation) {
  const { year, measure, cause, hazard, rate } = filter
  const row = data.rows[id]?.find((v) => v[0] === year)
  const col = (measure === 'moves' ? 2 : 0) + (cause === 'conflict' ? 1 : 2)
  const population = data.populations[id]?.[data.years.indexOf(year)] ?? undefined
  const current = row?.[col] ?? undefined
  const archive = data.archived[id]?.[year]?.[hazard ?? 'all']
  const count = hazard ? archive : current
  const normalized = population && count != null ? (1000 * count) / population : undefined
  const value = rate ? normalized : count
  return { year, current, archive, count, population, normalized, value }
}

export const disasterScale = (rate: boolean) =>
  rate
    ? keyedScale({ breaks: [0, 0.1, 1, 10, 100, 500, 2500], unit: 'Per 1,000 residents' })
    : keyedScale({ breaks: [0, 1000, 10000, 100000, 1000000, 5000000, 30000000], unit: 'Count' })
export function internalText({ value, rate, full = false }: { value?: number | null; rate: boolean; full?: boolean }) {
  return figure({ value, decimals: rate ? (full ? 4 : 2) : 0, abbreviated: !full })
}
export function hazardMatches({ events, hazard, year }: { events: HazardProfile; hazard?: Hazard; year: number }) {
  return (events[year] ?? []).filter((row) => !hazard || hazard === 'all' || row[4] === hazards[hazard])
}

// UNHCR Population API, Lebanon as origin and host, idps and returned_idps.
// GIDD October 2026, Lebanon, conflict_total_displacement. Preserve the two definitions.
export const lebanonIdps = [
  { year: 2024, unhcr: 123774, returned: 860740, idmc: 984514 },
  { year: 2025, unhcr: 64417, returned: 60365, idmc: 64417 },
] as const
