import { figure, keyedScale, share } from './figures.ts'
import { yearIn } from './population.ts'

const insee = 'https://www.insee.fr/fr/statistiques/'
export const frSources = {
  definitions: insee + '3633212',
  entries: insee + '2861345',
  allEntries: insee + '8998082',
  stock: insee + '2381755',
  nationality: insee + '2381750',
  parents: insee + '4186761',
  children: insee + '6801884',
  familyFile: insee + 'fichier/6801884/donnees_insee_premiere_n1939.xlsx',
  census: insee + '9005331',
  flow: insee + '9004799?sommaire=9004842',
  dictionary: insee + 'fichier/9004799/contenu_RP2023_migdep.pdf',
  previous: insee + '8998241',
  terms: 'https://www.insee.fr/fr/information/2554323',
  precision: insee + '8997742?geo=FE-1&sommaire=8997758',
  coverage: 'https://www.insee.fr/fr/metadonnees/source/operation/s2283/coherence-comparabilite',
}
export type Entry = { birth?: [number, number]; nationality?: [number, number]; residentShare?: number }
export type Origin = { immigrants?: number[]; foreigners?: number[]; parents?: [number, number] }
export type Family = {
  parents: [number][]
  cohorts: [number, number][]
  origin: [number][]
  education: [number, number, number][]
  timing: [number, number][]
  distribution: number[][]
  arrivalAge: [number, number, number, number][]
}
export type FranceBook = {
  composition: [number, number][]
  history: [number, number, number, number, number][]
  origins: Record<string, Origin>
  arrivals: Record<string, Entry>
  family: Family
}
export const frLabels: Record<string, string> = {
  all: 'All origins',
  AFR: 'Africa',
  EUROPE: 'Europe',
  ASIA: 'Asia',
  'AM-OC': 'Americas & Oceania',
  maghreb: 'Algeria, Morocco & Tunisia',
  'ma-tn': 'Morocco & Tunisia',
  exMaghreb: 'Africa outside the Maghreb',
  sahel: 'Sahel',
  guinea: 'Guinean & central Africa',
  comoros: 'Comoros & Madagascar',
  restAfrica: 'Other African origins',
  middleEastTurkiye: 'Türkiye & Middle East',
  middleEast: 'Middle East',
  exMiddleEast: 'Rest of Asia',
  southeast: 'Southeast Asia',
  south: 'South Asia',
  restAsia: 'Other Asian origins',
  southern: 'Spain, Italy & Portugal',
  'es-it': 'Spain & Italy',
  otherEU: 'Other EU27',
  oldEU: 'Other EU15 excluding the UK',
  newerEU: 'Remaining EU27 countries',
  nonEU: 'Europe outside EU27',
  restEurope: 'Other non-EU European origins',
  northAmerica: 'North America',
  centralAmerica: 'Central America',
  southAmerica: 'South America',
  oceania: 'Oceania',
  unknown: 'Unknown origin',
  otherAfrica: 'Other African countries',
  otherEurope: 'Other European countries',
  rest: 'Rest of world',
  France: 'Previous address in France',
}
export const frParts = ['AFR', 'EUROPE', 'ASIA', 'AM-OC']
export const groupedCountry: Record<string, string> = {
  MAR: 'ma-tn',
  TUN: 'ma-tn',
  ESP: 'es-it',
  ITA: 'es-it',
  MDG: 'comoros',
  COM: 'comoros',
}
export function frName({ code, names }: { code: string; names: Map<string, string> }) {
  return names.get(code) ?? frLabels[code] ?? code
}
export function frSettings({ query, book }: { query: URLSearchParams; book: FranceBook }) {
  const peer = query.get('partner') ?? ''
  const wanted = query.get('frGroup') ?? groupedCountry[peer] ?? peer
  const group = Object.keys(book.origins).find((key) => key === wanted && book.origins[key]?.immigrants) ?? 'all'
  const total = group === 'all'
  const years = book.history.map((v) => v[0]).filter((n) => total || n >= 2006)
  const year = yearIn({ requested: query.get('frYear'), available: years })
  const ratio = query.get('frUnit') === 'share'
  const index = year - 2006
  const shares = query.get('frEntries') === 'share'
  const birthYear = Number(query.get('timing'))
  const timing =
    query.has('timing') && Number.isInteger(birthYear) && birthYear >= -35 && birthYear <= 40 ? birthYear : 1
  return { peer, group, total, years, year, index, ratio, shares, timing }
}

