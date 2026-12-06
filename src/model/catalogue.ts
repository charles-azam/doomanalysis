import type { WikiSource } from './chain.ts'
import { countriesIn, firstSentences, signedNumber } from './countries.ts'

/**
 * Readers for the Wikipedia lists the deep futures are built from: what can happen (emerging technologies, causes
 * of death, diseases being eradicated, territorial disputes, climate tipping elements) and what joins countries
 * (land borders, trade partners, military alliances). Pure: each takes an article's text as `scripts/wiki.ts`
 * writes it (one table row per line, cells joined by " | ", headings as "== Name ==") and returns rows quoted
 * word for word. The script `scripts/catalogue.ts` reads the articles at their pinned revisions.
 */

export type Iso3Of = (name: string) => string | null
/** A quote and where it is from: a sentence, or a table row under `header`. */
export type Quote = { source: WikiSource; text: string; header?: string }

const cells = (line: string): string[] => line.split(' | ').map((cell) => cell.trim())
const isHeading = (line: string): boolean => /^=+ .* =+$/.test(line)
const headingLevel = (line: string): number => (line.match(/^=+/) ?? [''])[0].length
const headingName = (line: string): string => line.replace(/^=+ /, '').replace(/ =+$/, '')

/**
 * The opening of an article: the first paragraph before the first heading that reads as a definition (it names
 * the subject and says what it is), cut after its first sentence that passes `length` characters. Image captions,
 * infobox rows and hatnotes come first in the text and are skipped. Null when no paragraph qualifies.
 */
