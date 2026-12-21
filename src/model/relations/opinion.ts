import { mapScale } from '../map-scale.ts'
import { politicalSources, question, surveyKeys, title } from './politics.ts'

export const trustReport: Record<number, string> = {
  2021: 'https://www.oecd.org/content/dam/oecd/en/publications/reports/2022/07/building-trust-to-reinforce-democracy_1a87cc66/b407f99c-en.pdf',
  2023: 'https://www.oecd.org/content/dam/oecd/en/publications/reports/2024/07/oecd-survey-on-drivers-of-trust-in-public-institutions-2024-results_eeb36452/9a20554b-en.pdf',
  2025: 'https://www.oecd.org/content/dam/oecd/en/publications/reports/2026/06/results-of-the-2025-oecd-survey-on-drivers-of-trust-in-public-institutions_96323a65/9eb63fec-en.pdf',
}
export const firstSurvey =
  'https://www.oecd.org/content/dam/oecd/en/publications/reports/2022/07/survey-design-and-technical-documentation-supporting-the-2021-oecd-survey-on-drivers-of-trust-in-government-institutions_517a9932/6f6093c5-en.pdf'
export const waves = [2021, 2023, 2025]
export const trustFields = { ...surveyKeys, policeTrust: 'Police', partiesTrust: 'Political parties' }
export type TrustKey = keyof typeof trustFields
export const trustNames = Object.keys(trustFields) as TrustKey[]
export const isTrust = (k: string): k is TrustKey => Object.hasOwn(trustFields, k)
export const gaps = {
  voiceGap: [
    'Political voice',
    'Have a say',
    'No say',
    'say',
    'silent',
    'People who feel the system lets people like them have a say in government versus those who do not.',
  ],
  voteGap: [
    'Party alignment',
    'Party in power',
    'Other party',
    'votePower',
    'voteOther',
    'Respondents whose party was in government at the time of the survey versus those whose party was outside it. Includes stated voting intentions for nonvoters where asked.',
  ],
  agencyGap: [
    'Confidence in taking part',
    'Confident',
    'Lack confidence',
    'capable',
    'hesitant',
    'Respondents who feel confident about their own ability to participate in politics versus those who do not.',
  ],
  incomeGap: [
    'Household finances',
    'More worried',
    'Less worried',
    'worried',
    'secure',
    'Somewhat or very concerned about household finances and wellbeing in the next year or two versus little or no concern.',
  ],
  groupGap: [
    'Perceived discrimination',
    'Yes',
    'No',
    'belong',
    'outside',
    'People who say they belong to a group that faces discrimination versus those who do not. The survey leaves the identity of the group open.',
  ],
  sexGap: [
    'Gender',
    'Women',
    'Men',
    'womenTrust',
    'menTrust',
    'Shares by the gender respondents reported to the survey.',
  ],
  youthGap: [
    'Age · government',
    '18–29',
    '50+',
    'young',
    'old',
    'Government trust among respondents aged 18–29 versus those aged 50 or over. Ireland used a wider younger age band in 2021 and is omitted for that wave.',
  ],
  houseGap: [
    'Age · parliament',
    '18–29',
    '50+',
    'youngHouse',
    'oldHouse',
    'Trust in the national parliament or congress among respondents aged 18–29 versus those aged 50 or over.',
  ],
} as const
export type GapKey = keyof typeof gaps
export const gapNames = Object.keys(gaps) as GapKey[]
export const isGap = (k: string): k is GapKey => Object.hasOwn(gaps, k)
export const actions = {
  vote: 'Voted in an election',
  localVote: 'Voted locally',
  referendum: 'Voted in a referendum',
  petitions: 'Created or signed a petition',
  contact: 'Contacted a politician or government',
  consumer: 'Political boycott',
  social: 'Shared political content online',
  meeting: 'Attended a union or party meeting',
  consult: 'Joined a public consultation',
  demonstrate: 'Joined a street protest',
  volunteer: 'Volunteered for a social or environmental cause',
  run: 'Ran for or held office',
} as const
export type ActionKey = keyof typeof actions
export const actionNames = Object.keys(actions) as ActionKey[]
export const isAction = (k: string): k is ActionKey => Object.hasOwn(actions, k)
export type OpinionKey = GapKey | TrustKey | ActionKey
export const opinionKeys = [...trustNames, ...gapNames, ...actionNames]
export const isOpinion = (key: string): key is OpinionKey => isTrust(key) || isGap(key) || isAction(key)
export type Wave = Record<string, number | undefined>
export type OpinionBook = {
  places: Record<string, Record<number, Wave>>
  samples: Record<string, Record<number, { count: number; field: string; page: number }>>
  sources: Record<string, Record<number, { stat: string; page: number }>>
}
export function questionTitle(key: OpinionKey) {
  if (isGap(key)) return 'Trust gap · ' + gaps[key][0].toLowerCase()
  if (isAction(key)) return actions[key]
  if (key === 'partiesTrust') return 'Trust in political parties'
  if (key === 'policeTrust') return 'Trust in the police'
  return title(key)
}
export function opinionDefinition(key: OpinionKey) {
  if (isGap(key)) {
    const [, first, second] = gaps[key]
    return (
      (key === 'houseGap' ? 'Parliament' : 'National government') +
      ' trust · ' +
      first +
      ' minus ' +
      second.toLowerCase() +
      ' · percentage points'
    )
  }
  if (isAction(key)) return 'Share reporting this activity in the previous 12 months'
  return question(key === 'partiesTrust' || key === 'policeTrust' ? 'government' : key)
}
export function waveChoices(key: OpinionKey) {
  if (key === 'groupGap' || key === 'houseGap' || key === 'vote' || key === 'referendum') return [2025]
  if (key === 'youthGap' || key === 'responsive') return [2021, 2023]
  if (isAction(key)) return ['petitions', 'contact', 'consumer', 'social'].includes(key) ? [2023, 2025] : [2023]
  if (key === 'voteGap' || key === 'agencyGap' || key === 'incomeGap') return [2023, 2025]
  return waves
}
export function gapValue({ wave, key }: { wave?: Wave; key: GapKey }) {
  const [, a, b, x, y] = gaps[key]
  const first = wave?.[x]
  const second = wave?.[y]
  if (first == null || second == null) return
  return { a, b, first, second, gap: Math.round((first - second) * 100) / 100 }
}
export function response({ wave, key }: { wave?: Wave; key: OpinionKey }) {
  return isGap(key) ? gapValue({ wave, key })?.gap : wave?.[key]
}
export function opinionScale({ book, key }: { book: OpinionBook; key: OpinionKey }) {
  const values = Object.values(book.places).flatMap((d) => Object.values(d).map((wave) => response({ wave, key }) ?? 0))
  if (!isGap(key)) return mapScale({ values, unit: '% of respondents' })
  const max = Math.max(5, Math.ceil(Math.max(...values.map(Math.abs)) / 5) * 5)
  return mapScale({ values: [-max, max], unit: 'percentage points' })
}
export function workbook({
  book,
  key,
  year,
}: {
  book: OpinionBook
  key: OpinionKey | `influence.${string}`
  year: number
}) {
  const field = isGap(key) ? gaps[key][3] : key
  const from = book.sources[field]?.[year]
  return from ? 'https://stat.link/' + from.stat : politicalSources.survey
}
export function figure({ book, key, year }: { book: OpinionBook; key: OpinionKey; year: number }) {
  const field = isGap(key) ? gaps[key][3] : key
  const from = book.sources[field]?.[year]
  return from ? trustReport[year] + '#page=' + from.page : politicalSources.oecd
}
