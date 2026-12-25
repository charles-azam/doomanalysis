import { chainValues, evaluate, formulaNames, type Chain, type ChainFact, type WikiSource } from './chain.ts'

/**
 * Whole Wikipedia tables behind the boxes of the chains. A chain quotes the largest holder of a box and the world
 * total; the table it was quoted from names every other holder. A spec says where the table is (a header line in an
 * article at a pinned revision) and which columns to read; `readTable` reads every row under that header, word for
 * word, and computes each holder's share. Pure: the caller supplies the article text and the country lookup.
 */

export type TableSpec = {
  /** A short id, unique among the tables. */
  id: string
  /** The boxes this table stands behind: "energy/oil". */
  boxes: string[]
  title: string
  /** What the shares are of, for the grey line under the title. */
  line: string
  source: WikiSource
  /** A table: its header line, exactly as the article text has it. A list: the heading above it. */
  header: string
  form: 'table' | 'list'
  /** The table is the first with this header after this line (a section heading), when the header appears twice. */
  after?: string
  /** A row known to be in the table (the one a chain quotes): the table is the block of rows around it. Headers that span two lines are found this way. */
  anchor?: string
  /** Column of the holder: a country, or a company when `place` is given. */
  name: number
  /** Column of the country of a company. */
  place?: number
  /** Column of the figure; 'count' counts the rows of each holder. */
  value: number | 'count'
  /** Keep only the rows whose cell in this column holds a number no larger than this. */
  atMost?: { column: number; value: number }
  /** What the shares are of: a world total from the chain, 100 for a column of percentages, or the sum of the rows. */
  total: number | 'sum'
  unit: string
  /** For a list of companies: a table in the same article that gives each company's country. */
  placesFrom?: { header: string; name: number; place: number }
}

/** One holder of a table: its name, its country when the map knows it, its figure, its share, the rows behind it, and the year the row gives itself when the table has a Year column. */
export type TableRow = { name: string; iso3: string | null; value: number; share: number; quotes: string[]; year?: string }
export type WorldTable = { spec: TableSpec; rows: TableRow[]; total: number; skipped: string[] }

const cellsOf = ({ line }: { line: string }): string[] => line.split(' | ').map((cell) => cell.trim())

/** The first number written in a cell: "13,246" → 13246, "~200" → 200, "43.01%" → 43.01, "—" → null. */
export function firstNumber({ cell }: { cell: string }): number | null {
  const match = cell.replace(/\[[^\]]*\]/g, '').match(/\d[\d,]*(\.\d+)?/)
  return match === null ? null : Number(match[0].replace(/,/g, ''))
}

/**
 * The year a row gives itself, for a table whose last column is "Year": "2025[2]" → "2025". Such a table mixes years,
 * so one year in its title is wrong for part of its rows. "2022/24" stays as written.
 */
export function rowYear({ header, cells }: { header: string; cells: string[] }): string | undefined {
  if (!/\| Year( |$)/.test(header)) return undefined
  return (cells.at(-1) ?? '').replace(/\[[^\]]*\]/g, '').trim().match(/^(?:19|20)\d\d(?:\/\d\d)?$/)?.[0]
}

/** Every year the rows of a table give themselves, in order. "2022/24" counts as 2022 and 2024. */
export function reportingYears({ rows }: { rows: Pick<TableRow, 'year'>[] }): number[] {
  const years = rows.flatMap(({ year }) => {
    if (year === undefined) return []
    const [first, last] = year.split('/')
    return last === undefined ? [Number(first)] : [Number(first), Number(first.slice(0, 2) + last)]
  })
  return [...new Set(years)].sort((a, b) => a - b)
}

/** Every number written in a cell: "28, 14" → [28, 14], "350–110" → [350, 110]. */
const allNumbers = ({ cell }: { cell: string }): number[] => [...cell.replace(/\[[^\]]*\]/g, '').matchAll(/\d[\d,]*(\.\d+)?/g)].map((match) => Number(match[0].replace(/,/g, '')))

