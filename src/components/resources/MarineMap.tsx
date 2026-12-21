import { useState, useRef, useEffect, type PointerEvent } from 'react'
import { geoEqualEarth, geoPath, geoGraticule10 } from 'd3-geo'
import { mapScale, missingColor } from '../../model/map-scale.ts'
import { overview, bounded, zoomAt } from '../../model/atlas-view.ts'
import {
  groupNames,
  seaAreas,
  areaAt,
  first,
  last,
  nationalLabel,
  seaLabels,
  type SeaMetric,
  type OceanData,
  type Status,
} from '../../model/resources/oceans.ts'
import { useFile } from './useFile.ts'

const projection = geoEqualEarth().scale(142.5).translate([416, 190])
const outline = geoPath(projection).digits(1)
const sphere = outline({ type: 'Sphere' })!
const grid = outline(geoGraticule10())!
const positions: Record<string, [number, number]> = {
  '18': [128, 74],
  '21': [-51, 52],
  '27': [-15, 60],
  '31': [-64, 21],
  '34': [-25, 12],
  '37': [18, 35.6],
  '41': [-41, -28],
  '47': [0, -28],
  '48': [-40, -65],
  '51': [58, -15],
  '57': [100, -27],
  '58': [89, -61],
  '61': [150, 39],
  '67': [-143, 52],
  '71': [153, 0],
  '77': [-133, 10],
  '81': [165, -40],
  '87': [-95, -26],
  '88': [-137, -69],
}
type Props = {
  area: string
  mode: SeaMetric
  year: number
  select: (next: string) => void
  data: OceanData
  status: Status
}
export function MarineMap({ area, mode, year, select, data, status }: Props) {
  const shapes = useFile<Record<string, string>>('/atlas/resources/marine-areas.json')
  const [hover, preview] = useState<string>()
  const [view, setView] = useState(overview)
  const svg = useRef<SVGSVGElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const drag = useRef({ x: 0, y: 0, id: -1, moved: false })
  const at = (code: string) => areaAt({ area: code, data, status, mode, year })
  const name = (code: string) => groupNames[code] + ' · ' + code
  const read = (code: string) => (at(code) == null ? 'No data' : nationalLabel({ mode, value: at(code) }))
  const selected = hover || area
  const [cx, cy] = projection(positions[area])!
  const scale = mapScale({
    values:
      mode === 'stock'
        ? [100]
        : seaAreas.flatMap((code) => data.grounds[code]?.[mode]?.flatMap((v) => (v == null ? [] : [v])) ?? []),
    unit: mode === 'stock' ? '% of assessed stocks' : mode === 'plants' ? 'Wet tonnes' : 'Live-weight tonnes',
  })
  function zoom(ratio: number) {
    setView((v) =>
      zoomAt({
        view: v,
        ratio,
        x: Math.min(832, Math.max(0, cx * v.k + v.x)),
        y: Math.min(380, Math.max(0, cy * v.k + v.y)),
      }),
    )
    preview(undefined)
  }
  useEffect(() => {
    const el = svg.current
    if (!el) return
    function wheel(event: WheelEvent) {
      if (!el || !(event.ctrlKey || event.metaKey)) return
      event.preventDefault()
      const box = el.getBoundingClientRect()
      const x = (832 * (event.clientX - box.left)) / box.width,
        y = (380 * (event.clientY - box.top)) / box.height
      setView((v) => zoomAt({ view: v, x, y, ratio: Math.exp(-event.deltaY * 0.012) }))
      preview(undefined)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])
  function move(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const d = drag.current
    if (d.id === e.pointerId && e.buttons && view.k > 1) {
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y
      if (!d.moved && Math.hypot(dx, dy) < 4) return
      if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId)
      d.moved = true
      d.x = e.clientX
      d.y = e.clientY
      setView((v) => bounded({ k: v.k, x: v.x + (832 * dx) / box.width, y: v.y + (380 * dy) / box.height }))
      preview(undefined)
      return
    }
    if (!tip.current || e.pointerType === 'touch') return
    const x = e.clientX - box.left,
      y = e.clientY - box.top
    tip.current.style.left = x + 'px'
    tip.current.style.top = y + 'px'
    tip.current.style.transform =
      'translate(' +
      (x > box.width * 0.52 ? 'calc(-100% - 9px)' : '9px') +
      ',' +
      (y > box.height * 0.52 ? 'calc(-100% - 9px)' : '9px') +
      ')'
  }
  function pick(next: string) {
    select(next)
    if (view.k > 1) {
      const [x, y] = projection(positions[next])!
      setView((v) => bounded({ k: v.k, x: 416 - x * v.k, y: 190 - y * v.k }))
    }
  }
  const missing = at(selected) == null
  return (
    <div className="earth sea-figure">
      <div className="map-frame">
        <svg
          ref={svg}
          role="group"
          tabIndex={0}
          viewBox="0 0 832 380"
          aria-label={
            seaLabels[mode] + ', ' + year + ' · ' + name(area) + ' ' + read(area) + '. Arrow keys select an area.'
          }
          style={{ touchAction: view.k > 1 ? 'none' : 'pan-y', cursor: view.k > 1 ? 'grab' : undefined }}
          onPointerDown={(e) => {
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
          }}
          onPointerMove={move}
          onPointerLeave={() => preview(undefined)}
          onPointerCancel={() => {
            preview(undefined)
            drag.current.id = -1
          }}
          onKeyDown={(e) => {
            const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.key]
            if (offset != null) {
              e.preventDefault()
              preview(undefined)
              pick(seaAreas[(seaAreas.indexOf(area) + offset + seaAreas.length) % seaAreas.length])
            }
            if (e.key === 'Home') setView(overview)
            if (e.key === '+' || e.key === '=') zoom(1.7)
            if (e.key === '-') zoom(1 / 1.7)
          }}
        >
          <g transform={'translate(' + view.x + ' ' + view.y + ') scale(' + view.k + ')'}>
            <path d={sphere} fill="#f3f1e9" stroke="#d4d7cf" strokeWidth=".7" />
            {shapes && (
              <g transform="scale(.1)" fillRule="evenodd" stroke="white" strokeWidth=".55">
                {seaAreas.map((code) => (
                  <path
                    key={code}
                    d={shapes[code]}
                    fill={scale.shade(at(code))}
                    vectorEffect="non-scaling-stroke"
                    className="pickable"
                    aria-label={name(code) + ' ' + read(code)}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== 'touch') preview(code)
                    }}
                    onPointerLeave={() => preview(undefined)}
                    onClick={() => {
                      if (!drag.current.moved) select(code)
                    }}
                  />
                ))}
                <path
                  d={shapes[area]}
                  fill="none"
                  stroke="#122e33"
                  strokeWidth="1.85"
                  vectorEffect="non-scaling-stroke"
                  pointerEvents="none"
                />
                {hover && hover !== area && (
                  <path
                    d={shapes[hover]}
                    fill="#fff"
                    fillOpacity=".15"
                    stroke="#122e33"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                    pointerEvents="none"
                  />
                )}
              </g>
            )}
            <path d={grid} stroke="#122c3130" strokeWidth={0.4 / view.k} fill="none" pointerEvents="none" />
            {shapes &&
              seaAreas.map((code) => {
                const [x, y] = projection(positions[code])!
                const dark = scale.position(at(code) ?? 0) > 0.49
                const focus = code === selected || code === area
                return (
                  <g
                    key={code}
                    transform={'translate(' + x + ' ' + y + ') scale(' + 1 / view.k + ')'}
                    pointerEvents="none"
                  >
                    {focus && (
                      <rect
                        x="-16"
                        y="-11"
                        width="32"
                        height="22"
                        rx="3"
                        fill="#172f32"
                        stroke="#fff"
                        strokeWidth="1.3"
                      />
                    )}
                    <text
                      textAnchor="middle"
                      fill={focus || dark ? 'white' : '#132d36'}
                      stroke={focus ? 'none' : dark ? '#18343e' : '#f9fcf8'}
                      strokeOpacity=".74"
                      strokeWidth="2"
                      paintOrder="stroke"
                      y="5"
                      fontSize="16"
                      fontWeight="bold"
                    >
                      {code}
                    </text>
                  </g>
                )
              })}
          </g>
        </svg>
        {!shapes && (
          <div className="sea-wait">
            {shapes === null
              ? 'Sea boundaries unavailable. Choose a fishing area from the list.'
              : 'Loading fishing areas…'}
          </div>
        )}
        <div className="map-hover" hidden={!hover} ref={tip} aria-hidden="true">
          <b>{name(selected)}</b>
          {year} · {read(selected)}
        </div>
        <div className="zoom">
          <button type="button" aria-label="Zoom into fishing area" disabled={view.k >= 16} onClick={() => zoom(1.7)}>
            +
          </button>
          <button type="button" aria-label="Zoom out" disabled={view.k <= 1} onClick={() => zoom(1 / 1.7)}>
            −
          </button>
          {view.k > 1 && (
            <button type="button" onClick={() => setView(overview)}>
              Reset
            </button>
          )}
        </div>
      </div>
      <div className="magnitude-key">
        <div className="scale-caption">
          <span>{scale.unit}</span>
          <span>
            {groupNames[selected]} <b>{read(selected)}</b>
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
          {!missing && <i style={{ left: scale.position(at(selected)!) * 100 + '%' }} />}
        </div>
        <p className="res-foot sea-time-note">
          {mode !== 'stock' && (
            <>
              Fixed scale · {first}–{last}
            </>
          )}
        </p>
      </div>
    </div>
  )
}
