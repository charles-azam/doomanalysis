import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import {
  actualCutoff,
  bankIndicators,
  firstFiscalYear,
  lastFiscalYear,
  fiscalYears,
  government,
  weoFile,
  type FiscalData,
} from '../src/model/fiscal.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }

const cache = process.env.ATLAS_CACHE ?? join(tmpdir(), 'doom-atlas')
mkdirSync(cache, { recursive: true })
function get({ file, url }: { file: string; url: string }) {
  const path = join(cache, file)
  if (!existsSync(path) || process.argv.includes('--refresh'))
    execFileSync('curl', ['-fsSL', '--retry', '2', '--max-time', '130', url, '-o', path])
  return path
}
const countries: Record<string, FiscalData> = Object.fromEntries(
  observations.rows.map(({ id, iso2 }) => [id, { id, iso2, latestActual: {}, series: {} }]),
)
function add({ row, code, year, value }: { row: FiscalData; code: string; year: number; value: number }) {
  const values = (row.series[code] ??= fiscalYears.map(() => null))
  const index = year - firstFiscalYear
  if (
    !Number.isFinite(value) ||
    !Number.isInteger(year) ||
    index < 0 ||
    index >= values.length ||
    values[index] != null
  )
    throw Error([row.id, code, year, value].join(' '))
  values[index] = Number(value.toPrecision(14))
}
const file = get({ file: 'WEOOct2026all.xlsx', url: weoFile })
const xml = (part: string) =>
  execFileSync('unzip', ['-p', file, 'xl/' + part + '.xml'], { encoding: 'utf8', maxBuffer: 48 * 1024 * 1024 })
const strings = Array.from(xml('sharedStrings').matchAll(/<si>([\s\S]*?)<\/si>/g), (m) =>
  m[1].replace(/<[^>]*>/g, '').replaceAll('&amp;', '&'),
)
const columns = new Map<string, number>()
const accepted = new Set(Object.keys(government).flatMap((k) => [k, k + '_NGDP']))
const aliases: Record<string, string> = { KOS: 'XKX', WBG: 'PSE' }
for (const [line] of xml('worksheets/sheet2').matchAll(/<row [^>]+>[\s\S]*?<\/row>/g)) {
  const row: Record<string, string> = {}
  for (const [, col, attributes, value] of line.matchAll(/<c r="([A-Z]+)\d+"([^/>]*)><v>([^<]+)<\/v>/g)) {
    row[col] = attributes.includes('t="s"') ? strings[+value] : value
  }
  if (row.C === 'COUNTRY.ID') {
    if (
      row.E !== 'INDICATOR.ID' ||
      row.P !== 'LATEST_ACTUAL_ANNUAL_DATA' ||
      row.AC !== 'PRIMARY_DOMESTIC_CURRENCY' ||
      row.Y !== 'FISCAL_SECTOR_GENERAL_GOVERNMENT_COMPOSITION' ||
      row.S !== 'START_END_MONTHS_OF_REPORTING_YEAR'
    )
      throw Error('Changed IMF header')
    for (const [col, y] of Object.entries(row)) if (fiscalYears.includes(+y)) columns.set(col, +y)
    if (columns.size !== fiscalYears.length) throw Error('Missing annual IMF columns')
    continue
  }
  const code = row.E,
    country = countries[aliases[row.C] ?? row.C]
  if (!country || !accepted.has(code)) continue
  const cutoff = actualCutoff(row.P)
  if (cutoff == null || cutoff < firstFiscalYear) continue
  const ratio = code.endsWith('_NGDP')
  if (
    (ratio ? row.I !== 'Units' || row.J !== 'Percent' : row.I !== 'Billions' || row.J !== 'Domestic currency') ||
    !row.AC
  )
    throw Error(row.B + ' units')
  if (country.currency && country.currency !== row.AC) throw Error('Currency mismatch ' + row.B)
  country.currency = row.AC
  country.scope ??= row.Y
  country.reportingPeriod ??= row.S
  country.latestActual[code] = row.P
  for (const [col, year] of columns) {
    if (year > cutoff || !row[col]) continue
    add({ row: country, code, year, value: Number(row[col]) * (ratio ? 1 : 1e9) })
  }
}
type RecordRow = { countryiso3code: string; date: string; value: number | null; indicator: { id: string } }
const releases: Record<string, string> = {}
for (const code of bankIndicators) {
  const url =
    'https://api.worldbank.org/v2/country/all/indicator/' +
    code +
    '?date=' +
    firstFiscalYear +
    ':' +
    lastFiscalYear +
    '&format=json&per_page=5000'
  const [meta, rows] = JSON.parse(readFileSync(get({ file: 'fiscal-' + code + '.json', url }), 'utf8')) as [
    { pages: number; lastupdated: string },
    RecordRow[],
  ]
  if (meta.pages !== 1 || rows[0]?.indicator.id !== code) throw Error('Missing WDI indicator ' + code)
  releases[code] = meta.lastupdated
  for (const observation of rows) {
    const row = countries[observation.countryiso3code]
    if (!row || observation.value == null) continue
    add({ row, code, year: Number(observation.date), value: observation.value })
  }
}
for (const code of [...accepted, ...bankIndicators]) {
  const count = Object.values(countries).filter((c) => c.series[code]).length
  console.log(code, count)
  if (count < 50) throw Error(code + ' sparse')
}
writeFileSync('src/data/atlas/fiscal.json.gz', gzipSync(JSON.stringify({ countries, releases }), { level: 9 }))
