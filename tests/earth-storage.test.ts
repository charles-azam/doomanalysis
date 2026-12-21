import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { GET } from '../src/pages/atlas/earth/storage/plants.json.ts'
import { changePlace } from '../src/model/atlas-sections.ts'
import {
  storageRoot,
  massHistory,
  monthMean,
  calendarPeers,
  storageLayer,
  depth,
  coverage,
  fill,
  reservoirDates,
  reservoirMonth,
  reservoirHistory,
  maxReservoirId,
  blockWidth,
  selectedSite,
  nameKey,
  medianValue,
  type Aquifer,
  type WaterMass,
  type ReservoirIndex,
  type Period,
} from '../src/model/earth/storage.ts'

function read<T>(path: string): T {
  return JSON.parse(readFileSync('public' + storageRoot + path + '.json', 'utf8'))
}
function binary(path: string) {
  const bytes = gunzipSync(readFileSync('public' + storageRoot + path + '.bin'))
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
}
const blocks = new Map<number, Float32Array>()
function block(site: number) {
  const key = Math.floor(site / blockWidth)
  const ready = blocks.get(key)
  if (ready) return ready
  const data = new Float32Array(binary('reservoirs/h' + key))
  assert.equal(data.length, blockWidth * 240 * 3)
  blocks.set(key, data)
  return data
}
const mass = read<WaterMass>('mass'),
  locations = read<ReservoirIndex>('reservoirs/locations')
const aquifers = read<Omit<Aquifer, 'idx'>[]>('aquifers').map((s, idx) => ({ ...s, idx }))

test('Storage arithmetic keeps missing windows, empty months, and real zeros distinct', () => {
  const periods: Period[] = [
    ['2004-01-16', '2004-01-01', '2004-01-31'],
    ['2005-01-16', '2005-01-01', '2005-01-31'],
    ['2010-01-16', '2010-01-01', '2010-01-31'],
    ['2012-02-15', '2012-02-01', '2012-02-29'],
  ]
  const record = { area: 550000, land: 500000, mm: [-10, 20, 5, 0] }
  const seasonal = massHistory({ record, periods, reference: { mode: 'season', unit: 'volume' } })
  assert.deepEqual(
    seasonal.map((d) => d.value),
    [-7.5, 7.5, 0, undefined],
  )
  assert.equal(calendarPeers({ data: seasonal, index: 2 }).median, 0)
  assert.equal(calendarPeers({ data: seasonal, index: 3 }).median, undefined)
  assert.equal(medianValue([8, 1, 7, 5]), 6)
  assert.equal(massHistory({ record, periods, reference: { mode: 'mean', unit: 'mm' } })[3].value, 0)
  const layer = storageLayer({ mode: 'mean', unit: 'mm', stamp: periods[0][0], values: { 9: 0 } })
  assert.equal(layer.decode!(9), 0)
  assert.ok(Number.isNaN(layer.decode!(65535)))
})

test('All 125 mapped basins pass the area mask and preserve each satellite interval', () => {
  const { periods, basins } = mass
  assert.equal(periods.length, 262)
  assert.deepEqual(periods[0], ['2002-04-18', '2002-04-05', '2002-04-30'])
  assert.deepEqual(periods.at(-1), ['2026-10-16', '2026-10-01', '2026-10-31'])
  const repeated: string[] = []
  periods.forEach(([mid, first, last], i) => {
    assert.ok(mid >= first && mid <= last && (!i || mid > periods[i - 1][0]))
    if (i && mid.slice(0, 7) === periods[i - 1][0].slice(0, 7)) repeated.push(mid.slice(0, 7))
  })
  assert.deepEqual(repeated, ['2011-10', '2015-04'])
  const grid = new Uint16Array(binary('basins'))
  assert.equal(grid.length, 4320 * 2160)
  const keys = Object.keys(basins).map(Number)
  assert.equal(keys.length, 125)
  const seen = new Set<number>()
  for (const v of grid) if (v !== 65535) seen.add(v)
  assert.deepEqual(seen, new Set(keys))
  const baseline = periods.flatMap(([t], i) => (t >= '2004' && t < '2010' ? [i] : []))
  assert.equal(baseline.length, 72)
  for (const record of Object.values(basins)) {
    assert.ok(record.land >= 200000 && record.land >= record.area * 0.9 && record.area >= record.land)
    assert.equal(record.mm.length, 262)
    assert.ok(record.mm.every(Number.isFinite))
    const bias = baseline.reduce((n, i) => n + record.mm[i], 0) / 72
    assert.ok(Math.abs(bias) < 0.00015)
    assert.ok(monthMean({ periods, mm: record.mm }).every(Number.isFinite))
  }
  assert.equal(basins[4018], undefined)
})