export function leadOf({ text, title, length }: { text: string; title: string; length: number }): string | null {
  const lines: string[] = []
  for (const line of text.split('\n')) {
    if (isHeading(line)) break
    lines.push(line.trim())
  }
  const paragraphs = lines.filter((line) => !line.includes(' | ') && line.length >= 60 && /[.!?]["”’)]?$/.test(line) && !/^(For |This article |Not to be confused|See also)/.test(line))
  const words = title
    .replace(/\(.*?\)/g, '')
    .toLowerCase()
    .split(/[\s–-]+/)
    .filter((word) => word.length >= 4)
  const defines = (line: string): boolean => {
    const opening = line.slice(0, 160).toLowerCase()
    return (words.length === 0 || words.some((word) => opening.includes(word.slice(0, Math.max(4, word.length - 2))))) && / (is|are|was|were|refers to|describes|comprises) /.test(opening)
  }
  const chosen = paragraphs.find(defines) ?? paragraphs.find((line) => line.length >= 200) ?? null
  return chosen === null ? null : firstSentences({ text: chosen, length: length })
}

/** Rows of every table whose header line is exactly `header`, with the section each sits in. */
export function rowsUnder({ text, header, stopAt }: { text: string; header: string; stopAt?: string }): { cells: string[]; line: string; section: string }[] {
  const found: { cells: string[]; line: string; section: string }[] = []
  let section = ''
  let inside = false
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (stopAt !== undefined && line === stopAt) break
    if (isHeading(line)) {
      section = headingName(line)
      inside = false
      continue
    }
    if (line === header) {
      inside = true
      continue
    }
    if (!inside) continue
    if (!line.includes(' | ')) {
      if (line !== '') inside = false
      continue
    }
    found.push({ cells: cells(line), line: line, section: section })
  }
  return found
}

export type Technology = { name: string; field: string; status: string; applications: string; quote: Quote }
const technologyHeader = 'Emerging technology | Status | Potential applications | Related articles'

/** Every row of "List of emerging technologies", with the field (its section) it is listed under. */
export function readTechnologies({ text, source }: { text: string; source: WikiSource }): Technology[] {
  return rowsUnder({ text: text, header: technologyHeader })
    .filter((row) => row.cells[0] !== '')
    .map((row) => ({ name: row.cells[0], field: row.section, status: row.cells[1] ?? '', applications: row.cells[2] ?? '', quote: { source: source, text: row.line, header: technologyHeader } }))
}

export type DeathCause = { name: string; rate: number; quote: Quote }
const deathHeader = 'Cause | Rate | % total | % change 2007–2017'

type DeathRow = { name: string; rate: number; line: string }
type DeathNode = { row: DeathRow; children: DeathNode[] }

/**
 * The causes of death of the detailed table (deaths per 100,000 people a year) as the table nests them, without
 * indentation in the text: a row is a group when the rows after it add up to it. Each disease once: a group whose
 * parts all repeat its name is one disease ("Tuberculosis" and its drug-resistant forms); other groups ("Enteric
 * infections") give way to their parts. The groups under `skip` (the injuries), rows in brackets and rows named
 * "Other …" are left out.
 */
export function readDeathCauses({ text, source, skip }: { text: string; source: WikiSource; skip: RegExp }): { causes: DeathCause[]; problems: string[] } {
  const rows: DeathRow[] = rowsUnder({ text: text, header: deathHeader })
    .map((row) => ({ name: row.cells[0], rate: signedNumber({ cell: row.cells[1] ?? '' }), line: row.line }))
    .filter((row): row is DeathRow => row.rate !== null && !row.name.startsWith('('))
  // Rates are rounded to 0.1: a sum of n of them may be off by up to n × 0.05.
  const close = (sum: number, budget: number, terms: number, slack: number): boolean => Math.abs(sum - budget) <= 0.05 * (terms + 1) + slack + 1e-9
  // Rows start..end, cut into consecutive nodes whose rates add up to `budget`: each row is one disease unless the
  // sums can only work with it as a group of the rows after it. Null when no cut adds up.
  const memo = new Map<string, DeathNode[] | null>()
  const cover = (start: number, end: number, budget: number, terms: number, slack: number): DeathNode[] | null => {
    if (start === end) return close(0, budget, terms, slack) ? [] : null
    const id = `${start}:${end}:${budget.toFixed(2)}:${terms}:${slack}`
    if (memo.has(id)) return memo.get(id) ?? null
    memo.set(id, null)
    const row = rows[start]
    let found: DeathNode[] | null = null
    if (budget - row.rate >= -0.05 * (terms + 1) - slack) {
      const rest = cover(start + 1, end, budget - row.rate, terms + 1, slack)
      if (rest !== null) found = [{ row: row, children: [] }, ...rest]
      for (let stop = start + 3; found === null && stop <= end; stop++) {
        const parts = cover(start + 1, stop, row.rate, 0, 0)
        if (parts === null) continue
        const rest = cover(stop, end, budget - row.rate, terms + 1, slack)
        if (rest !== null) found = [{ row: row, children: parts }, ...rest]
      }
    }
    memo.set(id, found)
    return found
  }
  const key = (name: string): string => name.toLowerCase().replace(/[^a-z]/g, '')
  const kept: DeathCause[] = []
  const keep = (row: DeathRow): void => {
    if (!/^other /i.test(row.name)) kept.push({ name: row.name, rate: row.rate, quote: { source: source, text: row.line, header: deathHeader } })
  }
  const visit = (node: DeathNode): void => {
    const { row, children } = node
    const stem = key(row.name.split(/[ /–(]/)[0])
    const oneDisease = children.length > 0 && stem.length >= 3 && children.every((child) => key(child.row.name).includes(stem) || /^other /i.test(child.row.name))
    if (children.length === 0 || oneDisease) keep(row)
    else children.forEach(visit)
  }
  // The groups of the overview table ("Neoplasms", "Enteric infections") head the blocks of the detailed table; the
  // nesting is searched inside each block, whose rows must add up to its head.
  const overview = rowsUnder({ text: text, header: 'Category | Cause | Percent | Percent' }).map((row) => (row.cells.length >= 4 ? row.cells[1] : row.cells[0]))
  // The detailed table may name a group a little differently ("Neglected tropical diseases and malaria").
  const heads = overview.map(key).filter((name) => name.length >= 8)
  const isHead = (name: string): boolean => heads.some((head) => key(name) === head || (head.length >= 15 && key(name).endsWith(head) && !/^other/i.test(name)))
  const problems: string[] = []
  let block: { head: DeathRow; start: number } | null = null
  const closeBlock = (end: number): void => {
    if (block === null || skip.test(block.head.name)) return
    // Some heads differ from the sum of their rows by more than rounding: allow 5% of the head there, never inside a group.
    const nodes = cover(block.start, end, block.head.rate, 0, 0) ?? cover(block.start, end, block.head.rate, 0, block.head.rate * 0.05)
    // Rows that never add up to their head are kept as they are, so no disease is lost.
    if (nodes === null) problems.push(`the rows under "${block.head.name}" do not add up to it`)
    for (const node of nodes ?? rows.slice(block.start, end).map((row) => ({ row: row, children: [] }))) visit(node)
  }
  let section: DeathRow | null = null
  rows.forEach((row, index) => {
    const roman = /^[IVX]+\. /.test(row.name)
    if (roman || isHead(row.name) || row.name === 'All causes') {
      closeBlock(index)
      if (roman) section = row
      block = row.name === 'All causes' || roman ? null : { head: section !== null && skip.test(section.name) ? section : row, start: index + 1 }
    }
  })
  closeBlock(rows.length)
  return { causes: kept, problems: problems }
}

export type Eradication = { name: string; stage: string; quote: Quote }

/** The diseases of "Eradication of infectious diseases" under eradication or elimination: each section's first paragraph. */
export function readEradications({ text, source }: { text: string; source: WikiSource }): Eradication[] {
  const found: Eradication[] = []
  let stage = ''
  let current: string | null = null
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (isHeading(line)) {
      const level = headingLevel(line)
      const name = headingName(line)
      if (level === 2) stage = name
      current = level >= 3 && /eradication underway|elimination/i.test(stage) && !/^(Others|Other worm infections)$/.test(name) ? name : null
      continue
    }
    if (current === null || line.includes(' | ') || line.length < 60 || !/[.!?]["”’)]?$/.test(line)) continue
    found.push({ name: current, stage: stage, quote: { source: source, text: firstSentences({ text: line, length: 220 }) } })
    current = null
  }
  return found
}

export type Dispute = { territory: string; claimants: string[]; quote: Quote }
const disputeHeader = 'Territory | Claimants | Notes'

/** Ongoing territorial disputes between states (UN members, and those involving the Republic of China), with the countries that claim each. */
export function readDisputes({ text, source, iso3Of }: { text: string; source: WikiSource; iso3Of: Iso3Of }): Dispute[] {
  return rowsUnder({ text: text, header: disputeHeader, stopAt: '=== Ongoing disputes involving other states with limited international recognition ===' })
    .map((row) => ({ territory: row.cells[0], claimants: countriesIn({ text: row.cells[1] ?? '', iso3Of: iso3Of }), quote: { source: source, text: row.line, header: disputeHeader } }))
    .filter((dispute) => dispute.claimants.length >= 2)
}

export type Border = { iso3: string; neighbours: { iso3: string; km: number }[]; quote: Quote }

/** Each country's land neighbours and the length of each border, from "Name: 76 km (47 mi)" in the last cell. */
export function readBorders({ text, source, header, iso3Of }: { text: string; source: WikiSource; header: string; iso3Of: Iso3Of }): Border[] {
  const seen = new Set<string>()
  return rowsUnder({ text: text, header: header }).flatMap((row) => {
    // "France, Metropolitan" is France; the row of France with its overseas lands comes after and is left out.
    const iso3 = iso3Of(row.cells[0]) ?? iso3Of(row.cells[0].split(',')[0])
    if (iso3 === null || seen.has(iso3)) return []
    seen.add(iso3)
    const neighbours = [...(row.cells.at(-1) ?? '').matchAll(/([A-Z][^:]*?): ([\d,.]+) km/g)].flatMap((match) => {
      const code = iso3Of(match[1].replace(/\(.*?\)/g, '').trim())
      return code === null || code === iso3 ? [] : [{ iso3: code, km: Number(match[2].replace(/,/g, '')) }]
    })
    return [{ iso3: iso3, neighbours: neighbours, quote: { source: source, text: row.line, header: header } }]
  })
}

export type TradePartners = { iso3: string; exportTo: string[]; importFrom: string[]; quote: Quote }
const tradeHeader = 'Country | Leading export market | Leading import source'

/**
 * Each country's leading export market and import source. A row with one partner gives it for both. "European
 * Union" stands for its members (`union`).
 */
export function readTradePartners({ text, source, iso3Of, union }: { text: string; source: WikiSource; iso3Of: Iso3Of; union: string[] }): TradePartners[] {
  const partners = (cell: string | undefined): string[] => (cell === undefined || cell === '' ? [] : /European Union/.test(cell) ? union : countriesIn({ text: cell, iso3Of: iso3Of }))
  return rowsUnder({ text: text, header: tradeHeader }).flatMap((row) => {
    const iso3 = iso3Of(row.cells[0])
    if (iso3 === null) return []
    const exportTo = partners(row.cells[1])
    const importFrom = row.cells.length >= 3 ? partners(row.cells[2]) : exportTo
    return [{ iso3: iso3, exportTo: exportTo.filter((code) => code !== iso3), importFrom: importFrom.filter((code) => code !== iso3), quote: { source: source, text: row.line, header: tradeHeader } }]
  })
}

export type Alliance = { name: string; members: string[]; quote: Quote }
const allianceHeader = 'Years | Name | Members'

/**
 * Alliances in force: the "Years" cell gives no end year. Members who left (a bracketed span that ends) are left
 * out; "(since 2009)" keeps a member.
 */
export function readAlliances({ text, source, iso3Of }: { text: string; source: WikiSource; iso3Of: Iso3Of }): Alliance[] {
  return rowsUnder({ text: text, header: allianceHeader })
    .filter((row) => /^\d{4}$/.test(row.cells[0]) && Number(row.cells[0]) >= 1900)
    .map((row) => {
      const members = (row.cells[2] ?? '').replace(/^List /, '').replace(/\((?!since)[^)]*\d{4}[–-]\d{0,4}[^)]*\)/g, ' ⊘ ')
      // A member followed by ⊘ has left: drop the country named just before each mark.
      const kept = members
        .split('⊘')
        .flatMap((piece, index, pieces) => {
          const named = countriesIn({ text: piece.replace(/\(since[^)]*\)/g, ' '), iso3Of: iso3Of })
          return index < pieces.length - 1 ? named.slice(0, -1) : named
        })
      return { name: row.cells[1], members: [...new Set(kept)], quote: { source: source, text: row.line, header: allianceHeader } }
    })
    .filter((alliance) => alliance.members.length >= 2)
}

