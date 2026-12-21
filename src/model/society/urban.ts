import { figure, keyedScale, share } from './figures.ts'
import { yearIn } from './population.ts'

const root = 'https://population.un.org/wup/'
const files = root + 'assets/Download/'
const series = files + 'Countries%20and%20Aggregates/WUP2025-DB-'
export const wup = {
  root,
  methods: root + 'assets/Publications/undesa_pd_2025_wup2025_methodological_report.pdf',
  level1: series + 'DEGURBA-Level1-Population-Surface-Data.csv.gz',
  level2: series + 'DEGURBA-Level2-Population-Surface-Data.csv.gz',
  national: series + 'National-Definitions-Population-Data.csv.gz',
  grid: files + 'WUP2025-M01-DataSources-Degree-of-Urbanization.xlsx',
  definitions: files + 'WUP2025-M02-DataSources-National-Definitions-UrbanPercentage.xlsx',
  cities: files + 'Cities/WUP2025-DB-DEGURBA-Cities-Population-Surface-Data.csv.gz',
  cityList: files + 'Cities/WUP2025-F21-DEGURBA-Cities_Pop.xlsx',
}
export const urbanAreas = {
  cities: ['Cities', 3],
  towns: ['Towns & semi-dense areas', 2],
  rural: ['Rural areas', 1],
  combined: ['Cities & towns', 4],
  nationalUrban: ['Urban · national definition', 90],
  settlements: ['All settlement types', 5],
  denseTowns: ['Dense towns', 23],
  semiDense: ['Semi-dense towns', 22],
  suburban: ['Suburban & peri-urban areas', 21],
  villages: ['Villages', 13],
  dispersed: ['Dispersed rural areas', 12],
  veryDispersed: ['Very dispersed rural areas', 11],
} as const
export type UrbanArea = keyof typeof urbanAreas
export const areaIds = Object.keys(urbanAreas) as UrbanArea[]
export const categories = [
  'administrative status',
  'economic activity',
  'population size',
  'urban characteristics',
  'whole population urban',
  'no urban population',
  'no definition',
  'UN definition only',
]
export const surfaces = {
  people: ['Population', 'people'],
  area: ['Area', 'km²'],
  built: ['Built-up surface', 'km²'],
  density: ['Density', 'people/km²'],
  footprint: ['Built-up per person', 'm²/person'],
} as const
export const units = { share: ['Resident share', '% of residents'], ...surfaces } as const
export type Surface = keyof typeof surfaces
export type UrbanUnit = keyof typeof units
export const measures = Object.keys(surfaces) as Surface[]
export const urbanYears = Array.from({ length: 76 }, (_, i) => 1950 + i)
export const surfaceYears = urbanYears.filter((y) => y >= 1975 && y <= 2020)
export const cityYears = urbanYears.filter((y) => y >= 1975 && y % 5 === 0)
export type UrbanProfile = {
  name: string
  location: number
  note: string
  series: Record<number, { p: number[]; a: number[]; b: number[] }>
  gridInput?: [number, string, number]
  urbanInput?: [number, string, number, string, string]
  criteria?: [number, boolean, number[]]
}
export type UrbanBook = Record<string, UrbanProfile>
export type UrbanReading = [number, number?, number?]
export type UrbanFrame = Record<string, Record<number, UrbanReading>>

export function annual({ profile, code, year }: { profile: UrbanProfile; code: number; year: number }): UrbanReading {
  const { p, a, b } = profile.series[code]
  return year >= 1975 && year <= 2020 && code !== 90
    ? [p[year - 1950], a[year - 1975], b[year - 1975]]
    : [p[year - 1950]]
}

export function urbanFrame({ book, year }: { book: UrbanBook; year: number }): UrbanFrame {
  if (!urbanYears.includes(year)) throw new RangeError('Outside the WUP estimates')
  return Object.fromEntries(
    Object.entries(book).map(([id, profile]) => [
      id,
      Object.fromEntries(
        areaIds.map((key) => {
          const code = urbanAreas[key][1]
          return [code, annual({ profile, code, year })]
        }),
      ),
    ]),
  )
}

export function urbanFile({ area }: { area: UrbanArea }) {
  const code = urbanAreas[area][1]
  return code === 90 ? wup.national : code > 10 ? wup.level2 : wup.level1
}

export function isUrban(value?: string | null): value is UrbanArea {
  return !!value && Object.hasOwn(urbanAreas, value)
}

export function isSurface(value?: string | null): value is Surface {
  return !!value && Object.hasOwn(surfaces, value)
}

export function allowed({ area }: { area: UrbanArea }): UrbanUnit[] {
  if (area === 'nationalUrban') return ['share', 'people']
  if (area === 'settlements') return ['built', 'area', 'footprint', 'density']
  return ['share', ...measures]
}

export function urbanSettings({ query, area }: { query: URLSearchParams; area: UrbanArea }) {
  const options = allowed({ area })
  const unit = options.find((key) => key === query.get('urbanUnit')) ?? options[0]
  const dates = unit === 'people' || unit === 'share' ? urbanYears : surfaceYears
  const year = yearIn({ requested: query.get('urbanYear'), available: dates })
  return { area, options, unit, dates, year }
}

export function measure({
  reading,
  unit,
  total,
}: {
  reading?: readonly (number | null | undefined)[]
  unit: UrbanUnit
  total?: number
}) {
  if (!reading) return
  const [people, area, built] = reading
  if (people == null) return
  if (unit === 'people') return people
  if (unit === 'share') return share({ count: people, total })
  if (unit === 'area') return area ?? undefined
  if (unit === 'built') return built ?? undefined
  if (unit === 'density') return area ? people / area : undefined
  return people && built != null ? (built * 1e6) / people : undefined
}

export function urbanText({
  unit,
  value,
  full = false,
  signed = false,
}: {
  unit: UrbanUnit
  value?: number | null
  full?: boolean
  signed?: boolean
}) {
  return figure({
    value,
    signed,
    decimals: unit === 'people' ? 0 : full ? 3 : unit === 'density' ? 0 : unit === 'share' ? 2 : 1,
    suffix: unit === 'share' ? '%' : '',
    abbreviated: !full,
  })
}

export function urbanScale({ unit }: { unit: UrbanUnit }) {
  const breaks: Record<UrbanUnit, number[]> = {
    share: [0, 5, 15, 30, 60, 100],
    people: [0, 100000, 1000000, 10000000, 100000000, 1500000000],
    area: [0, 100, 1000, 10000, 100000, 20000000],
    built: [0, 10, 100, 1000, 10000, 100000],
    footprint: [0, 25, 50, 100, 300, 1000, 60000],
    density: [0, 100, 500, 2000, 5000, 30000],
  }
  return keyedScale({ breaks: breaks[unit], unit: units[unit][1] })
}

export function urbanCalculation({
  unit,
  reading,
  total,
}: {
  unit: UrbanUnit
  reading?: UrbanReading
  total?: number
}) {
  if (!reading) return
  const [people, area, built] = reading
  if (unit === 'share') return figure({ value: people }) + ' of ' + figure({ value: total }) + ' residents'
  if (unit === 'footprint' && people && built != null)
    return figure({ value: built, decimals: 3 }) + ' built km² × 1,000,000 ÷ ' + figure({ value: people }) + ' people'
  if (unit === 'density' && area)
    return figure({ value: people }) + ' people ÷ ' + figure({ value: area, decimals: 3 }) + ' km²'
}
