import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import iso from 'i18n-iso-countries'
import { countryCode, placeOf } from '../src/data/places.ts'
import { firstYear, lastYear, metrics, tradeData, whrData, type Economy, type Trade } from '../src/data/atlas/metrics.ts'

const cache = process.env.ATLAS_CACHE ?? join(tmpdir(), 'doom-atlas')
mkdirSync(cache, { recursive: true })
function get({ file, url, csv = false }: { file: string; url: string; csv?: boolean }) {
  const path = join(cache, file)
  if (!existsSync(path) || process.argv.includes('--refresh')) {
    execFileSync('curl', [
      '-fsSL',
      '--retry',
      '2',
      '--max-time',
      '130',
      ...(csv ? ['-H', 'Accept: application/vnd.sdmx.data+csv;version=2.0.0'] : []),
      url,
      '-o',
      path,
    ])
  }
  return path
}
const data: Record<string, Economy> = {}
const trade: Record<string, Trade> = {}
const names: Record<string, string> = {
  XKX: 'Kosovo',
  COD: 'DR Congo',
  COG: 'Republic of the Congo',
  KOR: 'South Korea',
  GBR: 'United Kingdom',
  ARE: 'United Arab Emirates',
  SYR: 'Syria',
  NLD: 'Netherlands',
  FSM: 'Micronesia',
  MDA: 'Moldova',
  LAO: 'Laos',
  VAT: 'Vatican City',
  GMB: 'Gambia',
  BRN: 'Brunei',
  VIR: 'US Virgin Islands',
  VGB: 'British Virgin Islands',
  FLK: 'Falkland Islands',
}
function add({ id }: { id: string }) {
  if (data[id]) return data[id]
  const numeric = iso.alpha3ToNumeric(id)
  if (!numeric && id !== 'XKX') return
  const name = names[id] ?? iso.getName(id, 'en', { select: 'alias' })
  if (!name) return
  const row: Economy = {
    id,
    name,
    iso2: iso.alpha3ToAlpha2(id) ?? 'XK',
    numeric: numeric ?? 'XKX',
    series: {},
    point: placeOf({ iso3: id })?.point,
  }
  data[id] = row
  return row
}
function put({ id, code, year, value }: { id: string; code: string; year: number; value: number }) {
  if (year < firstYear || year > lastYear || !Number.isFinite(value)) return
  const row = add({ id })
  if (!row) return
  const series = (row.series[code] ??= Array(lastYear - firstYear + 1).fill(null))
  series[year - firstYear] = Number(value.toPrecision(10))
}
type Wdi = { countryiso3code: string; date: string; value: number | null; indicator: { id: string; value: string } }
const releases: Record<string, string> = {}
const world: Economy['series'] = {}
for (const [code] of metrics) {
  if (code === 'WHR') continue
  const url = `https://api.worldbank.org/v2/country/all/indicator/${code}?date=${firstYear}:${lastYear}&format=json&per_page=5000`
  const [meta, rows] = JSON.parse(readFileSync(get({ file: code + '.json', url }), 'utf8')) as [
    { pages: number; lastupdated: string },
    Wdi[],
  ]
  if (!rows || meta.pages !== 1 || rows[0]?.indicator.id !== code) throw Error('Invalid World Bank response for ' + code)
  releases[code] = meta.lastupdated
  for (const r of rows) {
    if (r.value !== null && r.countryiso3code === 'WLD')
      (world[code] ??= Array(lastYear - firstYear + 1).fill(null))[Number(r.date) - firstYear] = r.value
    if (r.value !== null) put({ id: r.countryiso3code, code, year: Number(r.date), value: r.value })
  }
  console.log(code, rows[0]?.indicator.value, Object.values(data).filter((r) => r.series[code]).length)
}
const book = get({ file: 'happiness.xlsx', url: whrData })
const xml = ({ part }: { part: string }) =>
  execFileSync('unzip', ['-p', book, 'xl/' + part + '.xml'], { encoding: 'utf8', maxBuffer: 16e6 })
