import { figure, keyedScale, share } from './figures.ts'
import { yearIn } from './population.ts'

export const birthSources = {
  births: 'https://ec.europa.eu/eurostat/databrowser/view/demo_facbc/default/table?lang=en',
  women: 'https://ec.europa.eu/eurostat/databrowser/view/migr_pop3ctb/default/table?lang=en',
  single: 'https://ec.europa.eu/eurostat/databrowser/view/migr_pop4ctb/default/table?lang=en',
  rates: 'https://ec.europa.eu/eurostat/databrowser/view/demo_frate/default/table?lang=en',
  method: 'https://ec.europa.eu/eurostat/cache/metadata/en/demo_fer_esms.htm',
  people: 'https://ec.europa.eu/eurostat/cache/metadata/en/demo_pop_esms.htm',
  oecd: 'https://www.oecd.org/en/publications/indicators-of-immigrant-integration-2023_1d5020a6-en/full-report/component-7.html',
  benchmark: 'https://stat.link/9ltrw8',
  oecdTerms: 'https://www.oecd.org/en/about/terms-conditions.html',
  france: 'https://www.insee.fr/fr/statistiques/6793238',
  franceData: 'https://www.insee.fr/fr/statistiques/fichier/6793238/IMMFRA23-F8.xlsx',
}
export const origins = {
  abroad: 'Born abroad',
  here: 'Born here',
  eu: 'Abroad · EU27',
  outside: 'Abroad · Outside EU27',
}
export const birthRows = {
  all: 'All mothers',
  here: origins.here,
  abroad: origins.abroad,
  eu: 'EU27',
  outside: 'Outside EU27',
  unknown: 'Unknown',
}
export const measures = { share: 'Share of births', births: 'Live births', rate: 'Fertility · Ages 15–49' }
export type BirthMetric = keyof typeof measures
export type Origin = keyof typeof origins
export type BirthRow = keyof typeof birthRows
type AgeBand = [number, number, number]
export const bases = {
  usual: 'usual residence',
  registered: 'registered residence',
  legal: 'legal residence',
  occurrence: 'place of birth',
}
export const absence = {
  scope: 'Changes in national birth coverage prevent a matching rate.',
  coverage: 'Different birth and population coverage.',
  missing: 'At least one age band lacks a count or rate.',
  zero: 'An age group has no women in one January population.',
  single: 'A single-age check lacks data or disagrees with a five-year band.',
  totals: 'The birthplace groups do not reconcile within each age band.',
  break: 'A source reports a break in the age series.',
  validation: 'The national calculation misses a published age rate at five decimal places.',
}
export type BirthYear = {
  counts: Partial<Record<BirthRow, number>> & { all: number; here: number; abroad: number }
  status: string
  bands: Partial<Record<Exclude<BirthRow, 'unknown'>, AgeBand[]>>
  official: number[]
  bandStatus: string
  check: '' | keyof typeof absence
}
export type BirthPlace = {
  meta: {
    file: string
    population: keyof typeof bases
    births: keyof typeof bases
    birthBreaks: number[]
    populationBreaks: number[]
  }
  records: (BirthYear | null)[]
  benchmark: { year: number; here: number; abroad: number } | null
}
export type BirthBook = {
  years: number[]
  places: Record<string, BirthPlace>
  france: { all: number[]; here: number[]; abroad: number[]; regions: number[] }
}
export const frenchGroups = [
  'Southern Europe',
  'Rest of Europe',
  'Maghreb',
  'Rest of Africa',
  'Türkiye & Middle East',
  'Rest of Asia',
  'Americas & Oceania',
]
export function birthOptions({ query, book }: { query: URLSearchParams; book: BirthBook }) {
  const origin = (Object.keys(origins) as Origin[]).find((k) => k === query.get('birthGroup')) ?? 'abroad'
  const metric = (Object.keys(measures) as BirthMetric[]).find((k) => k === query.get('birthMetric')) ?? 'share'
  const years = book.years.filter(
    (year) => year >= Math.max(origin === 'eu' || origin === 'outside' ? 2020 : 2008, metric === 'rate' ? 2010 : 2008),
  )
  const year = yearIn({ requested: query.get('birthYear'), available: years })
  const index = book.years.indexOf(year)
  const ageGroup = query.get('birthAges') === 'all' ? ('all' as const) : origin
  return { origin, metric, year, index, years, ageGroup }
}

