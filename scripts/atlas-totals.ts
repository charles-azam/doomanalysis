import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { extraCodes, type Supplement } from '../src/model/atlas-units.ts'
import { firstYear, lastYear } from '../src/data/atlas/metrics.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
const cache = process.env.ATLAS_CACHE ?? join(tmpdir(), 'doom-atlas')
mkdirSync(cache, { recursive: true })
const ids = new Set(['WLD', ...observations.rows.map((row) => row.id)])
const values: Supplement = {}
const releases: Record<string, string> = {}
type Entry = { countryiso3code: string; date: string; value: number | null; indicator: { id: string; value: string } }
const names: Record<string, string> = {}
for (const code of extraCodes) {
  const file = join(cache, code + '-abs.json')
  const url =
    'https://api.worldbank.org/v2/country/all/indicator/' +
    code +
    '?date=' +
    (firstYear - 1) +
    ':' +
    lastYear +
    '&format=json&per_page=5000'
  if (!existsSync(file) || process.argv.includes('--refresh'))
    execFileSync('curl', ['-fsSL', '--retry', '2', '--max-time', '130', url, '-o', file])
  const [meta, rows] = JSON.parse(readFileSync(file, 'utf8')) as [{ lastupdated: string; pages: number }, Entry[]]
  if (meta.pages !== 1 || rows[0]?.indicator.id !== code) throw Error('Missing World Bank series ' + code)
  releases[code] = meta.lastupdated
  names[code] = rows[0].indicator.value
  for (const { countryiso3code: id, date, value } of rows) {
    if (value == null || !ids.has(id)) continue
    const i = +date - (firstYear - 1)
    if (i < 0 || i > lastYear - firstYear + 1 || !Number.isFinite(value)) throw Error(code + ' ' + date)
    const series = ((values[id] ??= {})[code] ??= Array(lastYear - firstYear + 2).fill(null))
    if (series[i] != null) throw Error('Duplicate ' + id + ' ' + date + ' ' + code)
    series[i] = Number(value.toPrecision(10))
  }
  console.log(code, names[code], Object.values(values).filter((r) => r[code]).length)
}
writeFileSync(
  'src/data/atlas/totals.json',
  JSON.stringify({ firstYear: firstYear - 1, lastYear, names, releases, values }),
)
