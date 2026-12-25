import { useEffect, useMemo, useState } from 'react'
import { geoEqualEarth, geoGraticule, geoOrthographic, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { FeatureCollection, Geometry } from 'geojson'
import type { GeometryCollection, Topology } from 'topojson-specification'
import world from 'world-atlas/countries-110m.json'

const topology = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
/** Every country but Antarctica, which nobody's life score stands for. */
const shapes = (feature(topology, topology.objects.countries) as FeatureCollection<Geometry, { name: string }>).features.filter((shape) => String(shape.id) !== '010')
const net = geoGraticule().step([30, 30])()
/** Land that nobody's life score stands for. */
const empty = '#e4e4de'
const flat = { wide: 480, high: 222 } as const, ball = 300

/**
 * The world of one year as a small still picture, flat or as a globe turned to a place: a colour for each country. It is drawn once the page runs, since its lines are
 * heavier than all the text around them; until then its box holds the place.
 */
export function World({ colours, turn = null, label }: {
  /** A colour by the numeric code of a country (ISO 3166). */ colours: Record<string, string>
  /** The longitude and latitude a globe faces. Without it the map is flat. */ turn?: [number, number] | null
  /** What the picture shows, for a reader who cannot see it. */ label: string
}) {
  const [ready, setReady] = useState(false)
  useEffect(() => { setReady(true) }, [])
  const [wide, high] = turn === null ? [flat.wide, flat.high] : [ball, ball], [longitude, latitude] = turn ?? [0, 0], round = turn !== null
  const path = useMemo(() => {
    const projection = round ? geoOrthographic().clipAngle(90).rotate([-longitude, -latitude]) : geoEqualEarth().rotate([-11, 0])
    projection.fitExtent([[2, 2], [wide - 2, high - 2]], round ? { type: 'Sphere' } : { type: 'FeatureCollection', features: shapes })
    return geoPath(projection).digits(1)
  }, [round, longitude, latitude, wide, high])
  /** The countries of one colour are one shape. */
  const drawn = useMemo(() => {
    const parts = new Map<string, string>()
    if (ready) for (const shape of shapes) { const color = colours[String(shape.id)] ?? empty, line = path(shape); if (line !== null) parts.set(color, `${parts.get(color) ?? ''}${line}`) }
    return [...parts]
  }, [ready, colours, path])
  return (
    <svg className="world" viewBox={`0 0 ${wide} ${high}`} role="img" aria-label={label}>
      {round && <circle className="sea" cx={ball / 2} cy={ball / 2} r={ball / 2 - 2} />}
      {round && ready && <path className="net" d={path(net) ?? ''} />}
      {drawn.map(([color, line]) => <path key={color} d={line} style={{ fill: color }} />)}
      {round && <circle className="rim" cx={ball / 2} cy={ball / 2} r={ball / 2 - 2} />}
    </svg>
  )
}
