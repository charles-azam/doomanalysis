import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { Borders, Streams, FieldBackdrop } from './FieldMap.tsx'
import { useJSON } from './useGrid.ts'
import { fieldPath, mapToPixel } from '../../model/earth/projection.ts'
import {
  globalView,
  updateSearch,
  fit,
  magnify,
  wide,
  tall,
  keyPosition,
  type Coordinate,
  type View,
} from '../../model/earth/field.ts'
import { responseColor, storageRoot, type Site, type Scale } from '../../model/earth/storage.ts'

export function WaterKey({ stops, value, unit }: { stops: Scale; value?: number; unit: string }) {
  const p = value == null ? undefined : keyPosition({ stops, value })
  return (
    <div className="earth-key">
      <div>
        <div
          className="earth-band"
          style={{ background: 'linear-gradient(to right,' + stops.map((s) => s[1]).join(',') + ')' }}
        >
          {p != null && <i style={{ left: 100 * p + '%' }} />}
        </div>
        <div className="earth-ticks">
          {stops.map(([n], i) => (
            <span key={n} style={{ left: (i * 100) / (stops.length - 1) + '%' }}>
              {n.toLocaleString('en')}
            </span>
          ))}
        </div>
      </div>
      <small>
        {unit} · <i /> No data
      </small>
    </div>
  )
}
function projected(point: Coordinate) {
  return mapToPixel({ point, view: globalView })
}
function focus(point?: Coordinate, k = 1) {
  return point ? magnify({ view: globalView, ratio: k, pivot: projected(point), center: true }) : globalView
}
function xy(e: PointerEvent<SVGSVGElement>): Coordinate {
  const rect = e.currentTarget.getBoundingClientRect()
  return [((e.clientX - rect.left) * wide) / rect.width, ((e.clientY - rect.top) * tall) / rect.height]
}
type Params<T extends Site> = {
  sites: T[]
  active?: T
  pick: (site: T) => void
  values: Map<number, number>
  name: (site: T) => string
  stops: Scale
  unit: string
  format: (v: number) => string
  title: string
  country: string
  areas?: boolean
}
export default function StorageMap<T extends Site>({
  sites,
  active,
  pick,
  values,
  name,
  stops,
  unit,
  format,
  title,
  country,
  areas = false,
}: Params<T>) {
  const viewKey = areas ? 'aquiferView' : 'reservoirView'
  const defaultView = useMemo(() => focus(active?.point, areas ? 8 : 4.5), [active, areas])
  const [view, setView] = useState<View>(() => {
    const [k, x, y] = (new URL(location.href).searchParams.get(viewKey) ?? '').split(',').map(Number)
    return [k, x, y].every(Number.isFinite) && k >= 1 ? fit({ k, x, y }) : defaultView
  })
  useEffect(() => {
    const serialize = (v: View) => [v.k, v.x, v.y].map((n) => Number(n.toFixed(3))).join(',')
    const key = serialize(view)
    // Save once the gesture has settled, and omit reconstructible defaults.
    const save = window.setTimeout(
      () => updateSearch({ [viewKey]: key === serialize(defaultView) ? undefined : key }),
      100,
    )
    return () => window.clearTimeout(save)
  }, [defaultView, view, viewKey])
  const [last, remember] = useState(active?.idx)
  const [hover, inspect] = useState<T>()
  const gesture = useRef<{ start: Coordinate; drag: boolean; id: number; view: View } | undefined>(undefined)
  const outlines = useJSON<Coordinate[][][]>(areas ? storageRoot + 'aquifer-lines.json' : undefined)
  const paths = useMemo(
    () => outlines?.value?.map((rings) => fieldPath({ type: 'MultiLineString', coordinates: rings }) ?? ''),
    [outlines],
  )
  const geo = useMemo(() => sites.map((s) => ({ site: s, point: projected(s.point) })), [sites])
  const visible = useMemo(
    () =>
      geo.filter(({ point }) => {
        const x = view.x + point[0] * view.k,
          y = view.y + point[1] * view.k
        return x > -10 && x < wide + 10 && y > -10 && y < tall + 10
      }),
    [geo, view],
  )
  const selected = hover ?? active
  const value = selected ? values.get(selected.idx) : undefined
  const current = active && mapToPixel({ point: active.point, view })
  if (active?.idx !== last) {
    remember(active?.idx)
    inspect(undefined)
    if (!current) setView(globalView)
    else if (current[0] < 10 || current[0] > wide - 10 || current[1] < 10 || current[1] > tall - 10)
      setView(focus(active!.point, view.k))
  }
  function zoom(multiplier: number) {
    inspect(undefined)
    const inside = current && current[0] >= 0 && current[0] <= wide && current[1] >= 0 && current[1] <= tall
    setView(
      magnify({ view, pivot: inside ? current! : [wide / 2, tall / 2], ratio: multiplier, center: multiplier > 1 }),
    )
  }
  function near(e: PointerEvent<SVGSVGElement>) {
    const idx = (e.target as SVGElement).dataset.idx
    if (idx != null) return visible.find((r) => r.site.idx === +idx)?.site ?? sites.find((r) => r.idx === +idx)
    const [x, y] = xy(e)
    let best: T | undefined
    let d = e.pointerType === 'touch' ? 22 : 10
    for (const entry of visible) {
      const delta = Math.hypot(entry.point[0] * view.k + view.x - x, entry.point[1] * view.k + view.y - y)
      if (delta < d) {
        best = entry.site
        d = delta
      }
    }
    return best
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const a = gesture.current
    if (a && a.id === e.pointerId) {
      const p = xy(e),
        dx = p[0] - a.start[0],
        dy = p[1] - a.start[1]
      if (Math.hypot(dx, dy) > 6 && !a.drag) {
        a.drag = true
        if (a.view.k > 1) e.currentTarget.setPointerCapture(e.pointerId)
      }
      if (a.drag && a.view.k > 1) {
        inspect(undefined)
        setView(fit({ ...a.view, x: a.view.x + dx, y: a.view.y + dy }))
      }
      return
    }
    if (e.pointerType !== 'touch') inspect(near(e))
  }
  function release(e: PointerEvent<SVGSVGElement>) {
    const a = gesture.current
    gesture.current = undefined
    if (a?.id === e.pointerId && !a.drag) {
      const next = near(e)
      if (next) {
        pick(next)
        inspect(undefined)
      }
    }
  }
  const mark = (site: T) => {
    const [x, y] = mapToPixel({ point: site.point, view })
    return (
      <g pointerEvents="none">
        <circle cx={x} cy={y} r={8} fill="none" stroke="#fff" strokeWidth="5" />
        <circle cx={x} cy={y} r={8} fill="none" stroke="#231f1e" strokeWidth="2.6" />
      </g>
    )
  }
  const legendColor = (s: T) => responseColor({ stops, value: values.get(s.idx) })
  const markers = useMemo(() => {
    const colored = (site: T) => responseColor({ stops, value: values.get(site.idx) })
    const r = (view.k < 2 ? 2.45 : view.k < 8 ? 3.6 : 4.7) / view.k
    // Keep individual hit targets. Include off-screen
    // anchors when their polygons can still reach into the map.
    return (
      <>
        {paths &&
          sites.map((s) => (
            <path
              key={s.idx}
              d={paths[s.idx]}
              data-idx={s.idx}
              fill={colored(s)}
              fillRule="evenodd"
              stroke="#43351f"
              strokeWidth={0.45 / view.k}
            />
          ))}
        {(!areas || view.k <= 6 || !paths) &&
          visible.map(({ site, point }) => (
            <circle
              key={site.idx}
              data-idx={site.idx}
              cx={point[0]}
              cy={point[1]}
              r={r}
              fill={colored(site)}
              stroke="#4b463d"
              strokeWidth={0.48 / view.k}
            />
          ))}
      </>
    )
  }, [paths, visible, sites, view.k, areas, values, stops])
  return (
    <>
      <div className="earth-map">
        <svg
          className="field-over"
          viewBox="0 0 960 480"
          tabIndex={0}
          role="group"
          aria-label={title + '. Zoom with plus and minus. Home shows the world. The arrow keys step between sites.'}
          onKeyDown={(e) => {
            if (e.key === 'Home') setView(globalView)
            else if (e.key === '+' || e.key === '=') zoom(1.7)
            else if (e.key === '-') zoom(1 / 1.7)
            else if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key) && sites.length) {
              const offset = sites.findIndex((s) => s.idx === active?.idx)
              const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
              pick(sites[(offset + delta + sites.length) % sites.length])
              inspect(undefined)
            } else return
            e.preventDefault()
          }}
          style={{ touchAction: view.k > 1 ? 'none' : 'pan-y' }}
          onPointerDown={(e) => {
            if (e.button === 0 && e.isPrimary) gesture.current = { id: e.pointerId, view, start: xy(e), drag: false }
          }}
          onPointerMove={move}
          onPointerUp={release}
          onPointerLeave={() => inspect(undefined)}
          onPointerCancel={() => {
            gesture.current = undefined
            inspect(undefined)
          }}
        >
          <g transform={'translate(' + view.x + ' ' + view.y + ') scale(' + view.k + ')'}>
            <FieldBackdrop sea="#e9f1f3" land="#f3f1e9" />
            <Borders k={view.k} active={country} />
            {!areas && <Streams k={view.k} />}
            <g>{markers}</g>
            {paths && selected && (
              <path
                d={paths[selected.idx]}
                fillRule="evenodd"
                fill={legendColor(selected)}
                stroke="#1b231a"
                strokeWidth={2 / view.k}
                pointerEvents="none"
              />
            )}
          </g>
          {selected && mark(selected)}
        </svg>
        <div className="earth-zoom">
          <button type="button" aria-label={'Zoom in · ' + title} disabled={view.k >= 32} onClick={() => zoom(1.8)}>
            +
          </button>
          <button
            type="button"
            aria-label={'Zoom out · ' + title}
            disabled={view.k === 1}
            onClick={() => zoom(1 / 1.8)}
          >
            −
          </button>
          {active && (
            <button
              type="button"
              aria-label={'Centre on ' + name(active)}
              onClick={() => setView(focus(active.point, Math.max(areas ? 12 : 7, view.k)))}
            >
              ◎
            </button>
          )}
          {view.k > 1 && (
            <button type="button" aria-label={'Whole world · ' + title} onClick={() => setView(globalView)}>
              ↺
            </button>
          )}
        </div>
      </div>
      <div className="earth-reading" aria-live="polite">
        <span>
          {selected ? (
            <>
              <b>{name(selected)}</b>
              {' · ' + selected.iso.join(' / ')}
            </>
          ) : (
            title
          )}
        </span>
        <strong>{value == null ? '—' : format(value)}</strong>
      </div>
      <WaterKey {...{ stops, value, unit }} />
      {outlines?.failed && <p className="sub">Boundaries unavailable. Points mark the sampled systems.</p>}
    </>
  )
}
