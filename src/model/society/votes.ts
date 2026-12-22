import { keyedScale, share } from './figures.ts'
import type { LocalReading, RegionalSheet } from './regions.ts'

export const voteSources = {
  law: 'https://www.val.se/english/the-swedish-electoral-system/the-right-to-vote-and-voting-cards',
  register: 'https://www.scb.se/contentassets/1a32243d72e5443cae13cb4162b2e007/me0105_2022a01_br_me09br2301.pdf',
  candidates: 'https://www.scb.se/contentassets/4df37246f586465991189fc7d4f1593d/me0107_staf_2022_230227.pdf',
  definitions:
    'https://www.scb.se/hitta-statistik/statistik-efter-amne/demokrati/allmanna-val/allmanna-val-nominerade-och-valda/produktrelaterat/Fordjupad-information/fakta-om-statistiken-over-nominerade-och-valda/',
  scb: 'https://www.scb.se/vara-tjanster/oppna-data/',
}
export const voteTable = (table: number) => 'https://statistikdatabasen2.scb.se/sv/table/TAB' + table
export const ballots = {
  parliament: { title: 'Parliament', turnout: 5107, parties: 5252, roll: 3534, assembly: undefined },
  region: { title: 'Regional councils', turnout: 5421, parties: 2144, roll: 2171, assembly: 2153 },
  municipality: { title: 'Municipal councils', turnout: 5422, parties: 5597, roll: 2019, assembly: 5598 },
}
export const voteSexes = { T: 'Both sexes', F: 'Women', M: 'Men' }
export const voteYears = ['2022', '2018'] as const
export const voteGroups = {
  abroad: { label: 'Born abroad', index: 2, base: 0 },
  domestic: { label: 'Born in Sweden', index: 1, base: 0 },
  young: { label: 'Ages 18–29', index: 4, base: 3 },
  adult: { label: 'Ages 30–49', index: 5, base: 3 },
  mature: { label: 'Ages 50–64', index: 6, base: 3 },
  older: { label: 'Ages 65+', index: 7, base: 3 },
  citizen: { label: 'Swedish citizens', index: 9, base: 8 },
  foreign: { label: 'Foreign citizens', index: 10, base: 8 },
}
const arrival = [
  'All eligible',
  'Born in Sweden',
  'Other Nordic countries',
  'Rest of EU / EFTA',
  'Rest of world',
  'All born abroad',
  'Protection and family',
  'Other migration grounds',
  '10+ years in Sweden',
  'Under 10 years in Sweden',
]
export const ballotKeys = Object.keys(ballots) as Ballot[]
export const voteMaps = { turnout: 'Turnout', change: 'Change since 2018', share: 'Share of electorate' }
export type Ballot = keyof typeof ballots
export type VoteSex = keyof typeof voteSexes
export type VoteYear = (typeof voteYears)[number]
export type VoteGroup = keyof typeof voteGroups
export type VoteMeasure = keyof typeof voteMaps
type Pair = [number | null, number | null]
// SCB reports eligible people and the turnout percentage. Nominations and
// elected candidates have separate counts, and separately suppressed totals.
type Register = { turnout: Pair[]; december: (number | null)[]; office?: Pair[] }
type Period = { areas: Record<string, Register>; parties: Record<string, Pair[]> }
export type VoteData = {
  names: Record<string, string>
  nuts: Record<string, string>
  parties: Record<string, string>
  sources: Record<string, string>
  official: Record<string, Pair>
  history: Record<VoteSex, Record<string, Pair[]>>
  periods: Record<VoteYear, Record<VoteSex, Period>>
}
export type VoteBook = Record<Ballot, VoteData>
export type VoteOptions = {
  ballot: Ballot
  sex: VoteSex
  year: VoteYear
  group: VoteGroup
  measure: VoteMeasure
  groups: VoteGroup[]
}

export function voteOptions({ query }: { query: URLSearchParams }): VoteOptions {
  const ballot = ballotKeys.find((b) => query.get('voteBody') === b) ?? 'parliament'
  const sex = (Object.keys(voteSexes) as VoteSex[]).find((s) => query.get('voteSex') === s) ?? 'T'
  const year = voteYears.find((y) => query.get('voteYear') === y) ?? '2022'
  const groups = (Object.keys(voteGroups) as VoteGroup[]).filter(
    (k) => ballot !== 'parliament' || voteGroups[k].base < 8,
  )
  const group = groups.find((g) => query.get('voteGroup') === g) ?? groups[0]
  const measure =
    (Object.keys(voteMaps) as VoteMeasure[]).find(
      (m) => query.get('voteMap') === m && (m !== 'change' || year === '2022'),
    ) ?? 'turnout'
  return { ballot, sex, year, group, measure, groups }
}

function slice({ count, total }: { count?: number | null; total?: number | null }) {
  return { count, total, pct: share({ count, total }) }
}

