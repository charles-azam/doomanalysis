import { useState } from 'react'
import { geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import geography from 'world-atlas/countries-110m.json'

const geo = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const land = feature(geo, geo.objects.countries)
land.features = land.features.filter((f) => String(f.id) !== '010')
const projection = geoNaturalEarth1().fitExtent(
  [
    [2, 2],
    [830, 376],
  ],
  land,
)
const path = geoPath(projection).digits(1)
const shapes = land.features.map((f) => ({
  key: String(f.properties?.name),
  numeric: f.properties?.name === 'Kosovo' ? 'XKX' : String(f.id),
  d: path(f) ?? '',
}))
const large = new Set(shapes.map((s) => s.numeric))
const palette = ['#d9ece7', '#aad4c8', '#6eb5a5', '#328c7e', '#06584f']
export type Mark = { id: string; point?: [number, number]; numeric: string; name: string; value?: number; label: string }
export function AtlasMap({
  marks,
  chosen,
  onPick,
  title,
}: {
  marks: Mark[]
  chosen: string
  onPick: (id: string) => void
  title: string
}) {
  const [hover, setHover] = useState<string>()
  const rows = new Map(marks.map((r) => [r.numeric, r]))
  const values = marks.flatMap((m) => (m.value == null ? [] : [m.value])).sort((a, b) => a - b)
  const cuts = palette.slice(1).map((_, i) => values[Math.floor((values.length * (i + 1)) / palette.length)])
  function shade(value?: number) {
    return value == null ? '#e7e8e4' : palette[cuts.filter((c) => value >= c).length]
  }
  const current = marks.find((r) => r.id === (hover ?? chosen))
  return (
    <div className="earth">
      <svg viewBox="0 0 832 380" role="img" aria-label={title} onPointerLeave={() => setHover(undefined)}>
        {shapes.map(({ numeric, key, d }) => {
          const row = rows.get(numeric)
          return (
            <path
              key={key}
              d={d}
              fill={shade(row?.value)}
              stroke="white"
              strokeWidth=".65"
              className={row ? 'pickable' : ''}
              onClick={() => row && onPick(row.id)}
              onPointerEnter={() => setHover(row?.id)}
            />
          )
        })}
        {shapes
          .filter((f) => (chosen && rows.get(f.numeric)?.id === chosen) || (hover && rows.get(f.numeric)?.id === hover))
          .map((f) => (
            <path key={f.key} d={f.d} fill="none" stroke="#151e1c" strokeWidth="1.7" pointerEvents="none" />
          ))}
        {marks.map((row) => {
          if (!row.point || large.has(row.numeric)) return null
          const coords = projection(row.point)
          if (!coords) return null
          const pinned = row.id === hover || row.id === chosen
          return (
            <circle
              key={row.id}
              cx={coords[0]}
              cy={coords[1]}
              r={pinned ? 4 : 2.2}
              fill={shade(row.value)}
              stroke={pinned ? '#151e1c' : 'white'}
              strokeWidth={pinned ? 1.4 : 0.6}
              className="pickable"
              onPointerEnter={() => setHover(row.id)}
              onClick={() => onPick(row.id)}
            />
          )
        })}
      </svg>
      <div className="map-key">
        <span>
          Low{' '}
          {palette.map((color) => (
            <i key={color} style={{ background: color }} />
          ))}{' '}
          High <small> · quintiles</small>
        </span>
        <span>
          {current && (
            <>
              {current.name} <b>{current.label}</b>
            </>
          )}
        </span>
      </div>
    </div>
  )
}
