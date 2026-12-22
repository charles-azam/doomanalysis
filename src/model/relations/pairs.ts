import type { StockProfile } from '../society/migration.ts'
import { societyParams } from '../society/links.ts'
import { directAid, pairRole, type History } from './conflict.ts'

export const sources = {
  un: 'https://digitallibrary.un.org/record/4060887',
  unTerms: 'https://digitallibrary.un.org/record/4060887/files/2026_10_15_votes_ga_1.md',
  unFile: 'https://digitallibrary.un.org/record/4060887/files/2026_10_15_votes_ga.csv',
  unRecord: 'https://digitallibrary.un.org/record/',
  stock: 'https://www.un.org/development/desa/pd/content/international-migrant-stock',
  stockFile:
    'https://www.un.org/development/desa/pd/sites/www.un.org/development/desa/pd/files/undesa_pd_2024_ims_stock_by_sex_destination_and_origin.xlsx',
  imf: 'https://data.imf.org/en/datasets/IMF.STA:IMTS',
  imfTerms: 'https://www.imf.org/en/About/copyright-and-terms',
  dta: 'https://datacatalog.worldbank.org/search/dataset/0065624/content-of-deep-trade-agreements-version-2',
  dtaFile:
    'https://datacatalogfiles.worldbank.org/ddh-published/0065624/2/DR0093615/DTA%201.0%20-%20Horizontal%20Content%20%28v2%29.xlsx',
}

export type Goods = {
  mirror: number[]
  // First observation year, then two entries per year [exports, imports].
  flows: Record<string, [number, ...(number | null)[]]>
}
export type Votes = { members: string[]; years: Record<number, string[]> }
export type Resolution = [id: number, date: string, symbol: string, title: string, note: 0 | 1]
export type Treaty = { name: string; coverage: string; type: string; goods: string; services: string; areas: string }
export type Treaties = {
  agreements: Record<number, Treaty>
  pairs: Record<string, [id: number, first: number, last: number][]>
}

export function twoWay({ goods, partner, year }: { goods: Goods; partner: string; year: number }) {
  const line = goods.flows[partner]
  const pos = line ? 1 + 2 * (year - line[0]) : -1
  const outbound = pos >= 1 ? (line[pos] ?? null) : null
  const inbound = pos >= 1 ? (line[pos + 1] ?? null) : null
  return { outbound, inbound, mirror: goods.mirror.includes(year) }
}

export function stocks({ book, partner, year }: { book: StockProfile; partner: string; year: number }) {
  const i = book.years.indexOf(year)
  return { abroad: book.destinations[partner]?.[i] ?? null, residents: book.origins[partner]?.[i] ?? null }
}

export function tradeSource({
  id,
  partner,
  year,
  mirror,
}: {
  id: string
  partner: string
  year: number
  mirror: boolean
}) {
  const aliases: Record<string, string> = { PSE: 'WBG', XKX: 'KOS' }
  const from = mirror ? partner : id,
    to = mirror ? id : partner
  return (
    'https://api.imf.org/external/sdmx/2.1/data/IMF.STA,IMTS/' +
    (aliases[from] ?? from) +
    '.XG_FOB_USD+MG_CIF_USD.' +
    (aliases[to] ?? to) +
    '.A?startPeriod=' +
    year +
    '&endPeriod=' +
    year +
    '&detail=dataonly'
  )
}

export function initialPartner({
  id,
  requested,
  available,
  goods,
}: {
  id: string
  requested: string
  available: string[]
  goods: Goods
}) {
  if (requested !== id && available.includes(requested)) return requested
  const featured: Record<string, string> = { FRA: 'DEU', DEU: 'FRA', DZA: 'FRA', LBN: 'FRA' }
  if (available.includes(featured[id])) return featured[id]
  const options = available.filter((k) => k !== id)
  const ranked = options
    .map((partner) => {
      const { outbound, inbound } = twoWay({ goods, partner, year: 2025 })
      return { partner, value: (outbound ?? 0) + (inbound ?? 0) }
    })
    .sort((a, b) => b.value - a.value)
  return ranked[0]?.value ? ranked[0].partner : options.includes('FRA') ? 'FRA' : options[0]
}