function candidates({ rows, group }: { rows?: Pair[]; group: VoteGroup }) {
  const { index, base } = voteGroups[group]
  const within = (position: number) => slice({ count: rows?.[index]?.[position], total: rows?.[base]?.[position] })
  return { nominated: within(0), elected: within(1) }
}
export type SeatShare = ReturnType<typeof slice>

export function voteView({
  options,
  query,
  data,
  shapes,
}: {
  options: VoteOptions
  query: URLSearchParams
  data: VoteData
  shapes: RegionalSheet
}) {
  const { year, sex, group, ballot, groups, measure } = options
  const body = ballots[ballot]
  const current = data.periods[year][sex]
  const area = query.get('voteArea') ?? ''
  const valid = Object.hasOwn(current.areas, area) && (ballot !== 'region' || !area.startsWith('09'))
  const active = valid ? area : '00'
  const county = active === '00' ? '01' : active.slice(0, 2)
  const read = ({ code, choice = group }: { code: string; choice?: VoteGroup }) => {
    const { index, base } = voteGroups[choice]
    const latest = current.areas[code]
    const [count, turnout] = latest.turnout[index]
    const eligible = slice({ count, total: latest.turnout[base][0] })
    const rates = voteYears.map((y) => data.periods[y][sex].areas[code].turnout[index][1])
    const change = rates[0] != null && rates[1] != null ? rates[0] - rates[1] : undefined
    const name = code === '00' ? 'Sweden' : data.names[code]
    return {
      ...candidates({ rows: latest.office, group: choice }),
      office: !!latest.office && base < 8,
      code,
      name,
      eligible,
      turnout,
      change,
      previous: rates[1],
      recent: rates[0],
      value: measure === 'share' ? eligible.pct : measure === 'change' ? change : (turnout ?? undefined),
    }
  }
  const country = read({ code: '00' })
  const focus = read({ code: active })
  const hasOffice = voteGroups[group].base < 8
  const selected = voteGroups[group]
  const series = [
    ...voteYears.map((y) => ({ year: y, ...candidates({ rows: data.periods[y][sex].areas['00'].office, group }) })),
    ...Object.entries(data.history[sex])
      .reverse()
      .map(([year, rows]) => ({ year, ...candidates({ rows, group }) })),
  ]
  const parties = Object.entries(current.parties).map(([code, rows]) => ({
    code: code === 'ÖVRIGA' ? 'Other' : code,
    name: code === 'ÖVRIGA' ? 'Other parties' : data.parties[code],
    ...candidates({ rows, group }),
  }))
  const countryGroups = groups.map((choice) => ({
    ...read({ code: '00', choice }),
    choice,
    label: voteGroups[choice].label,
  }))
  const supplement = arrival.map((label, i) => {
    const national = current.areas['00'].december[i]
    const here = current.areas[active].december[i]
    const earlier = data.periods['2018'][sex].areas[active].december[i]
    const later = data.periods['2022'][sex].areas[active].december[i]
    return { label, national, here, earlier, later, i }
  })
  const municipalities = Object.keys(data.names)
    .filter(
      (id) =>
        id.length === 4 && (active === '00' || id.startsWith(county)) && (ballot !== 'region' || !id.startsWith('09')),
    )
    .map((code) => read({ code }))
  const counties = Object.keys(data.nuts).map((code) => read({ code }))
  const shapesById = new Map(shapes.areas.map((a) => [a.id, a]))
  const rows: LocalReading[] = counties.map((row) => {
    const shape = shapesById.get(data.nuts[row.code])!
    return { area: { ...shape, id: row.code }, value: row.value }
  })
  const mapFocus = rows.find((row) => row.area.id === county)!
  const scale = keyedScale({
    breaks:
      measure === 'change'
        ? [-10, -5, 0, 5, 10]
        : measure === 'share'
          ? (selected.base === 0 && selected.index === 1) || (selected.base === 8 && selected.index === 9)
            ? [50, 70, 80, 90, 100]
            : [0, 8, 15, 25, 40]
          : group === 'foreign'
            ? [15, 25, 35, 45, 55]
            : group === 'abroad'
              ? [40, 50, 60, 70, 80]
              : [60, 70, 80, 85, 95],
    unit: measure === 'change' ? 'Turnout · pp' : measure === 'share' ? '% of electorate' : '% voting',
  })
  return {
    ...options,
    body,
    data,
    selected,
    country,
    active,
    focus,
    county,
    parties,
    series,
    supplement,
    countryGroups,
    hasOffice,
    municipalities,
    counties,
    rows,
    mapFocus,
    scale,
    turnoutUrl: voteTable(body.turnout),
    partyUrl: voteTable(body.parties),
    officeUrl: voteTable(focus.office && active !== '00' && body.assembly ? body.assembly : body.parties),
    decemberUrl: voteTable(active === '00' ? 4255 : active.length === 2 ? 4268 : 5211),
  }
}
export type VoteView = ReturnType<typeof voteView>
export type VoteArea = VoteView['focus']
