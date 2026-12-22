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
// ATOP 3180, coding sheet p. 1 uses the signing of the accession
// protocol. NATO dates formal membership to deposit of the instrument.
const accessionProtocols: Record<number, { signed: string; joined: string; source: string }> = {
  1951: {
    signed: '1951-10-22',
    joined: '1952-02-18',
    source:
      'https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/1949/04/04/the-north-atlantic-treaty',
  },
  1954: {
    signed: '1954-10-23',
    joined: '1955-05-06',
    source:
      'https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/1954/10/23/protocol-to-the-north-atlantic-treaty-on-the-accession-of-the-federal-republic-of-germany',
  },
  1981: {
    signed: '1981-12-10',
    joined: '1982-05-30',
    source:
      'https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/1981/12/10/protocol-to-the-north-atlantic-treaty-on-the-accession-of-spain',
  },
  1997: {
    signed: '1997-12-16',
    joined: '1999-03-12',
    source:
      'https://www.nato.int/en/news-and-events/articles/news/1997/12/16/nato-foreign-ministers-sign-accession-protocols',
  },
  2003: {
    signed: '2003-03-26',
    joined: '2004-03-29',
    source: 'https://www.nato.int/en/news-and-events/articles/news/2003/03/26/accession-protocols-signed',
  },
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
  const natoStart = sharedYears.get(3180)?.[0]
  const accession = natoStart != null ? accessionProtocols[natoStart] : undefined
  return { records, changes, documents, accession, cooperation: book.cooperation[key] ?? [] }
}
export type Security = ReturnType<typeof securityRecord>
