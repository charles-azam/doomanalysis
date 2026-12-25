import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import { buyers } from '../src/data/atlas/product-routes.ts'
import { places } from '../src/data/atlas/energy.ts'
import {
  healthIndicators,
  medicineProducts,
  metricYear,
  sectors,
  type Dataset,
  type Market,
  type Product,
  type Row,
} from '../src/model/sector.ts'
import { productYear } from '../src/model/trade-products.ts'

const cache = process.env.ATLAS_CACHE ?? join(tmpdir(), 'doom-atlas')
mkdirSync(cache, { recursive: true })
function get(file: string, url: string) {
  const path = join(cache, file)
  if (!existsSync(path) || process.argv.includes('--refresh'))
    execFileSync('curl', ['-fsSL', '--retry', '2', '--max-time', '360', url, '-o', path])
  return path
}
const history: Dataset['history'] = {},
  trade: Dataset['trade'] = {}
function put({ id, year, key, v }: { id: string; year: number; key: string; v: number }) {
  if (!id || !Number.isFinite(v)) throw Error([id, year, key, v].join(' '))
  const row: Row = ((history[id] ??= {})[year] ??= {})
  row[key] = (row[key] ?? 0) + v
}
// World Bank health indicators. Each metric keeps its own latest common year.
const ids = new Set(places.map((p) => p.id))
for (const key of Object.keys(healthIndicators) as (keyof typeof healthIndicators)[]) {
  const indicator = healthIndicators[key]
  const path = get(
    indicator + '.json',
    'https://api.worldbank.org/v2/country/all/indicator/' + indicator + '?date=2000:2025&format=json&per_page=20000',
  )
  const [header, values] = JSON.parse(readFileSync(path, 'utf8'))
  if (header.pages !== 1 || values[0].indicator.id !== indicator) throw Error(indicator)
  let seen = 0
  for (const { countryiso3code: id, date, value } of values) {
    if (value == null || +date > metricYear(key)) continue
    if (!ids.has(id) && id !== 'WLD') continue
    put({ id, year: +date, key, v: value })
    if (+date === metricYear(key)) seen++
  }
  if (!(history.WLD[metricYear(key)][key] > 0) || seen < 100) throw Error(key + ' ' + seen)
}
// Reuse the four-digit bilateral values already published in Economy.
function book(id: string, code: Product): Market {
  const row = (trade[id] ??= {})
  return (row[code] ??= { imports: [], exports: [] })
}
const chapter = medicineProducts.filter((code) => code.startsWith('30'))
const world = Object.fromEntries(medicineProducts.map((code) => [code, new Map<string, number>()]))
for (const [buyer, purchases] of buyers()) {
  for (const code of medicineProducts) {
    const rows = purchases[code]
    if (!rows?.length) continue
    book(buyer, code).imports = rows
    const total = rows.reduce((s, [, v]) => s + v, 0)
    book('WLD', code).imports.push([buyer, total])
    if (chapter.includes(code)) for (const id of [buyer, 'WLD']) put({ id, year: productYear, key: 'medIn', v: total })
    for (const [seller, v] of rows) {
      book(seller, code).exports.push([buyer, v])
      world[code].set(seller, (world[code].get(seller) ?? 0) + v)
    }
  }
}
for (const code of medicineProducts) {
  book('WLD', code).exports = [...world[code]]
  for (const [seller, v] of world[code]) {
    if (chapter.includes(code)) for (const id of [seller, 'WLD']) put({ id, year: productYear, key: 'medOut', v })
    if (code === '3002') for (const id of [seller, 'WLD']) put({ id, year: productYear, key: 'vaccineOut', v })
  }
}
for (const row of Object.values(trade))
  for (const m of Object.values(row)) for (const list of [m.imports, m.exports]) list.sort((a, b) => b[1] - a[1])
for (const key of sectors.medicine.metrics) if (!(history.WLD[metricYear(key)][key] > 0)) throw Error(key)
for (const code of sectors.medicine.goods) if (!trade.WLD[code]?.exports.length) throw Error(code)
console.log(history.WLD[productYear], history.WLD[2023])
writeFileSync('src/data/atlas/medicine.json.gz', gzipSync(JSON.stringify({ history, trade }), { level: 9 }))
