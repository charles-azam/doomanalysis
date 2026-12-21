import { geoAzimuthalEqualArea, geoCentroid, geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-50m.json' with { type: 'json' }
import type { City, CityRow } from './cities.ts'

const topology = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const countries = feature(topology, topology.objects.countries).features
export const width = 960,
  height = 550
export type Camera = { x: number; y: number; k: number }
export const initial = { x: width / 2, y: height / 2, k: 1 }
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
export function within({ x, y, k }: Camera): Camera {
  const w = width / (2 * k),
    h = height / (2 * k)
  return { x: clamp(x, w, width - w), y: clamp(y, h, height - h), k }
}
type Point = [number, number]

// Keep a fixed country frame for all dates. Use named centres rather than
// national bounds, which include non-contiguous statistical geographies.
export function cityBase({ cities, numeric }: { cities: City[]; numeric?: string }) {
  const global = !numeric || !cities.length
  const projection = global
    ? geoNaturalEarth1().fitExtent(
        [
          [8, 8],
          [width - 8, height - 8],
        ],
        { type: 'Sphere' },
      )
    : geoAzimuthalEqualArea().clipAngle(110)
  if (!global) {
    const points = cities.map((c): Point => {
      const last = c.samples[c.samples.length - 1]
      return [last[3] / 10000, last[4] / 10000]
    })
    const [lon, lat] = geoCentroid({ type: 'MultiPoint', coordinates: points })
    projection.rotate([-lon, -lat]).translate([0, 0]).scale(1)
    let left = Infinity,
      top = Infinity,
      right = -Infinity,
      bottom = -Infinity
    for (const city of cities) {
      for (const s of city.samples) {
        const [x, y] = projection([s[3] / 10000, s[4] / 10000])!
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
    }
    const k = Math.min(30000, (width - 156) / (right - left || 0.001), (height - 136) / (bottom - top || 0.001))
    projection
      .scale(k)
      .translate([(width - k * (left + right)) / 2, (height - k * (top + bottom)) / 2])
      .clipExtent([
        [0, 0],
        [width, height],
      ])
  }
  const path = geoPath(projection).digits(2)
  const lands: string[] = []
  let home = ''
  for (const f of countries) {
    const d = path(f)
    if (!d) continue
    lands.push(d)
    if ((f.properties.name === 'Kosovo' ? 'XKX' : String(f.id)) === numeric) home = d
  }
  const sphere = global ? (path({ type: 'Sphere' }) ?? '') : ''
  // The number of people represented by a square unit of circle area
  // remains fixed across all years within a view.
  const largest = cities.reduce((maximum, c) => Math.max(maximum, ...c.samples.map((s) => s[0])), 1)
  const scale = (global ? 18 : cities.length > 500 ? 23 : 31) / Math.sqrt(largest)
  const reference = global ? 10000000 : largest > 5000000 ? 1000000 : largest > 500000 ? 500000 : 100000
  return { lands: lands.join(''), home, sphere, projection, scale, reference, global }
}

export function citySize({ n, scale, zoom }: { n: number; scale: number; zoom: number }) {
  return Math.sqrt(n * zoom) * scale
}

export function cityThreshold({ global, zoom }: { global: boolean; zoom: number }) {
  return global && zoom < 2 ? 1000000 : global && zoom < 4 ? 250000 : 50000
}

export type Dot = { row: CityRow; x: number; y: number; r: number }
type Box = { x: number; y: number; w: number; h: number }
const overlap = (a: Box, b: Box) => Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h

// Labels are annotations only. Names, including long and repeated ones,
// remain available in full in the searchable list and readout.
export function annotations({ dots, focus, compact }: { dots: Dot[]; focus: number; compact: boolean }) {
  const placed: Box[] = []
  const result: { id: number; x: number; y: number; label: string; active: boolean }[] = []
  const ranked = dots.slice().sort((a, b) => b.r - a.r)
  const chosen = ranked.find((d) => d.row.city.id === focus)
  const candidates = chosen ? [chosen, ...ranked.slice(0, 32).filter((d) => d !== chosen)] : ranked.slice(0, 32)
  const size = compact ? 31 : 22
  for (const dot of candidates) {
    const { x, y, r, row } = dot
    const label = row.city.name
    if (label.length > 24) continue
    const active = row.city.id === focus
    const w = Array.from(label).length * size * 0.52 + 11,
      h = size * 1.14
    const gap = r + 6
    const positions = [
      { x: x + gap + w / 2, y, w, h },
      { x: x - gap - w / 2, y, w, h },
      { x, y: y - gap - h / 2, w, h },
      { x, y: y + gap + h / 2, w, h },
    ]
    const next = positions.find((b) => {
      if (b.x - w / 2 < 5 || b.x + w / 2 > width - 5 || b.y - h / 2 < 4 || b.y + h / 2 > height - 4) return false
      if (placed.some((prev) => overlap(prev, b))) return false
      return (
        active || !ranked.slice(0, 40).some((o) => o !== dot && overlap(b, { x: o.x, y: o.y, w: o.r * 2, h: o.r * 2 }))
      )
    })
    if (!next) continue
    placed.push(next)
    result.push({ id: row.city.id, x: next.x, y: next.y, label, active })
    if (placed.length >= (compact ? 5 : 10)) break
  }
  return { size, labels: result }
}
