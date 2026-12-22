import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { missing, reading, type Coordinate } from '../src/model/earth/field.ts'
import {
  type CoastalZone,
  type SalmonSite,
  type Port,
  type SeaGrids,
  type FarmLayer,
  blockKm2,
  marineCell,
  farmLayer,
  farmLabels,
  closestPort,
  coastPoint,
  surfaceDistance,
  siteUrl,
  portUrl,
  thermalLabel,
  farmAt,
} from '../src/model/resources/aquaculture.ts'
function json<T>(name: string): T {
  return JSON.parse(readFileSync(name, 'utf-8')) as T
}
function grid(key: FarmLayer) {
  const { url, width } = farmLayer(key)
  const file = gunzipSync(readFileSync('public' + url))
  assert.equal(file.byteLength, width * width)
  return new Uint16Array(file.buffer, file.byteOffset, file.byteLength / 2)
}
const zones = json<Record<string, CoastalZone>>('src/data/atlas/resources/aquaculture.json')
const sites = json<SalmonSite[]>('public' + siteUrl)
const ports = json<Port[]>('public' + portUrl)
const layers = {
  depth: grid('depth'),
  finfish: grid('finfish'),
  bivalves: grid('bivalves'),
  cold: grid('cold'),
  warm: grid('warm'),
} satisfies SeaGrids
const distance = grid('distance')

test('a marine block distinguishes missing coverage, a failed filter, and overlapping uses', () => {
  const point: Coordinate = [-180, 90]
  const grids = {
    depth: Uint16Array.of(76),
    finfish: Uint16Array.of(42 * 101),
    bivalves: Uint16Array.of(76 * 101 + 70),
    cold: Uint16Array.of(missing),
    warm: Uint16Array.of(156),
  }
  const result = marineCell({ point, grids })
  assert.equal(result.depth, 76)
  assert.deepEqual(result.finfish, { early: 42, kept: 0 })
  assert.deepEqual(result.bivalves, { early: 76, kept: 70 })
  assert.equal(result.cold, undefined)
  assert.equal(thermalLabel(result.warm), 'Jan -1.7 °C')
  assert.equal(marineCell({ point, grids: {} }).depth, undefined)
  assert.equal(coastPoint({ layer: 'finfish' }), undefined)
  assert.equal(closestPort({ ports: [], center: point }), undefined)
  assert.ok(surfaceDistance({ from: [179.9, 0], to: [-179.9, 0] }) < 23)
  assert.ok(
    Math.abs(blockKm2({ center: [0, 60], count: 100 }) / blockKm2({ center: [0, 0], count: 100 }) - 0.5) < 0.00001,
  )
})

test('all 685,760 displayed shelf blocks obey the archived constraints and retain true zeros', () => {
  let full = 0,
    depth = 0,
    fish = 0,
    bivalves = 0,
    oxygen = 0,
    food = 0,
    rawFish = 0,
    rawShell = 0
  let fishKm = 0,
    shellKm = 0
  const { depth: d, finfish: f, bivalves: b } = layers
  for (let row = 0; row < 2160; row++) {
    const km = blockKm2({ center: [0, 90 - (row + 0.5) / 12], count: 1 })
    for (let i = 4320 * row; i < 4320 * (row + 1); i++) {
      if (d[i] === missing) {
        if (f[i] !== missing || b[i] !== missing || distance[i] !== missing) assert.fail('Unmatched mask ' + i)
        continue
      }
      const water = d[i],
        o = Math.floor(f[i] / 101),
        c = Math.floor(b[i] / 101),
        n = f[i] % 101,
        s = b[i] % 101
      if (water > 100 || water < 1 || o > water || c > water || n > o || s > c || distance[i] === missing)
        assert.fail('Inconsistent coverage ' + i)
      full++
      depth += water
      oxygen += o
      food += c
      fish += Number(n > 0)
      bivalves += Number(s > 0)
      rawFish += n
      rawShell += s
      fishKm += n * km
      shellKm += s * km
    }
  }
  assert.deepEqual(
    { full, depth, fish, bivalves, oxygen, food, rawFish, rawShell },
    {
      full: 685760,
      depth: 55211646,
      fish: 215750,
      bivalves: 30853,
      oxygen: 55132153,
      food: 3933040,
      rawFish: 15639851,
      rawShell: 1950316,
    },
  )
  // Independent spherical approximation recovers published orders of magnitude.
  assert.equal((fishKm / 1e6).toFixed(1), '11.4')
  assert.equal((shellKm / 1e6).toFixed(1), '1.5')
})

test('OISST warm and cold monthly normals share coverage and month indices', () => {
  let count = 0
  const { cold, warm } = layers
  for (let i = 0; i < cold.length; i++) {
    if (cold[i] === missing) {
      if (warm[i] !== missing) assert.fail('Unlike masks')
      continue
    }
    if (warm[i] === missing || Math.floor(warm[i] / 12) < Math.floor(cold[i] / 12)) assert.fail('Reversed extremes')
    count++
  }
  assert.equal(count, 691150)
  const point = zones.PER.pins!.finfish as Coordinate
  const cell = marineCell({ point, grids: layers })
  assert.equal(thermalLabel(cell.cold), 'Oct 16.9 °C')
  assert.equal(thermalLabel(cell.warm), 'Feb 21.8 °C')
  assert.equal(cell.depth, 81)
  assert.deepEqual(cell.finfish, { early: 81, kept: 58 })
  assert.deepEqual(cell.bivalves, { early: 81, kept: 58 })
})

