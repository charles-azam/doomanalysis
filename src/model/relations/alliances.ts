import { agreements } from '../../data/atlas/relations/agreements.ts'
import { pairKey } from './pairs.ts'
import { spans } from './conflict.ts'

type PairPeriod = [first: number, last: number, from: string, to: string, documents: number[]]
type Document = { start: string; bilateral: boolean; secondary: boolean }
export const cooperationLabels = {
  DCA: 'General defence cooperation',
  DIC: 'Defence industry',
  TREX: 'Training and exchanges',
  PROCUREMENT: 'Procurement',
  COMMISSION: 'Joint commission',
  RESEARCH: 'Research',
}
export const confidenceLevels = { high: 'High', med: 'Medium', low: 'Low', atypical: 'Atypical' }
type Cooperation = {
  signed: string
  effective: string
  category: keyof typeof cooperationLabels
  confidence: keyof typeof confidenceLevels
  source: string
  code: string
}
export type Alliances = {
  documents: Record<number, Document>
  pairs: Record<string, PairPeriod[]>
  cooperation: Record<string, Cooperation[]>
}
export const allianceSources = {
  series: 'https://doi.org/10.7910/DVN/IUUPWR',
  sheets: 'https://dataverse.harvard.edu/api/access/datafile/112110?format=original',
  codebook: 'https://dataverse.harvard.edu/api/access/datafile/112111?format=original',
  revised: 'https://www.atopdata.org/data.html',
  dca: 'https://doi.org/10.7910/DVN/DT3VTE',
  definitions: 'https://dataverse.harvard.edu/api/access/datafile/3669935?format=original',
}
const obligations: Record<string, string> = {
  D: 'Defence',
  O: 'Other military action',
  N: 'Neutrality',
  A: 'Non-aggression',
  C: 'Consultation',
}

export function dutyText(flags: string) {
  return (
    flags
      .split('')
      .map((k) => obligations[k])
      .join(' · ') || 'No direct pledge coded'
  )
}
export function annualObligations({ security, year }: { security: Security; year: number }) {
  return security.records.find((r) => r.first <= year && r.last >= year)
}
export function compactDuty({
  sent,
  received,
  id,
  partner,
}: {
  sent: string
  received: string
  id: string
  partner: string
}) {
  const a = sent.includes('D'),
    b = received.includes('D')
  return a && b ? 'Mutual defence' : a || b ? (a ? id : partner) + ' → ' + (a ? partner : id) : 'Other terms'
}
export function dateLabel(iso: string) {
  const [year, month, day] = iso.split('-')
  return (
    [
      day ? Number(day) : '',
      month
        ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(month) - 1]
        : '',
      year,
    ]
      .filter(Boolean)
      .join(' ') || '—'
  )
}
type Direction = { first: number; last: number; sent: string; received: string }
export function securityRecord({ book, id, partner }: { book: Alliances; id: string; partner: string }) {
  const key = pairKey({ id, partner })
  const records = (book.pairs[key] ?? []).map(([first, last, a, b, documents]) => ({
    first,
    last,
    sent: id < partner ? a : b,
    received: id < partner ? b : a,
    documents,
  }))
  const sharedYears = new Map<number, number[]>()
  const changes: Direction[] = []
  for (const { first, last, documents, sent, received } of records) {
    const prior = changes.at(-1)
    if (prior && prior.last === first - 1 && prior.sent === sent && prior.received === received) prior.last = last
    else changes.push({ first, last, sent, received })
    for (const n of documents) {
      const series = sharedYears.get(n) ?? []
      for (let year = first; year <= last; year++) series.push(year)
      sharedYears.set(n, series)
    }
  }
  const documents = [...sharedYears].map(([n, years]) => {
    const treaty = book.documents[n]
    const [title, url] = agreements[n] ?? [treaty.bilateral ? 'Bilateral agreement' : 'Multilateral agreement']
    return { ...treaty, n, title, url, years, dates: spans(years) }
  })
  return { records, changes, documents, cooperation: book.cooperation[key] ?? [] }
}
export type Security = ReturnType<typeof securityRecord>