export type TippingElement = { name: string; threshold: number | null; low: number | null; high: number | null; quote: Quote }
const tippingHeader = 'Proposed climate tipping element (and tipping point) | Threshold ( °C) | Timescale (years) | Maximum Impact ( °C)'

/** The tipping elements of the comparison table, with the warming (°C) at which each is estimated to tip, and the range. */
export function readTippingElements({ text, source }: { text: string; source: WikiSource }): TippingElement[] {
  const header = `${tippingHeader} / Estimated | Minimum | Maximum | Estimated | Minimum | Maximum | Global | Regional`
  return rowsUnder({ text: text, header: tippingHeader })
    .filter((row) => !row.line.startsWith('Estimated | Minimum'))
    .map((row) => ({ name: row.cells[0], threshold: signedNumber({ cell: row.cells[1] ?? '' }), low: signedNumber({ cell: row.cells[2] ?? '' }), high: signedNumber({ cell: row.cells[3] ?? '' }), quote: { source: source, text: row.line, header: header } }))
}

export type ItemKind = 'technology' | 'disease' | 'eradication' | 'war' | 'collapse' | 'tipping' | 'cut' | 'local'
/** One thing that can happen in a future, with what Wikipedia says about it. */
export type CatalogueItem = {
  id: string
  kind: ItemKind
  name: string
  /** Where the list puts it: a technology's field, a disease's stage of eradication. */
  group: string | null
  /** The thing's own article, and its opening quoted; null when Wikipedia has no article by that name. */
  article: WikiSource | null
  lead: string | null
  /** The rows and sentences sent with every question about it. */
  facts: Quote[]
  /** The countries it is about: a war's two sides, a country that breaks down or stops selling. */
  places: string[]
  /** The figure its list gives: deaths per 100,000 people a year, a tipping threshold in °C, a holder's share. */
  figure: number | null
  /** The language model that proposed it, when no list of Wikipedia holds it (its facts are still quoted from Wikipedia). */
  proposedBy?: string
  /** For a local event: good or bad news for the people of its country. Its facts are its family's, in `locals`. */
  tone?: 'good' | 'bad' | 'neutral'
}
/** The facts of one family of local events in one country (her debt, malaria…): its table rows, then its topic article's paragraphs. */
export type LocalFacts = { iso3: string; family: string; facts: Quote[] }
/** What ties a country to others, from Wikipedia's lists. */
export type CountryTies = {
  iso3: string
  neighbours: { iso3: string; km: number }[]
  exportTo: string[]
  importFrom: string[]
  alliances: string[]
  /** Research and development spending, billions of dollars (PPP), and nuclear warheads. */
  research: number | null
  warheads: number | null
  facts: Quote[]
}
/**
 * What GPT-6 Luna proposed for the catalogue (`npm run propose`): wars between two states that no list of Wikipedia
 * holds, and the countries that lead each technology. Each enters only with sentences found word for word in the
 * Wikipedia article it pointed to; the model's own words are kept nowhere.
 */
