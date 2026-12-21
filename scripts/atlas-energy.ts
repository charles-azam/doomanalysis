import { execFileSync, spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import {
  balanceKeys,
  powerKeys,
  energyStart,
  energyYear,
  powerURL,
  balanceURL,
  type Key,
  type History,
  type OilLink,
  type OilTrade,
} from '../src/model/energy.ts'
import { release, productYear } from '../src/model/trade-products.ts'
import iso from 'i18n-iso-countries'
const cache = process.env.ATLAS_CACHE ?? join(tmpdir(), 'doom-atlas')
mkdirSync(cache, { recursive: true })
function get(file: string, url: string) {
  const path = join(cache, file)
  if (!existsSync(path) || process.argv.includes('--refresh'))
    execFileSync('curl', [
      '-fsSL',
      '--max-time',
      '360',
      '--retry',
      '2',
      ...(file.endsWith('.csv') ? ['-H', 'Accept: application/vnd.sdmx.data+csv;version=1.0.0'] : []),
      url,
      '-o',
      path,
    ])
  return path
}
const ids: Record<string, string> = { '251': 'FRA', '382': 'ITA', '757': 'CHE', '579': 'NOR', '412': 'XKX' }
const data: Record<string, History> = {}
const totals: History = {}
const fields = new Map(Object.entries({ ...balanceKeys, ...powerKeys }).map(([field, code]) => [code, field as Key]))
function read(file: string, power = false) {
  const rows = readFileSync(file, 'utf8').trim().split(/\r?\n/).slice(1)
  for (const line of rows) {
    const c = line.split(',')
    const [area, commodity, flow] = c.slice(power ? 2 : 1)
    const key = fields.get(power ? commodity + ':' + flow : Number(commodity.slice(1, 3)) + ':' + Number(flow.slice(1, 3)))
    if (!key) continue
    const year = +c[5],
      v = +c[6]
    const expected = power ? (commodity === '4100' ? '3,TN' : '0,GWHR') : 'HSO'
    if (
      !Number.isFinite(v) ||
      year < energyStart ||
      year > energyYear ||
      (power ? c.slice(7, 9).join(',') !== expected : c[4] !== expected || c[9] !== '0')
    )
      throw Error(line)
    const id = ids[area] ?? iso.numericToAlpha3(area) ?? 'UN' + area
    const years: History = (data[id] ??= {})
    const row = (years[year] ??= {})
    if (row[key] != null) throw Error('Duplicate ' + line)
    row[key] = v
    if (power ? c[9] === 'E' : c[7] === 'Y') (row.est ??= []).push(key)
    const total = (totals[year] ??= {})
    total[key] = (total[key] ?? 0) + v
  }
}
for (let year = energyStart; year <= energyYear; year += 5) read(get('un-' + year + '.csv', balanceURL(year)))
read(get('oil-power.csv', powerURL), true)
if (
  Object.keys(totals).length !== energyYear - energyStart + 1 ||
  Object.values(data).filter((h) => h[energyYear]?.supply).length < 210
)
  throw Error('Incomplete energy coverage')
data.WLD = totals
const archive = get(release.split('/').at(-1)!, release)
const countries = new Map(
  execFileSync('unzip', ['-p', archive, 'country_codes_V202601.csv'], { encoding: 'utf8' })
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((l) => [l.split(',')[0], l.split(',').at(-1)!]),
)
const child = spawn('unzip', ['-p', archive, 'BACI_HS22_Y' + productYear + '_V202601.csv'])
const finished = new Promise<void>((ok, fail) => {
  child.on('close', (code) => (code === 0 ? ok() : fail(Error('BACI archive error'))))
  child.on('error', fail)
})
const oil: Record<string, OilTrade> = {}
function add(id: string, code: string, direction: 'imports' | 'exports', peer: string, q: string, v: number) {
  const book = (oil[id] ??= {})
  const links: OilLink[] = (book[code] ??= { imports: [], exports: [] })[direction]
  let link = links.find((l) => l.id === peer)
  if (!link) {
    link = { id: peer, usd: 0, tonnes: 0 }
    links.push(link)
  }
  link.usd += v
  link.tonnes = link.tonnes != null && q.trim() && Number.isFinite(+q) && +q >= 0 ? link.tonnes + Number(q) : null
}
for await (const line of createInterface({ input: child.stdout, crlfDelay: Infinity })) {
  const [, i, j, k, v, q] = line.split(',')
  const code = k.slice(0, 4)
  if (code !== '2709' && code !== '2710') continue
  const seller = countries.get(i),
    buyer = countries.get(j)
  if (!seller || !buyer) throw Error(line)
  add(seller, code, 'exports', buyer, q, Math.round(+v * 1000))
  add(buyer, code, 'imports', seller, q, Math.round(+v * 1000))
}
await finished
if (Object.keys(oil).length < 175) throw Error('Incomplete oil archive')
for (const market of Object.values(oil))
  for (const trade of Object.values(market))
    for (const links of Object.values(trade)) links.sort((a, b) => (b.tonnes ?? -1) - (a.tonnes ?? -1))
writeFileSync('src/data/atlas/energy.json.gz', gzipSync(JSON.stringify({ data, oil }), { level: 9 }))
console.log(Object.keys(data).length, Object.keys(oil).length, totals[energyYear])
