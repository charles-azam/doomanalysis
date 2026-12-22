import { figure, share } from './figures.ts'
import { yearIn } from './population.ts'
import { dst, scb, type RegistryId } from './registers.ts'

const handbook = 'https://www.dst.dk/Site/Dst/Udgivelser/GetPubFile.aspx?id=56719&sid=__samlet+publikation+2026'
const incomeMethod = 'https://www.scb.se/contentassets/f150756e08484fcea5bc4ba3c7b7ff74/he0000_kd_2013-2024_260225.pdf'
export const nordicSources = {
  employment: dst('RAS208'),
  permits: dst('RAS206'),
  rates: dst('RAS204'),
  birth: dst('FODIE'),
  fertility: dst('FERT1'),
  status:
    'https://www.dst.dk/en/Statistik/dokumentation/documentationofstatistics/register-based-labour-force-statistics/statistical-presentation',
  origins: handbook + '#page=14',
  age: handbook + '#page=27',
  income: scb(6547),
  education: scb(6396),
  definition: incomeMethod + '#page=4',
  stay: incomeMethod + '#page=5',
  scope: incomeMethod + '#page=7',
  revision: incomeMethod + '#page=10',
  thresholds:
    'https://www.pensionsmyndigheten.se/content/dam/pensionsmyndigheten/pressmeddelanden/Bilaga%20till%20pressmeddelande%20inkomstpensionens%20utveckling2025.pdf',
}

export type WorkCell = [number, number, number?] | null
export type WorkBook = {
  years: number[]
  rows: Record<string, WorkCell[]>
  labels?: Record<string, string>
  thresholds?: number[]
}
export const danishGroups: Record<string, string> = {
  all: 'All residents',
  danish: 'Danish origin',
  immigrants: 'Immigrants',
  immWest: 'Immigrants · Western',
  immOther: 'Immigrants · Non-Western',
  descendants: 'Descendants',
  descWest: 'Descendants · Western',
  descOther: 'Descendants · Non-Western',
}
export const swedishGroups: Record<string, string> = {
  samt: 'All residents',
  in: 'Born in Sweden',
  ut: 'Born abroad',
  ute: 'Europe outside Sweden',
  utee: 'Outside Europe',
  nexs: 'Other Nordic countries',
  euexn: 'Other EU countries',
  eexeun: 'Rest of Europe',
  af: 'Africa',
  na: 'North America',
  sa: 'South America',
  as: 'Asia',
  oc: 'Oceania',
  sssr: 'Soviet Union',
}
export const settlementGrounds: Record<string, string> = {
  Tot: 'All permit grounds',
  AM: 'Work',
  St: 'Study',
  Fl: 'Protection & relatives',
  Anh: 'Other relatives',
  Ov: 'Other or not applicable',
  US: 'Unknown grounds',
}
export const swedishEducation: Record<string, string> = {
  education1: 'Primary & lower secondary',
  education2: 'Upper secondary',
  education3: 'Post-secondary',
  education4: 'No education record',
}
export const permitIntervals = {
  DNK: ['All durations', 'Under 5 years', '5–9 years', '10–19 years', '20+ years'],
  SWE: ['All durations', '0–3 years', '4–9 years', '10–19 years', '20+ years'],
}
export const residentSex = { T: 'Both sexes', F: 'Women', M: 'Men' }
const aliases = {
  DNK: { date: 'dkDate', stay: 'dkYears', origin: 'dkOrigin' },
  SWE: { date: 'seDate', stay: 'seYears', origin: 'seRegion' },
}
type Sex = keyof typeof residentSex

export function workReading(cell?: WorkCell) {
  if (!cell) return
  const [total, positive, published] = cell
  if (total < 100 || positive > total || positive < 0) return
  const rate = published ?? share({ count: positive, total })!
  return { total, positive, rate }
}

