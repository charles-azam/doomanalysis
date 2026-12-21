import { geoAzimuthalEqualArea, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import geography from 'world-atlas/countries-50m.json' with { type: 'json' }
import type { Area, SilcData } from '../../../model/relations/europe.ts'
import { archiveText } from '../../../model/relations/files.ts'

// Project the regional land layer at build time. Keep split territories as
// separate paths and leave unassigned parts of the map uncoloured.
export function GET() {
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
  const data = JSON.parse(archiveText('silc')) as Omit<SilcData, 'shapes'>
  return Response.json({ ...data, shapes })
}
