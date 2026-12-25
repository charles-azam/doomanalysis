import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import { parse, type DefaultTreeAdapterMap } from 'parse5'
import iso from 'i18n-iso-countries'
import { buyers } from '../src/data/atlas/product-routes.ts'
import {
  steelBook,
  nutrientArchive,
  materialProducts,
  materialSectors,
  sectors,
  firstFlag,
  type Dataset,
  type Market,
  type Product,
  type Row,
} from '../src/model/sector.ts'
import { productYear } from '../src/model/trade-products.ts'

const cache = process.env.ATLAS_CACHE ?? join(tmpdir(), 'doom-atlas')
mkdirSync(cache, { recursive: true })
function get({ file, url }: { file: string; url: string }) {
  const path = join(cache, file)
  if (!existsSync(path) || process.argv.includes('--refresh'))
    execFileSync('curl', [
      '-fsSL',
      '--retry',
      '2',
      '--max-time',
      '180',
      ...(url.startsWith('https://data.un.org/') ? ['-H', 'Accept: application/vnd.sdmx.data+csv;version=1.0.0'] : []),
      url,
      '-o',
      path,
    ])
  return path
}
const history: Dataset['history'] = {},
  trade: Dataset['trade'] = {},
  flags: NonNullable<Dataset['flags']> = {}
function put({ id, year, key, value }: { id: string; year: number; key: string; value: number }) {
  const row: Row = ((history[id] ??= {})[year] ??= {})
  if (row[key] != null || !Number.isFinite(value) || year > productYear || year < 2000 || value < 0)
    throw Error([id, year, key, value].join(' '))
  row[key] = value
}
// Follow the named heading, including footnote text, without depending on table positions.
function tables(edition: number) {
  const html = readFileSync(get({ file: 'ws' + edition + '.html', url: steelBook(edition) }), 'utf8')
  type Node = DefaultTreeAdapterMap['node']
  const text = (node: Node): string =>
    'value' in node ? node.value : 'childNodes' in node ? node.childNodes.map(text).join('') : ''
  const table: Record<string, string[][]> = {}
  let section = '',
    row: string[] = []
  function walk(node: Node) {
    if ('tagName' in node) {
      if (node.tagName === 'h3') section = node.attrs.find((a) => a.name === 'name')?.value ?? section
      if (node.tagName === 'tr') {
        row = []
        ;(table[section] ??= []).push(row)
      }
      if (['td', 'th'].includes(node.tagName)) row.push(text(node).trim().replace(/\s+/g, ' '))
    }
    if ('childNodes' in node) node.childNodes.forEach(walk)
  }
  walk(parse(html))
  return table
}
const aliases: Record<string, string> = {
  World: 'WLD',
  'Total of above countries': 'WLD',
  'Taiwan, China': 'TWN',
  'Viet Nam': 'VNM',
  'Bosnia-Herzegovina': 'BIH',
  Iran: 'IRN',
  Russia: 'RUS',
  Türkiye: 'TUR',
  'South Korea': 'KOR',
  Czechia: 'CZE',
  'United States': 'USA',
}
function country(name: string) {
  const key = name.replace(/\s+(?:e|1)$/, '').trim()
  if (
    /^(Other|European Union|Belgium-Luxembourg|Russia &|New Zealand and|Oceania|Asia|Africa|Middle East|North America|South America)/.test(
      name,
    )
  )
    return
  const id = aliases[key] ?? iso.getAlpha3Code(key, 'en')
  if (!id) throw Error('Unknown area ' + name)
  return id
}
const books = [tables(2024), tables(2025), tables(2026)]
function read({
  edition,
  section,
  skip,
  columns,
}: {
  edition: number
  section: string
  skip: number
  columns: [key: string, year: number, index: number][]
}) {
  const rows = books[edition - 2024][section]
  if (!rows || rows.length < 25) throw Error(section)
  for (const cells of rows.slice(skip)) {
    const id = country(cells[0])
    if (!id) continue
    for (const [key, year, index] of columns) {
      const field = cells[index]?.replace(/\s/g, '')
      if (!field) throw Error(section + ' ' + cells)
      // A dash in the process mix denotes a route with no output. Keep missing countries blank.
      const value = field === '–' && key.startsWith('route') ? 0 : Number(field)
      put({ id, year, key, value })
    }
  }
}
for (const year of [2022, 2023, 2024]) {
  const edition = year === 2022 ? 2024 : 2025
  read({
    edition,
    section: 'major-steel-producing-countries' + (edition - 2) + '-and-' + (edition - 1),
    skip: 2,
    columns: [['crudeSteel', year, year === 2024 ? 2 : 4]],
  })
  read({
    edition,
    section: 'trade-in-ferrous-scrap-' + (edition - 2) + '-and-' + (edition - 1),
    skip: 2,
    columns: [['scrapIn', year, year === 2024 ? 4 : 3]],
  })
  read({
    edition: year + 2,
    section: 'iron-ore-' + year,
    skip: 1,
    // The production column groups Russia, Ukraine and Kazakhstan, and the Middle East. Output comes from USGS instead.
    columns: [['oreIn', year, 3]],
  })
}
for (const key of ['steelUse', 'steelPerson']) {
  read({
    edition: 2025,
    section: 'apparent-steel-use-' + (key === 'steelPerson' ? 'per-capita-' : '') + '2020-to-2024',
    skip: 1,
    columns: Array.from({ length: 5 }, (_, i) => [key, 2020 + i, 1 + i]),
  })
}
read({
  edition: 2025,
  section: 'crude-steel-production-by-process-2024',
  skip: 1,
  columns: [
    ['routeOxygen', 2024, 2],
    ['routeElectric', 2024, 3],
    ['routeOther', 2024, 4],
  ],
})

