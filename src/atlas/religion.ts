import { load } from './data.ts'

type Affiliation = 'Christian' | 'Muslim' | 'Religiously unaffiliated' | 'Buddhist' | 'Hindu' | 'Jewish' | 'Other religions'
type Group = { place: string; label: Affiliation; percent: number; page: number }
type Religion = {
  source: string
  copyright: string
  title: string
  year: number
  published: string
  retrieved: string
  url: string
  terms: string
  report: string
  sha256: string
  countries: Record<string, Group>
}

export const religion = load<Religion>('religion')

/** The largest published category can be a plurality, including people with no religious affiliation. */
export function religionFor({ iso }: { iso: string }) {
  if (!Object.hasOwn(religion.countries, iso)) return null
  const group = religion.countries[iso]
  return {
    ...group,
    share: group.percent.toFixed(1) + '%',
    majority: group.percent > 50,
    year: religion.year,
    source: religion.source,
    url: religion.report + '#page=' + group.page,
  }
}
