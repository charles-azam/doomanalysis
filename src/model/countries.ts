import { nodeFigures, type Chain, type WikiSource } from './chain.ts'
import { cleanName, firstNumber, type WorldTable } from './tables.ts'
import { formatPercent } from './world.ts'

/**
 * What Wikipedia says about each country, for the questions put to Jev country by country: the rows that name it
 * in Wikipedia's country lists (population, income, human development, fragility), its row in every table behind
 * the chains, the sentences of the chains that name it, and the armed conflicts fought on its soil. Pure: the
 * caller supplies the article texts and the country lookup.
 */

/** A country list: the header of its table, exactly as the article text has it, and the column of the country. */
export type CountryTableSpec = {
  id: string
  source: WikiSource
  header: string
  /** Read only the table under this heading (the header line appears under several). */
  after?: string
  /** For a table of conflicts: the column listing the countries where it is fought. */
  places?: number
  /** For a table of conflicts: the column of the conflict's name and of its deaths in the last full year. */
  name?: number
  deaths?: number
  /** The column of a figure stored with the row (the population), read with its sign. */
  value?: number
  /** The second line of a header that spans two ("/km2 | /mi2"), quoted with the first. */
  subheader?: string
  /** 'sections': no table, one section per country ("=== Egypt ==="); its first paragraph is quoted. */
  form?: 'table' | 'sections'
  /** What the stored figure is, as the country card shows it ("Girls married before 18"), and its unit. */
  label?: string
  unit?: string
}

export type CountryRow = { table: string; iso3: string; quote: string; value: number | null }
export type Conflict = { table: string; quote: string; name: string; places: string[]; deaths: number | null }
export type CountryLines = { facts: string[]; computed: string[] }

const cellsOf = ({ line }: { line: string }): string[] => line.split(' | ').map((cell) => cell.trim())

/** The first number of a cell with its sign: "-0.144" → -0.144, "−2.7" → -2.7, "59%" → 59, ".593" → 0.593. */
export function signedNumber({ cell }: { cell: string }): number | null {
  const match = cell.replace(/\[[^\]]*\]/g, '').match(/[-−]?(\d[\d,]*(\.\d+)?|\.\d+)/)
  return match === null ? null : Number(match[0].replace(/,/g, '').replace('−', '-'))
}

/**
 * A paragraph cut where a sentence ends (a full stop, question or exclamation mark, then a space) once it passes
 * `length` characters. The result is always the paragraph's own opening, character for character: "85.2%" has no
 * space after its point, so it is never cut there.
 */
export function firstSentences({ text, length }: { text: string; length: number }): string {
  const end = /[.!?]["”’)]?\s/g
  end.lastIndex = Math.min(length, text.length)
  const found = end.exec(text)
  return found === null ? text.trim() : text.slice(0, found.index + found[0].length).trim()
}

/** Each section whose heading is a country, and its first paragraph (a caption under the heading is skipped). */
function countrySections({ text, iso3Of }: { text: string; iso3Of: (name: string) => string | null }): { iso3: string; quote: string }[] {
  const lines = text.split('\n')
  const found: { iso3: string; quote: string }[] = []
  lines.forEach((line, index) => {
    const heading = line.match(/^={2,4} (.+?) ={2,4}$/)
    if (heading === null) return
    const iso3 = iso3Of(cleanName({ cell: heading[1] }))
    if (iso3 === null || found.some((entry) => entry.iso3 === iso3)) return
    const paragraph = lines.slice(index + 1).find((next) => next.startsWith('=') || (next.length >= 60 && /[.!?]$/.test(next.trim())))
    if (paragraph === undefined || paragraph.startsWith('=')) return
    found.push({ iso3: iso3, quote: firstSentences({ text: paragraph, length: 400 }) })
  })
  return found
}

/** The rows under a header, through the end of its section: tables split by a line of text ("Medium human development") are read whole. */
function sectionRows({ text, header, after }: { text: string; header: string; after?: string }): string[] {
  const lines = text.split('\n')
  const start = after === undefined ? 0 : lines.findIndex((line) => line === after)
  if (start < 0) return []
  const rows: string[] = []
  let inside = false
  for (const line of lines.slice(start + (after === undefined ? 0 : 1))) {
    if (line.trim() === header.trim()) {
      inside = true
      continue
    }
    if (!inside) continue
    if (line.startsWith('=')) break
    if (line.includes(' | ')) rows.push(line.trim())
  }
  return rows
}

/** The countries named in a run of text, longest names first: "Sudan South Sudan Chad" → SDN, SSD, TCD. */
export function countriesIn({ text, iso3Of }: { text: string; iso3Of: (name: string) => string | null }): string[] {
  const words = text.replace(/\[[^\]]*\]/g, '').split(/\s+/).filter((word) => word !== '')
  const found: string[] = []
  let at = 0
  while (at < words.length) {
    let step = 1
    for (let length = Math.min(6, words.length - at); length >= 1; length--) {
      const code = iso3Of(cleanName({ cell: words.slice(at, at + length).join(' ') }))
      if (code !== null) {
        if (!found.includes(code)) found.push(code)
        step = length
        break
      }
    }
    at += step
  }
  return found
}

