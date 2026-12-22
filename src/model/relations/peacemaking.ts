import { mapScale, type MagnitudeScale } from '../map-scale.ts'

export const peaceSource = {
  terms: 'https://www.peaceagreements.org/media/documents/Terms_of_Use.pdf',
  home: 'https://www.peaceagreements.org/',
  search: 'https://www.peaceagreements.org/agreements/search/',
  book: 'https://www.peaceagreements.org/cms/documents/4498/PA_X_codebook_v10.docx',
  about: 'https://www.peaceagreements.org/about-pax/',
  field: 'https://www.peaceagreements.org/downloads/',
}
export const peaceYears = Array.from({ length: 36 }, (_, i) => 1990 + i)
export type PeaceData = {
  credit: { source: string; study: string; download: string; rights: string; license: string; adaptation: string }
  fields: string[]
  locations: Record<string, number>
  years: Record<string, Record<number, number[]>>
}
type Definition = [label: string, field: string, filter: string, description: string]
export const facets = {
  peace: ['All PA-X documents', 'all', '', 'Includes agreements, declarations and implementation documents'],
  multiparty: [
    'Multiparty assent',
    'Multiparty signed/agreed',
    'status=1',
    'Two or more opposing groups signed or clearly agreed',
  ],
  unilateral: [
    'Unilateral documents',
    'Unilateral document',
    'status=2',
    'One side or an outside body issued the document',
  ],
  unclear: [
    'Uncertain assent',
    'Status unclear',
    'status=3',
    'Evidence of agreement with uncertainty over assent or signatures',
  ],
  subsequent: [
    'Later basis for agreement',
    'Agreement with subsequent status',
    'status=4',
    'A proposal later used as the basis for agreement',
  ],
  interstate: [
    'Between states',
    'Inter',
    'conflict_level=1',
    'An interstate accord addressing a conflict between states',
  ],
  mixed: [
    'Interstate accord on internal conflict',
    'InterIntra',
    'conflict_level=2',
    'States negotiated about an internal or mixed conflict',
  ],
  internal: ['Internal conflict', 'Intra', 'conflict_level=3', 'A settlement addressing conflict within a state'],
  local: [
    'Local agreements',
    'IntraLocal',
    'conflict_level=4',
    'Local issues within a wider conflict or a separate local dispute',
  ],
  preliminary: ['Talks and procedures', 'Pre', 'stage=1', 'Arrangements for opening or conducting negotiations'],
  partial: ['Partial framework', 'SubPar', 'stage=2', 'Addresses part of the substantive dispute'],
  framework: ['Comprehensive framework', 'SubComp', 'stage=3', 'An attempt to settle the dispute as a whole'],
  implementation: ['Implementation or revision', 'Imp', 'stage=4', 'Implements or revises an earlier agreement'],
  renewal: ['Renewal', 'Ren', 'stage=5', 'Renews earlier commitments outside a ceasefire'],
  ceasefire: [
    'Ceasefire arrangements',
    'Cea',
    'stage=6',
    'A ceasefire, extension, monitoring arrangement or related demobilisation',
  ],
  otherStage: ['Other stage', 'Oth', 'stage=7', 'Outside the six main process stages'],
  ceasefireTerms: ['Ceasefire provisions', 'Ce', 'issue=36', 'Any ceasefire reference, even in a wider agreement'],
  disarmament: [
    'Disarmament and reintegration',
    'SsrDdr',
    'issue=74',
    'Demilitarisation, disarmament, demobilisation or reintegration',
  ],
  withdrawal: [
    'Foreign force withdrawal',
    'SsrFf',
    'issue=100',
    'Calls for foreign troops to leave or prepares their withdrawal',
  ],
  peacekeepers: [
    'International peace missions',
    'ImPK',
    'issue=61',
    'Provides for peacekeepers or other international teams with similar roles',
  ],
  elections: ['Elections', 'Ele', 'issue=42', 'References to elections beyond electoral commissions alone'],
  politicalSharing: [
    'Political power sharing',
    'Polps',
    'issue=18',
    'References to sharing political authority, including terms with no implementation detail',
  ],
  territorialSharing: [
    'Territorial power sharing',
    'Terps',
    'issue=31',
    'Territorial arrangements for communities to share power',
  ],
  economicSharing: [
    'Economic power sharing',
    'Eps',
    'issue=52',
    'Wealth sharing, including resource revenues and fiscal arrangements',
  ],
  militarySharing: [
    'Military power sharing',
    'Mps',
    'issue=68',
    'Proposals to share military authority or integrate forces',
  ],
  identity: [
    'Ethnic or national groups',
    'GRa',
    'issue=73',
    'Includes references to race, national minorities and clans',
  ],
  religionTerms: ['Religious groups', 'GRe', 'issue=80', 'Includes references to religious groups or religions'],
  genderTerms: ['Women and girls', 'GeWom', 'issue=25', 'References to women, girls, gender, participation or rights'],
  displaced: [
    'Refugees and displaced people',
    'GRef',
    'issue=103',
    'References to displaced people, refugees or repatriation',
  ],
  civilianTerms: ['Civilian protection', 'ProtCiv', 'subissue=153', 'References to measures for protecting civilians'],
  victims: ['Assistance to victims', 'TjVic', 'issue=94', 'Provisions for people harmed by the conflict'],
  amnesty: ['Amnesty and pardons', 'TjAm', 'issue=37', 'Includes limits and prohibitions as well as offers of amnesty'],
  resources: ['Natural resources', 'NatRes', 'issue=43', 'References include oil, gas, forest or grazing resources'],
  waterTerms: [
    'Water and waterways',
    'Wat',
    'issue=71',
    'Includes access to water, dams, ports, waterways and the sea',
  ],
} satisfies Record<string, Definition>
export type PeaceKey = keyof typeof facets
export const peaceKeys = Object.keys(facets) as PeaceKey[]
export const isPeace = (v: string): v is PeaceKey => Object.hasOwn(facets, v)

