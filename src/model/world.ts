import { largestMeasure, nodeFigures, weakestFirst, type Chain, type ChainId, type ChainNode, type Holder, type Measure, type MeasureKind, type NodeFigures, type WikiSource } from './chain.ts'

/**
 * The chains flattened into what the globe shows: every node that someone holds, with its holders placed on the
 * map, the quotes behind them, and what it goes into. Pure: the caller supplies the map lookup.
 */

export type MapPlace = { iso3: string; numeric: string; name: string; point: [number, number] }
export type WorldHolder = { iso3: string; numeric: string; name: string; who?: string; share: number | null; point: [number, number]; factId: string }
export type WorldQuote = { id: string; label: string; quote: string; header?: string; article: string; url: string; date: string }
export type WorldThing = {
  key: string
  chain: ChainId
  kind: Chain['kind']
  name: string
  what: string
  holderLabel: string
  holders: WorldHolder[]
  topShare: number | null
  /** In a chain of harm: the largest share of humanity hit, when Wikipedia gives one. */
  exposure: number | null
  /** Its place in its chain's ranking, 1 first. */
  rank: number
  measures: string[]
  /** Keys of the things this one needs, and of the things that need it (only things on the globe). */
  from: string[]
  into: string[]
  /** Names from this node up to the top of its chain. */
  path: string[]
  /** The same holding under another chain: one mine or plant feeds several things. */
  also: { chain: ChainId; name: string; path: string[] }[]
  quotes: WorldQuote[]
}
/** A dot on the globe: a country (its ISO numeric code), where to put the dot, and what to write beside it. */
export type WorldMark = { place: string; point: [number, number]; share: number | null; label: string; pulse?: boolean }

export const revisionUrl = ({ source }: { source: WikiSource }): string => `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(source.article.replace(/ /g, '_'))}&oldid=${source.revision}`

const trim = (value: number, digits: number): string => Number(value.toPrecision(digits)).toLocaleString('en-US')

/** A share of the world as a percentage: "90%", "7.4%", "0.3%". */
export const formatPercent = ({ share }: { share: number }): string => `${share >= 0.1 ? (share * 100).toFixed(0) : trim(share * 100, 2)}%`

/** A computed figure in words, by kind. */
export function formatMeasure({ kind, value }: { kind: MeasureKind; value: number }): string {
  if (kind === 'need') return value >= 1 ? `${trim(value, 2)} times` : formatPercent({ share: value })
  if (kind === 'years') return `${trim(value, 2)} ${trim(value, 2) === '1' ? 'year' : 'years'}`
  if (kind === 'growth') return `${trim(value * 100, 2)}% a year`
  if (kind === 'exposure') return `${value >= 0.001 ? formatPercent({ share: value }) : 'under 0.1%'} of humanity`
  return `${trim(value, 2)} a century`
}

/**
 * The figure a box is ranked by, in a few words: what the box shows in a schema.
 * Supply chain: need over supply when it exceeds 1, otherwise the largest holder and its share.
 * Chain of harm: the largest share of humanity hit, otherwise how often it happens, otherwise who holds it.
 * Empty when Wikipedia gives nothing of the kind.
 */
export function rankFigure({ kind, figures, nameOf }: { kind: Chain['kind']; figures: NodeFigures; nameOf: (holder: Holder) => string }): string {
  const top = figures.holders[0]
  const held = top === undefined ? '' : `${nameOf(top.holder)}${top.share === null ? '' : ` ${formatPercent({ share: top.share })}`}`
  if (kind === 'cause') {
    const exposure = largestMeasure({ figures: figures, kind: 'exposure' })
    if (exposure > 0) return formatMeasure({ kind: 'exposure', value: exposure })
    const frequency = largestMeasure({ figures: figures, kind: 'frequency' })
    return frequency > 0 ? formatMeasure({ kind: 'frequency', value: frequency }) : held
  }
  const need = largestMeasure({ figures: figures, kind: 'need' })
  return need >= 1 ? `Need ${trim(need, 2)} times supply` : held
}

/**
 * What a box of a schema shows: a figure and, under it, what that figure counts, in the words of its label ("Live
 * where heat and humidity cause excess deaths by 2100"). The figure it is ranked by comes first (`rankFigure`); a box
 * without one shows the first other figure Wikipedia gives for it, and a box without any says so.
 */
