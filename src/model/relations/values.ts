import { mapScale } from '../map-scale.ts'

export const valuesSources = {
  source: 'https://doi.org/10.4232/1.14320',
  documentation: 'https://access.gesis.org/dbk/69548?download_purpose=-99',
  tables: 'https://access.gesis.org/dbk/69549?download_purpose=-99',
  attribution: 'https://www.worldvaluessurvey.org/WVSEVSjoint2017.jsp',
}
export const groups = {
  trust: 'Trust in people',
  membership: 'Membership',
  action: 'Political action',
  institutions: 'Confidence in institutions',
  systems: 'Views on government',
} as const
export type ValueGroup = keyof typeof groups
export const responses = {
  general: {
    categories: ['Most people can be trusted', 'Need to be careful'],
    include: [0],
    rule: 'Share choosing trust over caution in dealing with people',
  },
  trust: {
    categories: ['Completely', 'Somewhat', 'Very little', 'No trust at all'],
    include: [0, 1],
    rule: 'Share who trust this group completely or somewhat',
  },
  member: {
    categories: ['No membership reported', 'Member'],
    include: [1],
    rule: 'Share reporting membership, including inactive members',
  },
  action: {
    categories: ['Have done this', 'Might do this', 'Would never do this'],
    include: [0],
    rule: 'Share who have ever taken this action',
  },
  interest: {
    categories: ['Very interested', 'Somewhat interested', 'Little interest', 'No interest'],
    include: [0, 1],
    rule: 'Share very or somewhat interested in politics',
  },
  confidence: {
    categories: ['A great deal', 'Quite a lot', 'Very little', 'No confidence at all'],
    include: [0, 1],
    rule: 'Share with a great deal or quite a lot of confidence',
  },
  system: {
    categories: ['Very good', 'Fairly good', 'Fairly bad', 'Very bad'],
    include: [0, 1],
    rule: 'Share rating this form of government very or fairly good',
  },
  gender: {
    categories: ['Strongly agree', 'Agree', 'Disagree', 'Strongly disagree'],
    include: [0, 1],
    rule: 'Share who agree or strongly agree that men make better political leaders than women',
  },
} as const

type Question = [group: ValueGroup, kind: keyof typeof responses, variable: string, label: string, title: string]
export const values = {
  people: ['trust', 'general', 'A165', 'Most people can be trusted', 'Most people can be trusted'],
  family: ['trust', 'trust', 'D001_B', 'Family', 'Trust in family'],
  known: ['trust', 'trust', 'G007_33_B', 'Personal acquaintances', 'Trust in people known personally'],
  neighbours: ['trust', 'trust', 'G007_18_B', 'Neighbours', 'Trust in neighbours'],
  strangers: ['trust', 'trust', 'G007_34_B', 'People met for the first time', 'Trust at a first meeting'],
  religion: ['trust', 'trust', 'G007_35_B', 'Another religion', 'Trust in people of another religion'],
  nationality: ['trust', 'trust', 'G007_36_B', 'Another nationality', 'Trust in people of another nationality'],
  members: ['membership', 'member', 'A068', 'Political party or group', 'Party membership'],
  unions: ['membership', 'member', 'A067', 'Trade union', 'Union membership'],
  associations: ['membership', 'member', 'A072', 'Professional association', 'Professional associations'],
  congregations: ['membership', 'member', 'A065', 'Religious organisation', 'Religious organisations'],
  culture: ['membership', 'member', 'A066', 'Education, arts or culture', 'Education and cultural groups'],
  clubs: ['membership', 'member', 'A074', 'Sports or recreation', 'Sports and recreation clubs'],
  conservation: ['membership', 'member', 'A071', 'Environmental group', 'Environmental groups'],
  interest: ['action', 'interest', 'E023', 'Interested in politics', 'Interest in politics'],
  petition: ['action', 'action', 'E025', 'Signed a petition', 'Signed a petition'],
  protest: ['action', 'action', 'E027', 'Attended a demonstration', 'Attended a demonstration'],
  boycott: ['action', 'action', 'E026', 'Joined a boycott', 'Joined a boycott'],
  strike: ['action', 'action', 'E028', 'Joined an unofficial strike', 'Joined an unofficial strike'],
  parties: ['institutions', 'confidence', 'E069_12', 'Political parties', 'Confidence in parties'],
  chamber: ['institutions', 'confidence', 'E069_07', 'Parliament', 'Confidence in parliament'],
  executive: ['institutions', 'confidence', 'E069_11', 'Government', 'Confidence in government'],
  police: ['institutions', 'confidence', 'E069_06', 'Police', 'Confidence in the police'],
  judiciary: ['institutions', 'confidence', 'E069_17', 'Justice system', 'Confidence in courts'],
  democracy: ['systems', 'system', 'E117', 'Democracy', 'Democratic government'],
  experts: ['systems', 'system', 'E115', 'Decisions by experts', 'Rule by experts'],
  strongman: ['systems', 'system', 'E114', 'Unchecked leader', 'Leader free to bypass parliament and elections'],
  military: ['systems', 'system', 'E116', 'Military rule', 'Military rule'],
  leadership: ['systems', 'gender', 'D059', 'Men make better leaders', 'Preference for male leaders'],
} as const satisfies Record<string, Question>