export type Proposals = {
  model: string
  date: string
  /** The pairs it named, each with the article it pointed to, before any check. */
  named: { places: string[]; article: string }[]
  /** Every pair checked, with the sentences found word for word (none: dropped). */
  wars: { places: string[]; quotes: Quote[] }[]
  /** For each technology with an article: its sentences that name a country leading it (none: it names none). */
  leaders: { item: string; quotes: Quote[] }[]
  /** What was dropped, and why. */
  dropped: string[]
}

export type CatalogueFile = { date: string; items: CatalogueItem[]; countries: CountryTies[]; alliances: { name: string; members: string[] }[]; locals?: LocalFacts[]; problems: string[] }

/** A quote as a request line and as the checker reads it back. */
export const quoteLine = ({ quote }: { quote: Quote }): string => `Wikipedia, "${quote.source.article}" (${quote.source.date})${quote.header === undefined ? '' : `, table row under [${quote.header}]`}: ${quote.text}`

/** An id part from a name: "Fusion power" → "fusion-power". */
export const slug = ({ name }: { name: string }): string =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)

/** The article a list row most likely names: its words without the bracket ("Whooping cough (pertussis)" → "Whooping cough"). */
export const titleOf = ({ name }: { name: string }): string => name.replace(/\s*\(.*?\)\s*/g, ' ').trim()

