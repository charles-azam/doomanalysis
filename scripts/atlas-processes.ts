import { execFileSync, spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import iso from 'i18n-iso-countries'
import { csv } from './usgs-csv.ts'
import { processProducts, type Dataset, type Row, type Product, type Market } from '../src/model/sector.ts'
import { release, productYear } from '../src/model/trade-products.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import { firstYear, type Economy } from '../src/data/atlas/metrics.ts'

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
const names: Record<string, string> = {
  'Congo (Kinshasa)': 'COD',
  'Congo (Brazzaville)': 'COG',
  'Korea, Republic Of': 'KOR',
  Brunei: 'BRN',
  Laos: 'LAO',
  Moldova: 'MDA',
  Syria: 'SYR',
  Burma: 'MMR',
  Kosovo: 'XKX',
  Reunion: 'REU',
  Taiwan: 'S19',
  Turkey: 'TUR',
}
const mine = get(
  'mine.csv',
  'https://www.sciencebase.gov/catalog/file/get/6a8490171ba49b3133cd8055?f=__disk__dc%2Fde%2Fe2%2Fdcdee2cc3de8311e6245db9cb11b1d09459a8065',
)
const us = get(
  'mcs.csv',
  'https://www.sciencebase.gov/catalog/file/get/69837e43b66b01367d7ec7c7?f=__disk__d3%2Fac%2F84%2Fd3ac8466552946c5e8caa2c2c6338d9e1aff655d',
)
const place = (name: string) => names[name] ?? iso.getAlpha3Code(name, 'en')
const tonnes = (value: string) => Number(value.replaceAll(',', ''))
// Reported 2024 iron ore output in the 2026 Summaries. It replaces a Yearbook estimate, which today affects Ukraine.
const reported = new Map(
  [...csv(us)].flatMap(([chapter, , , name, , detail, , year, value, notes]) =>
    chapter === 'IRON ORE' &&
    detail === 'Mine production: Usable ore' &&
    +year === productYear &&
    name !== 'Other countries' &&
    !notes.includes('Estimated')
      ? [[place(name), tonnes(value) / 1000]]
      : [],
  ),
)
const yearbook = [...csv(mine)].filter((r) => +r[13] >= 2021 && +r[13] <= productYear && r[15] === 'Production')
const dry = new Set(
  yearbook.filter((r) => r[6] === 'Bauxite' && r[10] !== 'Wet basis' && r[16]).map((r) => r[4] + r[13]),
)
for (const r of yearbook) {
  const name = r[4],
    year = +r[13]
  // Separate grades (Croatia, Saudi Arabia) add. Guinea reports the same ore wet and dry, Indonesia only wet.
  const key =
    r[6] === 'Cement' && r[9] === 'Hydraulic'
      ? 'cement'
      : r[6] === 'Aluminum' && r[8] === 'Primary' && r[9] === 'Metal'
        ? 'aluminium'
        : r[6] === 'Alumina'
          ? 'alumina'
          : r[6] === 'Bauxite' && (r[10] !== 'Wet basis' || !dry.has(name + year))
            ? 'bauxite'
            : // Skip crude ore beside usable ore, iron content beside ore weight, and pellets made from imported ore.
              r[6] === 'Iron ore' && r[11] === 'Gross weight' && !/^Crude$|^Pellets from imported/.test(r[10])
              ? 'ironOre'
              : undefined
  if (!key || !r[16] || r[16] === 'W') continue
  if (r[17] !== 'Metric tons' || r[11] !== 'Gross weight') throw Error(r.join(' '))
  const id = place(name)
  if (!id || id === 'USA') throw Error(name)
  const revised = key === 'ironOre' && year === productYear && r[18] === 'Estimated' ? reported.get(id) : undefined
  add({ id, key, year, value: revised ?? Number(r[16]) / 1e6 })
}
for (const [chapter, section, , name, stat, detail, u, y, v] of csv(us)) {
  if (
    !section.startsWith('Salient') ||
    name !== 'United States' ||
    stat !== 'Production' ||
    +y < 2021 ||
    +y > productYear
  )
    continue
  const key =
    chapter === 'CEMENT' && detail.includes('Portland')
      ? 'cement'
      : chapter === 'ALUMINUM' && detail === 'Production: Primary'
        ? 'aluminium'
        : chapter === 'BAUXITE AND ALUMINA' && detail === 'Production, refinery'
          ? 'alumina'
          : chapter === 'IRON ORE' && detail === 'Production: Iron ore'
            ? 'ironOre'
            : undefined
  if (!key) continue
  if (!u.startsWith('thousand metric') || history.USA?.[+y]?.[key] != null) throw Error(detail)
  add({ id: 'USA', year: +y, key, value: tonnes(v) / 1000 })
}
const population = new Map((observations.rows as unknown as Economy[]).map((r) => [r.id, r.series['SP.POP.TOTL']]))
population.set('WLD', observations.world['SP.POP.TOTL'])
for (const [id, h] of Object.entries(history))
  for (const [y, row] of Object.entries(h)) {
    const pop = population.get(id)?.[+y - firstYear]
    if (pop && row.cement != null) row.cementPerson = (row.cement * 1e9) / pop
  }
console.log(history.WLD[2024])
const archive = get(release.split('/').at(-1)!, release)
const countries = new Map(
  execFileSync('unzip', ['-p', archive, 'country_codes_V202601.csv'], { encoding: 'utf8' })
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((l) => [l.split(',')[0], l.split(',').at(-1)!]),
)
const selected = new Set<string>(processProducts)
const headings = new Set([...processProducts.map((k) => k.slice(0, 4)), '2603'])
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
const weights: Record<string, [string | null, string | null, number]> = {
  '252310': ['clinkerIn', 'clinkerOut', 1e6],
  '2523': ['cementIn', 'cementOut', 1e6],
  '7602': ['alScrapIn', null, 1e6],
  '7601': [null, 'alOut', 1e6],
  '7607': [null, 'foilOut', 1000],
  '7404': ['cuScrapIn', null, 1000],
  '740311': [null, 'cathodesOut', 1000],
  '7408': [null, 'wireOut', 1000],
  '3901': ['peIn', 'peOut', 1e6],
  '3902': [null, 'ppOut', 1e6],
  '3915': ['plasticScrapIn', null, 1e6],
}
for (let year = 2022; year <= productYear; year++) {
  const child = spawn('unzip', ['-p', archive, 'BACI_HS22_Y' + year + '_V202601.csv'])
  const done = new Promise<void>((ok, fail) => {
    child.on('close', (code) => (code === 0 ? ok() : fail(Error('BACI archive error'))))
    child.on('error', fail)
  })
  for await (const line of createInterface({ input: child.stdout, crlfDelay: Infinity })) {
    const [, i, j, k, n, q] = line.split(',')
    const h = k.slice(0, 4)
    if (!headings.has(h)) continue
    const code = selected.has(k) ? k : h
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
    if (+h >= 3901 && +h <= 3914) {
      add({ id: seller, key: 'resinOut', year, value: v })
      add({ id: buyer, key: 'resinIn', year, value: v })
    }
    if (h === '2603') add({ id: buyer, key: 'cuOreIn', year, value: v })
    const mass = weights[k] ?? weights[h]
    if (!mass || !q || q === 'NA') continue
    const [imports, exports, scale] = mass
    if (imports) add({ id: buyer, year, key: imports, value: +q / scale })
    if (exports) add({ id: seller, year, key: exports, value: +q / scale })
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
writeFileSync('src/data/atlas/processes.json.gz', gzipSync(JSON.stringify({ history, trade }), { level: 9 }))