export const voteNames = { Y: 'Yes', N: 'No', A: 'Abstain', X: 'No vote' }
export type Vote = keyof typeof voteNames
export const voteTypes = {
  all: 'All recorded votes',
  opposed: 'Opposite votes',
  same: 'Same yes or no',
  abstention: 'Abstentions',
  nonvote: 'Non-voting',
}
export type VoteCategory = Exclude<keyof typeof voteTypes, 'all'>
export function voteCategory({ a, b }: { a: string; b: string }): VoteCategory | undefined {
  if (!Object.hasOwn(voteNames, a) || !Object.hasOwn(voteNames, b)) return
  if (a === 'X' || b === 'X') return 'nonvote'
  if (a === 'A' || b === 'A') return 'abstention'
  return a === b ? 'same' : 'opposed'
}

export function tally({ rolls, from, to }: { rolls?: string[]; from: number; to: number }) {
  const result = { opposed: 0, same: 0, abstention: 0, nonvote: 0 }
  if (rolls && from !== to && from >= 0 && to >= 0)
    for (const ballot of rolls) {
      const category = voteCategory({ a: ballot[from], b: ballot[to] })
      if (category) result[category]++
    }
  const comparable = result.opposed + result.same
  const records = comparable + result.abstention + result.nonvote
  return { ...result, records, comparable, agreement: comparable ? (100 * result.same) / comparable : null }
}
export type Tally = ReturnType<typeof tally>

export function decisions({
  metadata,
  rolls,
  from,
  to,
}: {
  metadata: Resolution[]
  rolls: string[]
  from: number
  to: number
}) {
  if (metadata.length !== rolls.length || from < 0 || to < 0 || from === to) return []
  return metadata.flatMap(([id, date, symbol, title, note], index) => {
    const a = rolls[index][from] as Vote,
      b = rolls[index][to] as Vote
    const category = voteCategory({ a, b })
    return category ? [{ id, date, symbol, title, note, a, b, category, index }] : []
  })
}

export type Decision = ReturnType<typeof decisions>[number]
export type Alignment = 'both' | 'partner' | 'other' | 'neither'
export type DecisionRow = Decision & { c?: 'Y' | 'N'; alignment?: Alignment }

// Use the original ballot index, since missing membership rows already
// dropped out of the selected pair. Do not zip two filtered registers.
export function sharedRolls({ list, rolls, third }: { list: Decision[]; rolls: string[]; third: number }) {
  const aligned: DecisionRow[] = []
  const counts: Record<Alignment | 'all', number> = { all: 0, both: 0, partner: 0, other: 0, neither: 0 }
  for (const entry of list) {
    if (entry.category !== 'same' && entry.category !== 'opposed') continue
    const c = rolls[entry.index]?.[third]
    if (c !== 'Y' && c !== 'N') continue
    const match = entry.a === c
    const alignment = entry.a === entry.b ? (match ? 'both' : 'partner') : match ? 'other' : 'neither'
    aligned.push({ ...entry, c, alignment })
    counts[alignment]++
  }
  counts.all = aligned.length
  return { aligned, counts, withPartner: counts.both + counts.partner, withOther: counts.both + counts.other }
}

export function pairKey({ id, partner }: { id: string; partner: string }) {
  return id < partner ? id + partner : partner + id
}

export function tradeFilters({ product, flow }: { product: string; flow: string }) {
  const hs = /^[0-9]{4}$/.test(product) ? '&product=' + product : ''
  const direction = ['exports', 'imports', 'total'].includes(flow) ? '&flow=' + flow : ''
  return hs + direction
}

