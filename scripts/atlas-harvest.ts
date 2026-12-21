import { execFileSync, spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import iso from 'i18n-iso-countries'
import { archive, crops, firstHarvest, type Harvest } from '../src/model/agriculture.ts'
import { productYear } from '../src/model/trade-products.ts'
const cache = process.env.ATLAS_CACHE ?? join(tmpdir(), 'doom-atlas')
mkdirSync(cache, { recursive: true })
const zip = join(cache, 'crops.zip')
if (!existsSync(zip) || process.argv.includes('--refresh'))
  execFileSync('curl', ['-fsSL', '--max-time', '300', '--retry', '2', archive, '-o', zip])
const child = spawn('unzip', ['-p', zip, '*Normalized*.csv'])
const finished = new Promise<void>((ok, fail) => {
  child.on('close', (code) => (code === 0 ? ok() : fail(Error('FAOSTAT archive error'))))
  child.on('error', fail)
})
const data: Record<string, Record<string, Harvest>> = {}
const matches = new Map(Object.entries(crops).map(([code, [item]]) => [String(item), code]))
const series = () => Array(productYear - firstHarvest + 1).fill(null)
for await (const line of createInterface({ input: child.stdout, crlfDelay: Infinity })) {
  // The domain has quoted fields through Value. The final flag and notes may be empty.
  const [area, m49, , item, , , element, , , year, unit, value, flag] = line.slice(1).split('","', 13)
  const key = matches.get(item)
  if (
    !key ||
    !year ||
    +year < firstHarvest ||
    +year > productYear ||
    +area > 5000 ||
    area === '351' ||
    !value ||
    !Number.isFinite(+value)
  )
    continue
  const id = area === '5000' ? 'WLD' : iso.numericToAlpha3(m49.slice(1))
  if (!id) continue
  const field = element === '5510' ? 'tonnes' : element === '5312' ? 'ha' : element === '5412' ? 'yield' : null
  if (!field) continue
  if (unit !== { tonnes: 't', ha: 'ha', yield: 'kg/ha' }[field]) throw Error(line)
  const country = (data[key] ??= {})
  const row = (country[id] ??= { tonnes: series(), ha: series(), yield: series(), flags: Array(3).fill('') })
  const i = +year - firstHarvest
  if (row[field][i] != null) throw Error('Duplicate ' + line)
  row[field][i] = Number(value)
  if (+year === productYear) row.flags[['tonnes', 'ha', 'yield'].indexOf(field)] = flag[0]
}
await finished
for (const code of Object.keys(crops)) {
  const rows = data[code]
  if (!rows?.WLD?.tonnes.at(-1) || !rows.WLD.ha.at(-1) || !rows.WLD.yield.at(-1)) throw Error(code)
  console.log(code, crops[code][1], Object.keys(rows).length, rows.WLD.tonnes.at(-1), rows.WLD.yield.at(-1))
}
writeFileSync('src/data/atlas/harvest.json.gz', gzipSync(JSON.stringify(data), { level: 9 }))
