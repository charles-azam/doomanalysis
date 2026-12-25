import { execFileSync, spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import iso from 'i18n-iso-countries'
import { economyBuyers } from '../src/data/atlas/product-routes.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import { nationalAccounts } from '../src/model/economy.ts'
import { foodArchive, balanceYear, lead, type Books, type Supply } from '../src/model/reliance.ts'
import { baciPlace, release, productYear } from '../src/model/trade-products.ts'

const cache = process.env.ATLAS_CACHE ?? join(tmpdir(), 'doom-atlas')
mkdirSync(cache, { recursive: true })
function get({ file, url }: { file: string; url: string }) {
  const path = join(cache, file)
  if (!existsSync(path) || process.argv.includes('--refresh'))
    execFileSync('curl', ['-fsSL', '--retry', '2', '--max-time', '360', url, '-o', path])
  return path
}
async function scan({ file, pattern, accept }: { file: string; pattern: string; accept: (line: string) => void }) {
  const child = spawn('unzip', ['-p', file, pattern])
  const done = new Promise<void>((ok, fail) => {
    child.on('close', (code) => (code === 0 ? ok() : fail(Error('Archive error ' + file))))
    child.on('error', fail)
  })
  for await (const line of createInterface({ input: child.stdout, crlfDelay: Infinity })) accept(line)
  await done
}
const ids = observations.rows.map((p) => p.id)
const dataset: Books = { names: {}, countries: {} }
for (const id of ids) dataset.countries[id] = { food: {}, earlier: { imports: {}, exports: {} } }
const fields: Record<string, keyof Supply> = {
  '5301': 'supply',
  '5511': 'production',
  '5611': 'imports',
  '5911': 'exports',
}
await scan({
  file: get({ file: 'fbs.zip', url: foodArchive }),
  pattern: '*Normalized*.csv',
  accept: (line) => {
    const [area, m49, , code, , name, element, , , date, unit, raw] = line.slice(1).split('","', 12)
    // Exclude aggregates, population and grouped China. The mainland row has its own M49 code.
    if (
      !fields[element] ||
      +area >= 5000 ||
      area === '351' ||
      +code >= 2900 ||
      code === '2501' ||
      !raw ||
      +date < 2015 ||
      +date > balanceYear
    )
      return
    const id = iso.numericToAlpha3(m49.slice(1))
    if (!id || !dataset.countries[id]) return
    if (unit !== '1000 t' || !Number.isFinite(+raw)) throw Error(line)
    dataset.names[code] = name
    const group = (dataset.countries[id].food[code] ??= {})
    const row = (group[+date] ??= {})
    if (row[fields[element]] != null) throw Error('Duplicate ' + line)
    row[fields[element]] = Number(raw)
  },
})
if (!dataset.countries.FRA.food['2511']?.[balanceYear]?.supply) throw Error('Missing latest food balances')
console.log('Food groups', Object.keys(dataset.names).length)
const archive = get({ file: release.split('/').at(-1)!, url: release })
const codes = new Map(
  execFileSync('unzip', ['-p', archive, 'country_codes_V202601.csv'], { encoding: 'utf8' })
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((l) => [l.split(',')[0], baciPlace(l.split(',').at(-1)!)]),
)
const accounts = nationalAccounts({ countries: ids, buyers: economyBuyers() })
// HS22 starts in 2022. On each pass only keep the flows needed for the current leading relationships.
for (const year of [2022, 2023]) {
  const totals = new Map<string, { peer: string; amount: number; total: number }>()
  for (const [id, goods] of accounts)
    for (const row of goods)
      for (const side of ['imports', 'exports'] as const) {
        const top = lead({ row, side })
        if (top) totals.set(side + id + row.code, { peer: top.id, amount: 0, total: 0 })
      }
  let lines = 0
  await scan({
    file: archive,
    pattern: 'BACI_HS22_Y' + year + '_V202601.csv',
    accept: (line) => {
      if (line === 't,i,j,k,v,q') return
      const [y, s, b, item, n] = line.split(',', 5)
      const from = codes.get(s),
        to = codes.get(b),
        code = item.slice(0, 4),
        usd = Math.round(+n * 1000)
      if (!from || !to || +y !== year || !Number.isSafeInteger(usd) || usd < 0) throw Error(line)
      const purchase = totals.get('imports' + to + code)
      const sale = totals.get('exports' + from + code)
      if (purchase) {
        purchase.total += usd
        if (purchase.peer === from) purchase.amount += usd
      }
      if (sale) {
        sale.total += usd
        if (sale.peer === to) sale.amount += usd
      }
      lines++
    },
  })
  if (lines < 8000000 || productYear !== 2024) throw Error('Check BACI coverage')
  for (const [key, { total, amount }] of totals) {
    const side = key.startsWith('imports') ? 'imports' : 'exports'
    const rows = dataset.countries[key.slice(7, 10)].earlier[side]
    ;(rows[key.slice(10)] ??= []).push(total ? [amount, total] : null)
  }
  console.log(year, lines, 'flows')
}
writeFileSync('src/data/atlas/reliance.json.gz', gzipSync(JSON.stringify(dataset), { level: 9 }))
