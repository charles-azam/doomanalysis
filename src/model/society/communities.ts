import { figure, keyedScale, share } from './figures.ts'

export const topics = ['religion', 'language', 'ethnicity'] as const
export type Topic = (typeof topics)[number]
export const topicNames: Record<Topic, string> = {
  religion: 'Religion',
  language: 'Language',
  ethnicity: 'Ethnic or national group',
}
const tables = { religion: 28, language: 27, ethnicity: 26 }
export const unTable = (topic: Topic) => 'https://data.un.org/legacy/Data.aspx?d=POP&f=tableCode%3a' + tables[topic]
export const unDownload = (topic: Topic) =>
  'https://data.un.org/legacy/Handlers/DownloadHandler.ashx?DataFilter=tableCode:' +
  tables[topic] +
  '&DataMartId=POP&Format=csv&s=_countryEnglishNameOrderBy:asc,refYear:desc,areaCode:asc&c=1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16'

export type CensusRow = [label: string, value: number, edition: number, footnotes: number[]]
export type CensusGroup = { basis: CensusRow | null; rows: CensusRow[]; notes: number[] }
export type CensusRecord = {
  code: string
  year: number
  date: string
  place: string
  method: string
  status: string
  editions: number[]
  notes: Record<number, string>
  groups: Record<string, CensusGroup>
}
export type CountryCensus = Partial<Record<Topic, CensusRecord[]>>
export type CensusBook = Record<string, CountryCensus>
export type CensusIndex = Record<string, Partial<Record<Topic, { dates: number[]; labels: string[] }>>>
export const areas = ['All areas', 'Urban', 'Rural']
export const sexes = ['Both sexes', 'Male', 'Female']

// Keep the catalogue separate from the detailed local returns. The map searches
// for literal terms in the latest return, without treating them as one variable.
export function catalogue({ book }: { book: CensusBook }): CensusIndex {
  const index: CensusIndex = {}
  for (const [id, place] of Object.entries(book)) {
    index[id] = {}
    for (const topic of topics) {
      const reports = place[topic]
      if (!reports?.length) continue
      const dates = [...new Set(reports.map((report) => report.year))].sort((a, b) => b - a)
      const latest = reports.filter((report) => report.year === dates[0])
      const labels = new Set(latest.flatMap((report) => report.groups['00'].rows.map(([label]) => label)))
      index[id][topic] = { dates, labels: Array.from(labels) }
    }
  }
  return index
}

export function availableTopics({ index, id, query }: { index: CensusIndex; id: string; query: URLSearchParams }) {
  const requested = query.get('topic')
  const topic = topics.find((t) => t === requested) ?? topics.find((t) => index[id]?.[t]) ?? 'religion'
  const labels = new Map<string, number>()
  for (const place of Object.values(index))
    for (const label of place[topic]?.labels ?? []) labels.set(label, 1 + (labels.get(label) ?? 0))
  const label = query.get('label') ?? ''
  return { topic, labels, label: labels.has(label) ? label : '' }
}

export function reportFor({ reports, query }: { reports: CensusRecord[]; query: URLSearchParams }) {
  const year = query.get('year')
  const edition = query.get('edition')
  const report =
    reports.find((r) => String(r.year) === year && (!edition || r.code === edition)) ??
    reports.find((r) => String(r.year) === year) ??
    reports[0]
  if (!report) return
  const area = areas.findIndex((a) => a.toLowerCase() === query.get('area'))
  const sex = sexes.findIndex((s) => s.toLowerCase() === query.get('sex'))
  const slice =
    [String(Math.max(0, area)) + Math.max(0, sex), String(area) + '0', '0' + sex, '00'].find(
      (key) => report.groups[key],
    ) ?? '00'
  return { report, slice, group: report.groups[slice] }
}

export function kindOfReport({ report }: { report: CensusRecord }) {
  const kind = report.method.startsWith('Sample survey') ? 'Sample survey' : 'Census'
  return kind + (report.method.includes('de facto') ? ' · present' : ' · resident')
}

export function reportLabel({ report, reports }: { report: CensusRecord; reports: CensusRecord[] }) {
  const more = reports.filter((r) => r.year === report.year)
  if (more.length < 2) return String(report.year)
  return (
    report.year +
    ' · ' +
    (more.every((r) => r.method === report.method)
      ? 'source ' + report.editions.join(', ')
      : report.method.includes('de facto')
        ? 'present'
        : 'resident')
  )
}

export function countLabel(value?: number | null) {
  return value == null ? '—' : (Math.abs(value - Math.round(value)) > 1e-6 ? '≈' : '') + figure({ value })
}

export function tableFacts({ group, id, topic, year }: { group: CensusGroup; id: string; topic: Topic; year: number }) {
  const total = group.basis?.[1]
  const sum = group.rows.reduce((value, row) => value + row[1], 0)
  // The 2020 Singapore language total differs from the sum and the 15+ base
  // in the religion table. Keep the published counts without inferring a base.
  const disputed = id === 'SGP' && year === 2020 && topic === 'language'
  const household = id === 'PHL' && topic === 'language' && group.notes.includes(69)
  const denominator = disputed ? undefined : total
  const coverage = share({ count: sum, total: denominator })
  const note = disputed
    ? 'The published language base conflicts with the separate resident total for ages 15+. Shares withheld.'
    : total == null
      ? 'No total supplied. Counts only.'
      : coverage == null
        ? 'No positive denominator.'
        : coverage > 100.5
          ? 'Categories overlap or allow multiple answers.'
          : coverage < 99.5
            ? 'Listed categories cover only part of the total.'
            : ''
  return { total, denominator, sum, coverage, note, household }
}

export function latestScale() {
  const scale = keyedScale({ breaks: [1995, 2005, 2015, 2020, 2024], unit: 'Latest year' })
  return { ...scale, ticks: scale.ticks.map((tick) => ({ ...tick, label: String(tick.value) })) }
}

export type TopicOfContact = 'origin' | 'belief'
export type Answer = { label: string; percent: number; change: number | null; page: number }
export type Survey = {
  samples: Record<535 | 540, number>
  answers: Record<Topic | TopicOfContact | 'second', Answer[]>
}
export type Eurobarometer = Record<string, Survey>
export type CommunitiesIndex = { index: CensusIndex; surveys: Eurobarometer }
export const surveyFile = (answer: Answer) =>
  'https://europa.eu/eurobarometer/api/deliverable/download/file?deliverableId=' +
  (answer.page < 100 ? 92141 : 88635) +
  '#page=' +
  answer.page
export const interviews = (survey: 535 | 540) =>
  'https://europa.eu/eurobarometer/api/deliverable/download/file?deliverableId=' +
  (survey === 535 ? '88556#page=174' : '92148#page=95')
export const eligibility = (survey: 535 | 540) =>
  'https://europa.eu/eurobarometer/api/deliverable/download/file?deliverableId=' +
  (survey === 535 ? '88556#page=173' : '92148#page=94')
export const surveyLabels: Record<TopicOfContact, string> = {
  origin: 'Different ethnic origin',
  belief: 'Different religion or beliefs',
}
export const percentage = (n: number) => n + '%'
export const points = (n: number | null) => figure({ value: n, signed: true, suffix: ' pp' })

export function contactScale({ change }: { change: boolean }) {
  return change
    ? keyedScale({ breaks: [-25, -10, 0, 10, 25], unit: 'Percentage points' })
    : keyedScale({ breaks: [0, 25, 50, 75, 100], unit: '% yes' })
}
