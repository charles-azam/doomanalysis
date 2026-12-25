import { pageTitle } from './page-title.ts'

export type Book = 'planet' | 'societies'
export type Place = { id: string; name: string; numeric: string; point?: [number, number] }
/** Each chapter: the book its address starts with, and what it holds. Its title is the one of the list of subjects. */
export const chapters = {
  climate: ['planet', 'Local climate, seasonal rainfall, changing temperatures and elevation.'],
  emissions: ['planet', 'Greenhouse gases by country and source, consumption footprints, carbon uptake and atmospheric change.'],
  exposure: ['planet', 'Heat, drought, fires and flood exposure across people and cropland.'],
  water: ['planet', 'River basins, water supply, withdrawals and the cost of fresh water.'],
  storage: ['planet', 'Seasonal water storage in drainage basins and reservoirs, and well trends by aquifer.'],
  land: ['planet', 'Where crops grow, attainable yields and irrigation requirements.'],
  forests: ['planet', 'Forest area, growing stock, harvests and forest change.'],
  oceans: ['planet', 'Marine fisheries, aquaculture, stocks and food supply.'],
  minerals: ['planet', 'Mineral reserves, extraction, processing and constraints.'],
  fuels: ['planet', 'Extraction, reserves, geological resources and the cost of new fuel supply.'],
  energy: ['planet', 'Energy potential, costs, physical constraints and deployment.'],
  population: ['societies', 'Population and age structure, density, births and deaths across countries.'],
  migration: ['societies', 'Countries of birth and residence, migration and demographic change.'],
  communities: ['societies', 'Religious affiliation, languages, communities and representation.'],
  politics: ['societies', 'Representation, political institutions, elections and parties.'],
  divides: ['societies', 'Who acts in each country, what divides them and how far it has gone.'],
  conflict: ['societies', 'Organized violence, actors, timing and conflict estimates.'],
  relations: [
    'societies',
    'Ties between two countries over time: embassies, treaties, UN votes, defence commitments and military involvement.',
  ],
  lebanon: ['societies', 'Lebanon’s communities, institutions and political relationships over time.'],
} as const satisfies Record<string, readonly [Book, string]>
export type Chapter = keyof typeof chapters
export const catalogue = Object.keys(chapters) as Chapter[]
export const published: Chapter[] = [
  'climate',
  'emissions',
  'exposure',
  'water',
  'storage',
  'land',
  'forests',
  'oceans',
  'minerals',
  'fuels',
  'energy',
  'population',
  'migration',
  'communities',
  'politics',
  'divides',
  'conflict',
  'relations',
  'lebanon',
]
export function chapterSlug(key: Chapter) {
  return key === 'climate' || key === 'population' ? undefined : key
}
export function chapterPath({ key, id }: { key: Chapter; id?: string }) {
  const slug = chapterSlug(key)
  return '/' + chapters[key][0] + '/' + (slug ? slug + '/' : '') + (key !== 'lebanon' && id ? '?country=' + id : '')
}
export const chapterTitle = (key: Chapter) => pageTitle({ path: chapterPath({ key }) })
/** The country in the address, and none when it holds no country or one that does not exist. One study is of Lebanon alone. */
export function placeInUrl({ url, countries, key }: { url: URL; countries: Place[]; key: Chapter }) {
  if (key === 'lebanon') return 'LBN'
  return countries.find((p) => p.id === url.searchParams.get('country'))?.id ?? ''
}
export function changePlace({ url, id }: { url: URL; id: string }) {
  const next = new URL(url)
  next.searchParams.set('country', id)
  for (const k of ['lat', 'lon']) next.searchParams.delete(k)
  if (url.pathname === '/planet/storage/')
    for (const k of ['reservoir', 'aquifer', 'reservoirView', 'aquiferView']) next.searchParams.delete(k)
  if (url.pathname === '/societies/relations/' && url.searchParams.get('rollPeer') === id) {
    const previous = url.searchParams.get('country')
    if (previous && previous !== id) next.searchParams.set('rollPeer', previous)
    else next.searchParams.delete('rollPeer')
  }
  if (url.pathname === '/societies/politics/')
    for (const k of ['poll', 'cabinet', 'caucus']) next.searchParams.delete(k)
  // Keep the other side of a comparison when the reader changes home country.
  // Choosing the counterpart itself switches sides.
  for (const key of ['partner', 'peer', 'compare']) {
    const other = url.searchParams.get(key),
      original = url.searchParams.get('country')
    if (!other) continue
    // On Exposure, "compare" chooses climate periods and is unrelated to the country.
    if (key === 'compare' && !/^\/planet\/(water|land|forests)\/$/.test(url.pathname)) continue
    const annualComparison = key === 'compare' || (key === 'partner' && url.pathname === '/societies/')
    if (!annualComparison && !/^\/societies\/(migration|relations|politics)\/$/.test(url.pathname)) {
      next.searchParams.delete(key)
      continue
    }
    if (other === id) {
      if (original && original !== id) next.searchParams.set(key, original)
      else next.searchParams.delete(key)
    }
  }
  if (
    ![
      '#humidity-history',
      '#climate-history',
      '#emissions-comparison',
      '#by-source',
      '#consumption',
      '#budget',
      '#uptake',
      '#atmosphere',
      '#footprint',
      '#flood',
      '#exposure-comparison',
      '#security',
      '#cooperation',
      ...(url.pathname === '/societies/politics/'
        ? ['#representation', '#composition', '#leadership', '#coalitions']
        : []),
      ...(id === 'FRA' && url.pathname === '/societies/communities/'
        ? ['#households', '#home-language', '#home-generations']
        : []),
      ...(url.pathname === '/societies/communities/' ? ['#leaving'] : []),
      '#population',
      '#age-profile',
      '#regions',
      '#cities',
      '#settlement',
      '#urban',
      '#land-comparison',
      '#gaps',
      '#screen',
      '#land-account',
      '#grounds',
      '#fleet',
      '#anchoveta',
      '#sea-buyers',
      '#landings',
      '#feed',
      '#plot',
      '#value',
      '#disturbance',
      '#timber',
      '#crop-map',
      '#access',
      '#forest-comparison',
      '#water-comparison',
      '#fuel-map',
      '#fuel-output',
      '#basins',
      '#reservoirs',
      '#aquifers',
      '#basin-storage',
      '#mineral-map',
      '#uranium',
      '#uranium-flow',
      '#mineral-trade',
      '#refining',
      '#drilling',
      '#energy-country',
      '#energy-curves',
      '#matching',
      '#hydro-heat',
      '#reliability',
      '#delivery',
      '#inventory',
      '#removals',
      '#account',
      '#harvest',
      '#market',
      '#potential',
      '#registers',
      '#euro-register',
      '#refugees',
      '#flows',
      '#outcomes',
      '#same-origin',
      '#births',
      '#birth-method',
      '#journeys',
      '#displacement',
      '#partners',
      '#missions',
      '#diplomacy',
      '#military',
      '#institutions',
      '#multilateral',
      '#treaties',
      '#vote-rights',
      '#votes',
      '#resolution-register',
      '#contingents',
      '#records',
      '#incidents',
      '#peacekeeping',
      '#peacemaking',
    ].includes(next.hash)
  )
    next.hash = ''
  return next
}
