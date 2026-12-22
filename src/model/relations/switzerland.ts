import { mapScale, type MagnitudeScale } from '../map-scale.ts'

const px = (code: string) =>
  'https://www.pxweb.bfs.admin.ch/pxweb/de/px-x-' + code + '/px-x-' + code + '/px-x-' + code + '.px/'
export const swissSources = {
  constitution: 'https://www.parlament.ch/centers/documents/en/20240301_BV-en.pdf#page=56',
  rules: 'https://www.bk.admin.ch/dam/fr/sd-web/jwMup4ZmySzY/1987-04-05_explications_du_conseil_federal.pdf#page=16',
  votes: px('1703030000_100'),
  returns: px('1702020000_104'),
  elected: px('1702020000_103'),
  partyShare: 'https://statistik.admin.ch/rm/asset/30146547',
  abbreviations:
    'https://www.swissstats.bfs.admin.ch/data/webviewer/appId/ch.admin.bfs.swissstat/article/issue191719561900-03/package',
  reuse: 'https://www.bfs.admin.ch/fr/utilisation-commerciale',
  data: 'https://swissvotes.ch/page/dataset',
  codebook: 'https://swissvotes.ch/page/dataset/codebook-de.pdf',
  licence: 'https://creativecommons.org/licenses/by/4.0/',
  september:
    'https://opendata.swiss/de/dataset/echtzeitdaten-am-abstimmungstag-zu-eidgenoessischen-abstimmungsvorlagen/resource/ad164682-9a99-478b-b3d8-4a2a2a8da8cb',
  november:
    'https://opendata.swiss/de/dataset/echtzeitdaten-am-abstimmungstag-zu-eidgenoessischen-abstimmungsvorlagen/resource/c024deb8-09f1-42e2-81ad-dd35586fe117',
  jura: 'https://print.parlament.ch/printview/?contentId=352200#page=1',
  women: 'https://www.parlament.ch/en/%C3%BCber-das-parlament/political-women/portraits/peter-von-roten',
  court: 'https://www.bger.ch/files/live/sites/tfl/files/pdf/de/archive/1C_315_2018_yyyy_mm_dd_T_d_13_11_34.pdf#page=1',
  council: 'https://www.admin.ch/en/all-federal-councilors',
  assembly: 'https://www.admin.ch/en/federal-council-elections-since-1848',
  formula: 'https://www.admin.ch/en/federal-councillors-and-their-parties',
  government: 'https://www.bk.admin.ch/dam/en/sd-web/jbupsaI8QYZy/der_bund_kurz_erklaert_2020.pdf#page=43',
  switzerland:
    'https://www.bk.admin.ch/dam/en/sd-web/KYXe43NjDhNT/The%20Swiss%20Confederation.%20A%20brief%20guide%202026.pdf#page=14',
  chiesa: 'https://www.admin.ch/en/federal-council-elections-9-december-2026',
  company: 'https://www.ejpd.admin.ch/de/verantwortungsvolle-unternehmen',
  families:
    'https://www.bsv.admin.ch/de/verfassungsartikel-ueber-die-familienpolitik-eidgenoessische-volksabstimmung-vom-3-maerz-2013',
  europe: 'https://www.europa.eda.admin.ch/en/popular-votes-and-chronology',
  migration: 'https://www.sem.admin.ch/de/umsetzung-des-verfassungsartikels-zur-zuwanderung',
} as const