/**
 * The titles an item's own article may have, likeliest first: its name, in sentence case, and for a list name the
 * last thing listed ("Tracheal, bronchus, and lung cancer": "Lung cancer"; "Hibernation or suspended animation":
 * "Suspended animation") or what comes before " and other " ("Cirrhosis and other chronic liver diseases").
 */
export const titleCandidates = ({ title }: { title: string }): string[] => {
  const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)
  const last = /,| or /.test(title) ? (title.split(/,\s*(?:and\s+|or\s+)?|\s+or\s+/).at(-1) ?? title) : title
  return [...new Set([title, capital(title.toLowerCase()), title.split(' and other ')[0], capital(last.trim())])].filter((candidate) => candidate.length >= 3)
}

/**
 * The sentences of an article that match a pattern, word for word, for a family of local events ("debt", "default"
 * in "Economy of France"): prose only (no table rows, captions or headings), in the article's order, at most `limit`
 * sentences and `length` characters in all.
 */
export function topicSentences({ text, pattern, limit, length }: { text: string; pattern: RegExp; limit: number; length: number }): string[] {
  const found: string[] = []
  let used = 0
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (line.includes(' | ') || isHeading(line) || line.length < 80 || !/[.!?]["”’)]?$/.test(line)) continue
    for (const sentence of line.split(/(?<=[.!?]["”’)]?)\s+(?=[A-Z0-9"“])/)) {
      if (sentence.length < 40 || sentence.length > 600 || !pattern.test(sentence) || found.includes(sentence)) continue
      if (found.length >= limit || used + sentence.length > length) return found
      found.push(sentence)
      used += sentence.length
    }
  }
  return found
}