export function nationalWork({ book, query, id }: { book: WorkBook; query: URLSearchParams; id: RegistryId }) {
  const dk = id === 'DNK'
  const params = aliases[id]
  const sex = (Object.keys(residentSex) as Sex[]).find((k) => query.get('residentSex') === k) ?? 'T'
  const year = yearIn({ requested: query.get(params.date), available: book.years })
  const index = book.years.indexOf(year)
  const subset = dk
    ? query.get('dkAge') === '16'
      ? '16'
      : '25'
    : ([...Object.keys(settlementGrounds), ...Object.keys(swedishEducation)].find((k) => query.get('seSubset') === k) ??
      'Tot')
  const education = subset.startsWith('education')
  const duration = education
    ? 0
    : Math.max(
        0,
        permitIntervals[id].findIndex((_, i) => String(i) === query.get(params.stay)),
      )
  const abroadOnly = !!duration || (!dk && !education && subset !== 'Tot')
  const names: Record<string, string> = dk ? { ...danishGroups, ...book.labels } : swedishGroups
  const annual = (origin: string, stay = duration) => book.rows[[origin, subset, sex, stay].join('.')]
  const origins = Object.keys(names).filter((k) => !!annual(k))
  const abroad = dk ? 'immigrants' : 'ut'
  const local = dk ? 'danish' : 'in'
  const selected = query.get(params.origin) ?? (dk ? query.get('partner') : null)
  const active = origins.find((k) => k === selected) ?? abroad
  const baseline = abroadOnly ? abroad : active === local ? abroad : local
  const threshold = book.thresholds?.[index]
  const href = dk
    ? duration
      ? nordicSources.permits
      : nordicSources.employment
    : education
      ? nordicSources.education
      : nordicSources.income
  function url(key: string, stay = duration) {
    if (dk) return stay ? nordicSources.permits : nordicSources.employment
    return education || key === 'in' || key === 'samt' ? nordicSources.education : nordicSources.income
  }
  const row = (key: string, stay = duration) => ({
    key,
    name: names[key],
    ...workReading(annual(key, stay)?.[index]),
    href: url(key, stay),
  })
  const dates = (key: string) => annual(key)?.map((c) => workReading(c)?.rate) ?? []
  return {
    dk,
    id,
    params,
    sex,
    year,
    index,
    subset,
    education,
    duration,
    abroadOnly,
    names,
    origins,
    active,
    baseline,
    abroad,
    local,
    threshold,
    href,
    row,
    dates,
    url,
  }
}

export type BirthReport = { name: string; births: number; ages: (number | null)[]; rate: number }
export type BirthBook = {
  years: number[]
  rates: Record<string, (number | null)[]>
  reports: Record<string, BirthReport>
  birthYears: number[]
  births: Record<string, number[]>
}
export function fertilityText(value?: number | null) {
  return value == null ? '—' : (value / 1000).toFixed(3)
}
export const descended = new Set(['LBN', 'TUR', 'PAK'])
export function birthSettings({ query, book }: { query: URLSearchParams; book: BirthBook }) {
  const births = query.get('dkFamily') === 'births'
  const rates = !births
  const years = rates ? book.years : book.birthYears
  const yearParam = rates ? 'dkRateYear' : 'dkBirthYear'
  const activeParam = rates ? 'dkRateGroup' : 'dkBirthGroup'
  const year = yearIn({ requested: query.get(yearParam), available: years })
  const index = years.indexOf(year)
  const groups = rates ? book.rates : book.births
  const keys = Object.keys(groups)
  const peer = query.get('partner')
  const wanted = query.get(activeParam) ?? peer
  const active = keys.find((k) => k === wanted) ?? (rates ? 'all' : 'immigrants')
  const baseline = active === 'danish' ? 'all' : 'danish'
  const report = Object.keys(book.reports).find((k) => k === (query.get('dkAgeGroup') ?? peer)) ?? 'immigrants'
  const href = rates ? nordicSources.fertility : nordicSources.birth
  const format = (value?: number | null, full?: boolean) =>
    rates ? fertilityText(value) : figure({ value, abbreviated: !full })
  return {
    births,
    rates,
    years,
    yearParam,
    activeParam,
    year,
    index,
    groups,
    keys,
    active,
    baseline,
    report,
    href,
    format,
  }
}
