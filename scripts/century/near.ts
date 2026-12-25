import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import iso from 'i18n-iso-countries'

/**
 * The pairs of countries that share a border or lie within 240 kilometres of each other, and those that touch, measured on Natural Earth's 1:50 million map.
 * node --experimental-strip-types scripts/century/near.ts <folder>: writes borders.csv (both directions) and near.csv there, for panel.py and pairs.py.
 */
const folder = process.argv[2]
const kept = new Set((JSON.parse(readFileSync('src/data/century/starts/2025.json', 'utf8')) as { countries: { iso3: string }[] }).countries.map((country) => country.iso3))
const map = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8')) as Topology<{ countries: GeometryCollection<{ name: string }> }>
type Point = [number, number, number]
const points = new Map<string, Point[]>()
const byName: Record<string, string> = { Kosovo: 'XKX', Somaliland: 'SOM', 'N. Cyprus': 'CYP' }
for (const shape of feature(map, map.objects.countries).features) {
  const iso3 = byName[shape.properties.name] ?? iso.numericToAlpha3(String(shape.id ?? ''))
  if (!iso3 || !kept.has(iso3)) continue
  const rings = shape.geometry.type === 'Polygon' ? shape.geometry.coordinates : shape.geometry.type === 'MultiPolygon' ? shape.geometry.coordinates.flat() : []
  const found = points.get(iso3) ?? []
  for (const ring of rings) for (const [lon, lat] of ring) {
    const [x, y] = [(lon * Math.PI) / 180, (lat * Math.PI) / 180]
    found.push([Math.cos(y) * Math.cos(x), Math.cos(y) * Math.sin(x), Math.sin(y)])
  }
  points.set(iso3, found)
}
const missing = [...kept].filter((iso3) => !points.has(iso3))
if (missing.length > 0) console.log('not on the map:', missing.join(' '))
const names = [...points.keys()].sort()
const land: string[] = [], near: string[] = []
/** The squared distance through the Earth between points this many kilometres apart. */
const chord = (km: number): number => (2 * Math.sin(km / 6371 / 2)) ** 2
for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
  let least = 9
  for (const p of points.get(names[i])!) for (const q of points.get(names[j])!) {
    const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2
    if (d < least) least = d
  }
  // Neighbours share the very points of their border.
  if (least < chord(0.5)) land.push(`${names[i]},${names[j]}`)
  if (least < chord(240)) near.push(`${names[i]},${names[j]}`)
}
writeFileSync(`${folder}/borders.csv`, `a,b\n${land.flatMap((pair) => [pair, pair.split(',').reverse().join(',')]).join('\n')}\n`)
writeFileSync(`${folder}/near.csv`, `a,b\n${near.join('\n')}\n`)
console.log(names.length, 'countries,', land.length, 'pairs that touch,', near.length, 'within 240 km')