// Keep the dated pair even when the migration chapter needs another
// observation year. Each destination whitelists its own query fields.
export function pairJourney({
  id,
  partner,
  year,
  query,
  reverse = false,
}: {
  id: string
  partner: string
  year: number
  query: URLSearchParams
  reverse?: boolean
}) {
  const place = reverse ? partner : id
  const choices = new URLSearchParams(query)
  choices.set('partner', reverse ? id : partner)
  choices.set('year', String(year))
  const to = reverse ? 'relations' : 'migration'
  const fields = societyParams({ from: 'relations', to, id: place, query: choices })
  if (choices.get('flow') === 'total') fields.set('flow', 'total')
  return {
    href: '/societies/' + to + '/?country=' + place + '&' + fields.toString() + (reverse ? '' : '#stocks'),
    year: Number(fields.get('year')),
  }
}

export function tradePacts({ book, id, partner }: { book: Treaties; id: string; partner: string }) {
  return (book.pairs[pairKey({ id, partner })] ?? []).map(([key, first, last]) => ({
    key,
    first,
    last,
    predecessor: key === 317 && (id === 'SRB' || partner === 'SRB'),
    ...book.agreements[key],
  }))
}

export const topics = [
  'Industrial tariffs',
  'Agricultural tariffs',
  'Customs',
  'Export taxes',
  'Sanitary measures',
  'Technical barriers',
  'State trading',
  'Anti-dumping',
  'Countervailing measures',
  'State aid',
  'Public procurement',
  'Trade-related investment',
  'Services',
  'Trade-related intellectual property',
  'Anti-corruption',
  'Competition policy',
  'Environmental laws',
  'Intellectual property',
  'Investment',
  'Labour regulation',
  'Capital movement',
  'Consumer protection',
  'Data protection',
  'Agriculture',
  'Legislative alignment',
  'Audiovisual services',
  'Civil protection',
  'Innovation',
  'Cultural cooperation',
  'Economic dialogue',
  'Education and training',
  'Energy',
  'Financial assistance',
  'Health',
  'Human rights',
  'Irregular migration',
  'Illicit drugs',
  'Industrial cooperation',
  'Information society',
  'Mining',
  'Money laundering',
  'Nuclear safety',
  'Political dialogue',
  'Public administration',
  'Regional cooperation',
  'Research and technology',
  'Small and medium firms',
  'Social matters',
  'Statistics',
  'Taxation',
  'Terrorism',
  'Visas and asylum',
]

export function military({ data, id, partner }: { data: History; id: string; partner: string }) {
  const campaigns = data.campaigns.flatMap((row) => {
    const role = pairRole({ row, id, partner })
    return role ? [{ ...row, role }] : []
  })
  const aid = data.support.filter((row) => directAid({ row, id, partner }))
  return { campaigns, aid }
}

export const calendar = Array.from({ length: 81 }, (_, i) => 1946 + i)
export type PairSelection = { id: string; partner: string }
export type PairEvidence = { votes: Votes; stock: StockProfile; goods: Goods; history: History; treaties: Treaties }

export function pairedSeries({ id, partner, votes, stock, goods, history, treaties }: PairSelection & PairEvidence) {
  const from = votes.members.indexOf(id),
    to = votes.members.indexOf(partner)
  const pacts = tradePacts({ book: treaties, id, partner })
  const { campaigns, aid } = military({ data: history, id, partner })
  const observations = calendar.map((year) => {
    const decisions = tally({ rolls: votes.years[year], from, to })
    const active = campaigns.filter((row) => row.year === year)
    const same = active.filter((r) => r.role === 'Same side').length
    const opposite = active.filter((r) => r.role === 'Opposite sides' || r.role === 'Opposing primary parties').length
    const territory = active.filter((r) => r.role === 'Territory at issue').length
    return {
      year,
      ...twoWay({ goods, partner, year }),
      ...stocks({ book: stock, partner, year }),
      decisions,
      pacts: pacts.filter((row) => row.first <= year && row.last >= year),
      campaigns: active,
      sides: { same, opposite, territory },
      aid: aid.filter((row) => row.year === year),
    }
  })
  return { observations, pacts, campaigns, aid }
}
export type PairSeries = ReturnType<typeof pairedSeries>
export type AnnualPair = PairSeries['observations'][number]
