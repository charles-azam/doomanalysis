import { geoAzimuthalEqualArea, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import geography from 'world-atlas/countries-50m.json' with { type: 'json' }
export type Area = { name: string; numeric: string; d: string; center: [number, number]; area: number }
export function europeShapes() {
  const geo = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
  const land = feature(geo, geo.objects.countries)
  const projection = geoAzimuthalEqualArea()
    .rotate([-13, -53])
    .translate([320, 245])
    .scale(710)
    .clipExtent([
      [0, 0],
      [640, 490],
    ])
  const path = geoPath(projection).digits(1)
  const shapes: Area[] = []
  for (const f of land.features) {
    const d = path(f)
    if (!d) continue
    const name = f.properties.name
    const numeric = name === 'Kosovo' ? 'XKX' : String(f.id ?? '')
    const [x, y] = path.centroid(f)
    shapes.push({ name, numeric, d, center: [Math.round(x), Math.round(y)], area: Math.round(path.area(f)) })
  }
  return shapes
}
