import { geoCentroid, geoEqualEarth, geoPath, geoGraticule } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-110m.json'
import type { Location } from './format.ts'

const topology = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const surface = feature(topology, topology.objects.countries)
surface.features = surface.features.filter((s) => s.id !== '010')
const projection = geoEqualEarth().fitExtent(
  [
    [6, 7],
    [914, 403],
  ],
  surface,
)
const path = geoPath(projection).digits(1)
export const land = surface.features.map((s) => ({ id: String(s.id ?? s.properties.name), name: s.properties.name, d: path(s) ?? '' }))
// Separate French Guiana from the France multipolygon for independent physical reporting.
export const reportingAreas = surface.features.flatMap((s, i) => {
  if (s.id !== '250' || s.geometry.type !== 'MultiPolygon') return [land[i]]
  const pieces = s.geometry.coordinates.map((coordinates): GeoJSON.Polygon => ({ type: 'Polygon', coordinates }))
  const west = pieces.filter((p) => geoCentroid(p)[0] < -40)
  return [
    {
      ...land[i],
      d: pieces
        .filter((p) => !west.includes(p))
        .map((p) => path(p))
        .join(''),
    },
    { id: '254', name: 'French Guiana', d: west.map((p) => path(p)).join('') },
  ]
})
export const grid = path(geoGraticule().step([30, 20])()) ?? ''

export function markersFor<T extends Location>({ places, mappedIDs }: { places: T[]; mappedIDs: Set<string> }) {
  const points: { place: T; x: number; y: number; cx: number; cy: number }[] = []
  for (const place of places) {
    if (!place.point || (place.numeric && mappedIDs.has(place.numeric))) continue
    const center = projection(place.point)
    if (!center) continue
    const [cx, cy] = center
    let x = cx,
      y = cy
    // Separate neighbours in screen space while retaining their geographic anchors.
    for (let step = 1; step < 150 && points.some((p) => Math.hypot(x - p.x, y - p.y) < 7.2); step++) {
      x = cx + Math.cos(step * 2.4) * 3 * Math.sqrt(step)
      y = cy + Math.sin(step * 2.4) * 3 * Math.sqrt(step)
    }
    points.push({ place, x, y, cx, cy })
  }
  return points
}