test('each of the eight public scales reads the corresponding real block at Eten', () => {
  const point = zones.PER.pins!.finfish as Coordinate
  const expected = {
    depth: 81,
    oxygen: 81,
    plankton: 81,
    finfish: 58,
    bivalves: 58,
    cold: 16.9,
    warm: 21.8,
    distance: 2,
  }
  const data = { ...layers, distance, oxygen: layers.finfish, plankton: layers.bivalves }
  for (const key of Object.keys(farmLabels) as FarmLayer[]) {
    const layer = farmLayer(key)
    const n = reading({ point, layer, data: data[key] })
    assert.ok(n != null && Math.abs(n - expected[key]) < 0.001, key)
    assert.ok(layer.stops.every(([v], i) => i === 0 || v > layer.stops[i - 1][0]))
    assert.ok(layer.credit.every((credit) => new URL(credit.href).protocol === 'https:'))
  }
})

test('historical study zones stay distinct from block arithmetic and unassigned waters', () => {
  const areas = Object.values(zones)
  assert.equal(areas.length, 152)
  assert.equal(new Set(areas.map((z) => z.key)).size, 152)
  assert.equal(zones.PER.finfish, 45675.2795521224)
  assert.equal(zones.PER.bivalves, 69472.1190551241)
  assert.equal(zones.NOR.bivalves, 11.7962919344452)
  assert.equal(zones.NOR.finfish, 14911.6112525589)
  assert.equal(zones.BOL, undefined)
  assert.equal(zones.SRB, undefined)
  for (const z of areas) {
    assert.ok(z.finfish >= 0 && z.finfish <= z.zone && z.bivalves >= 0 && z.bivalves <= z.zone)
  }
})

test('coastal anchors and distance raster agree with straight-line checks across 2,071 commercial ports', () => {
  assert.equal(ports.length, 2071)
  assert.equal(new Set(ports.map((r) => r.page)).size, 2071)
  let count = 0
  for (const [id, zone] of Object.entries(zones)) {
    for (const layer of ['depth', 'finfish', 'bivalves'] as const) {
      const lonlat = zone.pins?.[layer]
      if (!lonlat) continue
      const point = coastPoint({ zone, layer })!
      assert.deepEqual(point, lonlat)
      const block = marineCell({ point, grids: layers })
      assert.ok(block.depth && (layer === 'depth' || block[layer]?.kept), id)
      assert.ok(
        ports.some((p) => p.country === id && surfaceDistance({ from: point, to: p.point }) <= 60.001),
        id,
      )
      const nearest = closestPort({ ports, center: block.center })!
      assert.equal(Math.round(nearest.km), distance[block.index], id)
      count++
    }
  }
  assert.equal(count, 149 + 145 + 91)
  assert.equal(closestPort({ ports, center: coastPoint({ zone: zones.PER, layer: 'finfish' })! })?.port.name, 'Eten')
})

test('Norwegian permit coordinates are unique by site, separate from the coarser display block and stripped of holder data', () => {
  assert.equal(sites.length, 957)
  assert.equal(new Set(sites.map((r) => r.id)).size, 957)
  assert.equal(new Set(sites.map((r) => r.county)).size, 8)
  const groups = { kept: 0, depth: 0, other: 0, oxygen: 0 }
  let overlaps = 0
  for (const site of sites) {
    assert.deepEqual(Object.keys(site).sort(), ['area', 'cap', 'county', 'id', 'municipality', 'name', 'point', 'sample'])
    assert.ok(site.cap > 0)
    const cell = marineCell({ point: site.point, grids: layers })
    if (cell.finfish?.kept) overlaps++
    groups[site.sample]++
  }
  assert.deepEqual(groups, { kept: 61, depth: 304, other: 592, oxygen: 0 })
  assert.equal(overlaps, 165)
  const at = farmAt({ sites, point: [8.521533, 63.7813] })!
  assert.equal(at.km, 0)
  assert.equal(at.site.name, 'Rataren')
  assert.equal(at.site.cap, 10920)
  assert.equal(at.site.sample, 'other')
  assert.equal(sites.find((s) => s.id === '36257')!.sample, 'kept')
  assert.equal(farmAt({ sites, point: [0, 0] }), undefined)
})

test('salmon and trout costs reconcile to published annual totals and 75 anonymised company observations', () => {
  const data = json<{
    annual: Record<string, number[]>
    bands: { average: number; firms: number; harvest: number }[]
    firms: number[]
  }>('src/data/atlas/resources/salmon-costs.json')
  assert.deepEqual(data.annual.Total, [64.68, 64.64, 61.79])
  assert.deepEqual(data.annual.Feed, [25.89, 25.67, 25.23])
  for (let i = 0; i < 3; i++) {
    const sum = Object.entries(data.annual).reduce(
      (s, [key, v]) => s + (['Before slaughter', 'Total'].includes(key) ? 0 : v[i]),
      0,
    )
    assert.ok(Math.abs(sum - data.annual.Total[i]) < 0.025)
  }
  assert.equal(data.firms.length, 75)
  assert.equal(data.firms[0], 26.73)
  assert.equal(data.firms.at(-1), 105.3)
  assert.deepEqual(
    data.bands.map((r) => r.harvest),
    [3, 62.5, 11.7, 22.7],
  )
  assert.deepEqual(
    data.bands.map((r) => r.firms),
    [9, 24, 15, 27],
  )
  assert.deepEqual(
    data.bands.map((r) => r.firms),
    [0, 50, 60, 70].map((n, i) => data.firms.filter((v) => v >= n && v < [50, 60, 70, Infinity][i]).length),
  )
})
