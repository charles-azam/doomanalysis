import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as path } from 'node:path'
import { gzipSync } from 'node:zlib'
import { lifeEvaluations } from './happiness.ts'
import { coverageOf, join, type Archive } from '../src/data/atlas/history.ts'
import { firstYear, historyStart, lastYear, metrics, whrData, type Economy, type Series } from '../src/data/atlas/metrics.ts'
import type { Supplement } from '../src/model/atlas-units.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import totals from '../src/data/atlas/totals.json' with { type: 'json' }

// 1960–2014, from the World Bank's archive of each indicator. Run after `atlas` and `atlas:totals`: every year the
// archives share with those two snapshots must be identical, so that no chart joins two releases.
const cache = process.env.ATLAS_CACHE ?? path(tmpdir(), 'doom-atlas')
mkdirSync(cache, { recursive: true })
function get({ file, url }: { file: string; url: string }) {
  const target = path(cache, file)
  if (!existsSync(target) || process.argv.includes('--refresh'))
    execFileSync('curl', ['-fsSL', '--retry', '2', '--max-time', '130', url, '-o', target])
  return target
}
const cells = (line: string) => line.replace(/^"/, '').replace(/",?$/, '').split('","')
function readIndicator({ code }: { code: string }) {
  const file = get({
    file: code + '.zip',
    url: 'https://api.worldbank.org/v2/en/indicator/' + code + '?downloadformat=csv',
  })
  const entry = execFileSync('unzip', ['-Z1', file], { encoding: 'utf8' })
    .split('\n')
    .find((name) => name.startsWith('API_' + code + '_'))
  if (!entry) throw Error('No table in the archive of ' + code)
  const lines = execFileSync('unzip', ['-p', file, entry], { encoding: 'utf8', maxBuffer: 64e6 }).split(/\r?\n/)
  const release = lines.find((line) => line.startsWith('"Last Updated Date"'))?.match(/\d{4}-\d\d-\d\d/)?.[0]
  const top = lines.findIndex((line) => line.startsWith('"Country Name","Country Code"'))
  const head = cells(lines[top])
  if (!release || head[4] !== String(historyStart) || head.at(-1) !== String(lastYear))
    throw Error('Layout changed for ' + code)
  const values: Record<string, Series> = {}
  for (const line of lines.slice(top + 1)) {
    if (!line) continue
    const [, id, , key, ...row] = cells(line)
    if (key !== code || row.length !== head.length - 4) throw Error('Invalid row in ' + code + ' ' + line.slice(0, 60))
    if (values[id]) throw Error('Duplicate ' + id + ' ' + code)
    values[id] = row.map((cell) => {
      if (cell === '') return null
      const value = Number(cell)
      if (!Number.isFinite(value)) throw Error('Invalid value in ' + code + ' ' + id)
      return Number(value.toPrecision(10))
    })
  }
  return { release, values }
}

const rows = observations.rows as unknown as Economy[]
const extra = totals.values as unknown as Supplement
const released = { ...(totals.releases as Record<string, string>), ...(observations.releases as Record<string, string>) }
const archive: Archive = { firstYear: historyStart, lastYear: firstYear - 1, releases: {}, series: {} }
const keep = ({ code, values }: { code: string; values: Record<string, Series> }) => {
  const early: Record<string, Series> = {}
  for (const id of ['WLD', ...rows.map((row) => row.id)]) {
    const series = values[id]?.slice(0, firstYear - historyStart)
    if (series?.some((v) => v != null)) early[id] = series
  }
  archive.series[code] = early
}
let shared = 0
function compare({ code, id, series, from }: { code: string; id: string; series?: Series; from: number }) {
  return function against(values: Record<string, Series>) {
    const fresh = values[id]?.slice(from - historyStart) ?? []
    for (let i = 0; i <= lastYear - from; i++) {
      const old = series?.[i]
      const known = old == null ? null : Number(old.toPrecision(10))
      if ((fresh[i] ?? null) !== known)
        throw Error([code, id, from + i, known, fresh[i], 'Run atlas and atlas:totals again'].join(' '))
      if (known != null) shared++
    }
  }
}
const codes = [...new Set([...metrics.map(([code]) => code as string), ...Object.keys(totals.names)])]
for (const code of codes) {
  if (code === 'WHR') continue
  const { release, values } = readIndicator({ code })
  if (release !== released[code]) throw Error(code + ' was updated on ' + release + '. Run atlas and atlas:totals again')
  archive.releases[code] = release
  if (metrics.some(([key]) => key === code)) {
    for (const row of rows) compare({ code, id: row.id, series: row.series[code], from: firstYear })(values)
    compare({ code, id: 'WLD', series: (observations.world as Record<string, Series>)[code], from: firstYear })(values)
  }
  if (code in totals.names)
    for (const id of ['WLD', ...rows.map((row) => row.id)])
      compare({ code, id, series: extra[id]?.[code], from: totals.firstYear })(values)
  keep({ code, values })
}
const life: Record<string, Series> = {}
for (const { id, year, value } of lifeEvaluations({ book: get({ file: 'happiness.xlsx', url: whrData }) }).values)
  (life[id] ??= Array(lastYear - historyStart + 1).fill(null))[year - historyStart] = Number(value.toPrecision(10))
for (const row of rows) compare({ code: 'WHR', id: row.id, series: row.series.WHR, from: firstYear })(life)
keep({ code: 'WHR', values: life })

const early = Object.values(archive.series)
  .flatMap((places) => Object.values(places).flat())
  .filter((v) => v != null).length
if (early < 500_000) throw Error('Insufficient coverage')
writeFileSync('src/data/atlas/history.json.gz', gzipSync(JSON.stringify(archive), { level: 9 }))
writeFileSync('src/data/atlas/coverage.json', JSON.stringify(coverageOf(join({ archive }))) + '\n')
console.log(codes.length, 'series ·', early, 'readings before', firstYear, '·', shared, 'shared readings identical')
