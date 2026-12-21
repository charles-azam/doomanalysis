// node --experimental-strip-types scripts/atlas-structure.ts [--refresh]
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import { structureCodes, structureYear, structure, type Structure } from '../src/model/structure.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }

const cache = process.env.ATLAS_CACHE ?? join(tmpdir(), 'doom-atlas')
mkdirSync(cache, { recursive: true })
const countries: Record<string, Structure> = Object.fromEntries(
  observations.rows.map(({ id, iso2 }) => [id, { id, iso2, release: '', years: {} }]),
)
type Entry = { countryiso3code: string; date: string; value: number | null; indicator: { id: string } }
let release: string | undefined
for (const code of structureCodes) {
  const file = join(cache, 'structure-' + code + '.json')
  const url =
    'https://api.worldbank.org/v2/country/all/indicator/' + code + '?date=2000:2025&format=json&per_page=10000'
  if (!existsSync(file) || process.argv.includes('--refresh'))
    execFileSync('curl', ['-fsSL', '--retry', '2', '--max-time', '130', url, '-o', file])
  const [meta, rows] = JSON.parse(readFileSync(file, 'utf8')) as [
    { lastupdated: string; pages: number; total: number },
    Entry[],
  ]
  if (meta.pages !== 1 || !rows.length || meta.total !== rows.length || !meta.lastupdated)
    throw Error('Incomplete response ' + code)
  release ??= meta.lastupdated
  if (release !== meta.lastupdated) throw Error('World Bank release mismatch. Run with --refresh.')
  for (const { countryiso3code: id, date, indicator, value } of rows) {
    if (indicator.id !== code || +date < 2000 || +date > 2025)
      throw Error('Unexpected indicator or year ' + code + ' ' + date)
    if (!countries[id] || value == null) continue
    const data = (countries[id].years[+date] ??= {})
    if (data[code] != null || !Number.isFinite(value)) throw Error('Invalid entry ' + code + ' ' + id + ' ' + date)
    data[code] = value
  }
}
const entries = Object.values(countries)
for (const entry of entries) entry.release = release!
const complete = entries.filter((c) =>
  structure(c.years[structureYear(c)] ?? {}).every((s) => s.value != null && s.workers != null),
)
if (complete.length < 175) throw Error('Unexpected fall in structure coverage')
writeFileSync('src/data/atlas/structure.json.gz', gzipSync(JSON.stringify(countries), { level: 9 }))
console.log(
  release,
  entries.length,
  'places',
  entries.filter((c) => Object.keys(c.years).length).length,
  'with data',
  complete.length,
  'with three sectors and employment',
)
