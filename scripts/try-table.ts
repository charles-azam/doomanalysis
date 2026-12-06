import { countryCode } from '../src/data/places.ts'
import { askedCountries } from '../src/data/place-questions.ts'
import { readCountryTable, type CountryTableSpec } from '../src/model/countries.ts'
import { readArticle } from './wiki.ts'

/**
 * Tries a table spec of src/data/world/country-tables.ts before it is added: reads the article at its revision with the
 * reader `npm run tables` uses, and prints how many of the countries asked about it covers, a few rows, and the most
 * populous countries it misses.
 *   node --experimental-strip-types scripts/try-table.ts '{"id":"debt","source":{"article":"…","revision":123,"date":"2026-12-01"},"header":"…","value":1}'
 * The revision may be 0: the latest is read and printed.
 */
const spec = JSON.parse(process.argv[2] ?? '{}') as CountryTableSpec
if (spec.source?.article === undefined || spec.header === undefined) {
  console.error('give a spec with at least source.article and header')
  process.exit(1)
}
const article = await readArticle({ title: spec.source.article, revision: spec.source.revision > 0 ? spec.source.revision : undefined })
console.log(`${article.title} at revision ${article.revision} (${article.date})`)
const read = readCountryTable({ text: article.text, spec: spec, iso3Of: (name) => countryCode({ name: name }) })
const asked = new Map(askedCountries.map((country) => [country.iso3, country]))
const covered = read.rows.filter((row) => asked.has(row.iso3))
console.log(`${read.rows.length} rows read, ${new Set(covered.map((row) => row.iso3)).size} of the ${asked.size} countries asked about`)
for (const row of read.rows.slice(0, 6)) console.log(`  ${row.iso3} value=${row.value ?? '-'} | ${row.quote.slice(0, 160)}`)
const missing = askedCountries.filter((country) => !covered.some((row) => row.iso3 === country.iso3)).slice(0, 25)
console.log(`not covered (first 25, in the order asked): ${missing.map((country) => country.name).join(', ') || 'none'}`)
if (read.rows.length === 0) {
  const lines = article.text.split('\n').filter((line) => line.includes(' | ')).slice(0, 8)
  console.log('no row read; the first table lines of the article, to copy a header from:')
  for (const line of lines) console.log(`  ${line.slice(0, 200)}`)
}
