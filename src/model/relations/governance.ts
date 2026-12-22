import { magnitudeScale } from '../map-scale.ts'

export const lenders = {
  IMF: 'International Monetary Fund',
  IBRD: 'International Bank for Reconstruction and Development',
  IDA: 'International Development Association',
  IFC: 'International Finance Corporation',
  MIGA: 'Multilateral Investment Guarantee Agency',
  AIIB: 'Asian Infrastructure Investment Bank',
} as const
export type Bank = keyof typeof lenders
export const banks = Object.keys(lenders) as Bank[]
export const isBank = (v: string): v is Bank => Object.hasOwn(lenders, v)
export const governanceSources = {
  charter: 'https://www.imf.org/external/pubs/ft/aa/pdf/aa.pdf#page=44',
  imf: 'https://www.imf.org/en/about/factsheets/sheets/2022/how-the-imf-makes-decisions',
  members: 'https://www.imf.org/external/np/sec/memdir/memdate.htm',
  aiib: 'https://www.aiib.org/en/about-aiib/governance/members-of-bank/index.html',
  aiibCharter:
    'https://aiib.org/en/about-aiib/basic-documents/_download/articles-of-agreement/basic_document_english-bank_articles_of_agreement.pdf#page=17',
  aiibTerms: 'https://www.aiib.org/en/general/disclaimer/index.html',
  votes: 'https://www.worldbank.org/en/about/leadership/votingpowers',
  worldBankMembers: 'https://www.worldbank.org/en/about/leadership/members',
  api: 'https://financesone.worldbank.org/about',
  history: 'https://financesone.worldbank.org/d/DS01653',
  bankLicense: 'https://creativecommons.org/licenses/by/4.0/',
}
export type Seat = { name: string; members: string[]; page: number }
export type Allocation = {
  date: string
  source: string
  total: number | null
  votes: Record<string, number>
  seats?: Seat[]
}
export type Governance = {
  credit: Record<string, string>
  annual: Record<Bank, Record<number, Allocation>>
  joined: { IMF: Record<string, string>; AIIB: Record<string, string> }
}

export function allocationYear({ bank, requested }: { bank: Bank; requested: number }) {
  const min = bank === 'IMF' ? 2018 : bank === 'IFC' ? 2010 : 2026
  return requested >= min && requested <= 2026 && Number.isInteger(requested) ? requested : 2026
}
export function bankState({ requested, year, unit }: { requested: string; year: number; unit: string }) {
  const bank: Bank = isBank(requested) ? requested : 'IMF'
  return { bank, year: allocationYear({ bank, requested: year }), absolute: unit === 'votes' }
}
export function bankFilter({ requested, year, unit }: { requested: string; year: string; unit: string }) {
  if (!isBank(requested)) return ''
  const state = bankState({ requested, year: Number(year), unit })
  return (
    '&bank=' +
    state.bank +
    (state.year === 2026 ? '' : '&bankYear=' + state.year) +
    (state.absolute ? '&rights=votes' : '')
  )
}

export function allocation({ record, id }: { record: Allocation; id: string }) {
  const value = record.votes[id]
  if (value == null) return undefined
  const seat = record.seats?.find((s) => s.members.includes(id))
  return {
    value,
    share: record.total ? (value * 100) / record.total : undefined,
    seat,
    source: seat ? record.source.split('#')[0] + '#page=' + seat.page : record.source,
  }
}

export function sameOffice({ record, id, partner }: { record: Allocation; id: string; partner: string }) {
  const home = allocation({ record, id })?.seat
  const away = allocation({ record, id: partner })?.seat
  if (!home || !away) return undefined
  return home === away
}

export function rightsScale({ book, bank, absolute }: { book: Governance; bank: Bank; absolute: boolean }) {
  // Hold one scale across all dates for the same institution. A change to
  // IFC's vote count in 2020 matters for levels even with a similar share.
  const peaks = Object.values(book.annual[bank]).map((r) => {
    const largest = Math.max(...Object.values(r.votes))
    return absolute ? largest : r.total ? (largest * 100) / r.total : 0
  })
  return magnitudeScale({ peak: Math.max(...peaks), unit: absolute ? 'Votes' : '% of votes' })
}

// Changing the allocation year must never change the map unit. A member can
// have a recorded vote count even when the Fund's total is unavailable.
export function rightsMap({ book, state }: { book: Governance; state: ReturnType<typeof bankState> }) {
  const { bank, year, absolute } = state
  const record = book.annual[bank][year]
  return {
    record,
    scale: rightsScale({ book, bank, absolute }),
    reading(id: string) {
      const row = allocation({ record, id })
      return { row, value: absolute ? row?.value : row?.share }
    },
  }
}

export function joinDate({ book, id, bank, record }: { book: Governance; id: string; bank: Bank; record: Allocation }) {
  if (bank !== 'IMF' && bank !== 'AIIB') return undefined
  const date = book.joined[bank][id]
  if (!date) return undefined
  return {
    date,
    prior: date <= record.date,
    source: bank === 'IMF' ? governanceSources.members : governanceSources.aiib,
  }
}
