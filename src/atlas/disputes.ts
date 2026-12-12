import snapshot from '../data/atlas/disputes.json' with { type: 'json' }

export type Dispute = {
  id: number
  date: string
  respondent: string
  complainants: string[]
  topic: number
  chapters: string[]
}
export const { catalog, source, paper, license, credit } = snapshot
export const cases: Dispute[] = snapshot.cases
export const members = [...new Set(cases.flatMap(c => [c.respondent, ...c.complainants]))].sort()
export const years = [...new Set(cases.map(c => c.date.slice(0, 4)))].sort()
export const docket = (id: number) => 'https://www.wto.org/english/tratop_e/dispu_e/cases_e/ds' + id + '_e.htm'

// Short labels for the authors' main issue codes, table A2 in World Bank WPS6979.
export const topics: Record<number, string> = {
  1: 'Export subsidies',
  2: 'Anti-dumping and countervailing measures',
  3: 'Intellectual property',
  4: 'Government procurement',
  5: 'Trade in services',
  6: 'Safeguard measures',
  7: 'Quotas and import bans',
  8: 'Other subsidies',
  9: 'Information Technology Agreement',
  10: 'Dispute procedures',
  11: 'Export restrictions',
  12: 'Import licences',
  13: 'Technical barriers to trade',
  14: 'Food safety and animal or plant health',
  15: 'Textiles and clothing quotas',
  16: 'Domestic taxes and equal treatment',
  17: 'Customs valuation',
  18: 'Trade preferences and most-favoured-nation treatment',
  19: 'Negotiated tariffs',
}

export type Filters = { country: string; role: string; other: string; topic: string; year: string }
export function parseDisputes({ query }: { query: string }): Filters {
  const params = new URLSearchParams(query)
  const valid = (field: string, values: string[]) => {
    const value = params.get(field) ?? ''
    return values.includes(value) ? value : ''
  }
  const country = valid('country', members)
  const other = valid('other', members)
  return {
    country, role: country ? valid('role', ['filed', 'faced']) : '', other: country && country !== other ? other : '',
    topic: valid('topic', Object.keys(topics)), year: valid('year', years),
  }
}

export function records({ rows, filters }: { rows: Dispute[]; filters: Filters }) {
  const { country, role, other, topic, year } = filters
  return rows.filter(r => {
    if ((topic && topic !== String(r.topic)) || (year && year !== r.date.slice(0, 4))) return false
    if (!country) return true
    if (r.respondent === country) return role !== 'filed' && (!other || r.complainants.includes(other))
    return role !== 'faced' && r.complainants.includes(country) && (!other || r.respondent === other)
  })
}