test('Nile volume uses only the matched land, with a choice of two explicit baselines', () => {
  const { periods, basins } = mass,
    record = basins[7003]
  assert.equal(record.land, 3081157.37)
  assert.equal(record.mm.at(-1), 150.532)
  const seasonal = massHistory({ periods, record, reference: { mode: 'season', unit: 'volume' } }).at(-1)!.value!
  assert.ok(Math.abs(seasonal - 344.29) < 0.01)
  assert.ok(Math.abs(monthMean({ periods, mm: record.mm })[9]! - 38.792) < 0.001)
})
test('Percent packing retains independent interpolation and impoundment flags', () => {
  assert.equal(fill(65535), undefined)
  assert.equal(fill(-1), undefined)
  assert.equal(fill(40004), undefined)
  assert.deepEqual(fill(0), { pct: 0, initial: false, interpolated: false })
  assert.deepEqual(fill(10001), { pct: 0, initial: false, interpolated: true })
  assert.deepEqual(fill(30002), { pct: 100, initial: true, interpolated: false })
  assert.deepEqual(fill(40003), { pct: 100, initial: true, interpolated: true })
  assert.equal(reservoirMonth({ site: 1, month: 7 }), undefined)
})
test('Reconcile every public reservoir month between map and site histories', () => {
  assert.equal(Object.keys(locations).length, 7189)
  assert.equal(
    Object.keys(locations).filter(
      (k) => locations[k].register && Math.abs(locations[k].register! - locations[k].reference) > 0.0001,
    ).length,
    1991,
  )
  assert.equal(new Set(Object.values(locations).flatMap((s) => s.iso)).size, 143)
  const records = Array.from({ length: 20 }, (_, i) => new Uint16Array(binary('reservoirs/' + (1999 + i))))
  const width = maxReservoirId + 1
  for (const row of records) assert.equal(row.length, width * 12)
  let n = 0,
    interpolated = 0,
    initial = 0,
    full = 0
  for (let idx = 0; idx < width; idx++) {
    const site = locations[idx]
    const data = site ? block(idx) : undefined
    let months = 0
    for (let m = 0; m < 240; m++) {
      const code = records[Math.floor(m / 12)][(m % 12) * width + idx]
      if (!data) {
        assert.equal(code, 65535)
        continue
      }
      const k = ((idx % blockWidth) * 240 + m) * 3
      assert.equal(code, data[k])
      if (code === 65535) continue
      const result = fill(code)!
      assert.ok(result && Math.abs(result.pct - (data[k + 1] / site.reference) * 100) < 0.00502)
      assert.ok(data[k + 1] >= 0 && data[k + 2] >= 0)
      months++
      if (result.initial) initial++
      if (result.interpolated) interpolated++
    }
    if (months === 240) full++
    n += months
  }
  assert.deepEqual({ n, interpolated, initial, full }, { n: 1672326, interpolated: 589542, initial: 10622, full: 6674 })
})
test('Lake Nasser, Hoover and Three Gorges retain distinct denominators and missing years', () => {
  assert.deepEqual(locations[4478].iso, ['EGY', 'SDN'])
  assert.equal(locations[4478].reference, 162)
  const nasser = reservoirHistory({ data: block(4478), site: 4478 })
  const june = reservoirDates.indexOf('2006-06')
  assert.equal(nasser[june].value, 58.81)
  assert.ok(Math.abs(nasser[june].volume! - 95.27) < 0.01)
  assert.equal(nasser[239].value, 83.71)
  assert.equal(locations[610].register, 36.7)
  assert.equal(locations[610].reference, 34.06908024)
  const china = reservoirHistory({ data: block(5410), site: 5410 })
  assert.equal(china[0].value, undefined)
  assert.equal(coverage(china).available, 186)
  assert.equal(coverage(china).initial, 78)
  assert.ok(calendarPeers({ data: china, index: 239 }).peers.every((d) => !d.initial && d.value != null))
})
test('Each reservoir to power station link resolves to a site in the study territory', async () => {
  const pairs = (await GET().json()) as Record<string, [string, string, string][]>
  assert.equal(Object.keys(pairs).length, 2039)
  assert.equal(Object.values(pairs).flat().length, 2171)
  assert.ok(pairs[4478].some(([iso, id]) => iso === 'EGY' && id === 'GHR02685'))
})
test('Groundwater change uses matched systems, retains small samples and exposes the threshold discrepancy', () => {
  assert.equal(aquifers.length, 1693)
  assert.equal(new Set(aquifers.map((r) => r.name)).size, 1693)
  assert.equal(new Set(aquifers.flatMap((r) => r.iso)).size, 63)
  assert.equal(read<unknown[]>('aquifer-lines').length, 1693)
  assert.equal(aquifers.filter((r) => r.rate > 0.1).length, 616)
  assert.equal(aquifers.filter((r) => r.rate === 0.1).length, 2)
  assert.equal(aquifers.filter((r) => r.rate > 0.5).length, 210)
  assert.equal(aquifers.filter((r) => r.n < 10).length, 608)
  assert.equal(aquifers.filter((r) => r.n === 1).length, 112)
  assert.equal(aquifers.filter((r) => r.earlier != null).length, 542)
  assert.equal(aquifers.filter((r) => r.earlier != null && r.earlier > 0 && r.rate < 0).length, 85)
  const high = aquifers.find((a) => a.name === 'Central High Plains')!
  assert.equal(high.n, 1301)
  assert.ok(Math.abs(depth({ record: high, mode: 'acceleration' })! - 0.1669624) < 1e-6)
  const bangkok = selectedSite({ sites: aquifers, index: 1222, wanted: (s) => s.n, id: 'THA' })!
  assert.equal(bangkok.name, 'Bangkok Basin')
  assert.ok(bangkok.earlier! > 0 && bangkok.rate < 0)
  assert.equal(depth({ record: aquifers.find((r) => r.earlier == null)!, mode: 'acceleration' }), undefined)
  assert.equal(selectedSite({ sites: aquifers, index: 1222, wanted: (s) => s.n, id: 'XXX' }), undefined)
  assert.equal(nameKey('  Río Ñuble '), 'rio nuble')
})
test('Choosing another country keeps the current section and month and releases the old reservoir and aquifer views', () => {
  const url = new URL(
    'https://doomanalysis.com/planet/storage/?country=EGY&reservoir=4478&level=2006-06&reservoirView=1,0,0&aquiferView=1,0,0#reservoirs',
  )
  const next = changePlace({ url, id: 'CHN' })
  assert.equal(next.pathname + next.search + next.hash, '/planet/storage/?country=CHN&level=2006-06#reservoirs')
})