export type SwissTally = [yes: number, no: number, cast: number | null, eligible: number | null]
export type Proposal = {
  number: number
  date: string
  title: string
  fr?: string
  kind: 1 | 2 | 3 | 4
  cantonRule: boolean
  positions: string
  chambers: [number | null, number | null, number | null, number | null]
  returns: Record<string, SwissTally>
  exceptions?: string[]
  original?: [number, number]
  valid?: Record<string, number>
  provisional?: boolean
  published?: number
}
type Result = [share: number | null, seats: number, women: number, votes: number | null]
export type Renewal = {
  regions: Record<string, Record<string, Result>>
  cabinet: Record<string, string[]>
}
export type SwissBook = { votes: Proposal[]; parliament: Record<number, Renewal>; groups: string[] }
export const cantons: Record<string, string> = {
  VD: 'CH011',
  VS: 'CH012',
  GE: 'CH013',
  BE: 'CH021',
  FR: 'CH022',
  SO: 'CH023',
  NE: 'CH024',
  JU: 'CH025',
  BS: 'CH031',
  BL: 'CH032',
  AG: 'CH033',
  ZH: 'CH040',
  GL: 'CH051',
  SH: 'CH052',
  AR: 'CH053',
  AI: 'CH054',
  SG: 'CH055',
  GR: 'CH056',
  TG: 'CH057',
  LU: 'CH061',
  UR: 'CH062',
  SZ: 'CH063',
  OW: 'CH064',
  NW: 'CH065',
  ZG: 'CH066',
  TI: 'CH070',
}
export const cantonsByRegion = Object.fromEntries(Object.entries(cantons).map(([code, id]) => [id, code]))
export const party: Record<string, [short: string, name: string]> = {
  1: ['FDP', 'Radicals and Liberals'],
  2: ['CVP', 'Christian Democrats'],
  3: ['SP', 'Social Democrats'],
  4: ['SVP', 'Swiss People’s Party'],
  5: ['LPS', 'Liberal Party'],
  6: ['LdU', 'Alliance of Independents'],
  7: ['EVP', 'Evangelical People’s Party'],
  8: ['CSP', 'Christian Social Party'],
  9: ['PdA', 'Party of Labour'],
  10: ['PSA', 'Autonomous Socialists'],
  11: ['POCH', 'Progressive Organisations'],
  12: ['FGA', 'Feminist and green alternatives'],
  13: ['Greens', 'Swiss Green Party'],
  14: ['Rep.', 'Republicans and local lists'],
  15: ['SD', 'Swiss Democrats'],
  16: ['EDU', 'Federal Democratic Union'],
  17: ['FPS', 'Freedom Party'],
  18: ['Lega', 'Lega dei Ticinesi'],
  26: ['Sep.', 'Separatist lists'],
  27: ['Sol.', 'SolidaritéS'],
  31: ['GLP', 'Green Liberals'],
  32: ['BDP', 'Conservative Democrats'],
  33: ['MCR', 'Citizens’ movements'],
  34: ['Centre', 'The Centre'],
  35: ['Others', 'Other lists'],
}
export const groups: Record<string, string> = {
  'br-pos': 'Federal Council',
  'nr-pos': 'National Council',
  'sr-pos': 'Council of States',
  'p-svp': 'SVP · Swiss People’s Party',
  'p-sps': 'SP · Social Democrats',
  'p-fdp': 'FDP · Liberals',
  'p-mitte': 'The Centre',
  'p-cvp': 'CVP · Christian Democrats',
  'p-bdp': 'BDP · Conservative Democrats',
  'p-gps': 'Greens',
  'p-glp': 'GLP · Green Liberals',
  'p-evp': 'EVP · Evangelicals',
  'p-sbv': 'Farmers’ Union',
  'p-sgb': 'Trade Union Federation',
  'p-sav': 'Employers’ Confederation',
  'p-sgv': 'Trade Association',
}
export const positions: Record<string, string> = {
  '1': 'Yes',
  '2': 'No',
  '3': 'No position',
  '4': 'Blank ballot',
  '5': 'Free vote',
  n: 'Neutral',
  '-': 'Outside period',
  '?': '—',
}
export const legalTypes = {
  1: 'Mandatory referendum',
  2: 'Optional referendum',
  3: 'Popular initiative',
  4: 'Direct counterproposal',
}
export const selections: Record<number, string> = {
  700: 'Proportional representation for the National Council',
  1741: 'Protection of tenants and consumers',
  1742: 'Tenant protection · counterproposal',
  1800: 'Civil protection',
  1910: 'Women’s suffrage',
  2230: 'Federal finance reform',
  2240: 'Women’s suffrage',
  2272: 'Housebuilding · counterproposal',
  2340: 'Education',
  2350: 'Scientific research',
  2360: 'Repeal of restrictions on Jesuits and convents',
  2460: 'Economic stabilization policy',
  2880: 'Creation of the canton of Jura',
  2980: 'Nuclear Energy Act',
  3130: 'Energy policy',
  3150: 'Simplified naturalisation',
  3210: 'No new nuclear power plants',
  3220: 'Environmentally responsible energy supply',
  3380: 'Joining the United Nations',
  3440: 'Asylum Act',
  3470: 'Ballot rules for initiatives and counterproposals',
  3550: 'Limiting immigration',
  3650: 'Nuclear phase-out',
  3670: 'Constitutional article on energy',
  3880: 'Joining the European Economic Area',
  4100: 'Public support for culture',
  4110: 'Simplified naturalisation for young foreign nationals',
  4320: 'Illegal immigration',
  4540: 'Asylum Act',
  4590: 'Judicial reform',
  4850: 'Joining the United Nations',
  4900: 'Electricity Market Act',
  4910: 'Abuse of asylum law',
  5250: 'Asylum Act',
  5260: 'Cooperation with Eastern Europe',
  5670: 'Family policy',
  5800: 'Mass immigration initiative',
  5960: 'Taxation of married couples',
  6360: 'Responsible business initiative',
  6650: 'Thirteenth monthly pension',
  6700: 'Renewable electricity supply',
}
export const proposalTitle = (v: Proposal) => selections[v.number] ?? v.title
export const swissvotesLink = (v: Proposal) => 'https://swissvotes.ch/vote/' + (v.number / 10).toFixed(2)
export const voteSource = (v: Proposal) =>
  v.provisional ? (v.date.endsWith('11-29') ? swissSources.november : swissSources.september) : swissSources.votes
