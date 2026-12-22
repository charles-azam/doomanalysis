import { EU } from '../../data/atlas/relations/diplomacy.ts'

export const wto = {
  root: 'https://www.wto.org',
  members: 'https://www.wto.org/english/thewto_e/whatis_e/tif_e/org6_e.htm',
  talks: 'https://www.wto.org/english/thewto_e/acc_e/workingpart_e.htm',
  customs: 'https://www.wto.org/english/docs_e/legal_e/tfa_e.htm',
  fisheries: 'https://www.wto.org/english/docs_e/legal_e/fish_e.htm',
  accepts: 'https://www.wto.org/english/tratop_e/rulesneg_e/fish_e/fish_acceptances_e.htm',
  dates: 'https://www.wto.org/english/tratop_e/tradfa_e/tradfa_agreeacc_e.htm',
  union: 'https://eur-lex.europa.eu/eli/dec/2023/1116/oj/eng',
}
export const tradeKeys = ['gatt', 'talks', 'joined', 'customs', 'fisheries'] as const
export const tradeTitles = {
  gatt: 'GATT 1947',
  talks: 'Accession working party',
  joined: 'WTO membership',
  customs: 'Trade facilitation',
  fisheries: 'Fisheries subsidies',
}
export type TradeKey = (typeof tradeKeys)[number]
type Entry = {
  page: string
  talks?: string
  joined?: string
  gatt?: string
  customs?: [date: string, page: number, notice: number]
  fisheries?: [date: string, page: number, notice: number]
}
export type TradeBook = {
  credit: { source: string; terms: string; register: string; gatt: string; tunisia: string; check: string }
  records: Record<string, Entry>
}
export type Milestone = { date: string; source: string; note?: string; notice?: number }
type Milestones = Partial<Record<TradeKey, Milestone>>
export type TradeRow = { key: TradeKey; label: string; link: string; first?: Milestone; second?: Milestone }

export function countryRecord({ book, id }: { book: TradeBook; id: string }): Milestones {
  const row = book.records[id]
  if (!row) return {}
  const source = wto.root + row.page
  if (row.talks) return { talks: { date: row.talks, source, note: row.talks < '1995' ? 'GATT period' : undefined } }
  const entries: Milestones = {}
  if (row.joined) entries.joined = { date: row.joined, source, note: id === 'TWN' ? 'Chinese Taipei' : undefined }
  if (row.gatt)
    entries.gatt = {
      date: row.gatt,
      source: id === 'TUN' ? book.credit.tunisia : id === 'COD' ? book.credit.gatt : source,
      note: id === 'COD' ? 'Zaire' : undefined,
    }
  for (const key of ['customs', 'fisheries'] as const) {
    // The UK has its own continuation notice from 2021. No fresh UK accession
    // is implied. Other states joined the EU before the two instruments.
    const eu = EU.has(id) && id !== 'GBR'
    const text = eu ? book.records.EEC[key] : row[key]
    if (!text) continue
    const [date, page, notice] = text
    entries[key] = {
      date,
      source: page ? book.credit.register + '#page=' + page : wto.accepts,
      notice: notice || undefined,
      note: eu ? 'EU instrument' : key === 'customs' && id === 'GBR' ? 'Continued' : undefined,
    }
  }
  return entries
}

// Dates of formal steps, without inferring which rules apply bilaterally.
export function tradeMilestones({ book, id, partner }: { book: TradeBook; id: string; partner: string }) {
  const home = countryRecord({ book, id }),
    away = countryRecord({ book, id: partner })
  const links = { ...wto, joined: wto.members, gatt: book.credit.gatt }
  const rows: TradeRow[] = []
  const events: Record<number, { label: string; source: string }[]> = {}
  for (const key of tradeKeys) {
    const first = home[key],
      second = away[key]
    if (!first && !second) continue
    const label = tradeTitles[key]
    rows.push({ key, label, link: links[key], first, second })
    // Collapse one shared EU instrument for two members. Matching calendar
    // dates alone are insufficient to establish the same legal record.
    const shared = first?.note === 'EU instrument' && second?.note === 'EU instrument'
    for (const [place, step] of [
      [shared ? 'EU' : id, first],
      [partner, shared ? undefined : second],
    ] as const) {
      if (!step) continue
      const year = Number(step.date.slice(0, 4))
      const text = place + ' · ' + label + (step.note && !shared ? ' (' + step.note + ')' : '')
      const list = (events[year] ??= [])
      list.push({ label: text, source: step.source })
    }
  }
  return { rows, events }
}
export type TradeMilestones = ReturnType<typeof tradeMilestones>
