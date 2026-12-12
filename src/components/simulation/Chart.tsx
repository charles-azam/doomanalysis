import { useState, useMemo } from 'react'
import { geoEqualEarth, geoPath, geoGraticule10, geoInterpolate } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-110m.json'
import { isGrain, type Season, type World, type Product } from '../../simulation/types.ts'
import { regionFor } from '../../simulation/editions.ts'
import { gap, pct, placeName, supplierLinks } from '../../simulation/readings.ts'
import type { Point } from '../../atlas/format.ts'
const data = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const shapes = feature(data, data.objects.countries)
shapes.features = shapes.features.filter((s) => s.id !== '010')
const projection = geoEqualEarth().fitExtent(
  [
    [4, 4],
    [936, 431],
  ],
  shapes,
)
const pen = geoPath(projection).digits(1)
const grid = pen(geoGraticule10())!
const land = shapes.features.map((f, i) => ({ id: String(f.id), d: pen(f) ?? '', i }))
const colors = ['#d4dfd6', '#f5d399', '#ec995e', '#c95834', '#8e2921']
const shade = (r?: number) => (r === undefined ? 'url(#absent)' : colors[r === 0 ? 0 : r < 0.05 ? 1 : r < 0.15 ? 2 : r < 0.3 ? 3 : 4])
const labels = ['None', '<5%', '5–15%', '15–30%', '30%+']
export function Chart({
  world,
  frame,
  focus,
  market,
  pick,
}: {
  world: World
  frame: Season
  focus: string
  market: Product
  pick: (iso: string) => void
}) {
  const [hover, look] = useState('')
  const byId = useMemo(
    () =>
      Object.fromEntries(
        Object.values(world.places)
          .filter((p) => p.numeric)
          .map((p) => [p.numeric, p.iso]),
      ),
    [world],
  )
  const here = regionFor({ focus, market })
  const row = frame.rows[here]
  const point = (iso: string) => (iso === 'EU27' ? ([10, 50] as Point) : world.places[iso]?.point)
  const pt = point(here)
  const dot = pt && projection(pt)
  const direction = row && (row.lost > 0 || (row.extraSales === 0 && frame.delivered[here] === 1)) ? 'in' : 'out'
  const lines = supplierLinks({ world, key: market, frame, iso: here, direction })
    .filter((r) => r.loss || r.extra)
    .slice(0, 6)
  const hoverArea = regionFor({ market, focus: hover || focus })
  const inspected = gap(frame.rows[hoverArea])
  const size = Object.values(frame.rows).filter((r) => r.target > 0)
  const where = size.filter((r) => r.shortfall > 0)
  const highlight = hover ? hoverArea : here
  const boundaries = land.map(({ id, d, i }) => {
    const code = byId[id]
    const group = regionFor({ focus: code ?? '', market })
    return (
      <path
        key={i}
        d={d}
        fill={shade(gap(frame.rows[group]))}
        onMouseEnter={() => look(code ?? '')}
        onClick={() => code && pick(code)}
        className={code ? 'pickable' : ''}
      />
    )
  })
  return (
    <div className="sim-geography">
      <div className="sim-chart-title">
        <span>
          {isGrain(market) ? 'Share of domestic use unmet' : 'Share of imports unfilled'} · {frame.year}
        </span>
        <span>
          {where.length} of {size.length} reporting areas
        </span>
      </div>
      <svg
        viewBox="0 0 940 438"
        role="img"
        aria-label={'Scenario gaps in ' + frame.year + '. Use the country selector for exact values.'}
        onMouseLeave={() => look('')}
      >
        <defs>
          <pattern id="absent" patternUnits="userSpaceOnUse" width="4" height="4">
            <rect width="4" height="4" fill="#eceae3" />
            <path d="M0 4L4 0" stroke="#cbc9c0" strokeWidth="0.7" />
          </pattern>
        </defs>
        <path d={grid} stroke="#dad8ce" fill="none" strokeWidth=".52" />
        <g stroke="#fffdf7" strokeWidth="0.7" strokeLinejoin="round">
          {boundaries}
        </g>
        <g pointerEvents="none">
          {land
            .filter((p) => byId[p.id] && regionFor({ focus: byId[p.id], market }) === highlight)
            .map((s) => (
              <path key={s.i} d={s.d} stroke="#1b3433" strokeWidth="1.45" fill="none" />
            ))}
          {pt &&
            lines.map((l) => {
              const x = point(l.iso)
              if (!x) return null
              const xy = projection(x)
              if (!xy) return null
              const interp = geoInterpolate(pt, x)
              const d = pen({ type: 'LineString', coordinates: Array.from({ length: 48 }, (_, i) => interp(i / 47)) }) ?? ''
              return (
                <g key={l.iso} stroke={l.loss ? '#8a301e' : '#156053'}>
                  <path d={d} fill="none" strokeWidth="1.9" strokeDasharray={l.loss ? '5 3' : undefined} />
                  <circle cx={xy[0]} cy={xy[1]} r="4.3" fill="#fffdf9" />
                </g>
              )
            })}
          {dot && (
            <g transform={'translate(' + dot[0] + ',' + dot[1] + ')'}>
              <circle r="8" fill="#153d39" stroke="#fffffa" strokeWidth="3" />
              <circle r="1.7" fill="#fff" />
            </g>
          )}
        </g>
      </svg>
      <div className="sim-map-legend">
        {labels.map((v, i) => (
          <span key={v}>
            <i style={{ background: colors[i] }} />
            {v}
          </span>
        ))}
        <span>
          <i className="sim-hatch" />
          No data
        </span>
      </div>
      <div className="sim-chart-foot">
        <b>
          {placeName(world, hoverArea)} · {inspected !== undefined ? pct(inspected) : 'No comparable series'}
        </b>
        <span>
          {lines.length
            ? 'Selected ' + (direction === 'in' ? 'suppliers' : 'buyers') + ' · dashed cuts, solid replacements'
            : 'Select a place'}
        </span>
      </div>
    </div>
  )
}
