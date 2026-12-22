import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-50m.json'
import type { Coordinate, View } from '../../model/earth/field.ts'
import { type SmallProject, type HydroPlant, stationLabel } from '../../model/resources/hydropower.ts'
import { amount } from '../../model/resources/format.ts'
import { hydroCamera, nearbyDot, stationProjection } from '../../model/resources/hydro-view.ts'

const raw = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const shores = feature(raw, raw.objects.countries).features
type Flow = [number, string, Coordinate[]]
export type Rivers = { lakes: Flow[]; streams: Flow[] }
type Located = SmallProject | HydroPlant
type Dot<T> = { site: T; x: number; y: number; mw: number }
const width = 502,
  height = 294
const overview = { x: 0, y: 0, k: 1 }

function landscape<T extends Located>({
  rows,
  rivers,
  numeric,
}: {
  rows: T[]
  rivers?: Rivers | null
  numeric: string
}) {
  const projection = stationProjection({ rows, width, height })
  if (!projection) return
  const path = geoPath(projection).digits(2)
  const boundaries = shores.map((f) => ({
    active: (f.properties.name === 'Kosovo' ? 'XKX' : String(f.id)) === numeric,
    path: path(f),
  }))
  const land = boundaries.map((f) => f.path).join('')
  const selected = boundaries
    .filter((f) => f.active)
    .map((f) => f.path)
    .join('')
  const channels = (data?: Flow[]) =>
    data ? (path({ type: 'MultiLineString', coordinates: data.map((f) => f[2]) }) ?? '') : ''
  const dots: Dot<T>[] = rows
    .flatMap((site) => {
      if (!site.point) return []
      const [x, y] = projection(site.point)!
      return [{ site, x, y, mw: 'mw' in site ? site.mw : site.kw / 1000 }]
    })
    .sort((a, b) => b.mw - a.mw)
  return { dots, land, selected, rivers: channels(rivers?.streams), lakes: channels(rivers?.lakes) }
}

