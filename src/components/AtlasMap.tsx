import { missingColor, type MagnitudeScale } from '../model/map-scale.ts'
import { overview, bounded, zoomAt } from '../model/atlas-view.ts'
import { useState, useRef, useEffect, type PointerEvent, type ReactNode } from 'react'
import { geoNaturalEarth1, geoPath, geoInterpolate } from 'd3-geo'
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
  pins,
  chosen,
  onPick,
  title,
  origin,
  connections,
  endpointsOnly = false,
  reference,
  direction,
  preview,
  interactive = false,
  initialView,
  scale,
  tip: told,
}: {
  marks: Mark[]
  pins?: { items: Mark[]; active: string; pick: (id: string) => void }
  chosen: string
  onPick: (id: string) => void
  title: string
  origin?: Mark
  connections?: Mark[]
  endpointsOnly?: boolean
  reference?: string
  direction?: 'total' | 'imports' | 'exports'
  preview?: string
  interactive?: boolean
  initialView?: (project: (point: [number, number]) => [number, number] | null) => typeof overview
  /** With a key under the map, or the colours alone where the page draws its own. */
  scale: MagnitudeScale | Pick<MagnitudeScale, 'shade'>
  /** What is said of the country under the pointer, in place of its name and figure. */
  tip?: (id: string) => ReactNode
}) {
  const [hover, setHover] = useState<string>()
  const [view, setView] = useState(() => initialView?.(projection) ?? overview)
  const svg = useRef<SVGSVGElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; id: number; moved: boolean }>({ x: 0, y: 0, id: -1, moved: false })
  const rows = new Map(marks.map((r) => [r.numeric, r]))
  const shade = (row?: Mark) =>
    reference && row?.id === reference
      ? '#b58a45'
      : origin && chosen
        ? row?.id === chosen
          ? '#24776f'
          : missingColor
        : scale.shade(row?.value)
  const hoveredPin = pins?.items.find((p) => p.id === hover)
  const current = marks.find((r) => r.id === (hover || preview || chosen))
  const anchor = origin?.point && projection(origin.point)
  const focused = !!origin && !!chosen
  const link = endpointsOnly ? undefined : focused ? marks.find((r) => r.id === chosen) : current
  const selectedLine = link?.point && link.id !== origin?.id && (!connections || !!link.value) ? link : undefined
  const destination = selectedLine?.point && projection(selectedLine.point)
  const links = [
    ...(focused ? [] : (connections ?? [])).filter((p) => p.id !== selectedLine?.id),
    ...(selectedLine ? [selectedLine] : []),
  ]
  const largest = Math.max(1, ...links.map((p) => p.value ?? 0))
  function drawLink(p: Mark) {
    if (!origin?.point || !p.point) return null
    const to = projection(p.point)
    const d = path({ type: 'LineString', coordinates: [origin.point, p.point] })
    if (!to || !d) return null
    const active = p.id === selectedLine?.id
    const width = (direction ? 1 + 3.4 * Math.sqrt((p.value ?? 0) / largest) : 1.6) / view.k
    const color = active ? '#063931' : '#15493f'
    // Evaluate the great-circle tangent away from the seam of the projected map.
    let arrow
    if (direction && direction !== 'total') {
      const interpolate = geoInterpolate(origin.point, p.point)
      for (const t of [0.58, 0.45, 0.68]) {
        const a = projection(interpolate(t - 0.01)),
          b = projection(interpolate(t + 0.01))
        if (!a || !b) continue
        const dx = b[0] - a[0],
          dy = b[1] - a[1]
        if (Math.hypot(dx, dy) * view.k < 0.6 || Math.abs(dx) > 100) continue
        const rotation = (Math.atan2(dy, dx) * 180) / Math.PI + (direction === 'imports' ? 180 : 0)
        arrow = (
          <path
            transform={'translate(' + a.join(' ') + ') rotate(' + rotation + ') scale(' + 1 / view.k + ')'}
            d="M8 0L-6 -6L-3 0L-6 6Z"
            fill={color}
            stroke="white"
            strokeWidth="1"
          />
        )
        break
      }
    }
    return (
      <g key={p.id} pointerEvents="none" fill="none" opacity={active ? 1 : selectedLine ? 0.34 : 0.87}>
        <path d={d} stroke="white" strokeWidth={width + 2 / view.k} />
        <path d={d} stroke={color} strokeWidth={width} />
        {arrow}
        {!active && (
          <circle cx={to[0]} cy={to[1]} r={4.25 / view.k} fill={color} stroke="white" strokeWidth={1.3 / view.k} />
        )}
      </g>
    )
  }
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
    <div className="earth">
      <div className="map-frame">
        <svg
          ref={svg}
          viewBox="0 0 832 380"
          role="img"
          aria-label={title}
          style={{
            touchAction: view.k > 1 ? 'pinch-zoom' : 'pan-y pinch-zoom',
            cursor: view.k > 1 ? 'grab' : undefined,
          }}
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
                  fill={numeric === origin?.numeric ? '#b58a45' : shade(row)}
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
                  fill={row.id === origin?.id ? '#b58a45' : shade(row)}
                  stroke={pinned ? '#151e1c' : 'white'}
                  strokeWidth={(pinned ? 1.4 : 0.6) / view.k}
                  className="pickable"
                  data-place={row.id}
                  onClick={() => pick(row.id)}
                />
              )
            })}
            {origin?.point && links.map(drawLink)}
            {pins?.items.map((pin) => {
              const xy = pin.point && projection(pin.point)
              if (!xy) return null
              const active = pin.id === pins.active
              return (
                <circle
                  key={pin.id}
                  cx={xy[0]}
                  cy={xy[1]}
                  r={(active || hover === pin.id ? 6 : 3.4) / view.k}
                  fill={active ? '#ba5b13' : '#543d29'}
                  stroke="white"
                  strokeWidth={1.2 / view.k}
                  className="pickable"
                  data-place={pin.id}
                  onClick={() => {
                    if (!drag.current.moved) {
                      setHover(undefined)
                      pins.pick(pin.id)
                    }
                  }}
                />
              )
            })}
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
        <div ref={tip} className="map-hover" hidden={!hover || (!current && !hoveredPin)} aria-hidden="true">
          {told && hover ? (
            told(hover)
          ) : (
            <>
              <b>{hoveredPin?.name ?? current?.name}</b> {hoveredPin?.label ?? current?.label}
              {current?.detail && <small>{current.detail}</small>}
            </>
          )}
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
      {'ticks' in scale && (
        <div className="magnitude-key" hidden={focused || (!!connections && !marks.some((m) => m.value != null))}>
          <div className="scale-caption">
            <span>
              {scale.unit}
              {reference && (
                <>
                  <i style={{ background: '#b58a45', marginLeft: '.55em' }} />
                  {reference}
                </>
              )}
            </span>
            <span>
              {current ? (
                <>
                  {origin &&
                    origin.id !== current.id &&
                    origin.name + (direction === 'imports' ? ' ← ' : direction === 'exports' ? ' → ' : ' ↔ ')}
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
      )}
    </div>
  )
}