const power = get({
  file: 'steel-power.csv',
  url: 'https://data.un.org/ws/rest/data/DF_UNDATA_ENERGY/A..7000.1211?startPeriod=2000&endPeriod=2024',
})
const areas: Record<string, string> = { '251': 'FRA', '382': 'ITA', '757': 'CHE', '579': 'NOR', '412': 'XKX' }
const total: Record<number, number> = {}
for (const line of readFileSync(power, 'utf8').trim().split(/\r?\n/).slice(1)) {
  const [, , area, c, t, y, n, m, u] = line.split(',')
  if (c !== '7000' || t !== '1211' || m + u !== '0GWHR' || !n) throw Error(line)
  const id = areas[area] ?? iso.numericToAlpha3(area) ?? 'UN' + area
  put({ id, year: +y, key: 'steelPower', value: +n / 1000 })
  total[+y] = (total[+y] ?? 0) + +n
}
for (const [year, n] of Object.entries(total)) put({ id: 'WLD', year: +year, key: 'steelPower', value: n / 1000 })

const zip = get({ file: 'nutrient.zip', url: nutrientArchive })
const csv = execFileSync('unzip', ['-p', zip, '*Normalized*.csv'], { encoding: 'utf8', maxBuffer: 80e6 })
const nutrient: Record<string, string> = { '3102': 'n', '3103': 'p', '3104': 'k' }
const quantity: Record<string, string> = { '5510': 'Prod', '5157': 'Use', '5610': 'In', '5910': 'Out', '5159': 'Ha' }
for (const line of csv.split(/\r?\n/)) {
  const [area, m49, , item, , element, , , y, unit, v, flag] = line.slice(1).split('","', 12)
  if (!quantity[element] || !nutrient[item] || !v || +y < 2000 || +y > productYear || +area > 5000 || area === '351')
    continue
  const id = area === '5000' ? 'WLD' : iso.numericToAlpha3(m49.slice(1))
  if (!id) continue
  const rate = quantity[element] === 'Ha'
  if (unit !== (rate ? 'kg/ha' : 't')) throw Error(line)
  const key = nutrient[item] + quantity[element]
  put({ id, year: +y, key, value: +v / (rate ? 1 : 1e6) })
  if (id === 'WLD' || rate) continue
  if (!/^[AEIPX]$/.test(flag[0])) throw Error('Unknown flag ' + line)
  const codes = (flags[id] ??= {})[key] ?? ''
  if (codes.length > +y - firstFlag) throw Error('Years out of order ' + line)
  flags[id][key] = codes.padEnd(+y - firstFlag) + flag[0]
}

// Reuse the exact four-digit bilateral values already published in Economy.
function book(id: string, code: Product): Market {
  const row = (trade[id] ??= {})
  return (row[code] ??= { imports: [], exports: [] })
}
const world = Object.fromEntries(materialProducts.map((code) => [code, new Map<string, number>()]))
for (const [buyer, purchases] of buyers()) {
  for (const code of materialProducts) {
    const rows = purchases[code]
    if (!rows?.length) continue
    book(buyer, code).imports = rows
    book('WLD', code).imports.push([buyer, rows.reduce((s, [, v]) => s + v, 0)])
    for (const [seller, v] of rows) {
      book(seller, code).exports.push([buyer, v])
      world[code].set(seller, (world[code].get(seller) ?? 0) + v)
    }
  }
}
for (const code of materialProducts) book('WLD', code).exports = [...world[code]]
for (const row of Object.values(trade))
  for (const m of Object.values(row)) for (const list of [m.imports, m.exports]) list.sort((a, b) => b[1] - a[1])
for (const slug of materialSectors) {
  for (const key of sectors[slug].metrics)
    if (key !== 'ironOre' && !(history.WLD[productYear][key] > 0)) throw Error(key)
  for (const code of sectors[slug].goods) if (!trade.WLD[code]?.exports.length) throw Error(code)
}
console.log(history.WLD[productYear])
writeFileSync('src/data/atlas/materials.json.gz', gzipSync(JSON.stringify({ history, trade, flags }), { level: 9 }))
