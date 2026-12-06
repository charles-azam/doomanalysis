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
  /** Count `value` from the country's cell, not from the row's start: in some tables tied rows drop their rank. */
  fromCountry?: boolean
  /** The column whose words the card shows, for a table of laws ("Yes", "Prohibited"). */
  show?: number
  /** The second line of a header that spans two ("/km2 | /mi2"), quoted with the first. */
  subheader?: string
  /** The same header heads one table per section ("== A ==", "== B =="): read them all. */
  every?: boolean
  /**
   * 'table' (the default): rows of cells under `header`.
   * 'sections': no table, one section per country ("=== Egypt ==="); its first paragraph is quoted.
   * 'inline': one line that starts with `header` and runs "Somalia (98%)Guinea (97%)…"; each entry is quoted.
   * 'list': the items ("- Kenya: …") from the heading `after` to the next heading of its level; each item is quoted.
   */
  form?: 'table' | 'sections' | 'inline' | 'list'
  /** For 'inline' and 'list': what the quote is listed under, as the request names it. */
  context?: string
  /** For 'list': what being in the list means, as the card shows it ("recognised"). */
  listed?: string
  /** What the stored figure is, as the country card shows it ("Girls married before 18"), and its unit. */
  label?: string
  unit?: string
  /** A figure of her own life (her rights, her safety, her health), not of her household or her country. */
  her?: boolean
  /** Read for the local news of a country (src/data/deep/local.ts) and shown on its card, not sent with its grade. */
  local?: boolean
}

/** A row that names a country: its words, the figure it gives, and (for a law) the words the card shows. */
export type CountryRow = { table: string; iso3: string; quote: string; value: number | null; text: string | null }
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

/**
 * The rows under a header, through the end of its section: tables split by a line of text ("Medium human
 * development") are read whole. With `every`, each later table under the same header is read too.
 */
function sectionRows({ text, header, after, every }: { text: string; header: string; after?: string; every?: boolean }): string[] {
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
    if (line.startsWith('=')) {
      if (every === true) {
        inside = false
        continue
      }
      break
    }
    if (line.includes(' | ')) rows.push(line.trim())
  }
  return rows
}

/** The entries of a line that lists countries with a share, "Ages 15–49 Somalia (98%)Guinea (97%)…": "Egypt (87%)" → EGY, 87. */
function inlineEntries({ text, start, iso3Of }: { text: string; start: string; iso3Of: (name: string) => string | null }): { iso3: string; quote: string; value: number }[] {
  const line = text.split('\n').find((entry) => entry.startsWith(`${start} `))
  if (line === undefined) return []
  const found: { iso3: string; quote: string; value: number }[] = []
  for (const match of line.slice(start.length + 1).matchAll(/(.+?) \((\d[\d.]*)%[^)]*\)/g)) {
    const iso3 = iso3Of(cleanName({ cell: match[1].trim() }))
    if (iso3 === null || found.some((entry) => entry.iso3 === iso3)) continue
    found.push({ iso3: iso3, quote: match[0].trim(), value: Number(match[2]) })
  }
  return found
}

