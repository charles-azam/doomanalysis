import { frLabels, groupedCountry } from './france.ts'

const root = 'https://www.insee.fr/fr/statistiques/'
export const homeSources = {
  partners: root + '6793232?sommaire=6793391',
  partnersFile: root + 'fichier/6793232/IMMFRA23-F5.xlsx',
  languages: root + '6793260?sommaire=6793391',
  languagesFile: root + 'fichier/6793260/IMMFRA23-F19.xlsx',
  generations: root + '6468640',
  generationsFile: root + 'fichier/6468640/ip1910.xlsx',
  terms: 'https://www.insee.fr/fr/information/2008466',
}
export const partnerMeasures = {
  same: { index: 3, label: 'Same country of origin' },
  immigrant: { index: 2, label: 'Partner is an immigrant' },
  child: { index: 1, label: 'Partner is second generation' },
  neither: { index: 0, label: 'Partner has neither status' },
}
export const people = ['Immigrant men', 'Immigrant women', 'Two immigrant parents', 'One immigrant parent']
const names: Record<string, string> = {
  ...frLabels,
  DZA: 'Algeria',
  PRT: 'Portugal',
  TUR: 'Türkiye',
  exMiddleEast: 'Rest of Asia',
  one: 'One immigrant parent',
  two: 'Two immigrant parents',
  France: 'Non-immigrant',
}
const bands = ['southern', 'otherEU', 'nonEU', 'maghreb', 'exMaghreb', 'ASIA', 'rest', 'all']
const wider: Record<string, string> = {
  'es-it': 'southern',
  PRT: 'southern',
  DZA: 'maghreb',
  'ma-tn': 'maghreb',
  sahel: 'exMaghreb',
  guinea: 'exMaghreb',
  TUR: 'ASIA',
  middleEastTurkiye: 'ASIA',
  exMiddleEast: 'ASIA',
  southeast: 'ASIA',
}
const languageBands: Record<string, string> = {
  TUR: 'middleEastTurkiye',
  southern: 'EUROPE',
  nonEU: 'EUROPE',
  maghreb: 'AFR',
  exMaghreb: 'AFR',
  exMiddleEast: 'ASIA',
}
type Nullable = number | null
export type Households = {
  // People living as couples. Each column's last value overlaps two partner statuses.
  partners: Record<string, [number, number, number, number][]>
  // Adults with one or two immigrant parents, including separately flagged small samples.
  childhood: Record<string, [Nullable, Nullable, Nullable][]>
  adult: Record<string, [Nullable, Nullable, Nullable, Nullable, Nullable, Nullable]>
  ages: Record<string, Nullable[][]>
  grandparents: Nullable[][][]
}
export type PartnerMeasure = keyof typeof partnerMeasures
export function homeLabel(code: string) {
  return Object.hasOwn(names, code) ? names[code] : code
}
export function homeValue({ book, query }: { book: Households; query: URLSearchParams }) {
  const partner = query.get('partner') ?? ''
  const peer = Object.hasOwn(groupedCountry, partner) ? groupedCountry[partner] : partner
  const requested = query.get('homeOrigin') ?? query.get('frGroup') ?? peer
  const origin = Object.hasOwn(book.partners, requested) ? requested : 'all'
  const measure = (Object.keys(partnerMeasures) as PartnerMeasure[]).find((k) => k === query.get('homeMatch')) ?? 'same'
  const metric = partnerMeasures[measure]
  const profile = book.partners[origin].map((row, i) => ({
    row,
    id: i,
    subject: people[i],
    selected: row[metric.index],
  }))
  const origins = ['all', ...Object.keys(book.partners).filter((k) => k !== 'all')]
  const pairs = origins.map((code) => ({
    code,
    label: homeLabel(code),
    values: book.partners[code].map((row) => row[metric.index]),
  }))
  const suggested = wider[origin] ?? origin
  const band = bands.find((k) => k === query.get('homeBand')) ?? (bands.includes(suggested) ? suggested : 'all')
  const age = Object.keys(book.ages).find((key) => key === query.get('homeAge')) ?? '0-17'
  const byOrigin = ({ code, bucket }: { code: string; bucket: string }) => ({
    code,
    label: homeLabel(code),
    values: book.ages[bucket].map((col) => col[bands.indexOf(code)]),
  })
  const ageRows = Object.keys(book.ages).map((bucket, order) => ({
    ...byOrigin({ code: band, bucket }),
    label: bucket === 'all' ? 'All ages' : bucket.replace('-', '–'),
    bucket,
    order,
  }))
  const allBands = ['all', ...bands.filter((k) => k !== 'all')]
  const areaRows = allBands.map((code) => byOrigin({ code, bucket: age }))
  const ageLabel = ageRows.find((r) => r.bucket === age)!.label
  // The sources give parents' countries in broader groups for some tables.
  // Never label a broader figure with the name of the narrower category.
  const languageOptions = origins.filter((code) => Object.hasOwn(book.childhood, code))
  const language = languageOptions.find((code) => code === query.get('homeLanguage')) ?? languageBands[origin] ?? origin
  const childhood = book.childhood[language].map((values, i) => ({
    code: ['all', 'two', 'one'][i],
    label: ['At least one', 'Two', 'One'][i],
    values,
  }))
  const adult = Object.keys(book.adult).map((code) => ({ code, label: homeLabel(code), values: book.adult[code] }))
  const grandparents = ['France', ...bands].map((code, index) => {
    const [children, adults] = book.grandparents.map((cohort) => cohort[index])
    return { code, label: code === 'all' ? 'All grandchildren' : homeLabel(code), children, adults }
  })
  return {
    unmatched: Boolean(requested && requested !== origin),
    origin,
    measure,
    metric,
    profile,
    pairs,
    origins,
    ageRows,
    areaRows,
    ageLabel,
    age,
    band,
    language,
    languageOptions,
    childhood,
    adult,
    grandparents,
  }
}
export type HouseView = ReturnType<typeof homeValue>

export function householdsLink({ query, group }: { query: URLSearchParams; group: string }) {
  const next = new URLSearchParams({ country: 'FRA', frGroup: group })
  for (const key of ['partner', 'frYear', 'frUnit', 'homeMatch', 'homeAge', 'homeLanguage', 'homeBand', 'homeSkill']) {
    const value = query.get(key)
    if (value && /^[A-Za-z0-9+_-]{1,28}$/.test(value)) next.set(key, value)
  }
  return '/societies/communities/?' + next + '#households'
}
export function originLink({ query, origin }: { query: URLSearchParams; origin: string }) {
  const next = new URLSearchParams({ country: 'FRA', frGroup: origin })
  const peer = query.get('partner') ?? ''
  if (['DZA', 'PRT', 'TUR'].includes(origin)) next.set('partner', origin)
  else if (/^[A-Z]{3}$/.test(peer) && groupedCountry[peer] === origin) next.set('partner', peer)
  for (const key of ['frYear', 'frUnit', 'homeMatch', 'homeAge', 'homeLanguage', 'homeBand', 'homeSkill']) {
    const value = query.get(key)
    if (value && /^[A-Za-z0-9+_-]{1,28}$/.test(value)) next.set(key, value)
  }
  return '/societies/migration/?' + next + '#france'
}
