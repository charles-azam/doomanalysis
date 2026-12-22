import { mapScale, type MagnitudeScale } from '../map-scale.ts'
import type { Election } from './politics.ts'

export type House = 'LC' | 'UC'
type Chamber = House | 'JC'

export const memberMeasures = {
  youngRatio: 'MPs aged 45 or under · representation ratio',
  earlyRatio: 'MPs aged 40 or under · representation ratio',
  womenRatio: 'Women in parliament · representation ratio',
  youngShare: 'MPs aged 45 or under · share',
  earlyShare: 'MPs aged 40 or under · share',
  womenShare: 'Women in office · share',
  youngCount: 'MPs aged 45 or under · count',
  earlyCount: 'MPs aged 40 or under · count',
  womenServingCount: 'Women in office · count',
  standAge: 'Minimum age to join parliament',
  voteAge: 'Minimum age to vote',
}
export type MemberMeasure = keyof typeof memberMeasures
export const memberKeys = Object.keys(memberMeasures) as MemberMeasure[]
export const isMemberMeasure = (k: string): k is MemberMeasure => Object.hasOwn(memberMeasures, k)
export const memberPeriods = [2021, 2022, 2023, 2024, 2025, 2026]
export function memberYears(key: MemberMeasure) {
  return key.startsWith('early') ? [2026] : memberPeriods
}
export function hasDecember(key: MemberMeasure) {
  return !key.endsWith('Ratio')
}
export type Report = {
  code: string
  name: string
  serving?: number
  suspended?: true
} & Partial<Record<Exclude<MemberMeasure, 'womenShare'>, number>>
export type Reports = Record<string, Report>
export type RepresentationData = Record<string, Partial<Record<House, Reports>>>
export type Profile = {
  code: string
  from: string
  to?: string
  missing?: number
  bins: [women: number, men: number, other: number][]
}
export const ages = ['18–20', '21–30', '31–40', '41–45', '46–50', '51–60', '61–70', '71–80', '81–90', '91+']
export const portfolios = {
  SPEAKER: 'Speaker',
  DEFENCE: 'Defence',
  FOR_AFF: 'Foreign affairs',
  FINANCE: 'Finance',
  HUM_RIGH: 'Human rights',
  GEN_EQU: 'Gender equality',
  YOUTH: 'Youth',
  FAFF_DEF: 'Foreign affairs & defence',
  FAFF_HR: 'Foreign affairs & human rights',
  HR_GEQU: 'Human rights & gender equality',
  HR_YTH: 'Human rights & youth',
  GEQU_YTH: 'Gender equality & youth',
  HR_GEQU_YTH: 'Human rights, gender equality & youth',
  FAFF_DEF_HR: 'Foreign affairs, defence & human rights',
  FAFF_DEF_FIN: 'Foreign affairs, defence & finance',
}
export type Portfolio = keyof typeof portfolios
export type OfficeRow = [
  year: number,
  house: Chamber,
  topic: Portfolio,
  sex: 'F' | 'M' | '?' | '-',
  age: '<=45Y' | '46+' | '_U' | '_X',
  positions: number,
]
export type Members = { profiles: Profile[]; roles: OfficeRow[] }

export const populationYears: Record<number, number> = { 2022: 2020, 2023: 2021, 2024: 2021, 2025: 2023, 2026: 2023 }
export const ipuMemberSources = {
  method: 'https://unstats.un.org/sdgs/metadata/files/Metadata-16-07-01a.pdf',
  ratio: 'https://data.ipu.org/dataset/2021-2023-sdg-16-7-1a-ratio-of-youth-in-parliament/',
  age: 'https://data.ipu.org/data-age-data-tools/',
  agenda: 'https://data.ipu.org/specialized-bodies/',
  women: 'https://data.ipu.org/women-ranking/',
  terms: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
}
export function ageURL({ code, from }: { code: string; from: string }) {
  const fields =
    'age_sex_breakdown,age_sex_unavailable,total_members_in_breakdown,total_younger_45,total_younger_40,total_younger_30,min_age_member_parl,min_age_vote_elect'
  const until = new Date(from + 'T00:00:00Z')
  until.setUTCDate(until.getUTCDate() + 1)
  return (
    'https://api.data.ipu.org/v1/chambers/' +
    code +
    '?fields=' +
    fields +
    '&date_range%5Bfrom%5D=' +
    from +
    '&date_range%5Bto%5D=' +
    until.toISOString().slice(0, 10)
  )
}
export function sdgURL({
  numeric,
  house,
  year,
  code,
}: {
  numeric: string
  house: Chamber
  year: number
  code: string
}) {
  return (
    'https://unstats.un.org/SDGAPI/v1/sdg/Series/Data?seriesCode=SG_DMK_PARL' +
    code +
    '_' +
    house +
    '&areaCode=' +
    Number(numeric) +
    '&timePeriod=' +
    year +
    '&pageSize=200'
  )
}
export function reportURL({
  numeric,
  house,
  month,
  measure,
  record,
}: {
  numeric: string
  house: House
  month: string
  measure: MemberMeasure
  record?: Report
}) {
  const year = Number(month.slice(0, 4))
  const dec = month.endsWith('-12')
  if (measure === 'standAge' || measure === 'voteAge' || (dec && !measure.startsWith('women'))) {
    if (measure.endsWith('Share')) return 'https://api.data.ipu.org/v1/reports/age-brackets?month=12&year=2026'
    return record ? ageURL({ code: record.code, from: month + '-01' }) : ipuMemberSources.age
  }
  if (measure === 'womenShare' || measure === 'womenServingCount')
    return ipuMemberSources.women + '?date_month=' + (dec ? 12 : 1) + '&date_year=' + year
  const code =
    measure === 'womenRatio' ? 'MP' : measure.endsWith('Ratio') ? 'YTHR' : measure.endsWith('Share') ? 'YTHP' : 'YTHN'
  return sdgURL({ numeric, house, year, code })
}

