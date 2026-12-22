import { returns, type PartySeats } from '../../data/atlas/relations/national.ts'
import { mapScale } from '../map-scale.ts'

export const politicalSources = {
  ipu: 'https://data.ipu.org/data-tools/api/',
  ipuData: 'https://api.data.ipu.org/v1/elections',
  ipuDictionary: 'https://data.ipu.org/data-dictionary/',
  ipuLicence: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
  parlgov: 'https://doi.org/10.7910/DVN/2VZ5ZC',
  parlbook: 'https://dataverse.harvard.edu/api/access/datafile/10437085',
  vdem: 'https://doi.org/10.23696/vdemds26',
  vbook: 'https://v-dem.net/documents/70/codebook_v16.pdf',
  vparty: 'https://doi.org/10.23696/vpartydsv2',
  vpbook: 'https://v-dem.net/static/website/img/refs/vparty_codebook_v2.pdf',
  vterms: 'https://v-dem.net/about/faq/',
  vrelease: 'https://github.com/vdeminstitute/vdemdata/tree/f4dd26922e658442524dfd954bf14f7ebe622d5d',
  sa: 'https://creativecommons.org/licenses/by-sa/4.0/',
  oecd: 'https://www.oecd.org/en/publications/government-at-a-glance-2025_0efd0bcd-en/full-report/levels-of-trust-in-public-institutions_62a3b94e.html',
  survey:
    'https://sdmx.oecd.org/public/rest/data/OECD.GOV.GIP,DSD_GOV_INT@DF_GOV_TDG_2025,1.0/?format=csvfilewithlabels',
  surveyMethod:
    'https://www.oecd.org/content/dam/oecd/en/publications/support-materials/2024/07/oecd-survey-on-drivers-of-trust-in-public-institutions-2024-results_eeb36452/2023%20Trust%20Survey%20-%20Technical%20annex.pdf',
  oecdTerms: 'https://www.oecd.org/en/about/terms-conditions.html',
}
export type Election = {
  key: string
  start: string
  end?: string
  session?: string
  registered?: number
  voters?: number
  women?: number
  members?: number
  atStake?: number
  winning?: number
  change?: boolean
  inOffice?: string
  governing?: number
  parties: PartySeats[]
}
export type Elections = Record<string, Election[]>
export type Estimate = [point: number, low: number, high: number]
export type Expert = Record<string, Record<number, Estimate>>
export type Survey = Record<string, Record<number, Partial<Record<SurveyKey | 'low' | 'neutral' | 'unsure', number>>>>
export type Office = {
  date: string
  key: number
  name: string
  caretaker: boolean
  rows: { key: number; name: string; short: string; pm: boolean }[]
}
export type Party = {
  key: number
  name: string
  short?: string
  vote?: number
  seats?: number
  total?: number
  support?: number
  alliance?: number
  bloc?: string
}
export type HistoryEntry = { date: string; key?: number; rows: Party[] }
export type Government = {
  cabinets: Office[]
  parlgov: HistoryEntry[]
  vparty: HistoryEntry[]
  units: Record<string, Record<number, string>>
}
export const cabinetRoles = [
  'Head of government',
  'Cabinet minister',
  'Outside support',
  'Opposition',
  'No government formed',
] as const
export const returnsKeys = {
  turnout: ['Voter turnout', 'Ballots cast as a share of registered voters', '% of registered voters'],
  voters: ['Voters', 'People who cast ballots', 'people'],
  registered: ['Registered voters', 'People on the electoral roll', 'people'],
  women: ['Women elected', 'Women as a share of members in the IPU election return', '% of members'],
  womenCount: ['Women elected · number', 'Women in the IPU election return', 'members'],
  seats: ['Seats at stake', 'Seats included in the renewal', 'seats'],
  largest: [
    'Largest group’s seat share',
    'Largest category in a complete breakdown, including blocs and independents',
    '% of seats',
  ],
  winning: ['Parties winning seats', 'Parties or electoral lists that won at least one seat', 'parties or lists'],
  governing: ['Parties in government', 'Parties in the government formed after the election', 'parties'],
} as const
export const surveyKeys = {
  government: 'National government',
  parliament: 'Parliament',
  local: 'Local government',
  justice: 'Courts and legal system',
  service: 'Civil service',
  voice: 'Having a say in government',
  confidence: 'Confidence in participating',
  responsive: 'Policy responds to a majority',
  data: 'Legitimate use of personal data',
} as const
export const expertKeys = {
  polarization: [
    'Political polarization',
    'Social interactions across political camps · 0 usually friendly, 2 mixed, 4 usually hostile',
    'v2cacamps_osp',
    253,
  ],
  elections: [
    'Electoral democracy',
    'Suffrage, contested elections, civil liberties and elected officials',
    'v2x_polyarchy',
    47,
  ],
  integrity: [
    'Clean elections',
    'Registration, electoral administration, coercion and irregularities',
    'v2xel_frefair',
    52,
  ],
  courts: [
    'Judicial limits on government',
    'Court independence and government compliance with judgments',
    'v2x_jucon',
    54,
  ],
  legislature: [
    'Legislative oversight',
    'The legislature’s ability to question and investigate the executive',
    'v2xlg_legcon',
    54,
  ],
  expression: ['Freedom of expression', 'Media freedom and the ability to discuss politics', 'v2x_freexp_altinf', 50],
  association: [
    'Freedom of association',
    'Independence of parties and civil society organizations',
    'v2x_frassoc_thick',
    51,
  ],
  law: ['Rule of law', 'Predictable enforcement and public officials’ compliance with the law', 'v2x_rule', 334],
  corruption: ['Political corruption', 'Bribery and misuse of office · higher means more corruption', 'v2x_corr', 331],
  access: [
    'Equal access to power',
    'Political power across social groups, income groups and genders',
    'v2xeg_eqaccess',
    60,
  ],
  gender: [
    'Women’s political empowerment',
    'Women’s civil liberties, participation and representation',
    'v2x_gender',
    333,
  ],
  liberties: [
    'Civil liberties',
    'Freedom from coercion and protection of political and private rights',
    'v2x_civlib',
    327,
  ],
} as const
export type ReturnKey = keyof typeof returnsKeys
export type SurveyKey = keyof typeof surveyKeys
export type ExpertKey = keyof typeof expertKeys
export type Measure = ReturnKey | ExpertKey | SurveyKey
export function isSurvey(measure: Measure): measure is SurveyKey {
  return Object.hasOwn(surveyKeys, measure)
}
export function isElection(measure: Measure): measure is ReturnKey {
  return Object.hasOwn(returnsKeys, measure)
}
export const indicators = Object.keys({ ...returnsKeys, ...expertKeys, ...surveyKeys }) as Measure[]
export function title(measure: Measure) {
  if (isElection(measure)) return returnsKeys[measure][0]
  if (!isSurvey(measure)) return expertKeys[measure][0]
  return ['voice', 'confidence', 'responsive', 'data'].includes(measure)
    ? surveyKeys[measure]
    : 'Trust in ' + surveyKeys[measure].toLowerCase()
}
export function question(measure: SurveyKey) {
  if (measure === 'voice') return 'Respondents who feel the political system lets people like them have a say'
  if (measure === 'confidence') return 'Respondents confident in their ability to participate in politics'
  if (measure === 'responsive')
    return 'Respondents who think government would change a national policy if most people opposed it'
  if (measure === 'data') return 'Respondents who expect government to use personal data for legitimate purposes'
  return 'Respondents rating their trust from 6 to 10 on a 0–10 scale'
}
export function periods(measure: Measure) {
  if (isSurvey(measure)) return [2021, 2023]
  return isElection(measure)
    ? Array.from({ length: 14 }, (_, i) => 2013 + i)
    : Array.from({ length: 80 }, (_, i) => 1946 + i)
}
export function yearFor({ measure, requested }: { measure: Measure; requested: number }) {
  const options = periods(measure)
  return options.includes(requested) ? requested : options.at(-1)!
}
export function expertSource(measure: ExpertKey) {
  return politicalSources.vbook + '#page=' + expertKeys[measure][3]
}
export function electionURL(key: string) {
  const [country, chamber] = key.split('-')
  return 'https://data.ipu.org/parliament/' + country + '/' + country + '-' + chamber + '/election/' + key + '/'
}
export function dateLabel(iso: string) {
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
export function voteDate(row: Election) {
  return [dateLabel(row.start), ...(row.end ? [dateLabel(row.end)] : [])].join(' – ')
}
export const electionYear = (row: Election) => Number((row.end ?? row.start).slice(0, 4))
export function eligible({ list, year }: { list?: Election[]; year: number }) {
  // Always choose the latest renewal. Do not silently substitute an earlier
  // election because a vote count, party list or denominator is missing.
  return list
    ?.filter((r) => electionYear(r) > year - 5 && electionYear(r) <= year)
    .sort((a, b) => (b.end ?? b.start).localeCompare(a.end ?? a.start))[0]
}
export function percent(n?: number, denominator?: number) {
  return n == null || denominator == null || denominator <= 0 ? undefined : (100 * n) / denominator
}

export function asReturn(row: Election) {
  const record = returns[row.key]
  const reported = record?.turnout
  const parties = record?.seats?.parties ?? row.parties
  const atStake = record?.seats?.total ?? row.atStake
  const total = parties.reduce((n, p) => n + p[2], 0)
  // The smaller Danish tally has one precise territory definition in the
  // published national result. Else do not divide unmatched reporting units.
  const denominator =
    row.key === 'DK-LC01-E20260324' && total === 175
      ? 175
      : total === atStake || total === row.members
        ? total
        : undefined
  const voters = reported?.voters ?? row.voters
  const registered = reported ? reported.registered : row.registered
  const turnout = reported?.rate ?? percent(voters, registered)
  const ipuTurnout = percent(row.voters, row.registered)
  const official = reported?.url
  const url = electionURL(row.key)
  const seatsURL = record?.seats?.url ?? (row.key === 'DK-LC01-E20260324' ? record?.votes?.url : undefined) ?? url
  const values: Partial<Record<ReturnKey, number | undefined>> = {
    turnout,
    voters,
    registered,
    seats: atStake,
    women: percent(row.women, row.members),
    womenCount: row.women,
    largest: denominator ? percent(Math.max(...parties.map((p) => p[2])), denominator) : undefined,
    winning: row.winning,
    governing: row.governing,
  }
  const breakdown = parties.map(([key, name, seats]) => {
    const n = record?.votes?.values[key]
    const vote = record?.votes?.valid ? percent(n, record.votes.valid) : n
    const share = percent(seats, denominator)
    return { key, name, seats, share, raw: n, vote }
  })
  // Keep the full ballot denominator. This residual includes any unmatched
  // represented party as well as votes cast for lists that won no seats.
  const outsideVotes = record?.votes?.valid
    ? record.votes.valid - breakdown.reduce((sum, party) => sum + (party.raw ?? 0), 0)
    : undefined
  return {
    url,
    seatsURL,
    official,
    record,
    voters,
    registered,
    turnout,
    ipuTurnout,
    values,
    breakdown,
    outsideVotes,
    total,
    denominator,
    atStake,
  }
}
export function target({ measure, election }: { measure: ReturnKey; election: ReturnType<typeof asReturn> }) {
  const other = election.record?.turnout?.secondary
  if (other?.field === measure) return other.url
  if (['turnout', 'voters', 'registered'].includes(measure)) return election.official ?? election.url
  return measure === 'largest' ? election.seatsURL : election.url
}

export function indexScale(measure: ExpertKey) {
  const max = measure === 'polarization' ? 4 : 1
  const base = mapScale({ values: [0, 100], unit: '/100' })
  return {
    ...base,
    unit: '0–' + max,
    position: (v: number) => base.position((100 * v) / max),
    shade: (v?: number) => base.shade(v == null ? undefined : (100 * v) / max),
    ticks: base.ticks.map((t) => ({ ...t, value: (t.value * max) / 100, label: String((t.value * max) / 100) })),
  }
}

export function politicalScale({ measure, elections }: { measure: Measure; elections: Elections }) {
  if (isSurvey(measure)) return mapScale({ values: [0, 100], unit: '% of respondents' })
  if (!isElection(measure)) return indexScale(measure)
  const unit = returnsKeys[measure][2]
  if (unit.startsWith('%')) return mapScale({ values: [0, 100], unit })
  const values = Object.values(elections)
    .flat()
    .map((r) => asReturn(r).values[measure] ?? 0)
  return mapScale({ values, unit })
}
export function series({ expert, id, measure }: { expert: Expert; id: string; measure: ExpertKey }) {
  return periods(measure).map((year) => {
    const [value, low, high] = expert[id]?.[year] ?? []
    return { year, value, low, high }
  })
}