const strings = Array.from(xml({ part: 'sharedStrings' }).matchAll(/<si><t>(.*?)<\/t><\/si>/g), (m) => m[1])
const aliases: Record<string, string> = {
  Kosovo: 'XKX',
  'Taiwan Province of China': 'TWN',
  'Hong Kong SAR of China': 'HKG',
  'State of Palestine': 'PSE',
  'Côte d’Ivoire': 'CIV',
  'Republic of Moldova': 'MDA',
  'Republic of Korea': 'KOR',
  Swaziland: 'SWZ',
}
const missing = new Set<string>()
for (const match of xml({ part: 'worksheets/sheet1' }).matchAll(
  /<row r="\d+"><c r="A\d+"[^>]*><v>([\d.]+)<\/v><\/c>.*?<c r="C\d+"[^>]*><v>(\d+)<\/v><\/c><c r="D\d+"[^>]*><v>([\d.]+)<\/v>/g,
)) {
  if (+match[1] < firstYear) continue
  const name = strings[+match[2]]
  const id = aliases[name] ?? countryCode({ name })
  if (!id) {
    missing.add(name)
    continue
  }
  put({ id, code: 'WHR', year: +match[1], value: +match[3] })
}
console.log('unmatched WHR', missing)
const codes: Record<string, string> = { WBG: 'PSE', KOS: 'XKX' }
const lines = readFileSync(get({ file: 'trade.csv', url: tradeData, csv: true }), 'utf8').split('\n')
if (!lines.shift()?.startsWith('DATAFLOW,COUNTRY,INDICATOR,COUNTERPART_COUNTRY,FREQUENCY,TIME_PERIOD,OBS_VALUE,'))
  throw Error('IMF layout changed')
for (const line of lines) {
  const [, reporter, indicator, partner, frequency, year, amount] = line.split(',', 7)
  if (indicator === 'MG_FOB_USD') continue // never mix the two import valuations
  if (!amount || frequency !== 'A' || Number(year) !== lastYear || !Number.isFinite(+amount)) continue
  const id = codes[reporter] ?? reporter
  const to = codes[partner] ?? partner
  if (!add({ id }) || (to !== 'G001' && !iso.alpha3ToNumeric(to) && to !== 'XKX') || to === id) continue
  const entry: Trade = (trade[id] ??= { exports: {}, imports: {}, basis: 'CIF' })
  const group = indicator === 'XG_FOB_USD' ? entry.exports : entry.imports
  if (group[to] !== undefined) throw Error('Duplicate partner ' + id + to)
  group[to] = Math.round(+amount)
}
// Where only the counterpart has data, keep the opposite direction and valuation explicit.
for (const id of Object.keys(data)) {
  if (trade[id]) continue
  const mirror: Trade = { exports: {}, imports: {}, basis: 'mirror' }
  for (const [partner, flows] of Object.entries(trade)) {
    if (flows.basis === 'mirror') continue
    if (flows.imports[id] !== undefined) mirror.exports[partner] = flows.imports[id]
    if (flows.exports[id] !== undefined) mirror.imports[partner] = flows.exports[id]
  }
  if (Object.keys(mirror.exports).length || Object.keys(mirror.imports).length) trade[id] = mirror
}
const rows = Object.values(data).sort((a, b) => a.name.localeCompare(b.name, 'en'))
console.log(rows.length, Object.keys(trade).length, rows.filter((r) => r.series.WHR?.at(-1)).length)
if (
  metrics.some(([code]) => rows.filter((r) => r.series[code]).length < 40) ||
  Object.keys(trade).length < 200 ||
  !trade.FRA?.exports.DEU ||
  rows.filter((r) => r.series.WHR?.at(-1)).length < 130
)
  throw Error('Insufficient coverage')
writeFileSync('src/data/atlas/observations.json', JSON.stringify({ releases, world, rows }) + '\n')
writeFileSync('src/data/atlas/trade.json', JSON.stringify(trade) + '\n')
