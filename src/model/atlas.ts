import { nodeFigures, weakestFirst, type Chain, type ChainId } from './chain.ts'
import { reportingYears, type WorldTable } from './tables.ts'
import { revisionUrl, type MapPlace } from './world.ts'

/**
 * The world page by category: for each box that someone holds, every holder Wikipedia names, the largest first.
 * A box quoted from a table row gets the whole table; a box quoted from sentences gets the holders those sentences
 * name. A table behind several boxes is shown once, under the box with the most holders. Pure: the caller supplies
 * the chains, the tables and the map lookup.
 */

export type AtlasRow = {
  name: string
  /** The country of a company, or null for a country row. */
  country: string | null
  /** ISO numeric code, when the map has the country. */
  numeric: string | null
  share: number | null
  value: number | null
}
export type AtlasSource = { article: string; url: string; date: string }
export type AtlasCategory = {
  key: string
  chain: ChainId
  title: string
  line: string
  unit: string
  rows: AtlasRow[]
  /** The share of the world no row names, when the rows are shares of a world total. */
  rest: number
  companies: boolean
  sources: AtlasSource[]
  /** The sentences a box from sentences was read from. */
  quotes: { text: string; url: string }[]
  /** Its place in its chain's ranking, 1 first. */
  rank: number
  /** The other boxes this table stands behind. */
  alsoIn: string[]
}

const capital = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`

export function atlasCategories({ chains, tables, placeOf }: { chains: Chain[]; tables: WorldTable[]; placeOf: (iso3: string) => MapPlace | undefined }): AtlasCategory[] {
  const nodeOf = ({ box }: { box: string }) => {
    const [chainId, nodeId] = box.split('/')
    const chain = chains.find((entry) => entry.id === chainId)
    return { chain: chain, node: chain?.nodes.find((entry) => entry.id === nodeId) }
  }
  const rankOf = new Map(chains.flatMap((chain) => weakestFirst({ chain: chain }).map((entry, index): [string, number] => [`${chain.id}/${entry.node.id}`, index + 1])))
  // Each table under one box: the one with the most holders in its chain, which is the box the table is about.
  const homeOf = ({ table }: { table: WorldTable }): string => [...table.spec.boxes].sort((a, b) => (nodeOf({ box: b }).node?.holders.length ?? 0) - (nodeOf({ box: a }).node?.holders.length ?? 0))[0]
  const categories: AtlasCategory[] = []
  const tabled = new Set<string>()
  // The articles whose tables stand behind each box: a box quoted only from those articles is already shown whole.
  const tableArticles = new Map<string, Set<string>>()
  for (const table of tables) for (const box of table.spec.boxes) tableArticles.set(box, new Set([...(tableArticles.get(box) ?? []), table.spec.source.article]))

  for (const table of tables) {
    const home = homeOf({ table: table })
    const { chain, node } = nodeOf({ box: home })
    if (chain === undefined || node === undefined) continue
    // A box whose largest holder is quoted from this very table needs nothing more than the table.
    if (table.spec.anchor !== undefined) for (const box of table.spec.boxes) tabled.add(box)
    const companies = table.spec.place !== undefined || table.spec.form === 'list'
    const rows = table.rows.map((row): AtlasRow => {
      const place = row.iso3 === null ? undefined : placeOf(row.iso3)
      return { name: row.name, country: companies ? (place?.name ?? null) : null, numeric: place?.numeric ?? null, share: row.share, value: row.value }
    })
    const named = rows.reduce((sum, row) => sum + (row.share ?? 0), 0)
    const line = table.spec.anchor === undefined || node.holderLabel === undefined ? table.spec.line : `Share of ${node.holderLabel}`
    // The line names the year of the world total. Some tables give each country its own latest year.
    const years = reportingYears({ rows: table.rows })
    categories.push({
      key: table.spec.id,
      chain: chain.id,
      title: table.spec.anchor === undefined ? table.spec.title : node.name,
      line: years.length > 1 ? `${line} · each country's latest year, ${years[0]}–${years.at(-1)}` : line,
      unit: table.spec.unit,
      rows: rows,
      rest: Math.max(0, 1 - named),
      companies: companies,
      sources: [{ article: table.spec.source.article, url: revisionUrl({ source: table.spec.source }), date: table.spec.source.date }],
      quotes: [],
      rank: rankOf.get(home) ?? 99,
      alsoIn: table.spec.boxes.filter((box) => box !== home),
    })
  }

  for (const chain of chains) {
    const facts = new Map(chain.facts.map((fact) => [fact.id, fact]))
    for (const node of chain.nodes) {
      const box = `${chain.id}/${node.id}`
      if (tabled.has(box) || node.holders.length === 0) continue
      const figures = nodeFigures({ chain: chain, node: node })
      const rows = figures.holders.map(({ holder, share }): AtlasRow => {
        const place = placeOf(holder.place)
        return { name: holder.who ?? place?.name ?? holder.place, country: holder.who === undefined ? null : (place?.name ?? null), numeric: place?.numeric ?? null, share: share, value: null }
      })
      if (rows.every((row) => row.numeric === null)) continue
      const quoted = [...new Set(node.holders.map((holder) => holder.factId))].flatMap((id) => {
        const fact = facts.get(id)
        return fact === undefined ? [] : [fact]
      })
      const articles = tableArticles.get(box)
      if (articles !== undefined && quoted.every((fact) => articles.has(fact.source.article))) continue
      const shared = rows.some((row) => row.share !== null)
      const named = rows.reduce((sum, row) => sum + (row.share ?? 0), 0)
      categories.push({
        key: box.replace('/', '-'),
        chain: chain.id,
        title: node.name,
        line: node.holderLabel === undefined ? '' : shared ? `Share of ${node.holderLabel}` : capital(node.holderLabel),
        unit: '',
        rows: rows,
        rest: shared && named <= 1 ? 1 - named : 0,
        companies: node.holders.some((holder) => holder.who !== undefined),
        sources: [...new Map(quoted.map((fact) => [fact.source.article, { article: fact.source.article, url: revisionUrl({ source: fact.source }), date: fact.source.date }])).values()],
        quotes: quoted.map((fact) => ({ text: fact.header === undefined ? fact.quote : `${fact.header} … ${fact.quote}`, url: revisionUrl({ source: fact.source }) })),
        rank: rankOf.get(box) ?? 99,
        alsoIn: [],
      })
    }
  }
  return categories.sort((a, b) => a.rank - b.rank || (a.quotes.length === 0 ? 1 : 0) - (b.quotes.length === 0 ? 1 : 0))
}