export function frHistory({
  book,
  group,
  ratio,
  field,
}: {
  book: FranceBook
  group: string
  ratio: boolean
  field: 'immigrants' | 'foreigners'
}) {
  const from = field === 'immigrants' ? 1 : 2
  if (group === 'all') return book.history.map((r) => r[ratio ? from + 2 : from])
  const series = book.origins[group]?.[field] ?? []
  return series.map((count, i) => (ratio ? share({ count, total: book.origins.all[field]?.[i] }) : count))
}

export function frText({
  value,
  ratio = false,
  compact = false,
}: {
  value?: number | null
  ratio?: boolean
  compact?: boolean
}) {
  return figure({ value, decimals: ratio ? 1 : 0, suffix: ratio ? '%' : '', abbreviated: compact })
}

type Cells = (number | null)[]
export type FranceArea = {
  residents: Cells
  birth: Record<string, Cells>
  employment: Record<string, Cells>
  activity: Record<string, Cells>
  previous: Record<string, Cells>
}
export type FranceAreas = {
  broad: string[]
  extra: string[]
  previous: string[]
  places: Record<string, FranceArea>
}
export const frAges = ['All ages', 'Under 15', '15–24', '25–54', '55+']
export const frSex = ['Both sexes', 'Women', 'Men']
export const frMeasures = {
  birth: 'Immigrants by birthplace',
  employment: 'Employment · ages 25–54',
  previous: 'Previous residence abroad',
}
export const frEmployed = { immigrants: 'Immigrants', others: 'Other residents', total: 'All residents' }
export const frActivities = [
  'Total, ages 15+',
  'Employed',
  'Unemployed',
  'Retired',
  'Studying or unpaid training',
  'Homemaker',
  'Other inactive',
]
export type FrMetric = keyof typeof frMeasures
export function areaSettings({ query, archive }: { query: URLSearchParams; archive: FranceAreas }) {
  const metric: FrMetric =
    query.get('frMeasure') === 'employment'
      ? 'employment'
      : query.get('frMeasure') === 'previous'
        ? 'previous'
        : 'birth'
  const peer = query.get('partner')
  const options =
    metric === 'birth'
      ? [...archive.broad, ...archive.extra]
      : metric === 'previous'
        ? ['all', ...archive.previous]
        : Object.keys(frEmployed)
  const request =
    query.get(metric === 'employment' ? 'frWorker' : metric === 'previous' ? 'frResidence' : 'frBirth') ?? peer
  const group = options.find((k) => k === request) ?? (metric === 'employment' ? 'immigrants' : 'all')
  const age = frAges.findIndex((_, i) => String(i) === query.get('frAge'))
  const sex = frSex.findIndex((_, i) => String(i) === query.get('frSex'))
  const count = query.get('frMapUnit') === 'people'
  return { metric, group, age: Math.max(0, age), sex: Math.max(0, sex), count, detailed: archive.extra.includes(group) }
}
export type FrChoice = ReturnType<typeof areaSettings>

export function frObservation({ area, choice }: { area?: FranceArea; choice: FrChoice }) {
  const { age, sex, group, metric } = choice
  let count: number | null | undefined, total: number | null | undefined
  if (metric === 'birth') {
    const position = sex * 5 + age
    count = area?.birth[group]?.[position]
    total = area?.residents[position]
  } else if (metric === 'employment') {
    const series = area?.employment[group]
    count = series?.[sex * 2 + 1]
    total = series?.[sex * 2]
  } else {
    count = area?.previous[group]?.[sex]
    total = area?.previous.total[sex]
  }
  const pct = share({ count, total })
  return { count: count ?? undefined, total: total ?? undefined, pct, value: choice.count ? (count ?? undefined) : pct }
}

export function frMapScale({ choice }: { choice: FrChoice }) {
  const { count, metric, group } = choice
  if (count)
    return keyedScale({
      unit: 'people',
      breaks:
        metric === 'previous'
          ? [0, 500, 1000, 2500, 5000, 10000, 30000]
          : [0, 1000, 5000, 25000, 100000, 500000, 1000000],
    })
  if (metric === 'employment') return keyedScale({ unit: '% of group employed', breaks: [0, 40, 55, 65, 75, 85, 100] })
  if (metric === 'previous')
    return keyedScale({
      unit: '% of eligible residents',
      breaks: group === 'all' ? [0, 0.1, 0.25, 0.4, 0.6, 1, 1.5] : [0, 0.02, 0.05, 0.1, 0.2, 0.5, 1],
    })
  return keyedScale({
    unit: '% of local age & sex group',
    breaks: group === 'all' ? [0, 2, 5, 10, 15, 25, 40] : [0, 0.1, 0.25, 0.5, 1, 3, 7],
  })
}
