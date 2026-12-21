import firms from '../data/atlas/company-profile.json' with { type: 'json' }

export const global500 = 'https://fortune.com/ranking/global500/'
const edition = 'https://www.fortunechina.com/fortune500/c/2026-07/28/'
export const grouping = edition + 'content_475300.htm'
export const industries = edition + 'content_475305.htm'
export const ranking = edition + 'content_475298.htm'

// Short English labels for the 57 industry tables in the publisher's 2026 directory.
export const activities: Record<number, string> = {
  475419: 'Banking',
  475420: 'Vehicles & parts',
  475421: 'Oil refining',
  475422: 'Metals',
  475423: 'Diversified finance',
  475424: 'Food retail',
  475425: 'Property & casualty insurance',
  475426: 'Life & health insurance',
  475427: 'Pharmaceuticals',
  475428: 'Telecoms',
  475429: 'Trading',
  475430: 'Engineering & construction',
  475431: 'Mining & oil production',
  475432: 'Electrical equipment',
  475433: 'Energy',
  475434: 'Utilities',
  475435: 'Specialty retail',
  475436: 'Internet services & retail',
  475437: 'Aerospace & defence',
  475438: 'Food production',
  475439: 'Chips & components',
  475440: 'Industrial machinery',
  475441: 'Life & health mutuals',
  475442: 'Airlines',
  475443: 'Chemicals',
  475444: 'Computers & office equipment',
  475445: 'Post & freight',
  475446: 'Managed care & insurance',
  475447: 'Pipelines',
  475448: 'Food distribution',
  475449: 'Medical distribution',
  475450: 'Software',
  475451: 'Beverages',
  475452: 'Building materials & glass',
  475453: 'Entertainment',
  475454: 'Packaged foods',
  475455: 'General retail',
  475456: 'Household & personal products',
  475457: 'Railways',
  475458: 'Electronics distribution',
  475459: 'Transport & logistics',
  475460: 'Medical equipment',
  475461: 'Food service',
  475462: 'Pharmacy & health services',
  475463: 'IT services',
  475464: 'Property & casualty mutuals',
  475465: 'Network & telecom equipment',
  475466: 'Tobacco',
  475467: 'Shipping',
  475468: 'Farm & construction machinery',
  475469: 'Clothing',
  475470: 'Real estate',
  475471: 'Homebuilding',
  475472: 'Textiles',
  475473: 'Oil & gas services',
  475474: 'Healthcare facilities',
  475475: 'Financial data',
}

export type Company = [rank: number, company: string, industry: number, revenue: number, profit: number | null]

export function companyRows({ id }: { id: string }): Company[] {
  return Object.hasOwn(firms, id) ? (firms[id as keyof typeof firms] as Company[]) : []
}

export function companySource({ name, industry }: { name: string; industry?: number }) {
  const page = industry ? edition + 'content_' + industry + '.htm' : ranking
  return page + '#:~:text=' + encodeURIComponent(name.toUpperCase()).replaceAll('-', '%2D')
}
