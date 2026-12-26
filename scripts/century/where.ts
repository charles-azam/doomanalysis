import { gunzipSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'
import observations from '../../src/data/atlas/observations.json' with { type: 'json' }
import { loadSetup } from '../../src/model/century/load.ts'

/**
 * Where people live: the yearly temperature of each country averaged over its people and not its land, and the share of them under five metres.
 * From the maps of the atlas: people in 2020 (GHS-POP R2023A), ground (ETOPO 2022), both on cells of 5′, and temperature (CRU TS 4.10) on cells of 30′. Outlines: Natural Earth, 1:10 million.
 * The ground is the mean of a cell some 9 km wide, so a low town beside a hill is missed. Writes src/data/century/where.json.
 * node --experimental-strip-types scripts/century/where.ts
 */
const wide = 4320, tall = 2160, none = 65535
const grid = (path: string): Uint16Array => { const raw = gunzipSync(readFileSync(path)); return new Uint16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2) }
const density = grid('public/atlas/society/density.bin'), ground = grid('public/atlas/earth/elevation.bin'), warmth = grid('public/atlas/earth/weather/tmp-91.bin')

// Which country each cell belongs to: the crossings of every outline with the middle of every row, by the even-odd rule.
type Ring = [number, number][]
type Shape = { id?: string; properties: { name: string }; geometry: { type: 'Polygon'; coordinates: Ring[] } | { type: 'MultiPolygon'; coordinates: Ring[][] } }
const topology = JSON.parse(readFileSync('node_modules/world-atlas/countries-10m.json', 'utf8')) as Parameters<typeof feature>[0], shapes = (feature(topology, topology.objects.countries) as unknown as { features: Shape[] }).features
const setup = loadSetup({ from: 2025 }), numbered = new Map(observations.rows.map((row) => [row.numeric, row.id])), byName = new Map([['Kosovo', 'XKX'], ['Taiwan', 'TWN']])
const ids = setup.start.countries.map(({ iso3 }) => iso3), owner = new Int16Array(wide * tall).fill(-1)
for (const shape of shapes) {
  const k = ids.indexOf(byName.get(shape.properties.name) ?? numbered.get(String(shape.id ?? '').padStart(3, '0')) ?? '')
  if (k < 0) continue
  const crossings = new Map<number, number[]>(), rings = shape.geometry.type === 'Polygon' ? shape.geometry.coordinates : shape.geometry.coordinates.flat()
  for (const ring of rings) for (let at = 1; at < ring.length; at++) {
    const [[x1, y1], [x2, y2]] = [ring[at - 1], ring[at]], [low, high] = [Math.min(y1, y2), Math.max(y1, y2)]
    for (let row = Math.max(0, Math.ceil((90 - high) * 12 - 0.5)); row < tall && 90 - (row + 0.5) / 12 > low; row++) {
      const y = 90 - (row + 0.5) / 12
      if (y > high) continue
      crossings.set(row, [...(crossings.get(row) ?? []), x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)])
    }
  }
  for (const [row, all] of crossings) { all.sort((a, b) => a - b); for (let at = 0; at + 1 < all.length; at += 2) for (let col = Math.max(0, Math.ceil((all[at] + 180) * 12 - 0.5)); col < wide && (col + 0.5) / 12 - 180 <= all[at + 1]; col++) owner[row * wide + col] = k }
}
// People on a coast whose cell has its middle in the sea go to the country next to it.
for (let round = 0; round < 3; round++) {
  const added: [number, number][] = []
  for (let at = wide; at < owner.length - wide; at++) if (owner[at] < 0 && density[at] !== none && density[at] > 0) { const beside = [at - 1, at + 1, at - wide, at + wide].map((cell) => owner[cell]).find((k) => k >= 0); if (beside !== undefined) added.push([at, beside]) }
  for (const [at, k] of added) owner[at] = k
}
const sums = ids.map(() => ({ people: 0, heat: 0, warm: 0, five: 0, ten: 0 }))
for (let at = 0; at < owner.length; at++) {
  if (owner[at] < 0 || density[at] === none || density[at] === 0) continue
  const row = Math.floor(at / wide), col = at % wide, area = (111.32 / 12) ** 2 * Math.cos(((90 - (row + 0.5) / 12) * Math.PI) / 180), people = Math.expm1(density[at] / 3000) * area, sum = sums[owner[at]]
  const heat = warmth[Math.floor(row / 6) * 720 + Math.floor(col / 6)], height = ground[at] === none ? null : ground[at] - 12000
  sum.people += people
  if (heat !== none) { sum.heat += (people * (heat - 10000)) / 100; sum.warm += people }
  if (height !== null && height < 5) sum.five += people
  if (height !== null && height < 10) sum.ten += people
}
const out = Object.fromEntries(ids.flatMap((iso3, k) => { const sum = sums[k]; return sum.people === 0 ? [] : [[iso3, { heat: sum.warm === 0 ? null : Number((sum.heat / sum.warm).toFixed(2)), low: Number((sum.five / sum.people).toFixed(4)), people: Math.round(sum.people / 1000) }]] }))
if (process.argv.includes('--write')) writeFileSync('src/data/century/where.json', `${JSON.stringify({ what: 'Yearly temperature where the people of a country live, the share of them under five metres, and thousands of people in 2020.', source: { title: 'GHS-POP R2023A, ETOPO 2022 and CRU TS 4.10, on the maps of the atlas', publisher: 'European Commission; NOAA; University of East Anglia', licence: 'CC BY 4.0; public domain; ODbL 1.0', url: 'https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE' }, countries: out })}\n`)
console.log('people', (sums.reduce((sum, row) => sum + row.people, 0) / 1e9).toFixed(2), 'billion; under 5 m', (sums.reduce((sum, row) => sum + row.five, 0) / 1e6).toFixed(0), 'million; under 10 m', (sums.reduce((sum, row) => sum + row.ten, 0) / 1e6).toFixed(0), 'million; no country found for', ids.filter((iso3) => !out[iso3]).join(' '))
for (const iso3 of ['CHN', 'IND', 'USA', 'RUS', 'GHA', 'NOR', 'DEU', 'PAK', 'NGA', 'BGD', 'VNM', 'NLD', 'EGY', 'IDN', 'MDV']) console.log(iso3, out[iso3], 'land', setup.goods.temperature[iso3])
