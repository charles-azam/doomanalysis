import { figure, share } from './figures.ts'
import { yearIn } from './population.ts'

type Cell = [number, string?] | null | undefined
export type Result = { p: Cell; w: Cell; rate: Cell[]; edu: Cell[] }
export const birthplace = ['total', 'local', 'abroad', 'eu', 'outside'] as const
export const abroad = ['abroad', 'eu', 'outside'] as const
export const parents = ['neither', 'one', 'two'] as const
export const groups = [...birthplace, ...parents] as const
export type Group = (typeof groups)[number]
export type Origin = (typeof abroad)[number]
export type Sex = 'T' | 'M' | 'F'
export type OutcomeTable =
  | 'BirthEmp'
  | 'BirthEdu'
  | 'BirthWorkers'
  | 'ParentsEmp'
  | 'ParentsEdu'
  | 'ParentWorkers'
  | 'Language'
  | 'Lang'
  | 'BirthReason'
export type Module = 'before' | 'interview' | '2021' | '2023' | '2025'
export type Survey = Partial<Record<Module, Cell[]>>
export type OutcomeBook = {
  years: number[]
  places: Record<string, Record<Sex, Record<Group, (Result | null)[]>>>
  survey: Record<string, Record<Sex, Partial<Record<Origin, Survey>>>>
  tables: Record<OutcomeTable, string>
}
export const outcomeMethod = 'https://ec.europa.eu/eurostat/web/lfs/methodology'
export const outcomeScope = 'https://ec.europa.eu/eurostat/cache/metadata/en/employ_esms.htm'
export const migrantModule = 'https://ec.europa.eu/eurostat/cache/metadata/EN/lfso_21_esms.htm'
export const hostLanguage =
  'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Migrant_integration_statistics_-_skills_in_host_country_language'
export const groupName: Record<Group, string> = {
  total: 'All residents',
  local: 'Born locally',
  abroad: 'Born abroad',
  eu: 'Born abroad in the EU',
  outside: 'Born abroad outside the EU',
  neither: 'Both parents born locally',
  one: 'One parent born abroad',
  two: 'Both parents born abroad',
}
export const groupShort: Record<Group, string> = {
  total: 'All residents',
  local: 'Born locally',
  abroad: 'Born abroad',
  eu: 'EU27',
  outside: 'Outside EU27',
  neither: 'Neither',
  one: 'One',
  two: 'Both',
}
export const education = ['All levels', 'Lower secondary or less', 'Upper or post-secondary', 'Tertiary']
export const reasonLabels = [
  'Survey total',
  'Family',
  'Work',
  'Protection or asylum',
  'Education, retirement or other',
  'No answer',
  'Work · job secured',
  'Work · no job secured',
  'Education or training',
]
export const levelLabels = [
  'Survey total',
  'Mother tongue',
  'Proficient',
  'Intermediate',
  'Basic',
  'Minimal or none',
  'Too young to speak',
  'No answer',
]
export const enrollment = { T: 'Both sexes', F: 'Women', M: 'Men' }
export const indicators = ['population', 'employed', 'rate', 'lower', 'upper', 'tertiary'] as const
export type Indicator = (typeof indicators)[number]
export type Datum = {
  value: number
  flags: string
  percent: boolean
  table: OutcomeTable
  formula?: string
}
const who = (group: Group) => parents.some((p) => p === group)
export const reliability = (datum?: Datum) => (datum?.flags.includes('u') ? undefined : datum?.value)
export function explanation(flags?: string) {
  const meaning: Record<string, string> = {
    b: 'break in series',
    u: 'low reliability',
    d: 'definition differs for temporary lay-offs',
  }
  return Array.from(flags ?? '', (letter) => meaning[letter]).join(', ')
}
export function resultLink({ book, table }: { book: OutcomeBook; table: OutcomeTable }) {
  return 'https://ec.europa.eu/eurostat/databrowser/view/' + book.tables[table] + '/default/table?lang=en'
}
export function resultText({
  value,
  percent = false,
  compact = false,
}: {
  value?: number | null
  percent?: boolean
  compact?: boolean
}) {
  return figure({ value, decimals: percent ? 1 : 0, suffix: percent ? '%' : '', abbreviated: compact })
}
export function settings({ query, book }: { query: URLSearchParams; book: OutcomeBook }) {
  const year = yearIn({ requested: query.get('workYear'), available: book.years })
  const sex: Sex = query.get('workSex') === 'F' ? 'F' : query.get('workSex') === 'M' ? 'M' : 'T'
  const group = groups.find((key) => query.get('born') === key) ?? 'abroad'
  const origin =
    abroad.find((key) => key === query.get('surveyOrigin')) ?? abroad.find((key) => key === group) ?? 'abroad'
  const all = query.get('workLevel') ?? ''
  const level = /^[1-3]$/.test(all) ? Number(all) : 0
  const count = query.get('surveyUnit') === 'count'
  const reference: Group = who(group)
    ? group === 'neither'
      ? 'two'
      : 'neither'
    : group === 'local'
      ? 'abroad'
      : 'local'
  return { year, index: book.years.indexOf(year), sex, group, origin, level, count, reference, parents: who(group) }
}