export const dimensions = [
  ['Status', peaceKeys.slice(1, 5)],
  ['Scope', peaceKeys.slice(5, 9)],
  ['Stage', peaceKeys.slice(9, 16)],
  ['Subjects', peaceKeys.slice(16)],
] as const

type Topic = { book: PeaceData; id: string; year: number; key: PeaceKey }
export function peaceQuery({ book, id, year, key }: Topic) {
  const search = new URL(peaceSource.search)
  if (id !== 'WLD' && book.locations[id] == null) return search.href
  const p = search.searchParams
  p.set('search_type', 'basic-search')
  if (id !== 'WLD') p.set('countries', String(book.locations[id]))
  if (year) {
    p.set('signed_after', year + '-01-01')
    p.set('signed_before', year + '-12-31')
  }
  const tag = facets[key][2]
  if (tag) {
    const [field, code] = tag.split('=')
    p.set(field, code)
  }
  return search.href
}

export function taggedYears({ book, id, year }: { book: PeaceData; id: string; year: number }) {
  const records = book.years[id]
  if (!records) return undefined
  if (year) return records[year]
  const totals = book.fields.map(() => 0)
  for (const sample of Object.values(records)) for (const [i, n] of sample.entries()) totals[i] += n
  return totals
}

export function documentCount({ book, id, year, key }: Topic) {
  const totals = taggedYears({ book, id, year })
  if (!totals?.[0]) return undefined
  const value = totals[book.fields.indexOf(facets[key][1])]
  if (value == null) return undefined
  return { value, total: totals[0], share: (value * 100) / totals[0] }
}

export function documentScale({
  book,
  key,
  annual,
  share,
}: {
  book: PeaceData
  key: PeaceKey
  annual: boolean
  share: boolean
}): MagnitudeScale {
  const ramp = mapScale({ values: [100], unit: '% of documents' })
  if (share) return ramp
  // Integer counts only. Keep the same key across the annual maps.
  let peak = 1
  const index = book.fields.indexOf(facets[key][1])
  for (const [id, byYear] of Object.entries(book.years)) {
    if (id === 'WLD') continue
    const values = Object.values(byYear).map((r) => r[index])
    peak = Math.max(peak, annual ? Math.max(...values) : values.reduce((n, v) => n + v, 0))
  }
  const position = (v: number) => Math.sqrt(Math.max(0, Math.min(v / peak, 1)))
  const ticks =
    peak <= 5
      ? Array.from({ length: peak + 1 }, (_, i) => i)
      : [...new Set([0, Math.max(1, Math.round(peak / 16)), Math.round(peak / 4), Math.round((peak * 9) / 16), peak])]
  return {
    unit: 'Documents',
    position,
    gradient: ramp.gradient,
    shade: (v) => ramp.shade(v == null ? undefined : 100 * position(v)),
    ticks: ticks.map((v) => ({ value: v, label: String(v), at: position(v) })),
  }
}

export const examples: { places: string[]; year: number; number: number; name: string }[] = [
  { places: ['FRA', 'DEU'], year: 1990, number: 1887, name: 'Two Plus Four Treaty' },
  { places: ['LBN', 'SYR'], year: 1991, number: 1018, name: 'Lebanon–Syria cooperation treaty' },
  { places: ['ISR', 'PSE'], year: 1993, number: 357, name: 'Oslo principles' },
  { places: ['DZA'], year: 1995, number: 1044, name: 'Rome platform' },
  { places: ['BIH'], year: 1995, number: 389, name: 'Dayton framework' },
  { places: ['LBN', 'ISR'], year: 1996, number: 411, name: 'Israel–Lebanon understanding' },
  { places: ['IRL', 'GBR'], year: 1998, number: 556, name: 'Good Friday Agreement' },
  { places: ['DZA'], year: 1999, number: 1737, name: 'Civil Harmony Act' },
  { places: ['SSD', 'SDN'], year: 2005, number: 337, name: 'Sudan peace accord' },
  { places: ['LBN'], year: 2006, number: 1262, name: 'Hezbollah–Free Patriotic Movement memorandum' },
  { places: ['LBN', 'ISR'], year: 2006, number: 537, name: 'UN resolution 1701' },
  { places: ['LBN'], year: 2008, number: 729, name: 'Doha accord' },
  { places: ['UKR'], year: 2015, number: 1364, name: 'Minsk implementation package' },
  { places: ['COL'], year: 2016, number: 1845, name: 'Colombian government–FARC agreement' },
  { places: ['SSD'], year: 2018, number: 2112, name: 'South Sudan peace accord' },
  { places: ['LBN', 'ISR'], year: 2024, number: 2663, name: 'Cessation of hostilities' },
]
