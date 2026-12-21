import { mapScale, type MagnitudeScale } from '../map-scale.ts'

export const eurostat = {
  source: 'https://ec.europa.eu/eurostat/databrowser/view/ilc_',
  reuse: 'https://ec.europa.eu/eurostat/help/copyright-notice',
  income: 'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary%3AQuintile_cut-off_point',
  trust2013: 'https://ec.europa.eu/eurostat/documents/1012329/1012401/2013%2BModule%2Bassessment.pdf#page=13',
  trust: 'https://ec.europa.eu/eurostat/documents/203647/16195750/2021_Doc65_EUSILC_User_Guide.pdf#page=355',
  participation:
    'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Quality_of_life_indicators_-_governance_and_basic_rights',
  first:
    'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=EU_statistics_on_income_and_living_conditions_%28EU-SILC%29_methodology_-_2015_Social%2Fcultural_participation_and_material_deprivation',
  modules:
    'https://ec.europa.eu/eurostat/documents/1012329/21554078/EU-SILC_2022_modules_Assessment.pdf/5ad93a81-0c77-a659-454e-25da53fb8eb0?t=1747666593774',
}
const activities = [2015, 2022]
export const silc = {
  socialTrust: {
    title: 'Trust in other people',
    note: 'Mean rating from 0 to 10 · Higher means more trust',
    years: [2013, 2018, 2021, 2022, 2023, 2024, 2025],
    tables: ['pw03', 'pw04'],
  },
  support: {
    title: 'Someone to ask for help',
    note: 'Could ask someone outside their household for help if needed',
    years: [2013, 2018, 2022],
    tables: ['pw06', 'pw07'],
  },
  leftOut: {
    title: 'Feeling left out of society',
    note: 'Agree or strongly agree they feel left out of society',
    years: [2022],
    tables: ['pw10', 'pw11'],
  },
  formal: {
    title: 'Volunteering through organisations',
    note: 'Unpaid work through a group or organisation in the previous 12 months',
    years: activities,
    tables: ['scp19', 'scp20'],
  },
  informal: {
    title: 'Informal volunteering',
    note: 'Unpaid help outside an organisation and their own household in the previous 12 months',
    years: activities,
    tables: ['scp19', 'scp20'],
  },
  citizenship: {
    title: 'Civic action beyond voting',
    note: 'Party or local group activity, consultations, petitions, public protest or contacting politicians or media in the previous 12 months',
    years: activities,
    tables: ['scp19', 'scp20'],
  },
}
export type EuropeKey = keyof typeof silc
export const europeKeys = Object.keys(silc) as EuropeKey[]
export const isEurope = (k: string): k is EuropeKey => Object.hasOwn(silc, k)
export const ages = {
  Y_GE16: '16+',
  'Y16-24': '16–24',
  'Y25-34': '25–34',
  'Y35-49': '35–49',
  'Y50-64': '50–64',
  'Y65-74': '65–74',
  Y_GE75: '75+',
}
export const sexes = { T: 'Everyone', F: 'Women', M: 'Men' }
export const households = {
  households: 'All aged 16+',
  QU1: 'Lowest fifth',
  QU2: 'Second fifth',
  QU3: 'Middle fifth',
  QU4: 'Fourth fifth',
  QU5: 'Highest fifth',
  DEG1: 'Cities',
  DEG2: 'Towns and suburbs',
  DEG3: 'Rural areas',
  DCH: 'With dependent children',
  NDCH: 'No dependent children',
}
export type Sex = keyof typeof sexes
export type Age = keyof typeof ages
export type Household = keyof typeof households
export type Cohort = `${Sex}${Age}` | Household
export const allAges = Object.keys(ages) as Age[]
export const allSexes = Object.keys(sexes) as Sex[]
export const allHouseholds = Object.keys(households) as Household[]
export const cohorts: Cohort[] = [
  ...allSexes.flatMap((sex) => allAges.map((age) => `${sex}${age}` as Cohort)),
  ...allHouseholds,
]
export const allPeople: Cohort = 'TY_GE16'
export const byHome = (group: Cohort): group is Household => Object.hasOwn(households, group)
export const baseFor = (group: Cohort): Cohort => (byHome(group) ? 'households' : allPeople)
export function groupName(group: Cohort) {
  if (byHome(group))
    return group === 'households'
      ? '16+ · Household table'
      : group.startsWith('QU')
        ? households[group] + ' by income'
        : households[group]
  return sexes[group[0] as Sex] + ' · ' + ages[group.slice(1) as Age]
}

export type Point = [value: number, flag: '' | 'b' | 'bu' | 'u' | 'p']
export type Sample = Partial<Record<Cohort, Point>>
export type Area = { name: string; numeric: string; d: string; center: [number, number]; area: number }
export type SilcData = {
  codes: Record<string, string>
  metrics: Record<EuropeKey, Record<string, Record<number, Sample>>>
  shapes: Area[]
}

export function sourceTable({ key, group }: { key: EuropeKey; group: Cohort }) {
  return eurostat.source + silc[key].tables[byHome(group) ? 1 : 0] + '/default/table?lang=en'
}
export function flagLabel(point?: Point) {
  if (!point) return 'No observation'
  const flag = point[1]
  return [
    flag.includes('u') && 'Low reliability',
    flag.includes('b') && 'Break in series',
    flag.includes('p') && 'Provisional',
  ]
    .filter(Boolean)
    .join(' · ')
}
export function flagMark(point?: Point) {
  return point?.[1].replace('u', '†').replace('b', '‡').replace('p', '*') ?? ''
}
export function displayPoint({ key, point }: { key: EuropeKey; point?: Point }) {
  return point ? point[0].toFixed(1) + (key === 'socialTrust' ? '' : '%') + flagMark(point) : '—'
}
export function europeScale(key: EuropeKey): MagnitudeScale {
  // The range covers every published age, income and locality in every wave.
  // Support starts at 60%. Bar charts always start at zero.
  if (key === 'socialTrust') return mapScale({ values: [10], unit: '/10' })
  if (key !== 'support')
    return mapScale({ values: [key === 'formal' ? 65 : key === 'informal' ? 100 : 50], unit: '% of group' })
  const base = mapScale({ values: [100], unit: '% of group' })
  const relative = (v: number) => (v - 60) * 2.5
  return {
    ...base,
    position: (v) => base.position(relative(v)),
    shade: (v) => base.shade(v == null ? undefined : relative(v)),
    ticks: base.ticks.map((t) => {
      const value = 60 + t.value * 0.4
      return { ...t, value, label: value + '%' }
    }),
  }
}