function datum({
  cell,
  table,
  percent = false,
}: {
  cell: Cell
  table: OutcomeTable
  percent?: boolean
}): Datum | undefined {
  return cell ? { value: cell[0], flags: cell[1] ?? '', percent, table } : undefined
}

// Keep published rates separate from a ratio of rounded, weighted estimates.
function ratio({
  cell,
  table,
  denominator,
  flags,
}: {
  cell: Cell
  table: OutcomeTable
  denominator?: number
  flags?: string
}): Datum | undefined {
  const numerator = cell?.[0]
  const value = share({ count: numerator, total: denominator })
  const combined = [...new Set((cell?.[1] ?? '') + (flags ?? ''))].join('')
  if (value == null || combined.includes('u')) return
  const formula = resultText({ value: numerator }) + ' ÷ ' + resultText({ value: denominator })
  return { value, flags: combined, table, percent: true, formula }
}

export function measure({
  row,
  group,
  field,
  level = 0,
}: {
  row?: Result | null
  group: Group
  field: Indicator
  level?: number
}): Datum | undefined {
  if (!row) return
  const family = who(group)
  if (field === 'population') return datum({ cell: row.p, table: family ? 'ParentsEdu' : 'BirthWorkers' })
  if (field === 'employed') return datum({ cell: row.w, table: family ? 'ParentWorkers' : 'BirthWorkers' })
  if (field === 'rate')
    return datum({ cell: row.rate[level], table: family ? 'ParentsEmp' : 'BirthEmp', percent: true })
  const cell = row.edu[(['lower', 'upper', 'tertiary'] as const).indexOf(field)]
  if (!family) return datum({ cell, table: 'BirthEdu', percent: true })
  // Parent rows have headcounts only. Derive a share among people with
  // reported attainment only when all three levels are available.
  if (row.edu.length !== 3 || !row.edu.every((n) => n != null)) return
  return ratio({
    cell,
    table: 'ParentsEdu',
    denominator: row.edu.reduce((sum, c) => sum + (c?.[0] ?? 0), 0),
    flags: row.edu.map((v) => v?.[1] ?? '').join(''),
  })
}

export function surveyCell({
  survey,
  column,
  row,
  count,
}: {
  survey?: Survey
  column: Module
  row: number
  count: boolean
}): Datum | undefined {
  const series = survey?.[column]
  if (!series) return
  const table = column === 'before' ? 'Lang' : column === 'interview' ? 'Language' : 'BirthReason'
  const cell = series[row]
  if (!row || count) return datum({ cell, table })
  return ratio({ cell, table, denominator: series[0]?.[0], flags: series[0]?.[1] })
}

export function difference({ left, right }: { left?: Datum; right?: Datum }) {
  const a = reliability(left),
    b = reliability(right)
  return a == null || b == null ? undefined : Math.round((a - b) * 10) / 10
}