/** A name as a table writes it, without notes, footnote marks and what follows a comma or a slash: "Russia (OPEC+)" → "Russia". */
export function cleanName({ cell }: { cell: string }): string {
  return cell
    .replace(/\[[^\]]*\]/g, '')
    .replace(/Congo \(Kinshasa\)/, 'DR Congo')
    .replace(/Congo \(Brazzaville\)/, 'Republic of the Congo')
    .replace(/\([^)]*\)/g, '')
    .replace(/[*†‡]/g, '')
    .replace(/\s+–\s+.*$/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** The lines of the table or list under a header: a table's rows run until the first line with no cell break. */
function linesUnder({ text, spec }: { text: string; spec: TableSpec }): string[] {
  const lines = text.split('\n')
  const isRow = (line: string): boolean => line.includes(' | ') || line.endsWith(' |')
  if (spec.anchor !== undefined) {
    const anchor = spec.anchor.trim()
    const at = lines.findIndex((line) => line.trim() === anchor)
    if (at < 0) return []
    let first = at
    let last = at
    while (first > 0 && isRow(lines[first - 1])) first -= 1
    while (last < lines.length - 1 && isRow(lines[last + 1])) last += 1
    return lines.slice(first, last + 1)
  }
  const start = spec.after === undefined ? 0 : lines.findIndex((line) => line === spec.after)
  const at = lines.findIndex((line, index) => index > start && line.trim() === spec.header.trim())
  if (start < 0 || at < 0) return []
  const rows: string[] = []
  for (const line of lines.slice(at + 1)) {
    if (spec.form === 'table' ? !isRow(line) : !line.startsWith('- ')) {
      if (spec.form === 'list' && rows.length === 0) continue
      break
    }
    rows.push(line)
  }
  return rows
}

/**
 * Reads a table: every row under its header whose holder and figure can be read, grouped by holder, the largest
 * first. A row of a country table whose name is no country (World, European Union, OPEC) is listed in `skipped`.
 */
export function readTable({ text, spec, iso3Of }: { text: string; spec: TableSpec; iso3Of: (name: string) => string | null }): WorldTable {
  const skipped: string[] = []
  const companyPlaces = new Map<string, string | null>()
  if (spec.placesFrom !== undefined) {
    const from = spec.placesFrom
    for (const line of linesUnder({ text: text, spec: { ...spec, header: from.header, form: 'table', after: undefined } })) {
      const cells = cellsOf({ line: line })
      if (cells[from.name] !== undefined) companyPlaces.set(cleanName({ cell: cells[from.name] }), iso3Of(cleanName({ cell: cells[from.place] ?? '' })))
    }
  }
  const groups = new Map<string, TableRow>()
  for (const line of linesUnder({ text: text, spec: spec })) {
    let name: string
    let iso3: string | null
    let value: number | null
    let quote: string
    let year: string | undefined
    if (spec.form === 'list') {
      quote = line.slice(2).trim()
      const [left, right] = quote.split(/\s+–\s+/)
      name = cleanName({ cell: left ?? '' })
      iso3 = companyPlaces.get(name) ?? null
      value = right === undefined ? null : firstNumber({ cell: right })
    } else {
      quote = line.trim()
      const cells = cellsOf({ line: line })
      const nameCell = cells[spec.name] ?? ''
      year = rowYear({ header: spec.header, cells: cells })
      name = cleanName({ cell: nameCell })
      if (spec.atMost !== undefined) {
        const numbers = allNumbers({ cell: cells[spec.atMost.column] ?? '' })
        if (numbers.length === 0 || Math.min(...numbers) > spec.atMost.value) continue
      }
      if (spec.place === undefined) {
        // A country, or a place written "Country, City": the country is the part before the first comma.
        const country = [name, cleanName({ cell: nameCell.split(',')[0] })].find((part) => iso3Of(part) !== null)
        iso3 = country === undefined ? null : iso3Of(country)
        if (country === undefined || iso3 === null) {
          const figure = spec.value === 'count' ? 1 : firstNumber({ cell: cells[spec.value] ?? '' })
          // A second header line ("2024 | 2023") is neither a holder nor worth naming.
          if (name !== '' && figure !== null && !/^\d+$/.test(name)) skipped.push(quote)
          continue
        }
        name = country
      } else {
        iso3 = iso3Of(cleanName({ cell: (cells[spec.place] ?? '').split(',')[0] }))
      }
      value = spec.value === 'count' ? 1 : firstNumber({ cell: cells[spec.value] ?? '' })
    }
    if (name === '' || value === null || Number.isNaN(value)) continue
    const key = `${name}|${iso3 ?? ''}`
    const known = groups.get(key)
    if (known === undefined) groups.set(key, { name: name, iso3: iso3, value: value, share: 0, quotes: [quote], ...(year === undefined ? {} : { year: year }) })
    else if (spec.value === 'count') groups.set(key, { ...known, value: known.value + value, quotes: [...known.quotes, quote] })
    // A holder written twice in a table (a subtotal row) keeps its first row.
  }
  const rows = [...groups.values()]
  const total = spec.total === 'sum' ? rows.reduce((sum, row) => sum + row.value, 0) : spec.total
  return { spec: spec, total: total, skipped: skipped, rows: rows.map((row) => ({ ...row, share: total > 0 ? row.value / total : 0 })).sort((a, b) => b.value - a.value) }
}

/** The holder share of a box as "fact / denominator", when it is one fact over a total. */
const splitShare = ({ share }: { share: string }): { fact: string; denominator: string } | undefined => {
  const match = share.match(/^\s*([a-z][a-z0-9_]*)\s*\/\s*(.+?)\s*$/)
  return match === null ? undefined : { fact: match[1], denominator: match[2] }
}

/**
 * A spec for every box whose largest holder is quoted from a table row: the same table, the holder's column and the
 * figure's column found in that row, and the box's own world total. Boxes that share a table share one spec.
 */
export function chainTableSpecs({ chains, iso3Of }: { chains: Chain[]; iso3Of: (name: string) => string | null }): { specs: TableSpec[]; missed: string[] } {
  const specs = new Map<string, TableSpec>()
  const missed: string[] = []
  for (const chain of chains) {
    const facts = new Map(chain.facts.map((fact) => [fact.id, fact]))
    const values = chainValues({ chain: chain })
    for (const node of chain.nodes) {
      const holder = node.holders.find((entry) => entry.share !== null)
      if (holder === undefined || holder.share === null) continue
      const box = `${chain.id}/${node.id}`
      const split = splitShare({ share: holder.share })
      const fact: ChainFact | undefined = split === undefined ? undefined : facts.get(split.fact)
      if (split === undefined || fact === undefined || fact.header === undefined || !fact.quote.includes(' | ')) continue
      const cells = cellsOf({ line: fact.quote })
      const name = cells.findIndex((cell) => iso3Of(cleanName({ cell: cell })) === holder.place)
      const value = cells.findIndex((cell, index) => index !== name && cell === fact.written)
      if (name < 0 || value < 0) {
        missed.push(`${box}: no ${name < 0 ? 'country' : 'figure'} column in "${fact.quote}"`)
        continue
      }
      const total = evaluate({ formula: split.denominator, values: values })
      const names = formulaNames({ formula: split.denominator })
      const totalFact = names.length === 1 ? facts.get(names[0]) : undefined
      const key = `${fact.source.article}@${fact.source.revision}|${fact.header}|${name}|${value}|${total}`
      const known = specs.get(key)
      if (known !== undefined) {
        if (!known.boxes.includes(box)) known.boxes.push(box)
        continue
      }
      specs.set(key, {
        id: box.replace('/', '-'),
        boxes: [box],
        anchor: fact.quote,
        title: node.name,
        line:
          totalFact !== undefined
            ? `Share of ${totalFact.label.charAt(0).toLowerCase()}${totalFact.label.slice(1)}${fact.year === null ? '' : `, ${fact.year}`}`
            : node.holderLabel !== undefined
              ? `Share of ${node.holderLabel}`
              : total === 100
                ? `Share of the world, as the table gives it · ${fact.unit}`
                : `Share of the world total · ${fact.unit}`,
        source: fact.source,
        header: fact.header,
        form: 'table',
        name: name,
        value: value,
        total: total,
        unit: fact.unit,
      })
    }
  }
  return { specs: [...specs.values()], missed: missed }
}
