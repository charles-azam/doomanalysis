export const sections = [
  { key: 'world', title: 'World', href: '/world/' },
  { key: 'industries', title: 'Industries', href: '/industries/' },
  { key: 'futures', title: 'Futures', href: '/' },
  { key: 'century', title: 'Century', href: '/century/' },
] as const

export const centuryPages = [
  { key: 'book', title: 'Book', href: '/century/', terms: 'history of the 21st century written in 2100 simulation war coup' },
  { key: 'you', title: 'Your life', href: '/century/you/', terms: 'my life birth born year country age job marriage death future who would I be' },
  { key: 'hinges', title: 'Hinges', href: '/century/hinges/', terms: 'hinge take out one event what if it had never happened undo alternate history counterfactual worst killed' },
  { key: 'replay', title: 'Guess 2000', href: '/century/2000/', terms: 'game play guess quiz five countries war 2000 replayed back-test test forecast score conflicts since 2000' },
  { key: 'century-method', title: 'Method', href: '/century/method/', terms: 'how the century engine works data parameters sources limits' },
] as const

export const futurePages = [
  { key: 'home', title: 'Overview', href: '/', terms: 'simulation p doom timeline outcomes superintelligence' },
  { key: 'countries', title: 'Countries', href: '/country-futures/', terms: 'country futures life today 2100' },
  { key: 'events', title: 'Events', href: '/events/', terms: 'forecast wars breakthroughs crises' },
  { key: 'domains', title: 'Domains', href: '/domains/', terms: 'risk causes chains' },
  { key: 'method', title: 'Method', href: '/method/', terms: 'forecast methodology jev wikipedia' },
] as const

type Main = (typeof sections)[number]['key']
export type SitePage = Exclude<Main, 'futures' | 'century'> | (typeof futurePages)[number]['key'] | (typeof centuryPages)[number]['key']

export function mainSection({ page }: { page?: SitePage }): Main | undefined {
  if (page === 'world' || page === 'industries') return page
  if (centuryPages.some((entry) => entry.key === page)) return 'century'
  return page && 'futures'
}
