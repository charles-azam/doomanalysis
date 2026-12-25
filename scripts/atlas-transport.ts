import { execFileSync, spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import { csv } from './usgs-csv.ts'
import {
  transportIndicators,
  metricYear,
  transportProducts,
  sources,
  type Dataset,
  type Market,
  type Product,
  type Row,
} from '../src/model/sector.ts'
import { release, productYear } from '../src/model/trade-products.ts'
import { places, data } from '../src/data/atlas/energy.ts'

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
function put(id: string, year: number, key: string, n: number, add = false) {
  if (!id || !Number.isFinite(n) || n < 0) throw Error([id, year, key, n].join(' '))
  const row: Row = ((history[id] ??= {})[year] ??= {})
  if (!add && row[key] != null) throw Error('Duplicate ' + [id, year, key].join(' '))
  row[key] = (row[key] ?? 0) + n
}
const scale = {
  railKm: 1,
  railPassengers: 1000,
  railFreight: 1000,
  airPassengers: 1e6,
  airFreight: 1000,
  departures: 1000,
  containers: 1e6,
}
const ids = new Set(places.map((p) => p.id))
function pdfLines(pdf: string, name: string) {
  const file = join(cache, name)
  if (!existsSync(file) || process.argv.includes('--refresh'))
    execFileSync('uv', [
      'run',
      '--with',
      'pymupdf',
      'python',
      '-c',
      "import pymupdf,sys;d=pymupdf.open(sys.argv[1]);open(sys.argv[2],'w').write(d[0].get_text())",
      pdf,
      file,
    ])
  return readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
}
for (const key of Object.keys(transportIndicators) as (keyof typeof transportIndicators)[]) {
  const indicator = transportIndicators[key]
  const path = get(
    indicator + '.json',
    'https://api.worldbank.org/v2/country/all/indicator/' + indicator + '?date=2000:2024&format=json&per_page=20000',
  )
  const [header, values] = JSON.parse(readFileSync(path, 'utf8'))
  if (header.pages !== 1 || values[0].indicator.id !== indicator) throw Error(indicator)
  const rail = key.startsWith('rail')
  for (const { countryiso3code: id, date, value } of values) {
    // Keep every country year of the rail series. The comparison year can be earlier.
    if (value == null || (!rail && +date > metricYear(key))) continue
    if (ids.has(id) || (!rail && id === 'WLD')) put(id, +date, key, value / scale[key])
  }
  // The compared year must hold the largest reporter.
  if (!(history[rail ? 'CHN' : 'WLD'][metricYear(key)][key] > 0)) throw Error(key)
}
// World rail totals as UIC publishes them. The World Bank gives none, and a sum of the
// countries it lists would fall whenever a large network stops reporting.
const uic = pdfLines(get('uic.pdf', sources.UIC), 'uic-raw.txt')
const uicYears = Array.from({ length: 21 }, (_, i) => 2004 + i)
if (uic.slice(uic.indexOf('2004')).slice(0, 21).join() !== uicYears.join()) throw Error('UIC years')
for (const [label, key] of [
  ['Length of lines (km) - Global', 'railKm'],
  ['Pkm (million) - Global', 'railPassengers'],
  ['Tkm (million) - Global', 'railFreight'],
] as const) {
  const at = uic.indexOf(label)
  if (at === -1) throw Error(label)
  for (const [i, year] of uicYears.entries()) {
    const raw = uic[at + 1 + i].replace(/\s/g, '')
    if (!/^\d+$/.test(raw)) throw Error(label + raw)
    put('WLD', year, key, +raw / scale[key])
  }
}
for (const [id, annual] of Object.entries(data))
  for (const [y, row] of Object.entries(annual))
    for (const [field, key] of [
      ['fuelMarine', 'marineFuel'],
      ['fuelAir', 'jetFuel'],
    ] as const)
      if (row[field] != null) put(id, +y, key, -row[field] / 1000)
for (const [, iso, year, n] of csv(get('ev.csv', sources.IEA + '.csv'))) {
  const id = iso === 'OWID_WRL' ? 'WLD' : iso
  if (!n || !(+year <= 2024) || (!ids.has(id) && id !== 'WLD')) continue
  put(id, +year, 'evShare', +n)
}
// OICA survey in page order. Read the five aligned columns. Missing and withheld values stay blank.
const lines = pdfLines(get('cars.pdf', sources.OICA.split('#')[0]), 'cars-raw.txt')
const makers: Record<string, string> = {
  AUSTRIA: 'AUT',
  BELGIUM: 'BEL',
  FINLAND: 'FIN',
  FRANCE: 'FRA',
  GERMANY: 'DEU',
  ITALY: 'ITA',
  NETHERLANDS: 'NLD',
  PORTUGAL: 'PRT',
  SPAIN: 'ESP',
  SWEDEN: 'SWE',
  'UNITED KINGDOM': 'GBR',
  'CZECH REPUBLIC': 'CZE',
  HUNGARY: 'HUN',
  POLAND: 'POL',
  ROMANIA: 'ROU',
  SLOVAKIA: 'SVK',
  SLOVENIA: 'SVN',
  SERBIA: 'SRB',
  RUSSIA: 'RUS',
  AZERBAIJAN: 'AZE',
  BELARUS: 'BLR',
  KAZAKHSTAN: 'KAZ',
  UKRAINE: 'UKR',
  UZBEKISTAN: 'UZB',
  TURKEY: 'TUR',
  CANADA: 'CAN',
  MEXICO: 'MEX',
  USA: 'USA',
  ARGENTINA: 'ARG',
  BRAZIL: 'BRA',
  COLOMBIA: 'COL',
  AUSTRALIA: 'AUS',
  CHINA: 'CHN',
  INDIA: 'IND',
  INDONESIA: 'IDN',
  IRAN: 'IRN',
  JAPAN: 'JPN',
  MALAYSIA: 'MYS',
  MYANMAR: 'MMR',
  PAKISTAN: 'PAK',
  PHILIPPINES: 'PHL',
  'SOUTH KOREA': 'KOR',
  TAIWAN: 'TWN',
  THAILAND: 'THA',
  VIETNAM: 'VNM',
  ALGERIA: 'DZA',
  MOROCCO: 'MAR',
  'SOUTH AFRICA': 'ZAF',
  TOTAL: 'WLD',
}
for (const [name, id] of Object.entries(makers)) {
  const i = lines.findIndex((l) => l.split(',')[0].trim() === name)
  if (i === -1) throw Error(name)
  for (const [j, y] of [2019, 2021, 2022, 2023, 2024].entries()) {
    const raw = lines[i + j + 1].replaceAll(' ', '')
    if (raw === 'N/A') continue
    if (!/^\d+$/.test(raw)) throw Error(name + raw)
    put(id, y, 'vehicles', +raw / 1e6)
  }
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
const selected = new Set<string>(transportProducts)
const annual: Record<string, [string, string?]> = {
  '8703': ['carOut', 'carIn'],
  '870380': ['evOut'],
  '8708': ['partOut'],
  '8901': ['shipOut', 'shipIn'],
  '890120': ['tankerOut'],
  '890190': ['cargoOut'],
  '8603': ['railOut', 'railIn'],
  '8607': ['railParts'],
  '880240': ['planeOut', 'planeIn'],
}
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
    const [, i, j, item, n] = line.split(',')
    for (const code of [item.slice(0, 4), item]) {
      const key = annual[code]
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
        for (const id of [seller, 'WLD']) put(id, year, key[0], v, true)
        if (key[1]) for (const id of [buyer, 'WLD']) put(id, year, key[1], v, true)
      }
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
writeFileSync('src/data/atlas/transport.json.gz', gzipSync(JSON.stringify({ history, trade }), { level: 9 }))