const half = new Set(['OW', 'NW', 'BS', 'BL', 'AR', 'AI'])
export function result({ vote, code }: { vote: Proposal; code: string }) {
  const row = vote.returns[code]
  if (!row) return
  const [yes, no, cast, eligible] = row
  const base = vote.valid?.[code] ?? yes + no
  const share = (100 * yes) / base
  const turnout = cast != null && eligible ? (100 * cast) / eligible : undefined
  const accepted = (vote.exceptions?.includes(code) ?? false) || yes * 2 > base
  return { yes, no, base, cast, eligible, share, turnout, accepted, weight: half.has(code) ? 0.5 : 1 }
}
export const paths = {
  all: 'All proposals',
  both: 'Both approved',
  popular: 'Voters only',
  regional: 'Cantons only',
  neither: 'Neither approved',
  single: 'No cantonal test',
}
export type Rule = keyof typeof paths
export function decision(vote: Proposal) {
  const home = result({ vote, code: 'CH' })!
  let weight = 0,
    yes = 0,
    halfYes = 0,
    fullYes = 0
  for (const code of Object.keys(cantons)) {
    const r = result({ vote, code })
    if (r) {
      weight += r.weight
      if (r.accepted) {
        yes += r.weight
        if (r.weight === 1) fullYes++
        else halfYes++
      }
    }
  }
  const regional = 2 * yes > weight
  const type: Rule = !vote.cantonRule
    ? 'single'
    : home.accepted
      ? regional
        ? 'both'
        : 'popular'
      : regional
        ? 'regional'
        : 'neither'
  return {
    vote,
    home,
    yes,
    weight,
    fullYes,
    halfYes,
    share: (100 * yes) / weight,
    type,
    regional,
    passed: home.accepted && (!vote.cantonRule || regional),
    annulled: vote.number === 5960,
  }
}
export type Decision = ReturnType<typeof decision>
export function selection({ book, query }: { book: SwissBook; query: URLSearchParams }) {
  const proposal = Number(query.get('proposal'))
  const year = Number(query.get('council'))
  const canton = (query.get('canton') ?? '').toUpperCase()
  const group = query.get('align') ?? ''
  return {
    number: book.votes.some((v) => v.number === proposal) ? proposal : 6360,
    year: book.parliament[year] ? year : 2023,
    canton: Object.hasOwn(cantons, canton) ? canton : 'ZH',
    group: book.groups.includes(group) ? group : 'p-svp',
  }
}
export function referendumScale(): MagnitudeScale {
  // Reuse the two-sided atlas colours on a linear scale centred on 50%.
  const ramp = mapScale({ values: [-50, 50], unit: 'points' })
  const linear = (v: number) => Math.sign(v) * 1000 * Math.expm1((Math.log1p(0.05) * Math.abs(v)) / 50)
  const position = (v: number) => Math.min(1, Math.max(0, v / 100))
  return {
    position,
    unit: 'Yes share',
    gradient: ramp.gradient,
    shade: (value?: number) => ramp.shade(value == null ? undefined : linear(value - 50)),
    ticks: [0, 25, 50, 75, 100].map((value) => ({ value, label: value + '%', at: position(value) })),
  }
}
export function partyRows({ book, year, canton }: { book: SwissBook; year: number; canton: string }) {
  const { regions, cabinet } = book.parliament[year]
  const seats = Object.values(regions[canton] ?? {}).reduce((s, v) => s + v[1], 0)
  const rows = Array.from(new Set([...Object.keys(regions.CH), ...Object.keys(regions[canton] ?? {})])).map((code) => {
    const [short, name] = party[code],
      national = regions.CH[code],
      local = regions[canton]?.[code]
    return {
      code,
      short,
      name,
      share: national?.[0],
      members: national?.[1],
      women: national?.[2],
      local: local?.[0],
      elected: local?.[1],
      localVotes: local?.[3],
      cabinet: cabinet[code] ?? [],
    }
  })
  return { seats, rows }
}
export function agreement({ book, vote, group }: { book: SwissBook; vote: Proposal; group: string }) {
  const reference = book.groups.indexOf(group)
  const binary = (str: string) => str === '1' || str === '2'
  return book.groups.map((code, i) => {
    const stance = vote.positions[i]
    let same = 0,
      compared = 0,
      first = 0,
      last = 0
    if (i !== reference)
      for (const issue of book.votes) {
        if (issue.date < '1971' || !binary(issue.positions[i]) || !binary(issue.positions[reference])) continue
        first ||= issue.number
        last = issue.number
        compared++
        if (issue.positions[i] === issue.positions[reference]) same++
      }
    const tally = i === 1 ? vote.chambers.slice(0, 2) : i === 2 ? vote.chambers.slice(2) : []
    const roll = tally.length === 2 && tally.every((n) => n != null) ? tally.join('–') : undefined
    return {
      code,
      name: groups[code],
      stance,
      label: positions[stance],
      roll,
      first,
      last,
      same,
      compared,
      share: compared ? (100 * same) / compared : undefined,
    }
  })
}
