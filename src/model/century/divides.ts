import type { Actor, Divide, Dossier, Move, rungs, Source } from './dossier.ts'

/** What the pages under /societies/divides/ show of a country file. Nothing here reads a file, so the browser can use it too. */
export type Rung = Divide['rung']
export type Trend = Divide['trend']
export type Cite = { label: string; title: string; href: string; repeated: boolean }
export type SideView = {
  name: string
  organizations: { slug: string; short: string; name: string; kind: string }[]
  backers: { who: string; how: string; cites: Cite[] }[]
}
export type DivideView = {
  slug: string
  title: string
  kind: string
  about: string
  regions: string[]
  since: number | null
  rung: Rung
  trend: Trend
  sides: SideView[]
  /** The time line: its first and last year, where the divide itself begins, and each precedent, as shares of its length. */
  line: { from: number; to: number; begins: number; precedents: { year: number; at: number; what: string; cites: Cite[] }[] }
  triggers: string[]
  restraints: string[]
  settlement: string
  rupture: string
  cites: Cite[]
}
export type OrganizationView = {
  slug: string
  name: string
  kind: string
  since: number | null
  base: string
  aim: string
  status: string
  size: { value: string; unit: string; year: number; cites: Cite[] } | null
  cites: Cite[]
}
export type RivalView = { iso3: string; name: string; href: string | null; about: string; rung: Rung; trend: Trend; cites: Cite[] }
/** Every number Claude judged. It is shown in one labelled fold and nowhere else. */
export type Judged = {
  organizations: { name: string; weight: number; arms: number }[]
  divides: { title: string; share: number; playbook: { side: string; low: string; high: string; because: string }[] }[]
  tilt: Dossier['tilt']
}
/** `next` is the year of the next national election in the country file. */
export type Governs = { before: string; name: string; slug: string; next: number | null }
export type CountryPage = {
  iso3: string
  name: string
  asOf: string
  summary: string
  governs: Governs | null
  divides: DivideView[]
  organizations: OrganizationView[]
  rivals: RivalView[]
  sources: Source[]
  review: { date: string; unconfirmed: string[] } | null
  judged: Judged
}
export type CountryRow = {
  iso3: string
  name: string
  href: string
  title: string
  divide: string
  rung: Rung
  trend: Trend
  organizations: number
  asOf: string
}

export const rungLabels = ['Dormant', 'Contested in politics', 'Mass protest or boycott', 'Sporadic violence', 'Armed conflict', 'War'] as const satisfies { length: (typeof rungs)['length'] }
/** The same six rungs where only a word fits. */
export const rungWords = ['Dormant', 'Politics', 'Protest', 'Violence', 'Conflict', 'War'] as const satisfies { length: (typeof rungs)['length'] }
/** The six stops of the atlas ramp, one a rung. */
export const rungColors = ['#e4f0c3', '#90cea4', '#35a498', '#18758c', '#204976', '#131f42'] as const satisfies { length: (typeof rungs)['length'] }
export const trendArrows: Record<Trend, string> = { rising: '↗', steady: '→', easing: '↘' }
const heat: Record<Trend, number> = { rising: 2, steady: 1, easing: 0 }

export const slugOf = ({ id }: { id: string }): string => id.slice(id.indexOf(':') + 1)
export const dividesPath = ({ iso3 }: { iso3: string }): string => `/societies/divides/${iso3.toLowerCase()}/`
export function dateLabel({ date, month = 'long' }: { date: string; month?: 'long' | 'short' }): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: month, year: 'numeric', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z'))
}

/** The highest rung first, then what is rising, then the order of the file. */
export function hottestFirst({ divides }: { divides: Divide[] }): Divide[] {
  return divides.toSorted((a, b) => b.rung - a.rung || heat[b.trend] - heat[a.trend])
}

/** Links to the sources behind a statement, publisher by publisher: the first link carries the name, the next ones a number. */
export function citesOf({ sources, indices }: { sources: Source[]; indices: number[] }): Cite[] {
  const publishers = Map.groupBy([...new Set(indices)].map((index) => sources[index]), ({ publisher }) => publisher.replace(/\s*\(.*\)$/, ''))
  return [...publishers].flatMap(([name, pages]) => pages.map(({ title, publisher, url, date }, at) => ({
    label: at === 0 ? name : String(at + 1), title: [title, publisher, date].filter(Boolean).join(' · '), href: url, repeated: at > 0,
  })))
}

function divideView({ divide, actors, sources, now }: { divide: Divide; actors: Map<string, Actor>; sources: Source[]; now: number }): DivideView {
  const cite = (indices: number[]): Cite[] => citesOf({ sources: sources, indices: indices })
  const precedents = divide.precedents.toSorted((a, b) => a.year - b.year)
  const from = Math.min(divide.since ?? now - 1, now - 1, ...precedents.map((p) => p.year))
  const place = (year: number): number => (year - from) / (now - from)
  return {
    slug: slugOf({ id: divide.id }),
    title: divide.title,
    kind: divide.kind,
    about: divide.about,
    regions: divide.regions,
    since: divide.since,
    rung: divide.rung,
    trend: divide.trend,
    sides: divide.sides.map((side, at) => ({
      name: side.name,
      organizations: side.actors.map((id) => {
        const actor = actors.get(id)!
        return { slug: slugOf({ id: id }), short: actor.short, name: actor.name, kind: actor.kind }
      }),
      backers: divide.backers.filter((backer) => backer.side === at).map(({ who, how, source }) => ({ who: who, how: how, cites: cite([source]) })),
    })),
    line: { from: from, to: now, begins: place(divide.since ?? from), precedents: precedents.map(({ year, what, source }) => ({ year: year, at: place(year), what: what, cites: cite([source]) })) },
    triggers: divide.triggers,
    restraints: divide.restraints,
    settlement: divide.settlement,
    rupture: divide.rupture,
    cites: cite(divide.sources),
  }
}

