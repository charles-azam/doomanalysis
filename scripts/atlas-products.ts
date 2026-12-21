import { execFileSync, spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import { release, classification, productYear, type Purchases } from '../src/model/trade-products.ts'

const cache = process.env.ATLAS_CACHE ?? join(tmpdir(), 'doom-atlas')
const folder = 'src/data/atlas/products'
mkdirSync(cache, { recursive: true })
mkdirSync(folder, { recursive: true })
function get(url: string) {
  const path = join(cache, url.split('/').at(-1)!)
  if (!existsSync(path) || process.argv.includes('--refresh'))
    execFileSync('curl', ['-fsSL', '--retry', '2', '--max-time', '360', url, '-o', path])
  return path
}
const zip = get(release)
const codes = new Map(
  execFileSync('unzip', ['-p', zip, 'country_codes_V202601.csv'], { encoding: 'utf8' })
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((l) => [l.split(',')[0], l.split(',').at(-1)!]),
)
const names = JSON.parse(readFileSync(get(classification), 'utf8')).results as { id: string; text: string }[]
const titles = Object.fromEntries(names.filter((r) => r.id.length === 4).map((r) => [r.id, r.text.slice(7)]))
const importers = new Map<string, Map<string, Map<string, number>>>()
const child = spawn('unzip', ['-p', zip, 'BACI_HS22_Y' + productYear + '_V202601.csv'])
const finished = new Promise<void>((ok, fail) => {
  child.on('close', (code) => (code === 0 ? ok() : fail(Error('BACI archive error'))))
  child.on('error', fail)
})
let lines = 0
for await (const line of createInterface({ input: child.stdout, crlfDelay: Infinity })) {
  if (line === 't,i,j,k,v,q') continue
  const [year, i, j, k, v] = line.split(',', 5)
  const from = codes.get(i),
    to = codes.get(j),
    hs = k.slice(0, 4)
  const usd = Math.round(Number(v) * 1000)
  if (!from || !to || !titles[hs] || !Number.isSafeInteger(usd) || usd < 0 || year !== String(productYear)) throw Error(line)
  let goods = importers.get(to)
  if (!goods) importers.set(to, (goods = new Map()))
  let values = goods.get(hs)
  if (!values) goods.set(hs, (values = new Map()))
  values.set(from, (values.get(from) ?? 0) + usd)
  lines++
}
await finished
if (lines < 9000000 || importers.size < 190) throw Error('Incomplete BACI file')
const known = new Set(observations.rows.map((r) => r.id))
console.log(
  'unmatched importer codes',
  Array.from(importers.keys()).filter((id) => !known.has(id)),
)
const outside: Record<string, Purchases> = {}
let flows = 0
for (const [id, goods] of importers) {
  const purchases: Purchases = {}
  for (const [code, values] of goods) {
    const suppliers = Array.from(values).sort((a, b) => b[1] - a[1])
    purchases[code] = suppliers
    flows += suppliers.length
  }
  if (!known.has(id)) {
    outside[id] = purchases
    continue
  }
  writeFileSync(join(folder, id + '.json.gz'), gzipSync(JSON.stringify(purchases), { level: 9 }))
}
writeFileSync('src/data/atlas/other-buyers.json.gz', gzipSync(JSON.stringify(outside), { level: 9 }))
writeFileSync('src/data/atlas/product-names.json', JSON.stringify(titles) + '\n')
console.log(lines, flows, 'matched importers', Array.from(importers.keys()).filter((id) => known.has(id)).length)
