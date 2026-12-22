import { share } from './figures.ts'

export type RegistryId = 'SWE' | 'DNK'
export type Register = {
  years: number[]
  summary: Record<string, number[]>
  names: Record<string, string>
  rows: Record<string, Record<string, number[]>>
}
export type ComparisonYear = {
  foreign?: number
  birthTotal?: number
  unknownBirth?: number
  nonCitizen?: number
  citizenTotal?: number
  stateless?: number
  unknownCitizen?: number
  foreignStatus?: string
  nonCitizenStatus?: string
  birthTotalStatus?: string
  citizenTotalStatus?: string
}
export type Registers = {
  DNK: Register
  SWE: Register
  europe: { years: number[]; places: Record<string, Record<number, ComparisonYear>>; releases: string[] }
}
export const denmark = 'https://www.dst.dk/en/Statistik/emner/borgere/befolkning/indvandrere-og-efterkommere'
export const sweden = 'https://statistikdatabasen2.scb.se/en/table/TAB6772'
export const birthSeries = 'https://ec.europa.eu/eurostat/databrowser/view/migr_pop3ctb/default/table?lang=en'
export const citizenshipSeries = 'https://ec.europa.eu/eurostat/databrowser/view/migr_pop1ctz/default/table?lang=en'
export const scb = (number: number) => 'https://statistikdatabasen2.scb.se/en/table/TAB' + number
export const dst = (name: string) => 'https://www.statbank.dk/' + name + '?lang=en'
export const nationalLabels: Record<RegistryId, string> = { DNK: 'Denmark', SWE: 'Sweden' }

export type RegisterColumn = { field: string; label: string; href: string }

export function columns({
  id,
  year,
  parents,
  aggregate = false,
}: {
  id: RegistryId
  year: number
  parents: boolean
  aggregate?: boolean
}): RegisterColumn[] {
  if (id === 'DNK') {
    const categories = [
      { field: 'immigrants', label: 'Immigrants', href: dst('FOLK1C') },
      { field: 'descendants', label: 'Descendants', href: dst('FOLK1C') },
    ]
    return aggregate
      ? [
          { field: 'residents', label: 'Residents', href: dst('FOLK1C') },
          { field: 'domestic', label: 'Born in Denmark', href: dst('BEF5') },
          { field: 'citizens', label: 'Foreign citizens', href: dst('FOLK1D') },
          ...categories,
          { field: 'danish', label: 'Danish origin', href: dst('FOLK1C') },
        ]
      : [
          { field: 'born', label: 'Birthplace', href: dst('BEF5') },
          { field: 'citizens', label: 'Citizenship', href: dst('FOLK1B') },
          ...categories,
        ]
  }
  const people = scb(year === 2025 ? 6648 : 4824)
  const foreigners = scb(year === 2025 ? 6647 : 4012)
  if (aggregate)
    return [
      { field: 'residents', label: 'Residents', href: people },
      { field: 'born', label: 'Foreign-born', href: people },
      { field: 'citizens', label: 'Foreign citizens', href: foreigners },
      { field: 'two', label: 'Born locally · two foreign-born parents', href: people },
      { field: 'one', label: 'Born locally · one foreign-born parent', href: people },
      { field: 'neither', label: 'Born locally · two Swedish-born parents', href: people },
    ]
  if (parents)
    return [
      { field: 'twoMother', label: 'Two · mother', href: sweden },
      { field: 'twoFather', label: 'Two · father', href: sweden },
      { field: 'oneMother', label: 'One · mother', href: sweden },
      { field: 'oneFather', label: 'One · father', href: sweden },
    ]
  return [
    { field: 'born', label: 'Birthplace', href: sweden },
    { field: 'citizens', label: 'Citizenship', href: foreigners },
    { field: 'both', label: 'Both parents', href: sweden },
  ]
}

export function comparable({ record }: { record?: ComparisonYear }) {
  const foreign = record?.foreign,
    birthTotal = record?.birthTotal
  const nonCitizen = record?.nonCitizen,
    citizenTotal = record?.citizenTotal
  if (foreign == null || nonCitizen == null || !birthTotal || birthTotal !== citizenTotal) return undefined
  const flags = new Set(
    [record?.foreignStatus, record?.birthTotalStatus, record?.nonCitizenStatus, record?.citizenTotalStatus].join(''),
  )
  const notes: string[] = []
  if (flags.has('b')) notes.push('series break')
  if (flags.has('e')) notes.push('estimate')
  if (flags.has('p')) notes.push('provisional')
  return {
    total: birthTotal,
    foreign,
    nonCitizen,
    foreignShare: share({ count: foreign, total: birthTotal })!,
    nonCitizenShare: share({ count: nonCitizen, total: citizenTotal })!,
    notes: notes.join(' · '),
  }
}

// Migrant stock covers both directions worldwide. Only these registries
// publish the two compatible resident denominators in this Eurostat extract.
export const registerPlaces = [
  'AUT',
  'BEL',
  'BGR',
  'CHE',
  'CYP',
  'CZE',
  'DEU',
  'DNK',
  'ESP',
  'EST',
  'FIN',
  'FRA',
  'GRC',
  'HRV',
  'HUN',
  'IRL',
  'ISL',
  'ITA',
  'LIE',
  'LTU',
  'LUX',
  'LVA',
  'MLT',
  'NLD',
  'NOR',
  'POL',
  'PRT',
  'ROU',
  'SVK',
  'SVN',
  'SWE',
  'TUR',
]

export function registerLink({ id }: { id: string }) {
  const local = registerPlaces.includes(id)
  return {
    label: local ? 'Birthplace & citizenship' : 'International migrants',
    href: '/societies/migration/?country=' + id + (local ? '#registers' : '#stocks'),
  }
}

export function nationalView({ id, query, anchor }: { id: string; query: URLSearchParams; anchor: string }) {
  const requested = query.get('registry')
  const nordic = id === 'DNK' || id === 'SWE'
  const detail = anchor === '#nordic-register' || anchor === '#nordic-fertility'
  const active: RegistryId = requested === 'SWE' || requested === 'DNK' ? requested : id === 'SWE' ? 'SWE' : 'DNK'
  const expanded = nordic || detail || query.has('registry') || query.has('registerYear')
  const display = registerPlaces.includes(id) || expanded || query.has('euroYear')
  return { active, nordic, expanded, display }
}

// The user may be comparing Sweden's national register inside Denmark's
// migration page. Its fertility link must open the relevant Danish table.
export function danishFertilityLink({ query }: { query: URLSearchParams }) {
  if (query.get('registry') !== 'SWE') return '#nordic-fertility'
  const target = new URLSearchParams(query)
  target.set('country', 'DNK')
  target.set('registry', 'DNK')
  for (const key of ['registerYear', 'registerMetric', 'background']) target.delete(key)
  return '?' + target.toString() + '#nordic-fertility'
}