const count = new Intl.NumberFormat('en-US')
function movesText({ shares }: { shares: Partial<Record<Move, number>> }): string {
  return Object.entries(shares).filter(([, share]) => share > 0).sort((a, b) => b[1] - a[1]).map(([move, share]) => `${move} ${Math.round(share * 100)}%`).join(', ')
}

/** Who leads the executive, in the words before and after the name. */
function governsOf({ dossier }: { dossier: Dossier }): Governs | null {
  const { rules, how, nextElection } = dossier.government, actor = dossier.actors.find(({ id }) => id === rules)
  if (!actor) return null
  const before = how === 'carried' ? 'Governs: a leader of no party, carried by' : how === 'coming' ? 'Expected to take office in early 2027:' : 'Governs:'
  return { before: before, name: actor.name, slug: slugOf({ id: actor.id }), next: nextElection }
}

/** One country's page. `names` gives the names of other states, `studied` those that have a page of their own. */
export function countryPage({ dossier, names, studied }: { dossier: Dossier; names: ReadonlyMap<string, string>; studied: ReadonlySet<string> }): CountryPage {
  const { sources } = dossier
  const cite = (indices: number[]): Cite[] => citesOf({ sources: sources, indices: indices })
  const actors = new Map(dossier.actors.map((actor) => [actor.id, actor]))
  const divides = hottestFirst({ divides: dossier.divides })
  return {
    iso3: dossier.iso3,
    name: dossier.name,
    asOf: dossier.asOf,
    summary: dossier.summary,
    governs: governsOf({ dossier: dossier }),
    divides: divides.map((divide) => divideView({ divide: divide, actors: actors, sources: sources, now: Number(dossier.asOf.slice(0, 4)) })),
    organizations: dossier.actors.map((actor) => ({
      slug: slugOf({ id: actor.id }),
      name: actor.name,
      kind: actor.kind,
      since: actor.since,
      base: actor.base,
      aim: actor.aim,
      status: actor.status,
      size: actor.size && { value: count.format(actor.size.value), unit: actor.size.unit, year: actor.size.year, cites: cite([actor.size.source]) },
      cites: cite(actor.sources),
    })),
    rivals: dossier.rivals.toSorted((a, b) => b.rung - a.rung || heat[b.trend] - heat[a.trend]).map(({ iso3, about, rung, trend, source }) => ({
      iso3: iso3, name: names.get(iso3) ?? iso3, href: studied.has(iso3) ? dividesPath({ iso3: iso3 }) : null, about: about, rung: rung, trend: trend, cites: cite([source]),
    })),
    sources: sources,
    review: dossier.review && dossier.review.unconfirmed.length > 0 ? { date: dossier.review.date, unconfirmed: dossier.review.unconfirmed } : null,
    judged: {
      organizations: dossier.actors.map(({ name, weight, arms }) => ({ name: name, weight: weight, arms: arms })),
      divides: divides.map(({ title, share, sides, playbook }) => ({
        title: title, share: share,
        playbook: playbook.map(({ side, low, high, because }) => ({ side: sides[side].name, low: movesText({ shares: low }), high: movesText({ shares: high }), because: because })),
      })),
      tilt: dossier.tilt,
    },
  }
}

/** The world list: every country with a file, by its hottest divide. */
export function worldRows({ dossiers }: { dossiers: Dossier[] }): CountryRow[] {
  return dossiers.map((dossier) => {
    const [first] = hottestFirst({ divides: dossier.divides })
    return {
      iso3: dossier.iso3, name: dossier.name, href: dividesPath({ iso3: dossier.iso3 }), title: first.title, divide: slugOf({ id: first.id }),
      rung: first.rung, trend: first.trend, organizations: dossier.actors.length, asOf: dossier.asOf,
    }
  }).sort((a, b) => b.rung - a.rung || heat[b.trend] - heat[a.trend] || a.name.localeCompare(b.name))
}

/** What the site search needs to open a country's page from the name of one of its organizations. */
export type SearchPage = { iso3: string; words: string }
export function searchPages({ dossiers }: { dossiers: Dossier[] }): SearchPage[] {
  return dossiers.map(({ iso3, actors }) => ({
    iso3: iso3,
    words: [...new Set(actors.flatMap(({ name, short }) => (name + ' ' + short).toLowerCase().split(/[^\p{L}\p{N}]+/u)).filter((word) => word.length > 1 && !['the', 'of', 'and', 'for', 'in'].includes(word)))].join(' '),
  }))
}
