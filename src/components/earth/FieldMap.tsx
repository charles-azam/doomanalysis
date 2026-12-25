import { memo, useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-50m.json'
import type { DeskProps } from '../AtlasDesk.tsx'
import {
  pointFor,
  noSample,
  positionInUrl,
  globalView,
  wide,
  tall,
  clamp,
  fit,
  magnify,
  reading,
  cellAt,
  compass,
  keyPosition,
  palette,
  formatValue,
  type Coordinate,
  type FieldLayer,
  type View,
} from '../../model/earth/field.ts'
import { paint, fieldPath, mapToPixel, pixelToMap } from '../../model/earth/projection.ts'
import { useBinary, useJSON, combine } from './useGrid.ts'
import '../../styles/earth.css'

const geographyData = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const paths = feature(geographyData, geographyData.objects.countries).features.map((f, i) => ({
  key: i,
  numeric: f.properties.name === 'Kosovo' ? 'XKX' : String(f.id),
  name: f.properties.name,
  d: fieldPath(f) ?? '',
}))
const sphere = fieldPath({ type: 'Sphere' })!
const fills = paths.map((p) => p.d).join('')
export function FieldBackdrop({ land, sea }: { land: string; sea: string }) {
  return (
    <>
      <path d={sphere} fill={sea} />
      <path d={fills} fill={land} />
    </>
  )
}
const bounds = new Map(paths.map((p) => [p.numeric, p.d]))

type Flow = [number, string, Coordinate[]]
type FlowFile = { lakes: Flow[]; streams: Flow[] }
export const Streams = memo(function Streams({ k }: { k: number }) {
  const source = useJSON<FlowFile>('/atlas/earth/rivers.json')
  const tier = k >= 6 ? 7 : k >= 3 ? 5 : 3
  const shapes = useMemo(() => {
    function lines(items?: Flow[]) {
      return (
        fieldPath({ type: 'MultiLineString', coordinates: items?.filter(([s]) => s <= tier).map((o) => o[2]) ?? [] }) ??
        ''
      )
    }
    return { rivers: lines(source?.value?.streams), lakes: lines(source?.value?.lakes) }
  }, [source, tier])
  if (!source?.value) return null
  return (
    <g fill="none" pointerEvents="none">
      <path d={shapes.lakes} stroke="#2d6582" strokeWidth={0.85 / k} fill="#b9dfec" fillRule="evenodd" />
      <path d={shapes.rivers} stroke="#fff" strokeWidth={2 / k} opacity={0.8} />
      <path d={shapes.rivers} stroke="#246688" strokeWidth={1.18 / k} />
    </g>
  )
})
export const Borders = memo(function Borders({ k, active }: { k: number; active: string }) {
  const line = bounds.get(active)
  return (
    <>
      <g stroke="#313933" strokeWidth={0.55 / k} strokeOpacity={0.67} fill="transparent" strokeLinejoin="round">
        {paths.map((p) => (
          <path key={p.key} data-numeric={p.numeric} data-name={p.name} d={p.d} />
        ))}
      </g>
      {line && (
        <g pointerEvents="none" strokeLinejoin="round" fill="none">
          <path stroke="white" strokeWidth={3 / k} d={line} />
          <path stroke="#181e1c" strokeWidth={1.5 / k} d={line} />
        </g>
      )}
    </>
  )
})
function cursorPoint(el: SVGSVGElement, x: number, y: number): Coordinate {
  const rect = el.getBoundingClientRect()
  return [((x - rect.left) * wide) / rect.width, ((y - rect.top) * tall) / rect.height]
}
function urlView(initial?: View) {
  const url = new URL(location.href)
  const [k, x, y] = (url.searchParams.get('view') ?? '').split(',').map(Number)
  if (initial && !url.searchParams.has('view') && !positionInUrl(url)) return initial
  return [k, x, y].every(Number.isFinite) && k > 0 ? fit({ x, y, k }) : globalView
}

export type FieldReadout = { point: Coordinate; value?: number; cell: Coordinate; loading: boolean }
type MapProps = DeskProps & {
  active?: boolean
  layer: FieldLayer
  initial?: View
  startPoint?: Coordinate
  onPin?: (point: Coordinate) => void
  children?: ReactNode | ((info: FieldReadout) => ReactNode)
  streams?: boolean
  heading?: ReactNode
  tools?: ReactNode
  overlay?: (view: View) => ReactNode
  onSample?: (point: Coordinate) => string | undefined
  legend?: ReactNode
}
export default function FieldMap({
  id,
  choose,
  countries,
  layer,
  active = true,
  initial,
  startPoint,
  children,
  heading,
  tools,
  onPin,
  streams = false,
  overlay,
  onSample,
  legend,
}: MapProps) {
  const svg = useRef<SVGSVGElement>(null)
  const raster = useRef<HTMLCanvasElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const [view, setView] = useState(() => urlView(initial))
  const [place, setPlace] = useState(id)
  const pointer = useRef<{ id: number; start: Coordinate; last: Coordinate; moved: boolean } | undefined>(undefined)
  const [, refresh] = useState(0)
  const url = new URL(location.href)
  const point = startPoint && !positionInUrl(url) ? startPoint : pointFor({ countries, id, url })
  const here = countries.find((c) => c.id === id)
  const pins = useMemo(() => new Map(countries.map((p) => [p.numeric, p])), [countries])
  const first = useBinary(active ? layer.url : undefined, layer.width * layer.width * (layer.frames?.count ?? 1))
  const base = useBinary(active ? layer.minus?.url : undefined, layer.width * layer.width)
  const hill = useBinary(active && layer.terrain ? '/atlas/earth/light.bin' : undefined, 2160 * 1080)
  const shade = useMemo(() => (hill?.result ? new Int8Array(hill.result) : undefined), [hill])
  const data = useMemo(() => combine({ main: first?.result, extra: base?.result, layer }), [first, base, layer])
  const error = first?.error || base?.error
  const colors = useMemo(() => palette(layer), [layer])
  // Without a country the map has no pin: a press on a country chooses it.
  const pinned = id !== ''
  const value = pinned ? reading({ layer, data, point }) : undefined
  const cell = cellAt({ point, width: layer.width }).center
  const pixel = mapToPixel({ point, view })
  if (place !== id) {
    setPlace(id)
    if (view.k > 1 && !positionInUrl(new URL(location.href)))
      setView(magnify({ view, ratio: 1, pivot: pixel, center: true }))
  }
  const text = error ? 'Layer unavailable' : !data ? 'Loading…' : formatValue({ layer, value })
  const label = pinned ? onSample?.(point) : undefined
  const hide = () => {
    if (tip.current) tip.current.hidden = true
  }
  const focused = view.k > 1
  const transform = 'translate(' + view.x + ' ' + view.y + ') scale(' + view.k + ')'
  useEffect(() => {
    const canvas = raster.current
    if (!canvas || !data) return
    let frame = 0
    function redraw() {
      if (!canvas || !data) return
      const pixels = Math.round(clamp(canvas.clientWidth * window.devicePixelRatio, 780, 2160) / 2)
      if (canvas.width !== pixels * 2) {
        canvas.width = pixels * 2
        canvas.height = pixels
      }
      paint({ canvas, data, shade, width: layer.width, colors, view })
    }
    const enqueue = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(redraw)
    }
    const observer = new ResizeObserver(enqueue)
    observer.observe(canvas)
    enqueue()
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [colors, data, layer.width, shade, view])
  useEffect(() => {
    if (!active) return
    const u = new URL(location.href)
    if (view.k === 1 && !initial) u.searchParams.delete('view')
    else u.searchParams.set('view', [view.k, view.x, view.y].map((x) => Number(x.toFixed(3))).join(','))
    if (u.href !== location.href) history.replaceState(null, '', u)
    window.dispatchEvent(new Event('atlas-position'))
  }, [active, view, initial])
  useEffect(() => {
    const el = svg.current
    if (!el) return
    function wheel(e: WheelEvent) {
      if (!el || !(e.ctrlKey || e.metaKey)) return
      e.preventDefault()
      hide()
      const pivot = cursorPoint(el, e.clientX, e.clientY)
      setView((v) => magnify({ view: v, pivot, ratio: Math.exp(-e.deltaY * 0.012) }))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])
  function zoom(ratio: number, locate = false) {
    hide()
    const inside = pinned && pixel[0] > 0 && pixel[0] < wide && pixel[1] > 0 && pixel[1] < tall
    setView(
      magnify({ view, ratio, pivot: inside || locate ? pixel : [wide / 2, tall / 2], center: locate || (pinned && ratio > 1) }),
    )
  }
  function pin(pos: Coordinate, owner?: string) {
    if (!pinned && !owner) return
    if (owner && id !== owner) choose(owner)
    const url = new URL(location.href)
    url.searchParams.set('lon', String(pos[0]))
    url.searchParams.set('lat', String(pos[1]))
    history.replaceState(null, '', url)
    window.dispatchEvent(new Event('atlas-position'))
    refresh((v) => v + 1)
    onPin?.(pos)
    hide()
  }
  function pointerMove(e: PointerEvent<SVGSVGElement>) {
    const coords = cursorPoint(e.currentTarget, e.clientX, e.clientY)
    const drag = pointer.current
    if (drag?.id === e.pointerId && e.buttons) {
      const [x, y] = coords
      if (!drag.moved && Math.hypot(x - drag.start[0], y - drag.start[1]) < 6) return
      const dx = x - drag.last[0],
        dy = y - drag.last[1]
      if (!drag.moved && focused) e.currentTarget.setPointerCapture(e.pointerId)
      drag.moved = true
      drag.last = coords
      hide()
      if (focused) setView((v) => fit({ x: v.x + dx, y: v.y + dy, k: v.k }))
      return
    }
    if (e.pointerType === 'touch' || !tip.current || !data) return
    const p = pixelToMap({ pixel: coords, view })
    if (!p) {
      hide()
      return
    }
    const place = (e.target as SVGElement).dataset
    const title = pins.get(place.numeric ?? '')?.name ?? place.name
    const sample = onSample?.(p)
    const info = tip.current
    info.hidden = false
    info.textContent = [sample || title, compass(p), formatValue({ layer, value: reading({ layer, data, point: p }) })]
      .filter(Boolean)
      .join('\n')
    info.style.left = (coords[0] / wide) * 100 + '%'
    info.style.top = (coords[1] / tall) * 100 + '%'
    info.style.transform =
      'translate(' +
      (coords[0] > wide * 0.58 ? 'calc(-100% - 12px)' : '12px') +
      ',' +
      (coords[1] > tall * 0.48 ? 'calc(-100% - 12px)' : '12px') +
      ')'
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const drag = pointer.current
    pointer.current = undefined
    if (!drag || drag.id !== e.pointerId || drag.moved) return
    const pos = cursorPoint(e.currentTarget, e.clientX, e.clientY)
    const p = pixelToMap({ pixel: pos, view })
    const target = document.elementFromPoint(e.clientX, e.clientY) as SVGElement | null
    const owner = pins.get(target?.dataset.numeric ?? '')
    if (p) pin(p, owner?.id)
  }
  const range = layer.stops
  const rawPosition = value === undefined ? undefined : keyPosition({ value, stops: range })
  const details = typeof children === 'function' ? children({ point, value, cell, loading: !error && !data }) : children
  return (
    <section className="earth-field">
      {pinned && (
        <div className="earth-field-title">
          <div>
            <h2>{heading ?? layer.title}</h2>
            <p className="sub">{layer.detail}</p>
          </div>
          {tools && <div className="earth-field-tools">{tools}</div>}
        </div>
      )}
      <div className={'earth-layout' + (children ? ' has-info' : '')}>
        <div>
          <div className="earth-map">
            <svg className="field-under" aria-hidden="true" viewBox="0 0 960 480">
              <g transform={transform}>
                <FieldBackdrop land={noSample.land} sea={layer.oceans ? noSample.sea : '#e9f1f3'} />
              </g>
            </svg>
            <canvas hidden={!data} ref={raster} aria-hidden="true" />
            <svg
              className="field-over"
              ref={svg}
              role="group"
              aria-label={
                layer.title +
                (layer.unit ? ' · ' + layer.unit : '') +
                (pinned
                  ? '. Select a location or move the pin with the arrow keys.'
                  : '. Press a country to choose it.') +
                ' Press plus or minus to zoom, Home for the whole world.'
              }
              tabIndex={0}
              viewBox="0 0 960 480"
              style={{ touchAction: focused ? 'none' : 'pan-y' }}
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return
                const start = cursorPoint(e.currentTarget, e.clientX, e.clientY)
                pointer.current = { id: e.pointerId, start, last: start, moved: false }
              }}
              onPointerMove={pointerMove}
              onPointerLeave={hide}
              onPointerCancel={() => {
                pointer.current = undefined
                hide()
              }}
              onPointerUp={up}
              onDoubleClick={(e) => {
                const pivot = cursorPoint(e.currentTarget, e.clientX, e.clientY)
                setView(magnify({ view, pivot, ratio: 2, center: true }))
                hide()
              }}
              onKeyDown={(e) => {
                if (e.key === 'Home') setView(globalView)
                else if (e.key === '+' || e.key === '=') zoom(1.75)
                else if (e.key === '-') zoom(1 / 1.75)
                else {
                  const dir = (
                    { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowRight: [1, 0], ArrowLeft: [-1, 0] } as Record<
                      string,
                      number[]
                    >
                  )[e.key]
                  if (!dir || !pinned) return
                  const delta = (360 / layer.width) * (e.shiftKey ? 10 : 1)
                  const p: Coordinate = [
                    clamp(cell[0] + dir[0] * delta, -179.99999, 179.99999),
                    clamp(cell[1] + dir[1] * delta, -89.99999, 89.99999),
                  ]
                  pin(p)
                  const [x, y] = mapToPixel({ view, point: p })
                  if (x < 8 || x > wide - 8 || y < 8 || y > tall - 8)
                    setView(magnify({ view, pivot: [x, y], ratio: 1, center: true }))
                }
                e.preventDefault()
              }}
            >
              <g transform={transform}>
                {layer.clipToLand && <path d={sphere + fills} fill="#e9f1f3" fillRule="evenodd" pointerEvents="none" />}
                <Borders active={here?.numeric ?? ''} k={view.k} />
                {active && streams && <Streams k={view.k} />}
                {overlay && <g pointerEvents="none">{overlay(view)}</g>}
              </g>
              {pinned && (
                <g transform={'translate(' + pixel.join(' ') + ')'} pointerEvents="none">
                  <circle r="8" fill="#22231d" stroke="#fff" strokeWidth="2.25" />
                  <circle r="3" fill="white" />
                </g>
              )}
            </svg>
            <div className="earth-zoom">
              <button type="button" aria-label="Zoom in" disabled={view.k >= 32} onClick={() => zoom(1.8)}>
                +
              </button>
              <button type="button" aria-label="Zoom out" disabled={!focused} onClick={() => zoom(1 / 1.8)}>
                −
              </button>
              {pinned && (
                <button
                  type="button"
                  aria-label="Centre on pin"
                  title="Centre on pin"
                  onClick={() => zoom(Math.max(5, view.k) / view.k, true)}
                >
                  ◎
                </button>
              )}
              {focused && (
                <button type="button" aria-label="Show whole world" onClick={() => setView(globalView)}>
                  ↺
                </button>
              )}
            </div>
            <div hidden ref={tip} className="earth-tip" aria-hidden="true" />
            {!data && <div className="earth-pending">{text}</div>}
          </div>
          {pinned && (
            <div className="earth-reading" aria-live="polite">
              <span>
                {label ? <b>{label} · </b> : null}
                {compass(point)}
              </span>
              <strong>{text}</strong>
            </div>
          )}
          {legend ?? (
            <div className="earth-key">
              <div>
                <div
                  className="earth-band"
                  style={{ background: 'linear-gradient(to right,' + range.map((a) => a[1]).join(',') + ')' }}
                >
                  {rawPosition !== undefined && <i style={{ left: rawPosition * 100 + '%' }} />}
                </div>
                <div className="earth-ticks">
                  {range.map(([tick], i) => (
                    <span key={tick} style={{ left: (i / (range.length - 1)) * 100 + '%' }}>
                      {tick.toLocaleString('en', {
                        notation: Math.abs(tick) >= 1000 ? 'compact' : 'standard',
                        maximumSignificantDigits: 4,
                      })}
                    </span>
                  ))}
                </div>
              </div>
              <small className="earth-units">
                {layer.unit && <span>{layer.unit}</span>}
                <span>
                  <i title={layer.oceans ? 'Land without data' : undefined} style={{ background: noSample.land }} />
                  {layer.oceans && <i title="Sea without data" style={{ background: noSample.sea }} />}
                  No data
                </span>
              </small>
            </div>
          )}
        </div>
        {details && <aside>{details}</aside>}
      </div>
      <div className="earth-credit">
        {layer.credit.map((c) => (
          <a target="_blank" rel="noreferrer" key={c.href} href={c.href}>
            {c.label} ↗
          </a>
        ))}
        {layer.note && <span>{layer.note}</span>}
        {layer.terrain && <a href="https://www.ncei.noaa.gov/products/etopo-global-relief-model">Relief · NOAA</a>}
        <a href="https://www.naturalearthdata.com/">Natural Earth</a>
        <a href={layer.url} download>
          Grid ↓
        </a>
        {layer.minus && (
          <a href={layer.minus.url} download>
            Reference ↓
          </a>
        )}
      </div>
    </section>
  )
}