/** The items of a list from a heading to the next heading of its level: "- Kenya: Polygamy legal…" → KEN and the item, cut after a few sentences. */
function listItems({ text, heading, iso3Of }: { text: string; heading: string; iso3Of: (name: string) => string | null }): { iso3: string; quote: string }[] {
  const lines = text.split('\n')
  const start = lines.findIndex((line) => line === heading)
  if (start < 0) return []
  const level = (heading.match(/^=+/) ?? [''])[0].length
  const found: { iso3: string; quote: string }[] = []
  for (const line of lines.slice(start + 1)) {
    const deeper = line.match(/^(=+) /)
    if (deeper !== null && deeper[1].length <= level) break
    if (!line.startsWith('- ')) continue
    const item = line.slice(2).trim()
    // The country is the item's opening: up to a colon, a bracket, a comma or " is ".
    const iso3 = iso3Of(cleanName({ cell: item.split(/:|\(|,| is /)[0].trim() }))
    if (iso3 === null || found.some((entry) => entry.iso3 === iso3)) continue
    found.push({ iso3: iso3, quote: firstSentences({ text: item, length: 300 }) })
  }
  return found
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

/** Countries named in prose: as `countriesIn`, with possessives and punctuation set aside ("China's", "Japan,"). */
export function countriesInProse({ text, iso3Of }: { text: string; iso3Of: (name: string) => string | null }): string[] {
  return countriesIn({ text: text.replace(/['’]s\b/g, '').replace(/[,;:.!?()"“”]/g, ' '), iso3Of: iso3Of })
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
    return { rows: countrySections({ text: text, iso3Of: iso3Of }).map((entry) => ({ table: spec.id, iso3: entry.iso3, quote: entry.quote, value: null, text: null })), conflicts: [] }
  }
  if (spec.form === 'inline') {
    return { rows: inlineEntries({ text: text, start: spec.header, iso3Of: iso3Of }).map((entry) => ({ table: spec.id, iso3: entry.iso3, quote: entry.quote, value: entry.value, text: null })), conflicts: [] }
  }
  if (spec.form === 'list') {
    return { rows: listItems({ text: text, heading: spec.after ?? '', iso3Of: iso3Of }).map((entry) => ({ table: spec.id, iso3: entry.iso3, quote: entry.quote, value: null, text: spec.listed ?? null })), conflicts: [] }
  }
  for (const line of sectionRows({ text: text, header: spec.header, after: spec.after, every: spec.every })) {
    const cells = cellsOf({ line: line })
    if (spec.places !== undefined) {
      const places = countriesIn({ text: cells[spec.places] ?? '', iso3Of: iso3Of })
      if (places.length === 0) continue
      conflicts.push({ table: spec.id, quote: line, name: conflictName({ cell: cells[spec.name ?? 1] ?? '' }), places: places, deaths: spec.deaths === undefined ? null : firstNumber({ cell: cells[spec.deaths] ?? '' }) })
      continue
    }
    // The first cell that is a country names the row; a rank or a footnote mark before it is skipped.
    const codes = cells.map((cell) => iso3Of(cleanName({ cell: cell })))
    const at = codes.findIndex((code) => code !== null)
    const iso3 = codes[at]
    if (at < 0 || iso3 === null) continue
    if (rows.some((row) => row.iso3 === iso3)) continue
    const column = spec.value === undefined ? undefined : spec.fromCountry === true ? at + spec.value : spec.value
    const shown = spec.show === undefined ? '' : (cells[spec.show] ?? '').replace(/\[[^\]]*\]/g, '').trim()
    rows.push({ table: spec.id, iso3: iso3, quote: line, value: column === undefined ? null : signedNumber({ cell: cells[column] ?? '' }), text: shown === '' ? null : shown })
  }
  return { rows: rows, conflicts: conflicts }
}

const quoteLine = ({ source, where, quote }: { source: WikiSource; where?: string; quote: string }): string => `Wikipedia, "${source.article}" (${source.date})${where === undefined ? '' : `, ${where}`}: ${quote}`
const underHeader = ({ header }: { header?: string }): string | undefined => (header === undefined ? undefined : `table row under [${header}]`)
/** Where a country list's quote sits: under both lines of a table's header, under what a line or list is about, nowhere for sections. */
const specWhere = ({ spec }: { spec: CountryTableSpec }): string | undefined => {
  if (spec.form === 'sections') return undefined
  if (spec.form === 'inline' || spec.form === 'list') return `listed under [${spec.context ?? spec.header}]`
  return underHeader({ header: spec.subheader === undefined ? spec.header : `${spec.header} / ${spec.subheader}` })
}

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
    if (spec !== undefined && spec.local !== true) facts.push(quoteLine({ source: spec.source, where: specWhere({ spec: spec }), quote: row.quote }))
  }
  for (const table of tables) {
    const held = table.rows.filter((entry) => entry.iso3 === iso3)
    if (held.length === 0) continue
    // A plant count quotes one row per plant: the first stands for them.
    for (const entry of held) facts.push(quoteLine({ source: table.spec.source, where: underHeader({ header: table.spec.form === 'list' ? undefined : table.spec.header }), quote: entry.quotes[0] }))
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
        if (fact !== undefined) facts.push(quoteLine({ source: fact.source, where: underHeader({ header: fact.header }), quote: fact.quote }))
        if (share !== null && node.holderLabel !== undefined) computed.push(`${node.name}: ${holder.who ?? name} holds ${formatPercent({ share: share })} of ${node.holderLabel}.`)
      }
    }
  }
  for (const conflict of conflicts.filter((entry) => entry.places.includes(iso3))) {
    const spec = specs.find((entry) => entry.id === conflict.table)
    if (spec !== undefined) facts.push(quoteLine({ source: spec.source, where: underHeader({ header: spec.header }), quote: conflict.quote }))
  }
  return { facts: [...new Set(facts)], computed: [...new Set(computed)] }
}
