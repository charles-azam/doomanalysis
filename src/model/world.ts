import { nodeFigures, type Chain, type ChainId, type ChainNode, type MeasureKind, type WikiSource } from './chain.ts'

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
  name: string
  what: string
  holderLabel: string
  holders: WorldHolder[]
  topShare: number | null
  measures: string[]
  /** Keys of the things this one needs, and of the things that need it (only things on the globe). */
  from: string[]
  into: string[]
  /** Names from this node up to the top of its chain. */
  path: string[]
  quotes: WorldQuote[]
}

export const revisionUrl = ({ source }: { source: WikiSource }): string => `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(source.article.replace(/ /g, '_'))}&oldid=${source.revision}`

const trim = (value: number, digits: number): string => Number(value.toPrecision(digits)).toLocaleString('en-US')

/** A share of the world as a percentage: "90%", "7.4%", "0.3%". */
export const formatPercent = ({ share }: { share: number }): string => `${share >= 0.1 ? (share * 100).toFixed(0) : trim(share * 100, 2)}%`

/** A computed figure in words, by kind. */
export function formatMeasure({ kind, value }: { kind: MeasureKind; value: number }): string {
  if (kind === 'need') return value >= 1 ? `${trim(value, 2)} times` : formatPercent({ share: value })
  if (kind === 'years') return `${trim(value, 2)} years`
  if (kind === 'growth') return `${trim(value * 100, 2)}% a year`
  if (kind === 'exposure') return `${value >= 0.001 ? formatPercent({ share: value }) : 'under 0.1%'} of humanity`
  return `${trim(value, 2)} a century`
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

export function worldThings({ chains, placeOf }: { chains: Chain[]; placeOf: (iso3: string) => MapPlace | undefined }): WorldThing[] {
  const things: WorldThing[] = []
  for (const chain of chains) {
    const facts = new Map(chain.facts.map((fact) => [fact.id, fact]))
    const onGlobe = new Set(chain.nodes.filter((node) => node.holders.some((holder) => placeOf(holder.place) !== undefined)).map((node) => node.id))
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
      things.push({
        key: `${chain.id}/${node.id}`,
        chain: chain.id,
        name: node.name,
        what: node.what,
        holderLabel: node.holderLabel ?? '',
        holders: holders,
        topShare: holders[0]?.share ?? null,
        measures: figures.measures.map(({ measure, value }) => `${measure.label}: ${formatMeasure({ kind: measure.kind, value: value })}`),
        from: node.needs.filter((id) => onGlobe.has(id)).map((id) => `${chain.id}/${id}`),
        into: chain.nodes.filter((other) => other.needs.includes(node.id) && onGlobe.has(other.id)).map((other) => `${chain.id}/${other.id}`),
        path: pathToTop({ chain: chain, node: node }),
        quotes: quoted,
      })
    }
  }
  return things.sort((a, b) => (b.topShare ?? -1) - (a.topShare ?? -1))
}