export function memberValue({ record, measure }: { record?: Report; measure: MemberMeasure }) {
  if (!record || record.suspended) return undefined
  if (measure === 'womenShare')
    return record.serving && record.womenServingCount != null
      ? (100 * record.womenServingCount) / record.serving
      : undefined
  return record[measure]
}

export function memberScale({ measure, data }: { measure: MemberMeasure; data: RepresentationData }): MagnitudeScale {
  if (measure.endsWith('Ratio')) {
    // A diverging key has its neutral point at one for every year and both chambers.
    const base = mapScale({ values: [-1, 1], unit: 'ratio' })
    const position = (v: number) => base.position(v - 1)
    return {
      ...base,
      position,
      shade: (v) => base.shade(v == null ? undefined : v - 1),
      ticks: [0, 0.5, 1, 1.5, 2].map((value) => ({ value, at: position(value), label: value + '×' })),
    }
  }
  if (measure.endsWith('Share')) return mapScale({ values: [100], unit: '% of MPs' })
  if (measure === 'standAge' || measure === 'voteAge')
    return mapScale({ values: measure === 'voteAge' ? [15, 25] : [17, 50], unit: 'years' })
  const values = Object.values(data).flatMap((rows) =>
    Object.values(rows).flatMap((snapshots) =>
      Object.values(snapshots).map((record) => memberValue({ measure, record }) ?? 0),
    ),
  )
  return mapScale({ values, unit: 'MPs' })
}

export function profileCounts(profile: Profile) {
  const totals = profile.bins.map(([women, men, other]) => women + men + other)
  const through = (n: number) => totals.slice(0, n).reduce((a, b) => a + b, 0)
  const members = through(ages.length)
  const low = totals.findIndex((_, i) => through(i + 1) >= members / 2)
  const high = totals.findIndex((_, i) => through(i + 1) > members / 2)
  return {
    members,
    totals,
    median: low === high ? ages[low] : ages[low] + ' / ' + ages[high],
    youngest: through(2),
    early: through(3),
    young: through(4),
    sex: [0, 1, 2].map((j) => profile.bins.reduce((sum, bin) => sum + bin[j], 0)),
  }
}

export function profileHref({ id, profile, ballot }: { id: string; profile: Profile; ballot: string }) {
  const afterJanuary = profile.from > '2026-01-01'
  const year = Math.max(2021, Math.min(2026, +profile.from.slice(0, 4) + 1))
  const q = new URLSearchParams({
    country: id,
    measure: afterJanuary ? 'youngShare' : 'youngRatio',
    year: String(year),
    ballot,
    cohort: profile.code + '.' + profile.from,
  })
  if (afterJanuary) q.set('month', '12')
  return '/societies/politics/?' + q.toString() + '#composition'
}
export function ballotProfile({ profiles, election }: { profiles: Profile[]; election: Election }) {
  if (!election.session) return undefined
  return profiles.find((row) => row.code === election.key.slice(0, 7) && row.from === election.session)
}

export function profileAt({ profiles, report, month }: { profiles: Profile[]; report?: Report; month: string }) {
  const day = month + '-01'
  if (!report || report.suspended) return undefined
  return profiles.find((row) => row.code === report.code && row.from <= day && (!row.to || row.to >= day))
}

export function compareVintage({ profile, report }: { profile?: Profile; report?: Report }) {
  if (!profile || report?.youngCount == null || report.youngShare == null) return 'unmatched'
  const { members, young, early } = profileCounts(profile)
  if (
    young !== report.youngCount ||
    Math.abs((100 * young) / members - report.youngShare) > 0.050001 ||
    (report.earlyCount != null && report.earlyCount !== early) ||
    (report.earlyShare != null && Math.abs((100 * early) / members - report.earlyShare) > 0.050001)
  )
    return 'different'
  return 'consistent'
}

export function officeLabel([, , topic, sex, age, n]: OfficeRow) {
  if (sex === '-') return n > 0 ? 'Vacant' : topic === 'SPEAKER' ? 'None' : 'No committee'
  const person = sex === 'F' ? (n > 1 ? 'Women' : 'Woman') : sex === 'M' ? (n > 1 ? 'Men' : 'Man') : 'Unknown'
  const group = age === '<=45Y' ? '≤45' : age === '46+' ? '46+' : sex === '?' ? '' : 'Age unknown'
  return (n > 1 ? n + ' ' : '') + person + (group ? ' ' + group : '')
}

export function disclosure({ id, house, year }: { id: string; house: House; year: number }): string | undefined {
  const notes: Record<string, string> = {
    'BGD-LC-2024': 'The SDG return for women refers to the 2019–23 legislature.',
    'BTN-LC-2024': 'The SDG return for women refers to the 2018–23 legislature.',
    'COD-LC-2024': 'The SDG return for women uses the December 2023 election.',
    'MHL-LC-2024': 'The SDG return for women uses the November 2023 election.',
    'SRB-LC-2024': 'The SDG return for women uses the December 2023 election.',
    'IRL-UC-2025': 'IPU reports ten vacancies in this chamber.',
    'URY-UC-2025': 'The SDG return for women uses provisional October 2024 results.',
    'SYR-LC-2026': 'The women’s ratio covers indirectly elected members. Appointed seats were still vacant.',
    'VEN-LC-2026': 'The legislature elected in 2020 was still sitting on 1 January.',
    'TKM-LC-2023': 'The age ratio is withheld. Its source note refers to a different legislature.',
  }
  if (id === 'YEM' && house === 'LC') return 'IPU reports the House elected in 2003.'
  return notes[[id, house, year].join('-')]
}
