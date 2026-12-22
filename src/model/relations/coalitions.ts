import type { Election } from './politics.ts'

export const partyFamilies = {
  10: 'Ecological',
  20: 'Socialist',
  30: 'Social democratic',
  40: 'Liberal',
  50: 'Christian democratic',
  60: 'Conservative',
  70: 'Nationalist',
  80: 'Agrarian',
  90: 'Ethnic or regional',
  95: 'Special issue',
  98: 'Alliance without a dominant party',
}
export const cabinetKinds = {
  SPMa: 'Single-party majority',
  MWC: 'Minimum winning coalition',
  OC: 'Oversized coalition',
  SPMi: 'Single-party minority',
  MPMi: 'Multiparty minority',
  EC: 'Expert or caretaker',
  Pres: 'Presidential cabinet',
  Other: 'Other cabinet',
}
export const cabinetEnds = {
  ElecParl: 'Parliamentary election',
  ResPM: 'Resignation',
  ResPMHealth: 'Ill health or death',
  Diss: 'Internal disagreement',
  LoPS: 'Loss of parliamentary support',
  IoHS: 'Head of state intervened',
  ElecPres: 'Presidential election',
  Other: 'Other reason',
  Notappl: 'No end recorded in the release',
}
export const seatNotes = {
  independent: 'The register accounts for independents.',
  other: 'The register also counts smaller parties.',
  withdrawal: 'A party left government after contesting the election on a joint ticket.',
  switch: 'Members changed affiliation during the term.',
}
export type PartyName = [code: string, label: string, initials: string | null, local: string | null]
export type CoalitionParty = {
  key: number
  row: number
  family?: keyof typeof partyFamilies
  seats?: number
  vote?: number
  votes?: number
  estimate?: true
  alliance?: string
  role?: 'head' | 'government' | 'support'
  posts?: number
}
export type Cabinet = {
  date: string
  leader: string
  kind: keyof typeof cabinetKinds
  ended: keyof typeof cabinetEnds
  seats?: number
  posts?: number
  adjusted?: keyof typeof seatNotes
  alternateSeats?: number
  parties: CoalitionParty[]
  register?: CoalitionParty[]
}
export type ParliamentaryPoll = {
  date: string
  seats: number
  valid?: number
  tiers?: true
  parties: CoalitionParty[]
  cabinets: Cabinet[]
}
export type CoalitionBook = { labels: PartyName[]; polls: ParliamentaryPoll[] }
export type ElectionRecord = { poll: ParliamentaryPoll; cabinet?: Cabinet }

export const ppeg = {
  site: 'https://ppeg.wzb.eu/',
  doi: 'https://doi.org/10.7910/DVN/5OAH7P',
  parliament: 'https://ppeg.wzb.eu/www/ppeg_parl_2025v1.zip',
  government: 'https://ppeg.wzb.eu/www/ppeg_gov_2025v1.zip',
  combined: 'https://ppeg.wzb.eu/www/ppeg_comb_2025v1.zip',
  definition: 'https://ppeg.wzb.eu/www/codebook_ppeg_comb_2025v1.pdf#page=',
  votes: 'https://ppeg.wzb.eu/www/codebook_ppeg_parl_2025v1.pdf#page=',
  register: 'https://ppeg.wzb.eu/www/codebook_ppeg_gov_2025v1.pdf',
}

// In parliamentary systems one election can precede several governments.
// Retain elections after the last linked formation without attaching one.
export function cabinetHistory(book: CoalitionBook): ElectionRecord[] {
  return book.polls
    .flatMap<ElectionRecord>((poll) =>
      poll.cabinets.length ? poll.cabinets.map((cabinet) => ({ poll, cabinet })) : [{ poll }],
    )
    .reverse()
}
export function cabinetPosition({
  entries,
  poll,
  cabinet,
}: {
  entries: ElectionRecord[]
  poll: string
  cabinet: string
}) {
  const found = entries.findLastIndex((e) => e.cabinet?.date === cabinet)
  if (found !== -1) return found
  const election = entries.findLastIndex((e) => e.poll.date === poll)
  return election === -1 ? entries.length - 1 : election
}
export function ballotMatches({ election, poll }: { election: Election; poll: ParliamentaryPoll }) {
  return election.start === poll.date || election.end === poll.date
}
export function coalitionHref({
  id,
  poll,
  cabinet,
  caucus,
}: {
  id: string
  poll?: string
  cabinet?: string
  caucus?: string
}) {
  const query = new URLSearchParams({ country: id })
  if (cabinet) query.set('cabinet', cabinet)
  else if (poll) query.set('poll', poll)
  if (caucus) query.set('caucus', caucus)
  return '/societies/politics/?' + query.toString() + '#coalitions'
}

export function asParty({ label, poll }: { label: PartyName; poll: ParliamentaryPoll }) {
  const [code, name, initials, local] = label
  // DE36 groups the two sister parties here. Use the paired label only
  // where the Federal Returning Officer's result has been checked.
  if (code === 'DE36' && poll.date === '2025-02-23') return 'CDU/CSU'
  if (code === 'FR602' && poll.date === '2024-06-30') return 'Ensemble'
  if (code === 'SE18' && poll.date === '2022-09-11') return 'Liberals'
  if (code.endsWith('998.5')) return 'Independent ministers'
  return name || local || initials || code
}

// The archive uses 880+ for residual groups and non-party classifications.
// Do not present their repeated appearance as a longitudinal actor.
export function traceable(code: string) {
  return /^[A-Z]{2}\d+$/.test(code) && Number(code.slice(2)) > 0 && Number(code.slice(2)) < 880
}
export function partyCatalog(book: CoalitionBook) {
  const labels = new Map<string, string>()
  for (const entry of cabinetHistory(book)) {
    for (const party of entry.cabinet?.parties ?? entry.poll.parties) {
      const label = book.labels[party.key]
      if (traceable(label[0])) labels.set(label[0], asParty({ label, poll: entry.poll }))
    }
  }
  return labels
}
export function affiliation({ entry, labels, code }: { entry: ElectionRecord; labels: PartyName[]; code: string }) {
  return (entry.cabinet?.parties ?? entry.poll.parties).find((row) => labels[row.key][0] === code)
}

export function supportSeats(cabinet: Cabinet) {
  const supporting = cabinet.parties.filter((p) => p.role === 'support')
  if (!supporting.length || supporting.some((p) => p.seats == null)) return undefined
  return supporting.reduce((n, p) => n + (p.seats ?? 0), 0)
}
export function officeSeats(cabinet: Cabinet) {
  return cabinet.parties.reduce((n, p) => n + (p.role === 'head' || p.role === 'government' ? (p.seats ?? 0) : 0), 0)
}
export type TimelineMode = 'government' | 'largest' | 'caucus'
export function timelineSeat({
  entry,
  book,
  mode,
  code,
}: {
  entry: ElectionRecord
  book: CoalitionBook
  mode: TimelineMode
  code: string
}) {
  const { poll, cabinet } = entry
  if (mode === 'largest') return Math.max(...poll.parties.map((r) => r.seats ?? 0))
  if (mode === 'government') return cabinet?.seats
  return affiliation({ entry, labels: book.labels, code })?.seats
}
export function roleLabel(p: CoalitionParty) {
  if (p.role === 'head') return 'Leader’s group'
  if (p.role === 'government') return 'Government'
  if (p.role === 'support') return 'Support'
  return 'No recorded role'
}
