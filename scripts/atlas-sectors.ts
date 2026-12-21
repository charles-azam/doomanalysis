import { execFileSync, spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import { balanceURL, energyYear, energyStart } from '../src/model/energy.ts'
import { data } from '../src/data/atlas/energy.ts'
import { materialProducts, materialSectors, products, sectors, type Row, type Product, type Dataset, type Market } from '../src/model/sector.ts'
import { release, productYear } from '../src/model/trade-products.ts'
import iso from 'i18n-iso-countries'
const cache = process.env.ATLAS_CACHE ?? join(tmpdir(), 'doom-atlas')
mkdirSync(cache, { recursive: true })
function get(file: string, url: string) {
  const path = join(cache, file)
  if (!existsSync(path) || process.argv.includes('--refresh'))
    execFileSync('curl', [
      '-fsSL',
      '--max-time',
      '360',
      '--retry',
      '2',
      ...(url.startsWith('https://data.un.org/') ? ['-H', 'Accept: application/vnd.sdmx.data+csv;version=1.0.0'] : []),
      url,
      '-o',
      path,
    ])
  return path
}
const ids: Record<string, string> = { '251': 'FRA', '382': 'ITA', '757': 'CHE', '579': 'NOR', '412': 'XKX' }

const history: Dataset['history'] = {},
  trade: Dataset['trade'] = {}
function put({ id, year, key, v }: { id: string; year: number; key: string; v: number }) {
  if (!Number.isFinite(v) || year < energyStart || year > energyYear || id === 'WLD')
    throw Error([id, year, key, v].join(' '))
  for (const place of [id, 'WLD']) {
    const row: Row = ((history[place] ??= {})[year] ??= {})
    if (place !== 'WLD' && row[key] != null && !Object.hasOwn(products, key))
      throw Error('Duplicate ' + [place, key, year].join(' '))
    row[key] = (row[key] ?? 0) + v
  }
}
for (const [id, h] of Object.entries(data))
  if (id !== 'WLD')
    for (const [y, r] of Object.entries(h)) {
      for (const key of [
        'power',
        'thermal',
        'wind',
        'solar',
        'hydro',
        'reactors',
        'geo',
        'marinePower',
        'nuclear',
        'gas',
        'coal',
      ] as const)
        if (r[key] != null) put({ id, year: +y, key, v: r[key] / (['nuclear', 'gas', 'coal'].includes(key) ? 1e6 : 1000) })
    }
// Use the parent 088 transaction alone. Its child electricity and CHP rows overlap it.
const fuels: Record<string, string> = {
  B01_01: 'Prod',
  B02_03: 'In',
  B03_04: 'Out',
  B11_088: 'Grid',
  B14_081: 'Coke',
  B24_NA: 'Use',
  B26_121: 'Industry',
  B27_1211: 'Steel',
  B28_1213: 'Chem',
  B50_1231: 'Homes',
  B52_11: 'Material',
}
for (let y = energyStart; y <= energyYear; y += 5) {
  for (const l of readFileSync(get('un-' + y + '.csv', balanceURL(y)), 'utf8')
    .trim()
    .split(/\r?\n/)
    .slice(1)) {
    const [, area, c, t, u, year, n, , , mult] = l.split(',')
    if (!['B00_CL', 'B04_NG'].includes(c) || !fuels[t]) continue
    if (u !== 'HSO' || mult !== '0' || !n) throw Error(l)
    const key = (c === 'B00_CL' ? 'coal' : 'gas') + fuels[t]
    put({
      id: ids[area] ?? iso.numericToAlpha3(area) ?? 'UN' + area,
      year: +year,
      key,
      v: +n / (['Out', 'Grid', 'Coke'].includes(fuels[t]) ? -1e6 : 1e6),
    })
  }
}
const powerFields: Record<string, string> = {
  'EC:133': 'capacity',
  'EC:1331': 'reactorGW',
  'EC:1332': 'hydroGW',
  'EC:1334': 'thermalGW',
  'EC:1335': 'windGW',
  'EC:1336': 'solarGW',
  '7000:03': 'elecIn',
  '7000:04': 'elecOut',
  '7000:101': 'elecLoss',
  '7000:121': 'elecIndustry',
  '7000:1231': 'elecHomes',
  '0121:01': 'coking',
  '0121:03': 'cokingIn',
  '0121:04': 'cokingOut',
}
for (const l of readFileSync(
  get(
    'sector-power.csv',
    'https://data.un.org/ws/rest/data/DF_UNDATA_ENERGY/A..EC+7000+0121+3000.01+03+04+101+133+1331+1332+1334+1335+1336+1211+121+1213+1231+08811+08821?startPeriod=2000&endPeriod=2024',
  ),
  'utf8',
)
  .trim()
  .split(/\r?\n/)
  .slice(1)) {
  const [, , area, c, t, year, n, mult, u] = l.split(',')
  const key = powerFields[c + ':' + t]
  if (!key) continue
  if (mult + u !== (c === 'EC' ? '0MW' : c === '7000' ? '0GWHR' : '3TN') || !n) throw Error(l)
  put({ id: ids[area] ?? iso.numericToAlpha3(area) ?? 'UN' + area, year: +year, key, v: +n / 1000 })
}

// Preserve quoted commas, line breaks, dashes and withheld observations in the USGS releases.
function* csv(file: string) {
  const input = readFileSync(file, file.endsWith('/mcs.csv') ? 'latin1' : 'utf8')
  let cells: string[] = [],
    field = '',
    quoted = false
  for (let i = 0; i <= input.length; i++) {
    const c = input[i] ?? '\n'
    if (c === '"') {
      if (quoted && input[i + 1] === '"') {
        field += '"'
        i++
      } else quoted = !quoted
    } else if (!quoted && (c === ',' || c === '\n')) {
      cells.push(field.trim().replaceAll('\u00a0', ' '))
      field = ''
      if (c === '\n') {
        if (cells[0]) yield cells
        cells = []
      }
    } else field += c
  }
  if (quoted) throw Error('Malformed CSV ' + file)
}
const aliases: Record<string, string> = {
  'Congo (Kinshasa)': 'COD',
  Burma: 'MMR',
  'Korea, North': 'PRK',
  'Korea, Republic of': 'KOR',
  Turkey: 'TUR',
  Russia: 'RUS',
  Czechia: 'CZE',
  'United States': 'USA',
  'New Caledonia': 'NCL',
  Vietnam: 'VNM',
  Iran: 'IRN',
  Tanzania: 'TZA',
}
function mineral({ key, name, year, num, scale }: { key: string; name: string; year: number; num: string; scale: number }) {
  if (/^Other countries/i.test(name) || !num || num === 'W') return
  const clean = name.replace(/\d+$/, '').split(' (overseas')[0].trim()
  const id = clean.startsWith('World total') ? 'WLD' : (aliases[clean] ?? iso.getAlpha3Code(clean, 'en'))
  const v = /^[\x97—–-]+$/.test(num) ? 0 : Number(num.replaceAll(',', '')) / scale
  if (!id || !Number.isFinite(v)) throw Error([name, key, year, num].join(' '))
  const r: Row = ((history[id] ??= {})[year] ??= {})
  if (r[key] != null && !['uranium', 'refCobalt'].includes(key)) throw Error('Duplicate ' + [id, key, year].join(' '))
  r[key] = (r[key] ?? 0) + v
  if (['uranium', 'refCobalt'].includes(key)) history.WLD[year][key] = (history.WLD[year][key] ?? 0) + v
}
const files = [
  [
    'mcs2022-nicke_world.csv',
    'https://www.sciencebase.gov/catalog/file/get/61ead35bd34e8b818ad9f3e1?f=__disk__e9%2F47%2F36%2Fe94736b5e2174f3cf1adc9125d375ec28d454bea',
  ],
  [
    'mcs2022-coppe_world.csv',
    'https://www.sciencebase.gov/catalog/file/get/61ead310d34e8b818ad9f3a5?f=__disk__94%2Fb5%2Fc0%2F94b5c07fa9a65abc3f2702923117944a9e534372',
  ],
  [
    'mcs2022-lithi_world.csv',
    'https://www.sciencebase.gov/catalog/file/get/61ead34ad34e8b818ad9f3d3?f=__disk__29%2F43%2Ffe%2F2943fe1b4a84d571b20f9812aeefaf301bb1030b',
  ],
  [
    'mcs2022-cobal_world.csv',
    'https://www.sciencebase.gov/catalog/file/get/61ead30dd34e8b818ad9f3a3?f=__disk__d9%2F4f%2Fde%2Fd94fde4375fc14e1dc3954617d81c5f687c2428b',
  ],
  [
    'mcs2022-graph_world.csv',
    'https://www.sciencebase.gov/catalog/file/get/61ead326d34e8b818ad9f3b9?f=__disk__aa%2F07%2F84%2Faa0784f645d91be2a8c888002889136dab6b4e26',
  ],
  [
    'mcs2022-raree_world.csv',
    'https://www.sciencebase.gov/catalog/file/get/61ead375d34e8b818ad9f3f5?f=__disk__64%2Fb9%2Fb7%2F64b9b72874dc4dc61abba87c5a1622894caa6bef',
  ],
  [
    'mcs2024-coppe_world.csv',
    'https://www.sciencebase.gov/catalog/file/get/65b7d77ed34e36a39045b4b2?f=__disk__8c%2Fff%2Ffe%2F8cfffe4fdfd633b38adfc6bb075d142e8a0df209',
  ],
  [
    'mcs2024-graph_world.csv',
    'https://www.sciencebase.gov/catalog/file/get/65b7d7b8d34e36a39045b4ca?f=__disk__37%2Fb2%2Fb8%2F37b2b8c821ff2150bb7a55113d8850723d2744d1',
  ],
  [
    'mcs2024-raree_world.csv',
    'https://www.sciencebase.gov/catalog/file/get/65b7d85dd34e36a39045b50b?f=__disk__b3%2F8d%2Ffa%2Fb38dfa5410cb0e30a4d24c4077a46c9d7e347511',
  ],
  [
    'mcs2024-cobal_world.csv',
    'https://www.sciencebase.gov/catalog/file/get/65b7d778d34e36a39045b4af?f=__disk__bb%2F98%2Fbc%2Fbb98bcc2f21d7863294692d7131ee7971aaa1022',
  ],
  [
    'mcs2024-lithi_world.csv',
    'https://www.sciencebase.gov/catalog/file/get/65b7d7ffd34e36a39045b4e8?f=__disk__17%2Fd7%2F94%2F17d7941de79f0eb78f7ff5516394886dc17934b0',
  ],
  [
    'mcs2024-nicke_world.csv',
    'https://www.sciencebase.gov/catalog/file/get/65b7d826d34e36a39045b4f6?f=__disk__43%2F1c%2Fad%2F431cad0cd5729a4590aec91210d8b7f06acca5c1',
  ],
]
const metals: Record<string, string> = {
  cobal: 'cobalt',
  coppe: 'copper',
  raree: 'rareEarth',
  lithi: 'lithium',
  graph: 'graphite',
  nicke: 'nickel',
}
for (const [file, url] of files) {
  const first = +file.slice(3, 7) - 2
  for (const [src, name, t, a, b] of csv(get(file, url))) {
    if (src === 'Source' || !name) continue
    const key = t.startsWith('Refinery') ? 'refCopper' : metals[file.slice(8, 13)]
    if (!key) throw Error(file)
    for (const [offset, num] of [a, b].entries())
      mineral({ name, year: first + offset, num, key, scale: /copper/i.test(key) ? 1 : 1000 })
  }
}
for (const [chapter, section, , name, stat, t, u, year, num] of csv(
  get(
    'mcs.csv',
    'https://www.sciencebase.gov/catalog/file/get/69837e43b66b01367d7ec7c7?f=__disk__d3%2Fac%2F84%2Fd3ac8466552946c5e8caa2c2c6338d9e1aff655d',
  ),
)) {
  if (!section?.startsWith('World') || +year !== 2024 || stat !== 'Production') continue
  const key = metals[chapter.replaceAll(' ', '').slice(0, 5).toLowerCase()]
  if (!key || !['COBALT', 'COPPER', 'RARE EARTHS', 'NICKEL', 'GRAPHITE (NATURAL)', 'LITHIUM'].includes(chapter)) continue
  mineral({
    name,
    year: 2024,
    key: t.startsWith('Refinery') ? 'refCopper' : key,
    num,
    scale: u === 'thousand metric tons' ? 1 : 1000,
  })
}
for (const c of csv(
  get(
    'mine.csv',
    'https://www.sciencebase.gov/catalog/file/get/6a8490171ba49b3133cd8055?f=__disk__dc%2Fde%2Fe2%2Fdcdee2cc3de8311e6245db9cb11b1d09459a8065',
  ),
)) {
  if (c[17] !== 'Metric tons') continue
  const key =
    c[5] === 'Cobalt' && c[7] === 'Refinery' && c[11] === 'Co content'
      ? 'refCobalt'
      : c[5] === 'Uranium' && c[7] === 'Mine' && c[11] === 'U content'
        ? 'uranium'
        : null
  if (key) mineral({ key, name: c[4], year: +c[13], num: c[16], scale: 1000 })
}
for (const [id, h] of Object.entries(history))
  for (const [y, r] of Object.entries(h)) {
    const prev = h[+y - 1]
    if (r.reactorGW != null && prev?.reactorGW != null) r.nuclearDelta = +(r.reactorGW - prev.reactorGW).toFixed(6)
    if (r.reactors != null && r.power > 0) r.nuclearShare = (r.reactors * 100) / r.power
    if (id !== 'WLD' && r.gas > 0) r.gasRatio = (((r.gasIn ?? 0) - (r.gasOut ?? 0)) * 100) / r.gas
  }
const archive = get(release.split('/').at(-1)!, release)
const countries = new Map(
  execFileSync('unzip', ['-p', archive, 'country_codes_V202601.csv'], { encoding: 'utf8' })
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((l) => [l.split(',')[0], l.split(',').at(-1)!]),
)

const headings = new Set(
  (Object.keys(products) as Product[]).filter((k) => !materialProducts.includes(k)).map((k) => k.slice(0, 4)),
)
const chips = new Set<string>(sectors.semiconductors.goods)
function record({ id, peer, code, side, v }: { id: string; peer: string; code: Product; side: keyof Market; v: number }) {
  const book = (trade[id] ??= {})
  const m: Market = (book[code] ??= { imports: [], exports: [] })
  const match = m[side].find(([p]) => p === peer)
  if (match) match[1] += v
  else m[side].push([peer, v])
}
for (let year = 2022; year <= productYear; year++) {
  const child = spawn('unzip', ['-p', archive, 'BACI_HS22_Y' + year + '_V202601.csv'])
  const done = new Promise<void>((ok, fail) => {
    child.on('close', (code) => (code === 0 ? ok() : fail(Error('BACI archive error'))))
    child.on('error', fail)
  })
  for await (const l of createInterface({ input: child.stdout, crlfDelay: Infinity })) {
    const [, i, j, k, n] = l.split(',')
    if (!headings.has(k.slice(0, 4))) continue
    const a = countries.get(i),
      b = countries.get(j),
      v = Math.round(+n * 1000)
    if (!a || !b || !Number.isFinite(v)) throw Error(l)
    for (const code of [k.slice(0, 4), k] as Product[]) {
      if (!Object.hasOwn(products, code)) continue
      if (chips.has(code)) put({ id: a, year, key: code, v })
      if (year !== productYear) continue
      record({ id: a, peer: b, code, side: 'exports', v })
      record({ id: b, peer: a, code, side: 'imports', v })
      record({ id: 'WLD', peer: a, code, side: 'exports', v })
      record({ id: 'WLD', peer: b, code, side: 'imports', v })
    }
  }
  await done
}
for (const markets of Object.values(trade))
  for (const m of Object.values(markets)) for (const rows of [m.imports, m.exports]) rows.sort((a, b) => b[1] - a[1])
for (const [slug, s] of Object.entries(sectors)) {
  if (materialSectors.some((k) => k === slug)) continue
  for (const m of s.metrics) if (m !== 'gasRatio' && history.WLD[energyYear][m] == null) throw Error(m)
  for (const c of s.goods) if (!trade.WLD[c]?.exports.length) throw Error(c)
}
writeFileSync('src/data/atlas/sectors.json.gz', gzipSync(JSON.stringify({ history, trade }), { level: 9 }))
console.log(history.WLD[energyYear])
