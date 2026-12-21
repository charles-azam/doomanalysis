import { missingColor, type MagnitudeScale } from '../model/map-scale.ts'
import { overview, bounded, zoomAt } from '../model/atlas-view.ts'
import { useState, useRef, useEffect, type PointerEvent } from 'react'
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

export type Mark = {
  id: string
  point?: [number, number]
  numeric: string
  name: string
  value?: number
  label: string
  detail?: string
}
export function AtlasMap({
  marks,
  chosen,
  onPick,
  title,
  origin,
  preview,
  interactive = false,
  scale,
}: {
  marks: Mark[]
  chosen: string
  onPick: (id: string) => void
  title: string
  origin?: Mark
  preview?: string
  interactive?: boolean
  scale?: MagnitudeScale
}) {
  const [hover, setHover] = useState<string>()
  const [view, setView] = useState(overview)
  const svg = useRef<SVGSVGElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; id: number; moved: boolean }>({ x: 0, y: 0, id: -1, moved: false })
  const rows = new Map(marks.map((r) => [r.numeric, r]))
  const values = scale ? [] : marks.flatMap((m) => (m.value == null ? [] : [m.value])).sort((a, b) => a - b)
  const cuts = palette.slice(1).map((_, i) => values[Math.floor((values.length * (i + 1)) / palette.length)])
  const shade =
    scale?.shade ?? ((value?: number) => (value == null ? '#e7e8e4' : palette[cuts.filter((c) => value >= c).length]))
  const current = marks.find((r) => r.id === (hover || preview || chosen))
  const anchor = origin?.point && projection(origin.point)
  const destination = current?.point && projection(current.point)
  const route =
    origin?.point && current?.point ? path({ type: 'LineString', coordinates: [origin.point, current.point] }) : null
  const center = current?.point && projection(current.point)
  function zoom(ratio: number) {
    setView((v) =>
      zoomAt({
        view: v,
        ratio,
        x: center ? Math.min(832, Math.max(0, center[0] * v.k + v.x)) : 416,
        y: center ? Math.min(380, Math.max(0, center[1] * v.k + v.y)) : 190,
      }),
    )
    setHover(undefined)
  }
  useEffect(() => {
    const el = svg.current
    if (!el || !interactive) return
    function wheel(e: WheelEvent) {
      if (!el || !(e.ctrlKey || e.metaKey)) return
      e.preventDefault()
      const box = el.getBoundingClientRect()
      const x = ((e.clientX - box.left) * 832) / box.width,
        y = ((e.clientY - box.top) * 380) / box.height
      setView((view) => zoomAt({ view, x, y, ratio: Math.exp(-e.deltaY * 0.012) }))
      setHover(undefined)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [interactive])
  function move(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const d = drag.current
    if (interactive && d.id === e.pointerId && e.buttons && view.k > 1) {
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y
      if (!d.moved && Math.hypot(dx, dy) < 4) return
      if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId)
      d.moved = true
      d.x = e.clientX
      d.y = e.clientY
      setHover(undefined)
      setView((v) => bounded({ k: v.k, x: v.x + (dx * 832) / box.width, y: v.y + (dy * 380) / box.height }))
      return
    }
    if (e.pointerType === 'touch' || !tip.current) return
    const x = e.clientX - box.left,
      y = e.clientY - box.top
    tip.current.style.left = x + 'px'
    tip.current.style.top = y + 'px'
    tip.current.style.transform =
      'translate(' +
      (x > box.width * 0.5 ? 'calc(-100% - 13px)' : '13px') +
      ',' +
      (y > box.height * 0.52 ? 'calc(-100% - 9px)' : '10px') +
      ')'
    const id = (e.target as SVGElement).dataset.place
    setHover(id)
  }
  function pick(id?: string) {
    if (id && !drag.current.moved) {
      setHover(undefined)
      onPick(id)
    }
  }
  return (
    <div className={scale ? 'earth scaled-earth' : 'earth'}>
      <div className="map-frame">
        <svg
          ref={svg}
          viewBox="0 0 832 380"
          role="img"
          aria-label={title}
          style={{ touchAction: view.k > 1 ? 'pinch-zoom' : 'pan-y pinch-zoom', cursor: view.k > 1 ? 'grab' : undefined }}
          onPointerDown={(e) => {
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
          }}
          onPointerMove={move}
          onPointerLeave={() => setHover(undefined)}
          onDoubleClick={(e) => {
            if (!interactive) return
            const box = e.currentTarget.getBoundingClientRect()
            setView((v) =>
              zoomAt({
                view: v,
                ratio: 2,
                x: ((e.clientX - box.left) * 832) / box.width,
                y: ((e.clientY - box.top) * 380) / box.height,
              }),
            )
            setHover(undefined)
          }}
        >
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            {shapes.map(({ numeric, key, d }) => {
              const row = rows.get(numeric)
              return (
                <path
                  key={key}
                  d={d}
                  fill={numeric === origin?.numeric ? '#b58a45' : shade(row?.value)}
                  stroke="white"
                  strokeWidth={0.65 / Math.sqrt(view.k)}
                  className={row ? 'pickable' : ''}
                  data-place={row?.id}
                  onClick={() => pick(row?.id)}
                />
              )
            })}
            {shapes
              .filter((f) => {
                const id = rows.get(f.numeric)?.id
                return id && (id === chosen || id === current?.id)
              })
              .map((f) => (
                <path key={f.key} d={f.d} fill="none" stroke="#142a25" strokeWidth={2 / view.k} pointerEvents="none" />
              ))}
            {marks.map((row) => {
              if (!row.point || large.has(row.numeric)) return null
              const coords = projection(row.point)
              if (!coords) return null
              const pinned = row.id === current?.id || row.id === chosen
              return (
                <circle
                  key={row.id}
                  cx={coords[0]}
                  cy={coords[1]}
                  r={(pinned ? 4.5 : 2.55) / Math.pow(view.k, 0.82)}
                  fill={shade(row.value)}
                  stroke={pinned ? '#151e1c' : 'white'}
                  strokeWidth={(pinned ? 1.4 : 0.6) / view.k}
                  className="pickable"
                  data-place={row.id}
                  onClick={() => pick(row.id)}
                />
              )
            })}
            {route && (
              <g pointerEvents="none" fill="none">
                <path d={route} stroke="white" strokeWidth={3 / view.k} />
                <path d={route} stroke="#273935" strokeWidth={1.6 / view.k} />
              </g>
            )}
            {interactive &&
              [anchor, destination].map(
                (p, i) =>
                  p && (
                    <circle
                      key={i}
                      cx={p[0]}
                      cy={p[1]}
                      r={4.6 / view.k}
                      fill={i ? '#133e36' : '#99631e'}
                      pointerEvents="none"
                      stroke="white"
                      strokeWidth={1.6 / view.k}
                    />
                  ),
              )}
          </g>
        </svg>
        <div ref={tip} className="map-hover" hidden={!hover || !current} aria-hidden="true">
          <b>{current?.name}</b> {current?.label}
          {current?.detail && <small>{current.detail}</small>}
        </div>
        {interactive && (
          <div className="zoom">
            <button type="button" aria-label="Zoom in" disabled={view.k >= 16} onClick={() => zoom(2)}>
              +
            </button>
            <button type="button" aria-label="Zoom out" disabled={view.k <= 1} onClick={() => zoom(0.5)}>
              −
            </button>
            {view.k > 1 && (
              <button type="button" onClick={() => setView(overview)}>
                Reset
              </button>
            )}
          </div>
        )}
      </div>
      {scale ? (
        <div className="magnitude-key">
          <div className="scale-caption">
            <span>{scale.unit}</span>
            <span>
              {current ? (
                <>
                  {current.name} <b>{current.label}</b>
                </>
              ) : null}
            </span>
            <span>
              <i style={{ background: missingColor }} />
              No data
            </span>
          </div>
          <div className="scale-strip" style={{ background: scale.gradient }}>
            {scale.ticks.map((t) => (
              <span key={t.value} style={{ left: t.at * 100 + '%' }}>
                {t.label}
              </span>
            ))}
            {current?.value != null && <i style={{ left: scale.position(current.value) * 100 + '%' }} />}
          </div>
        </div>
      ) : (
        <div className="map-key">
          <span>
            Low{' '}
            {palette.map((color) => (
              <i key={color} style={{ background: color }} />
            ))}{' '}
            High <small> · quintiles</small>
          </span>
          <span>
            {current ? (
              <>
                {origin && origin.name + ' ↔ '}
                {current.name} <b>{current.label}</b>
              </>
            ) : interactive ? (
              'Select a country'
            ) : (
              ''
            )}
          </span>
        </div>
      )}
    </div>
  )
}
