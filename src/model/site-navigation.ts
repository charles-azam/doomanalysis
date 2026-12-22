export const sections = [
  { key: 'world', title: 'World', href: '/world/' },
  { key: 'industries', title: 'Industries', href: '/industries/' },
  { key: 'futures', title: 'Futures', href: '/' },
] as const

export const futurePages = [
  { key: 'home', title: 'Overview', href: '/', terms: 'simulation p doom timeline outcomes superintelligence' },
  { key: 'countries', title: 'Countries', href: '/country-futures/', terms: 'country futures life today 2100' },
  { key: 'events', title: 'Events', href: '/events/', terms: 'forecast wars breakthroughs crises' },
  { key: 'domains', title: 'Domains', href: '/domains/', terms: 'risk causes chains' },
  { key: 'method', title: 'Method', href: '/method/', terms: 'forecast methodology jev wikipedia' },
] as const

type Main = (typeof sections)[number]['key']
export type SitePage = Exclude<Main, 'futures'> | (typeof futurePages)[number]['key']

export function mainSection({ page }: { page?: SitePage }): Main | undefined {
  if (page === 'world' || page === 'industries') return page
  return page && 'futures'
}