export type ValueKey = keyof typeof values
export const valueKeys = Object.keys(values) as ValueKey[]
export const isValues = (key: string): key is ValueKey => Object.hasOwn(values, key)
export const groupKeys = Object.keys(groups) as ValueGroup[]
export function valueGroup(group: ValueGroup) {
  return valueKeys.filter((key) => values[key][0] === group)
}
export const studyNames = {
  latest: 'Latest sample per place',
  EVS: 'European Values Study',
  WVS: 'World Values Survey',
} as const
export type Study = keyof typeof studyNames
export type Sample = {
  place: string
  source: Exclude<Study, 'latest'>
  start: string
  end: string
  page: number
  total: number
  answers: Partial<Record<string, [page: number, percentages: (number | null)[]]>>
}
export type ValuesBook = {
  questions: Record<string, number>
  places: Record<string, Sample[]>
}
export function questionAt({ book, key }: { book: ValuesBook; key: ValueKey }) {
  return valuesSources.documentation + '#page=' + book.questions[values[key][2]]
}
export function studyAt({ sample, key }: { sample?: Sample; key: ValueKey }) {
  const page = sample?.answers[values[key][2]]?.[0]
  return page ? valuesSources.tables + '#page=' + page : undefined
}
export function sampleFor({ book, id, study }: { book: ValuesBook; id: string; study: Study }) {
  const samples = book.places[id] ?? []
  return study === 'latest' ? samples[0] : samples.find((s) => s.source === study)
}
// Study filters alter coverage, including which wave is newest in a place.
// The same survey response keeps its colour across those views.
export function civicScale({ book, key }: { book: ValuesBook; key: ValueKey }) {
  const shares = Object.values(book.places)
    .flat()
    .map((sample) => answer({ sample, key })?.value)
    .filter((v) => v != null)
  return mapScale({ values: shares, unit: '% of weighted responses' })
}
export function answer({ sample, key }: { sample?: Sample; key: ValueKey }) {
  const [, kind, variable] = values[key]
  const row = sample?.answers[variable]
  if (!row) return
  const { categories, rule } = responses[kind]
  const included: readonly number[] = responses[kind].include
  const total = included.reduce<number>((sum, i) => sum + Math.round(10 * (row[1][i] ?? 0)), 0)
  return {
    value: total / 10,
    rule,
    rows: [...categories, 'Don’t know', 'No answer', 'Other missing'].map((label, i) => ({
      label,
      value: row[1][i],
      counts: included.includes(i),
    })),
  }
}