type Props<T> = {
  rows: T[]
  active?: T
  pick: (entry: T) => void
  eligible?: (entry: T) => boolean
  label: string
  numeric: string
  rivers?: Rivers | null
}
function dotText(site: Located) {
  return 'mw' in site
    ? stationLabel(site) + ' · ' + amount(site.mw) + ' MW'
    : site.name + ' · ' + site.id + ' · ' + site.price.toFixed(2) + ' NOK/kWh'
}
export function HydroMap<T extends Located>({ rows, active, pick, eligible, label, numeric, rivers }: Props<T>) {
  const shape = useMemo(() => landscape({ rows, rivers, numeric }), [rows, rivers, numeric])
  const [view, setView] = useState<View>(overview)
  const [hover, preview] = useState<Dot<T>>()
  const [selected, last] = useState(active?.id)
  const gesture = useRef<{ id: number; start: Coordinate; drag: boolean; view: View } | undefined>(undefined)
  if (!shape) return <p className="sub">No station coordinates in the source.</p>
  const { dots } = shape
  const current = dots.find((d) => d.site.id === active?.id)
  const max = dots[0].mw
  const description = hover ?? current
  const pivot: Coordinate = current ? [current.x, current.y] : [width / 2, height / 2]
  if (selected !== active?.id) {
    last(active?.id)
    preview(undefined)
    if (
      current &&
      view.k > 1 &&
      (view.x + current.x * view.k < 9 ||
        view.x + current.x * view.k > width - 9 ||
        view.y + current.y * view.k < 9 ||
        view.y + current.y * view.k > height - 9)
    )
      setView(hydroCamera({ width, height, k: view.k, pivot }))
  }
  function zoom(multiplier: number, center: Coordinate = pivot) {
    preview(undefined)
    setView(hydroCamera({ width, height, k: view.k * multiplier, pivot: center }))
  }
  function coords(e: PointerEvent<SVGSVGElement>): Coordinate {
    const rect = e.currentTarget.getBoundingClientRect()
    return [((e.clientX - rect.left) * width) / rect.width, ((e.clientY - rect.top) * height) / rect.height]
  }
  function pin(coords: Coordinate) {
    const nearby = nearbyDot({ dots, view, coords })
    if (nearby) pick(nearby.site)
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const pos = coords(e)
    const drag = gesture.current
    if (drag && drag.id === e.pointerId) {
      const dx = pos[0] - drag.start[0],
        dy = pos[1] - drag.start[1]
      if (Math.hypot(dx, dy) > 4) drag.drag = true
      if (drag.drag && drag.view.k > 1) {
        const k = drag.view.k
        setView(
          hydroCamera({
            width,
            height,
            k,
            pivot: [(width / 2 - drag.view.x - dx) / k, (height / 2 - drag.view.y - dy) / k],
          }),
        )
      }
      preview(undefined)
    } else if (e.pointerType !== 'touch') preview(nearbyDot({ dots, view, coords: pos }))
  }
  function arrow(step: number) {
    const n = dots.findIndex((d) => d.site.id === active?.id)
    pick(dots[(n + step + dots.length) % dots.length].site)
  }
  const text = description ? dotText(description.site) : 'No location recorded'
  return (
    <div className="hydro-map">
      <div>
        <svg
          role="group"
          tabIndex={0}
          aria-label={
            label + '. Select a station or use arrow keys to browse by capacity. Plus and minus zoom. Home resets.'
          }
          style={{ touchAction: view.k > 1 ? 'none' : 'pan-y' }}
          viewBox={'0 0 ' + width + ' ' + height}
          onPointerDown={(e) => {
            if (e.button !== 0) return
            gesture.current = { id: e.pointerId, start: coords(e), drag: false, view }
            if (view.k > 1) e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={move}
          onPointerLeave={() => {
            preview(undefined)
            if (view.k <= 1) gesture.current = undefined
          }}
          onPointerCancel={() => {
            preview(undefined)
            gesture.current = undefined
          }}
          onPointerUp={(e) => {
            const d = gesture.current
            if (!d || d.id !== e.pointerId) return
            gesture.current = undefined
            if (!d.drag) pin(coords(e))
            preview(undefined)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Home') zoom(0)
            else if (e.key === '+' || e.key === '=') zoom(2)
            else if (e.key === '-') zoom(0.5)
            else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') arrow(1)
            else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') arrow(-1)
            else return
            e.preventDefault()
          }}
        >
          <g transform={'translate(' + view.x + ' ' + view.y + ') scale(' + view.k + ')'} pointerEvents="none">
            <path d={shape.land} fill="#eceee7" stroke="#b9c3be" strokeWidth={0.65 / view.k} />
            <path d={shape.selected} fill="#faf8ef" stroke="#838e84" strokeWidth={0.76 / view.k} />
            <path d={shape.rivers} fill="none" stroke="#89aebe" strokeWidth={0.9 / view.k} />
            <path d={shape.lakes} fill="#bed9df" fillRule="evenodd" stroke="#95b3bf" strokeWidth={0.75 / view.k} />
            {dots.map(({ site, x, y, mw }) => {
              const included = !eligible || eligible(site)
              return (
                <circle
                  key={site.id}
                  cx={x}
                  cy={y}
                  r={Math.max(1.75, Math.sqrt(mw / max) * (eligible ? 4.6 : 8)) / view.k}
                  stroke="#fff"
                  strokeWidth={0.65 / view.k}
                  fill={included ? '#005b60' : '#a7aea6'}
                  opacity={included ? 0.8 : 0.52}
                />
              )
            })}
            {description && (
              <circle
                cx={description.x}
                cy={description.y}
                r={7 / view.k}
                stroke="#743e16"
                strokeWidth={2 / view.k}
                fill="#e1ae62"
                fillOpacity={0.85}
              />
            )}
          </g>
        </svg>
        <div className="hydro-zoom">
          <button type="button" aria-label="Zoom in on station" disabled={view.k >= 16} onClick={() => zoom(2)}>
            +
          </button>
          <button type="button" aria-label="Zoom out from station" disabled={view.k <= 1} onClick={() => zoom(0.5)}>
            −
          </button>
          {view.k > 1 && (
            <button type="button" aria-label="Reset station map" onClick={() => zoom(0)}>
              ↺
            </button>
          )}
        </div>
      </div>
      <div className="hydro-map-label" title={text}>
        {text}
      </div>
    </div>
  )
}
