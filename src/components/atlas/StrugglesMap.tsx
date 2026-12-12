import { useState } from 'react'
import { geoEqualEarth, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import world from 'world-atlas/countries-110m.json'
import { count, legend, shade } from '../../atlas/struggles.ts'
import type { Location } from '../../atlas/format.ts'

const topology = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const land = feature(topology, topology.objects.countries)
land.features = land.features.filter(shape => shape.id !== '010')
const path = geoPath(geoEqualEarth().fitExtent([[6, 6], [854, 390]], land))
const shapes = land.features.map(shape => ({ id: String(shape.id ?? shape.properties.name), name: shape.properties.name, d: path(shape) ?? '' }))
export function StrugglesMap({ places, country, totals, choose, year }: {
  places: Location[]
  country: string
  totals: Map<string, number>
  choose: (code: string) => void
  year: number
}) {
  const [hover, setHover] = useState('')
  const [zoom, setZoom] = useState(false)
  const codes = new Map(places.filter(p => p.numeric).map(p => [p.numeric, p.iso]))
  codes.set('158', 'GW713')
  const mapped = shapes.map(shape => {
    const code = codes.get(shape.id)
    const value = code ? totals.get(code) : undefined
    const name = places.find(p => p.iso === code)?.name ?? shape.name
    const title = name + (value === undefined ? ' · No separate estimate' : ' · ' + count(value) + ' deaths')
    return { ...shape, code, value, title }
  })
  const hovered = mapped.find(m => m.id === hover)
  const selected = mapped.find(m => m.code === country && country)
  const size = mapped.filter(m => m.value !== undefined).length
  return (
    <div className="str-map">
      <div className="between">
        <b>{hovered?.title ?? 'Estimated deaths by location · ' + year}</b>
        <button type="button" className="action" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>{zoom ? '− Fit world' : '+ Zoom'}</button>
      </div>
      <div className="str-window" data-zoom={zoom}>
        <svg viewBox="0 0 860 396" role="img" aria-label={'Recorded deaths by event location in ' + year + '. Choose a location from the list for the same data.'} onMouseLeave={() => setHover('')}>
          <defs>
            <pattern id="gap" width="4" height="4" patternUnits="userSpaceOnUse">
              <rect width="4" height="4" fill="#ecf1ee" />
              <path d="M0,4L4,0" stroke="#afc0bb" strokeWidth="1" />
            </pattern>
          </defs>
          {mapped.map(({ id, d, title, code, value }, i) => (
            <path key={i} d={d} fill={value === undefined ? 'url(#gap)' : shade(value)} stroke="#fcfdfb" strokeWidth=".7"
              className={value === undefined ? '' : 'str-covered'}
              onMouseEnter={() => setHover(id)}
              onClick={() => { if (code && value !== undefined) choose(code) }}>
              <title>{title}</title>
            </path>
          ))}
          {[selected, hovered].map((shape, i) => shape &&
            <path key={i} d={shape.d} fill="none" stroke="#122d30" strokeWidth={i ? 1 : 1.8} pointerEvents="none" />
          )}
        </svg>
      </div>
      <div className="str-legend">
        {legend.map(([n, color, label]) => <span key={n}><i style={{ background: color }} />{label}</span>)}
        <span><i className="str-gap" />No separate figure</span>
      </div>
      <small>Select a country or use the list · {size} of {totals.size} reporting locations mapped · <a className="link" href="#sources">Coverage</a></small>
    </div>
  )
}
