import { gridSource, gridWeeks, grids, type Grid } from '../src/model/grid-weeks.ts'
import { execFileSync, spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import { csv } from './usgs-csv.ts'
import {
  equipmentProducts,
  equipment,
  sources,
  type Dataset,
  type Row,
  type Product,
  type Market,
} from '../src/model/sector.ts'
import { release, productYear } from '../src/model/trade-products.ts'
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
function add({ id, year, key, value }: { id: string; year: number; key: string; value: number }) {
  if (!id || id === 'WLD' || !Number.isFinite(value) || value < 0) throw Error([id, year, key, value].join(' '))
  for (const place of [id, 'WLD']) {
    const r: Row = ((history[place] ??= {})[year] ??= {})
    r[key] = (r[key] ?? 0) + value
  }
}

for (const kind of ['solar', 'wind'] as const) {
  const url = sources[`IRENA · ${kind}`]
  const key = kind + 'Capacity'
  for (const [, code, y, n] of csv(get(url.split('/').at(-1) + '.csv', url + '.csv'))) {
    const id = code === 'OWID_WRL' ? 'WLD' : code === 'OWID_KOS' ? 'XKX' : code
    if (!/^[A-Z]{3}$/.test(id) || +y < 2000 || +y > 2024 || y === 'Year') continue
    if (!n || !Number.isFinite(+n) || +n < 0) throw Error(code + ' ' + y)
    const row: Row = ((history[id] ??= {})[+y] ??= {})
    if (row[key] != null) throw Error(id + ' duplicate capacity')
    row[key] = +n
  }
  if (!(history.WLD?.[2024]?.[key] > 900)) throw Error(key)
  for (const h of Object.values(history))
    for (const [year, row] of Object.entries(h)) {
      const prev = h[+year - 1]?.[key]
      if (row[key] != null && prev != null) row[kind + 'Change'] = +(row[key] - prev).toFixed(9)
    }
}
const archive = get(release.split('/').at(-1)!, release)
const countries = new Map(
  execFileSync('unzip', ['-p', archive, 'country_codes_V202601.csv'], { encoding: 'utf8' })
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((l) => [l.split(',')[0], l.split(',').at(-1)!]),
)
const selected = new Set<string>(equipmentProducts)
const annual = new Map<string, string>(Object.values(equipment))
const ledger = new Map<string, Map<string, number>>()
function record({
  id,
  peer,
  code,
  side,
  v,
}: {
  id: string
  peer: string
  code: string
  side: keyof Market
  v: number
}) {
  const k = [id, code, side].join('/')
  let list = ledger.get(k)
  if (!list) ledger.set(k, (list = new Map()))
  list.set(peer, (list.get(peer) ?? 0) + v)
}
for (let year = 2022; year <= productYear; year++) {
  const child = spawn('unzip', ['-p', archive, 'BACI_HS22_Y' + year + '_V202601.csv'])
  const done = new Promise<void>((ok, fail) => {
    child.on('close', (code) => (code === 0 ? ok() : fail(Error('BACI archive error'))))
    child.on('error', fail)
  })
  for await (const line of createInterface({ input: child.stdout, crlfDelay: Infinity })) {
    const [, i, j, code, n] = line.split(',')
    const key = annual.get(code)
    if (!key && !(year === productYear && selected.has(code))) continue
    const seller = countries.get(i),
      buyer = countries.get(j),
      v = Math.round(+n * 1000)
    if (!seller || !buyer || !Number.isSafeInteger(v)) throw Error(line)
    if (year === productYear && selected.has(code)) {
      record({ id: seller, peer: buyer, code, side: 'exports', v })
      record({ id: buyer, peer: seller, code, side: 'imports', v })
      record({ id: 'WLD', peer: seller, code, side: 'exports', v })
      record({ id: 'WLD', peer: buyer, code, side: 'imports', v })
    }

    if (key) {
      add({ id: seller, year, key: key + 'Out', value: v })
      add({ id: buyer, year, key: key + 'In', value: v })
    }
  }
  await done
}
for (const [key, list] of ledger) {
  const [id, code, side] = key.split('/')
  const book = (trade[id] ??= {})
  const m: Market = (book[code as Product] ??= { exports: [], imports: [] })
  m[side as keyof Market] = [...list].sort((a, b) => b[1] - a[1])
}
for (const code of selected) if (!trade.WLD[code as Product]?.imports.length) throw Error(code)
console.log(history.WLD[productYear])
writeFileSync('src/data/atlas/generation.json.gz', gzipSync(JSON.stringify({ history, trade }), { level: 9 }))

const samples = Object.fromEntries(
  (Object.keys(grids) as Grid[]).map((id) => {
    const file = get('public-' + grids[id][1] + '.json', gridSource(id))
    const weeks = gridWeeks({ data: JSON.parse(readFileSync(file, 'utf8')), id })
    if (weeks.count < 300) throw Error(id + ' incomplete year')
    console.log(
      id,
      weeks.count,
      ...[weeks.low, weeks.high].map((w) => [new Date(w.start * 1000).toISOString(), w.share]),
    )
    return [id, weeks]
  }),
)
writeFileSync('src/data/atlas/grid-weeks.json', JSON.stringify(samples) + '\n')