export function boxFigure({ kind, figures, holderLabel, nameOf }: { kind: Chain['kind']; figures: NodeFigures; holderLabel: string | undefined; nameOf: (holder: Holder) => string }): { figure: string; what: string } {
  const largest = (measureKind: MeasureKind): { measure: Measure; value: number } | undefined => figures.measures.filter((entry) => entry.measure.kind === measureKind && entry.value > 0).sort((a, b) => b.value - a.value)[0]
  // A share of humanity already says what it is divided by.
  const label = (measure: Measure): string => (measure.kind === 'exposure' ? measure.label.replace(/\s*÷ (?:today's )?world population(?: in \d{4})?$/, '') : measure.label)
  const shown = (entry: { measure: Measure; value: number } | undefined): { figure: string; what: string } | undefined => (entry === undefined ? undefined : { figure: formatMeasure({ kind: entry.measure.kind, value: entry.value }), what: label(entry.measure) })
  const top = figures.holders[0]
  const held = top === undefined ? undefined : { figure: `${nameOf(top.holder)}${top.share === null ? '' : ` ${formatPercent({ share: top.share })}`}`, what: holderLabel === undefined ? '' : `Share of ${holderLabel}` }
  const need = largest('need')
  const ranked = kind === 'cause' ? (shown(largest('exposure')) ?? shown(largest('frequency')) ?? held) : need !== undefined && need.value >= 1 ? { figure: `Need ${trim(need.value, 2)} times supply`, what: need.measure.label } : held
  return ranked ?? shown(figures.measures[0]) ?? { figure: '', what: 'Wikipedia gives no figure' }
}

/** The names from a node up to the top of its chain, by the shortest way. */
function pathToTop({ chain, node }: { chain: Chain; node: ChainNode }): string[] {
  const parents = new Map<string, ChainNode[]>()
  for (const parent of chain.nodes) for (const need of parent.needs) parents.set(need, [...(parents.get(need) ?? []), parent])
  let frontier: ChainNode[][] = [[node]]
  const seen = new Set([node.id])
  while (frontier.length > 0) {
    const done = frontier.find((path) => path.at(-1)?.id === chain.top)
    if (done !== undefined) return done.map((step) => step.name)
    frontier = frontier.flatMap((path) => (parents.get((path.at(-1) as ChainNode).id) ?? []).filter((parent) => !seen.has(parent.id)).map((parent) => (seen.add(parent.id), [...path, parent])))
  }
  return [node.name]
}

/**
 * Every held node of every chain, the largest holder's share first. A holding with the same share from the
 * same sentence in two chains of the same kind (gallium under compute and under materials) is one thing,
 * listed under the first chain, with the other chains kept in `also`.
 */
export function worldThings({ chains, placeOf }: { chains: Chain[]; placeOf: (iso3: string) => MapPlace | undefined }): WorldThing[] {
  const things: WorldThing[] = []
  const sameAs = new Map<string, string>()
  const firstWith = new Map<string, WorldThing>()
  for (const chain of chains) {
    const facts = new Map(chain.facts.map((fact) => [fact.id, fact]))
    const onGlobe = new Set(chain.nodes.filter((node) => node.holders.some((holder) => placeOf(holder.place) !== undefined)).map((node) => node.id))
    const ranking = weakestFirst({ chain: chain })
    const rankOf = new Map(ranking.map((entry, index) => [entry.node.id, index + 1]))
    for (const node of chain.nodes) {
      if (!onGlobe.has(node.id)) continue
      const figures = nodeFigures({ chain: chain, node: node })
      const holders = figures.holders.flatMap(({ holder, share }): WorldHolder[] => {
        const place = placeOf(holder.place)
        return place === undefined ? [] : [{ iso3: place.iso3, numeric: place.numeric, name: place.name, who: holder.who, share: share, point: place.point, factId: holder.factId }]
      })
      const quoted = [...new Set(holders.map((holder) => holder.factId))].flatMap((id): WorldQuote[] => {
        const fact = facts.get(id)
        return fact === undefined ? [] : [{ id: fact.id, label: fact.label, quote: fact.quote, header: fact.header, article: fact.source.article, url: revisionUrl({ source: fact.source }), date: fact.source.date }]
      })
      const exposure = largestMeasure({ figures: figures, kind: 'exposure' })
      const thing: WorldThing = {
        key: `${chain.id}/${node.id}`,
        chain: chain.id,
        kind: chain.kind,
        name: node.name,
        what: node.what,
        holderLabel: node.holderLabel ?? '',
        holders: holders,
        topShare: holders[0]?.share ?? null,
        exposure: chain.kind === 'cause' && exposure > 0 ? exposure : null,
        rank: rankOf.get(node.id) ?? 0,
        measures: figures.measures.map(({ measure, value }) => `${measure.label}: ${formatMeasure({ kind: measure.kind, value: value })}`),
        from: node.needs.filter((id) => onGlobe.has(id)).map((id) => `${chain.id}/${id}`),
        into: chain.nodes.filter((other) => other.needs.includes(node.id) && onGlobe.has(other.id)).map((other) => `${chain.id}/${other.id}`),
        path: pathToTop({ chain: chain, node: node }),
        also: [],
        quotes: quoted,
      }
      // The same holder with the same share from the same sentence, in another chain of the same kind: one thing.
      // The share counts: one table row gives China's aluminium and its alumina, and they are two things.
      const top = holders[0]
      const named = top === undefined ? undefined : facts.get(top.factId)
      const same = top === undefined || top.share === null || named === undefined ? undefined : `${chain.kind}|${top.numeric}|${top.who ?? ''}|${named.quote}|${top.share.toFixed(3)}`
      const kept = same === undefined ? undefined : firstWith.get(same)
      if (kept !== undefined && kept.chain !== chain.id) {
        kept.also.push({ chain: chain.id, name: node.name, path: thing.path })
        sameAs.set(thing.key, kept.key)
        continue
      }
      if (same !== undefined && kept === undefined) firstWith.set(same, thing)
      things.push(thing)
    }
  }
  const kept = new Set(things.map((thing) => thing.key))
  const resolve = (keys: string[]): string[] => [...new Set(keys.map((key) => sameAs.get(key) ?? key))].filter((key) => kept.has(key))
  return things.map((thing) => ({ ...thing, from: resolve(thing.from), into: resolve(thing.into) })).sort((a, b) => (b.topShare ?? -1) - (a.topShare ?? -1))
}

/**
 * The dots a thing puts on the globe: one per country, the largest share first. Several holders in one country
 * (five companies in the United States) share a dot and a label.
 */
export function holderMarks({ holders, most }: { holders: WorldHolder[]; most: number }): WorldMark[] {
  const byPlace = new Map<string, WorldHolder[]>()
  for (const holder of holders) byPlace.set(holder.numeric, [...(byPlace.get(holder.numeric) ?? []), holder])
  return [...byPlace.values()].slice(0, most).map((group): WorldMark => {
    const first = group[0]
    const names = group.map((holder) => holder.who ?? holder.name)
    const together = group.every((holder) => holder.share === first.share)
    // Holders with one share (or none) are named together; otherwise the largest is named with its share.
    const shown = together ? (names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ')) : names[0]
    const more = together || names.length === 1 ? '' : ` +${names.length - 1}`
    return { place: first.numeric, point: first.point, share: first.share, label: `${shown}${first.share === null ? '' : ` ${formatPercent({ share: first.share })}`}${more}` }
  })
}

/** For each country, the supply things of which it is the largest holder, the country holding most first. */
export function largestHolders({ things }: { things: WorldThing[] }): { numeric: string; name: string; things: WorldThing[] }[] {
  const byPlace = new Map<string, { numeric: string; name: string; things: WorldThing[] }>()
  for (const thing of things) {
    const top = thing.holders[0]
    if (thing.kind !== 'enabler' || top === undefined || top.share === null) continue
    const entry = byPlace.get(top.numeric) ?? { numeric: top.numeric, name: top.name, things: [] }
    entry.things.push(thing)
    byPlace.set(top.numeric, entry)
  }
  return [...byPlace.values()].sort((a, b) => b.things.length - a.things.length || (b.things[0].topShare ?? 0) - (a.things[0].topShare ?? 0))
}
