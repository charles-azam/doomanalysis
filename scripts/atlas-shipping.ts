import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import { setTimeout } from 'node:timers/promises'
import { csv } from './usgs-csv.ts'
import { type Shipping, type Exposure, routeStudy } from '../src/model/shipping.ts'
const cache = process.env.ATLAS_CACHE ?? join(tmpdir(), 'doom-atlas')
mkdirSync(cache, { recursive: true })
const refresh = process.argv.includes('--refresh')
function get(file: string, url: string) {
  const path = join(cache, file)
  if (!existsSync(path) || refresh) execFileSync('curl', ['-fsSL', '--retry', '2', '--max-time', '90', url, '-o', path])
  return path
}
const portwatch = (item: string) =>
  'https://portwatch.imf.org/api/download/v1/items/' + item + '/csv?redirect=true&layers=0'
const portRows = [...csv(get('ports.csv', portwatch('acc668d199d1472abaaf2467133d4ca4')))]
  .slice(1)
  .sort((a, b) => +b[10] - +a[10])
const top = new Map<string, string[][]>()
for (const row of portRows) {
  const rows = top.get(row[5]) ?? []
  if (rows.length < 3 && row[10] && row[22]) rows.push(row)
  top.set(row[5], rows)
}
const pages = new Map<string, string>()
for (const row of [...top.values()].flat()) {
  const page = row[22]
  if (!/^[a-f0-9]{32}$/.test(page)) throw Error(page)
  const file = 'port-' + page + '.json'
  if (refresh || !existsSync(join(cache, file))) await setTimeout(200)
  const raw = readFileSync(
    get(file, 'https://www.arcgis.com/sharing/rest/content/items/' + page + '/data?f=json'),
    'utf8',
  )
  if (!raw.includes('PAGEEDITOR')) throw Error(page + ' invalid port')
  pages.set(page, raw.replaceAll('\\"', '"'))
}
console.log(pages.size + ' port connection tables')

const ocean: Shipping = { ports: {}, passages: {}, countries: {}, imports: {}, exports: {} }
const ids = new Map(portRows.map((r) => [r[22], r[2]]))
const coords = (row: string[]): [number, number] => [+Number(row[9]).toFixed(4), +Number(row[8]).toFixed(4)]
const linked = new Set<string>()
for (const [country, ports] of top) {
  ocean.countries[country] = ports.map((row) => row[2])
  for (const row of ports) {
    const page = row[22]
    const raw = pages.get(page)!
    function peers(side: string) {
      const keys = [...raw.matchAll(/href="\/pages\/([0-9a-f]{32})" id="pp-([1-5])-([ud])"/g)]
      return keys
        .filter((m) => m[3] === side)
        .sort((a, b) => +a[2] - +b[2])
        .flatMap((m) => {
          const key = ids.get(m[1])
          if (!key) return []
          linked.add(key)
          return [key]
        })
    }
    ocean.ports[row[2]] = {
      name: row[3],
      point: coords(row),
      page,
      id: country,
      calls: +row[10],
      goods: row.slice(16, 19).filter(Boolean),
      previous: peers('u'),
      next: peers('d'),
    }
  }
}
for (const row of portRows)
  if (linked.has(row[2]) && !ocean.ports[row[2]])
    ocean.ports[row[2]] = {
      name: row[3],
      point: coords(row),
      page: row[22],
      id: row[5],
      calls: +row[10],
      goods: [],
      previous: [],
      next: [],
    }
const index = new Map<string, string>()
for (const row of [...csv(get('straits.csv', portwatch('fa9a5800b0ee4855af8b2944ab1e07af')))].slice(1)) {
  index.set(row[3].toLowerCase(), row[2])
  ocean.passages[row[2]] = { name: row[3], point: coords(row), annual: Array(7).fill(0), page: row[22] }
}
const days = new Set<string>()
for (const row of csv(get('crossings.csv', portwatch('3da2b9ca97684916b75c4013f95d18ab')))) {
  if (!(+row[1] >= 2019 && +row[1] <= 2025)) continue
  const key = row[4] + '/' + row[0]
  if (days.has(key) || !row[12] || !Number.isInteger(+row[12])) throw Error(key)
  days.add(key)
  ocean.passages[row[4]].annual[+row[1] - 2019] += +row[12]
}
if (days.size !== 2557 * Object.keys(ocean.passages).length) throw Error('Missing transit records ' + days.size)
for (const flow of ['imports', 'exports'] as const) {
  const kind = flow.slice(0, -1)
  const file = get(kind + '-dep.csv', routeStudy + '/files/country_' + kind + '_dependency.csv?download=1')
  for (const [id, , total, , sea, name, , value] of csv(file)) {
    const key = index.get(name.toLowerCase())
    if (!key) continue
    if (!(+total > 0 && +sea > 0 && value && +value >= 0)) throw Error(id + ' ' + key)
    const section: Exposure = (ocean[flow][id] ??= { total: Math.round(+total), sea: Math.round(+sea), via: {} })
    if (section.sea !== Math.round(+sea) || section.via[key] != null) throw Error(id + ' conflicting totals')
    // Omit an inconsistent estimate, VGB exports via Mona, which exceeds total maritime exports.
    if (+value <= +sea) section.via[key] = Math.round(+value)
  }
}
console.log(
  'Passages, countries, ports',
  Object.keys(ocean.passages).length,
  Object.keys(ocean.imports).length,
  Object.keys(ocean.ports).length,
)
console.log(ocean.ports.port985, ocean.passages.chokepoint1)
writeFileSync('src/data/atlas/shipping.json.gz', gzipSync(JSON.stringify(ocean), { level: 9 }))
