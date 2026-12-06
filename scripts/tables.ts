import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { countryCode } from '../src/data/places.ts'
import { countryTables } from '../src/data/world/country-tables.ts'
import { extraTables } from '../src/data/world/extra-tables.ts'
import { readCountryTable, type Conflict, type CountryRow } from '../src/model/countries.ts'
import { nodeFigures, type Chain } from '../src/model/chain.ts'
import { chainTableSpecs, readTable, type WorldTable } from '../src/model/tables.ts'
import { readArticle } from './wiki.ts'

/**
 * Reads, at its pinned revision, the whole Wikipedia table behind every box whose largest holder is quoted from a
 * table row, and the company tables of src/data/world/extra-tables.ts. Writes src/data/world/tables.json and prints,
 * for each table, its holders, the rows it left out, and whether its largest holder has the share the chain gives.
 * Usage: npm run tables
 */
const chainDir = resolve(import.meta.dirname, '..', 'src', 'data', 'chains')
const chains = readdirSync(chainDir).filter((name) => name.endsWith('.json')).sort().map((name) => JSON.parse(readFileSync(join(chainDir, name), 'utf8')) as Chain)
const iso3Of = (name: string): string | null => countryCode({ name: name })
const { specs, missed } = chainTableSpecs({ chains: chains, iso3Of: iso3Of })
const tables: WorldTable[] = []
let failed = false
for (const spec of [...specs, ...extraTables]) {
  const article = await readArticle({ title: spec.source.article, revision: spec.source.revision })
  const table = readTable({ text: article.text, spec: spec, iso3Of: iso3Of })
  console.log(`${spec.id}: ${table.rows.length} holders · ${spec.boxes.join(', ')}`)
  if (table.rows.length < 2) {
    console.log('  PROBLEM fewer than two holders read')
    failed = true
    continue
  }
  console.log(`  ${table.rows.slice(0, 4).map((row) => `${row.name}${row.iso3 === null ? '' : ` (${row.iso3})`} ${(row.share * 100).toFixed(1)}%`).join(' · ')}`)
  if (table.skipped.length > 0) console.log(`  not a country: ${table.skipped.map((quote) => quote.split(' | ')[spec.name]).join('; ')}`)
  // The largest holder must have the share the chain computes for it, where the chain's box quotes this table.
  for (const box of spec.boxes) {
    const [chainId, nodeId] = box.split('/')
    const chain = chains.find((entry) => entry.id === chainId)
    const node = chain?.nodes.find((entry) => entry.id === nodeId)
    if (chain === undefined || node === undefined) {
      console.log(`  PROBLEM no box ${box}`)
      failed = true
      continue
    }
    const first = nodeFigures({ chain: chain, node: node }).holders[0]
    if (spec.form !== 'table' || spec.value === 'count' || spec.total === 'sum' || first?.share === null || first === undefined) continue
    const row = table.rows.find((entry) => entry.iso3 === first.holder.place && (first.holder.who === undefined || entry.name === first.holder.who))
    if (row === undefined || Math.abs(row.share - first.share) > 0.001) {
      console.log(`  PROBLEM ${box}: the chain gives ${first.holder.place} ${(first.share * 100).toFixed(1)}%, the table ${row === undefined ? 'no row' : `${(row.share * 100).toFixed(1)}%`}`)
      failed = true
    }
  }
  tables.push(table)
}
for (const line of missed) console.log(`not read: ${line}`)
writeFileSync(resolve(import.meta.dirname, '..', 'src', 'data', 'world', 'tables.json'), `${JSON.stringify({ tables: tables }, null, 1)}\n`)
console.log(`${tables.length} tables, ${tables.reduce((sum, table) => sum + table.rows.length, 0)} holders`)

// The country lists and the lists of conflicts.
const rows: CountryRow[] = []
const conflicts: Conflict[] = []
for (const spec of countryTables) {
  const article = await readArticle({ title: spec.source.article, revision: spec.source.revision })
  const read = readCountryTable({ text: article.text, spec: spec, iso3Of: iso3Of })
  console.log(`${spec.id}: ${read.rows.length} countries, ${read.conflicts.length} conflicts`)
  if (read.rows.length + read.conflicts.length < 5) {
    console.log('  PROBLEM fewer than five rows read')
    failed = true
  }
  for (const conflict of read.conflicts) console.log(`  ${conflict.name} · ${conflict.places.join(' ')} · ${conflict.deaths ?? '?'} deaths in 2025`)
  rows.push(...read.rows)
  conflicts.push(...read.conflicts)
}
writeFileSync(resolve(import.meta.dirname, '..', 'src', 'data', 'world', 'countries.json'), `${JSON.stringify({ rows: rows, conflicts: conflicts }, null, 1)}\n`)
const populous = rows.filter((row) => row.table === 'population' && (row.value ?? 0) >= 10_000_000)
console.log(`${populous.length} countries of at least 10 million people`)
process.exit(failed ? 1 : 0)