export function rateLink({ id, year, group }: { id: string; year: number; group: BirthRow }) {
  if (group === 'unknown') return birthSources.method
  const fields = new URLSearchParams({ country: id, birthYear: String(year), birthMetric: 'rate' })
  if (group === 'all') fields.set('birthAges', 'all')
  else fields.set('birthGroup', group)
  return '/societies/migration/?' + fields.toString() + '#birth-method'
}

export function ageBands({ record, group }: { record?: BirthYear | null; group: BirthRow }) {
  if (!record || record.check || group === 'unknown') return []
  const bands = record.bands[group]
  if (!bands || bands.length !== 7 || bands.some(([births, start, end]) => births < 0 || start <= 0 || end <= 0))
    return []
  return bands.map(([births, start, end], i) => {
    const average = (start + end) / 2
    const rate = births / average
    const age = 15 + 5 * i
    return { age, name: age + '–' + (age + 4), births, start, end, average, rate, official: record.official[i] }
  })
}
export function birthValue({ record, group }: { record?: BirthYear | null; group: BirthRow }) {
  const ages = ageBands({ record, group })
  const births = record?.counts[group]
  const total = record?.counts.all
  const ageBirths = ages.length === 7 ? ages.reduce((x, a) => x + a.births, 0) : undefined
  return {
    births,
    total,
    share: share({ count: births, total }),
    rate: ages.length === 7 ? 5 * ages.reduce((x, a) => x + a.rate, 0) : undefined,
    ages,
    ageBirths,
    small: ageBirths != null && (ageBirths < 100 || ages.some((a) => a.average < 100)),
    status: record?.status ?? '',
    bandStatus: record?.bandStatus ?? '',
  }
}
export function formatBirth({
  value,
  metric,
  brief = false,
}: {
  value?: number | null
  metric: BirthMetric
  brief?: boolean
}) {
  return figure({
    value,
    abbreviated: brief && metric === 'births',
    decimals: metric === 'rate' ? 2 : metric === 'share' ? 1 : 0,
    suffix: metric === 'share' ? '%' : '',
  })
}
export function birthLabel({
  datum,
  metric,
  brief = false,
}: {
  datum: ReturnType<typeof birthValue>
  metric: BirthMetric
  brief?: boolean
}) {
  const value = datum[metric]
  if (value == null) return '—'
  const flags = metric === 'rate' ? datum.bandStatus : datum.status
  const label = formatBirth({ value, metric, brief })
  return label + (flags ? ' ' + flags : '') + (metric === 'rate' && datum.small ? '†' : '')
}
export function birthScale({ metric, origin }: { metric: BirthMetric; origin: Origin }) {
  if (metric === 'rate')
    return keyedScale({ unit: 'Births per woman · 15–49', breaks: [0, 0.8, 1.2, 1.5, 1.8, 2.4, 3.5] })
  if (metric === 'births')
    return keyedScale({ unit: 'Live births', breaks: [0, 100, 1000, 5000, 20000, 100000, 1000000] })
  return keyedScale({
    unit: '% of all live births',
    breaks:
      origin === 'here'
        ? [0, 25, 50, 70, 85, 95, 100]
        : origin === 'eu'
          ? [0, 1, 3, 6, 12, 25, 75]
          : [0, 5, 15, 25, 35, 55, 100],
  })
}
export function birthNote({ id, record }: { id: string; record?: BirthYear | null }) {
  if (id === 'FRA')
    return 'Births in France include non-resident mothers. The population denominator covers usual residents.'
  if (!record) return 'No compatible birthplace breakdown in this year.'
  return record.check ? absence[record.check] : undefined
}
export function coverageFile(place: BirthPlace) {
  return 'https://ec.europa.eu/eurostat/cache/metadata/Annexes/' + place.meta.file
}
