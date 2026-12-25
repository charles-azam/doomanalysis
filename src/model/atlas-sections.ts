export type Book = 'planet' | 'societies'
export type Place = { id: string; name: string; numeric: string; point?: [number, number] }
export const books = { world: 'Statistics', planet: 'Planet', societies: 'Societies' }
export const chapters = {
  climate: [
    'planet',
    'Climate & terrain',
    'FRA',
    'Local climate, seasonal rainfall, changing temperatures and elevation.',
  ],
  emissions: [
    'planet',
    'Emissions',
    'FRA',
    'Greenhouse gases by country and source, consumption footprints, carbon uptake and atmospheric change.',
  ],
  exposure: ['planet', 'Exposure', 'ESP', 'Heat, drought, fires and flood exposure across people and cropland.'],
  water: ['planet', 'Freshwater', 'EGY', 'River basins, water supply, withdrawals and the cost of fresh water.'],
  storage: [
    'planet',
    'Water storage',
    'EGY',
    'Seasonal water storage in drainage basins and reservoirs, and well trends by aquifer.',
  ],
  land: ['planet', 'Land & crops', 'EGY', 'Where crops grow, attainable yields and irrigation requirements.'],
  forests: ['planet', 'Forests', 'BRA', 'Forest area, growing stock, harvests and forest change.'],
  oceans: ['planet', 'Oceans', 'PER', 'Marine fisheries, aquaculture, stocks and food supply.'],
  minerals: ['planet', 'Minerals', 'CHL', 'Mineral reserves, extraction, processing and constraints.'],
  fuels: [
    'planet',
    'Oil, gas & coal',
    'NOR',
    'Extraction, reserves, geological resources and the cost of new fuel supply.',
  ],
  energy: ['planet', 'Energy', 'FRA', 'Energy potential, costs, physical constraints and deployment.'],
  population: [
    'societies',
    'Population',
    'FRA',
    'Population and age structure, density, births and deaths across countries.',
  ],
  migration: ['societies', 'Migration', 'FRA', 'Countries of birth and residence, migration and demographic change.'],
  communities: ['societies', 'Communities', 'FRA', 'Religious affiliation, languages, communities and representation.'],
  politics: ['societies', 'Politics', 'FRA', 'Representation, political institutions, elections and parties.'],
  divides: ['societies', 'Divides', 'FRA', 'Who acts in each country, what divides them and how far it has gone.'],
  conflict: ['societies', 'Conflict', 'FRA', 'Organized violence, actors, timing and conflict estimates.'],
  relations: [
    'societies',
    'Relations',
    'FRA',
    'Ties between two countries over time: embassies, treaties, UN votes, defence commitments and military involvement.',
  ],
  lebanon: [
    'societies',
    'Lebanon',
    'LBN',
    'Lebanon’s communities, institutions and political relationships over time.',
  ],
} as const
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
export function placeInUrl({ url, countries, key }: { url: URL; countries: Place[]; key: Chapter }) {
  const requested = url.searchParams.get('country')
  return key !== 'lebanon' && countries.some((p) => p.id === requested) ? requested! : chapters[key][2]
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