/** A conflict's name as a reader knows it: up to its first closing bracket, else its first seven words. */
export function conflictName({ cell }: { cell: string }): string {
  const close = cell.indexOf(')')
  if (close > 0 && close < 70) return cell.slice(0, close + 1)
  const words = cell.split(/\s+/)
  return words.length <= 7 ? cell : `${words.slice(0, 7).join(' ')}…`
}

/** Every row of a country list that names a country, and every conflict of a list of conflicts. */
export function readCountryTable({ text, spec, iso3Of }: { text: string; spec: CountryTableSpec; iso3Of: (name: string) => string | null }): { rows: CountryRow[]; conflicts: Conflict[] } {
  const rows: CountryRow[] = []
  const conflicts: Conflict[] = []
  if (spec.form === 'sections') {
    return { rows: countrySections({ text: text, iso3Of: iso3Of }).map((entry) => ({ table: spec.id, iso3: entry.iso3, quote: entry.quote, value: null })), conflicts: [] }
  }
  for (const line of sectionRows({ text: text, header: spec.header, after: spec.after })) {
    const cells = cellsOf({ line: line })
    if (spec.places !== undefined) {
      const places = countriesIn({ text: cells[spec.places] ?? '', iso3Of: iso3Of })
      if (places.length === 0) continue
      conflicts.push({ table: spec.id, quote: line, name: conflictName({ cell: cells[spec.name ?? 1] ?? '' }), places: places, deaths: spec.deaths === undefined ? null : firstNumber({ cell: cells[spec.deaths] ?? '' }) })
      continue
    }
    // The first cell that is a country names the row; a rank or a footnote mark before it is skipped.
    const iso3 = cells.map((cell) => iso3Of(cleanName({ cell: cell }))).find((code) => code !== null)
    if (iso3 === undefined || iso3 === null) continue
    if (rows.some((row) => row.iso3 === iso3)) continue
    rows.push({ table: spec.id, iso3: iso3, quote: line, value: spec.value === undefined ? null : signedNumber({ cell: cells[spec.value] ?? '' }) })
  }
  return { rows: rows, conflicts: conflicts }
}

const quoteLine = ({ source, header, quote }: { source: WikiSource; header?: string; quote: string }): string => `Wikipedia, "${source.article}" (${source.date})${header === undefined ? '' : `, table row under [${header}]`}: ${quote}`
/** A country list's header as quoted: both lines of a two-line header; none for sections. */
const specHeader = ({ spec }: { spec: CountryTableSpec }): string | undefined => (spec.form === 'sections' ? undefined : spec.subheader === undefined ? spec.header : `${spec.header} / ${spec.subheader}`)

/**
 * Everything quoted about one country: its rows in the country lists, its row in every table behind the chains
 * with the share of the world it gives, the chain sentences that name it with their shares, and the conflicts on
 * its soil. Each quote once.
 */
export function countryLines({
  iso3,
  name,
  rows,
  specs,
  tables,
  chains,
  conflicts,
}: {
  iso3: string
  name: string
  rows: CountryRow[]
  specs: CountryTableSpec[]
  tables: WorldTable[]
  chains: Chain[]
  conflicts: Conflict[]
}): CountryLines {
  const facts: string[] = []
  const computed: string[] = []
  for (const row of rows.filter((entry) => entry.iso3 === iso3)) {
    const spec = specs.find((entry) => entry.id === row.table)
    if (spec !== undefined) facts.push(quoteLine({ source: spec.source, header: specHeader({ spec: spec }), quote: row.quote }))
  }
  for (const table of tables) {
    const held = table.rows.filter((entry) => entry.iso3 === iso3)
    if (held.length === 0) continue
    // A plant count quotes one row per plant: the first stands for them.
    for (const entry of held) facts.push(quoteLine({ source: table.spec.source, header: table.spec.form === 'list' ? undefined : table.spec.header, quote: entry.quotes[0] }))
    const share = held.reduce((sum, entry) => sum + entry.share, 0)
    const companies = table.spec.place !== undefined || table.spec.form === 'list'
    const who = companies ? `${name} (${held.map((entry) => entry.name).join(', ')})` : name
    computed.push(`${who} holds ${formatPercent({ share: share })} of ${table.spec.line.replace(/^Share of /, '')}.`)
  }
  for (const chain of chains) {
    const quoted = new Map(chain.facts.map((fact) => [fact.id, fact]))
    for (const node of chain.nodes) {
      const figures = nodeFigures({ chain: chain, node: node })
      for (const { holder, share } of figures.holders) {
        if (holder.place !== iso3) continue
        const fact = quoted.get(holder.factId)
        if (fact !== undefined) facts.push(quoteLine({ source: fact.source, header: fact.header, quote: fact.quote }))
        if (share !== null && node.holderLabel !== undefined) computed.push(`${node.name}: ${holder.who ?? name} holds ${formatPercent({ share: share })} of ${node.holderLabel}.`)
      }
    }
  }
  for (const conflict of conflicts.filter((entry) => entry.places.includes(iso3))) {
    const spec = specs.find((entry) => entry.id === conflict.table)
    if (spec !== undefined) facts.push(quoteLine({ source: spec.source, header: spec.header, quote: conflict.quote }))
  }
  return { facts: [...new Set(facts)], computed: [...new Set(computed)] }
}
