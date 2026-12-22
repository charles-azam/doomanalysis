import { memo, useMemo, useRef, useState, type PointerEvent } from 'react'
import { cityChanges, cityColor, type City, type CityRow } from '../../model/society/cities.ts'
import {
  annotations,
  cityBase,
  citySize,
  cityThreshold,
  clamp,
  height,
  initial,
  width,
  within,
  type Camera,
  type Dot,
} from '../../model/society/city-map.ts'
import { figure } from '../../model/society/figures.ts'
import { urbanText, wup, surfaces, type Surface } from '../../model/society/urban.ts'

type Props = {
  cities: City[]
  rows: CityRow[]
  selected: CityRow
  preview?: CityRow
  numeric?: string
  compare: boolean
  pick: (row: CityRow) => void
  unit: Surface
  compact?: boolean
}

const Symbols = memo(function Symbols({
  dots,
  compare,
  pick,
  show,
}: {
  dots: Dot[]
  compare: boolean
  pick: (row: CityRow) => void
  show: (row?: CityRow) => void
}) {
  return (
    <g className="city-symbols">
      {dots.map(({ row, x, y, r }) => (
        <g
          key={row.city.id}
          transform={'translate(' + x + ' ' + y + ')'}
          onPointerEnter={(e) => {
            if (e.pointerType !== 'touch' && !e.buttons) show(row)
          }}
          onPointerLeave={() => show()}
          onClick={() => pick(row)}
        >
          <circle
            r={r}
            fill={cityColor({ row, compare })}
            fillOpacity={0.78}
            stroke="#fff"
            strokeWidth={Math.min(1, r / 5)}
          />
          {r < 8 && <circle r="8" fill="transparent" />}
        </g>
      ))}
    </g>
  )
})

export default function CityMap({
  cities,
  rows,
  selected,
  preview,
  numeric,
  compare,
  pick,
  unit,
  compact = typeof window !== 'undefined' && window.matchMedia('(max-width: 600px)').matches,
}: Props) {
  const [camera, move] = useState(initial)
  const [hover, show] = useState<CityRow>()
  const drag = useRef<{ x: number; y: number; moving: boolean; view: Camera } | undefined>(undefined)
  const suppress = useRef(false)
  const map = useMemo(() => cityBase({ cities, numeric }), [cities, numeric])
  const located = useMemo(
    () =>
      rows
        .map((row) => {
          const [x, y] = map.projection(row.point)!
          return { row, x, y }
        })
        .sort((a, b) => b.row.sample[0] - a.row.sample[0]),
    [map, rows],
  )
  const { x, y, k } = camera
  const limit = cityThreshold({ global: map.global, zoom: k })
  const focus = hover && rows.includes(hover) ? hover : preview && rows.includes(preview) ? preview : selected
  const focusID = focus.city.id
  const screen = useMemo(() => {
    const dots: Dot[] = []
    let active: Dot | undefined
    for (const pos of located) {
      const { row } = pos
      const isFocus = row.city.id === focusID
      if (!isFocus && row.sample[0] < limit) continue
      const cx = width / 2 + (pos.x - x) * k,
        cy = height / 2 + (pos.y - y) * k
      const r = citySize({ n: row.sample[0], scale: map.scale, zoom: k })
      if (cx < -r || cx > width + r || cy < -r || cy > height + r) continue
      const dot = { row, x: cx, y: cy, r }
      dots.push(dot)
      if (isFocus) active = dot
    }
    return { dots, active, ...annotations({ dots, focus: focusID, compact }) }
  }, [located, focusID, limit, map.scale, k, x, y, compact])
  function zoom(ratio: number, locate = false) {
    const [cx, cy] = map.projection(focus.point)!
    move(within({ x: ratio > 1 || locate ? cx : x, y: ratio > 1 || locate ? cy : y, k: clamp(k * ratio, 1, 32) }))
    show(undefined)
  }
  function pan(event: PointerEvent<SVGSVGElement>) {
    const ref = drag.current
    if (!ref || k === 1) return
    const dx = event.clientX - ref.x,
      dy = event.clientY - ref.y
    if (!ref.moving && Math.hypot(dx, dy) < 5) return
    ref.moving = true
    event.currentTarget.setPointerCapture(event.pointerId)
    const scale = width / event.currentTarget.getBoundingClientRect().width / k
    move(within({ x: ref.view.x - dx * scale, y: ref.view.y - dy * scale, k }))
  }
  const { active } = screen
  const reference = map.reference / (k >= 16 ? 10 : k >= 4 ? 4 : 1)
  const diameter = ((citySize({ n: reference, scale: map.scale, zoom: k }) * 2) / width) * 100
  const short = urbanText({ unit, value: focus.value })
  return (
    <figure className="regional-map city-map">
      <figcaption className="soc-row">
        <span>
          <strong title={focus.city.name}>{focus.city.name}</strong>
          <a href={wup.cities} title={urbanText({ unit, value: focus.value, full: true }) + ' ' + surfaces[unit][1]}>
            {short} {unit === 'people' ? '' : surfaces[unit][1]}
          </a>
        </span>
        <span className="regional-tools">
          <button type="button" aria-label="Zoom out on city map" disabled={k === 1} onClick={() => zoom(0.5)}>
            −
          </button>
          <button type="button" disabled={k === 1} onClick={() => move(initial)}>
            Reset
          </button>
          <button type="button" aria-label="Zoom into selected city" disabled={k >= 32} onClick={() => zoom(2)}>
            +
          </button>
        </span>
      </figcaption>
      <svg
        role="img"
        aria-label="City population. Choose a centre from the adjacent list."
        viewBox={[0, 0, width, height].join(' ')}
        onPointerLeave={() => show(undefined)}
        onPointerDown={(e) => {
          suppress.current = false
          drag.current = { x: e.clientX, y: e.clientY, moving: false, view: camera }
        }}
        onPointerMove={pan}
        onPointerCancel={() => {
          drag.current = undefined
        }}
        onClickCapture={(e) => {
          if (suppress.current) e.stopPropagation()
          suppress.current = false
        }}
        onPointerUp={() => {
          suppress.current = !!drag.current?.moving
          drag.current = undefined
        }}
        style={{ touchAction: k > 1 ? 'none' : 'pan-y' }}
      >
        <g
          transform={'translate(' + (width / 2 - k * x) + ' ' + (height / 2 - k * y) + ') scale(' + k + ')'}
          pointerEvents="none"
        >
          {map.sphere ? <path d={map.sphere} fill="#f3f6f6" /> : <rect width={width} height={height} fill="#eff5f5" />}
          <path d={map.lands} fill="#e9e9df" stroke="#adbaae" strokeWidth={0.85 / k} strokeLinejoin="round" />
          {map.home && <path d={map.home} fill="#fdfcf8" stroke="#627366" strokeWidth={1.6 / k} />}
        </g>
        <Symbols dots={screen.dots} {...{ compare, pick, show }} />
        <g pointerEvents="none">
          {active && (
            <g transform={'translate(' + active.x + ' ' + active.y + ')'}>
              <circle r={active.r} fill={cityColor({ row: active.row, compare })} />
              <circle r={Math.max(7, active.r + 3)} fill="none" stroke="#fff" strokeWidth={6} />
              <circle r={Math.max(7, active.r + 3)} fill="none" stroke="#202a22" strokeWidth={2.8} />
            </g>
          )}
          {screen.labels.map((label) => (
            <text
              key={label.id}
              x={label.x}
              y={label.y}
              fontSize={screen.size}
              textAnchor="middle"
              dominantBaseline="central"
              fontWeight={label.active ? 'bold' : 'normal'}
              fill="#17261e"
              stroke="white"
              strokeWidth={5}
              paintOrder="stroke"
            >
              {label.label}
            </text>
          ))}
        </g>
      </svg>
      <p className="soc-caption city-legend">
        <i style={{ width: diameter + '%' }} />
        <span>{figure({ value: reference, abbreviated: true })} people · Circle area</span>
        {limit > 50000 && <span> · ≥ {figure({ value: limit, abbreviated: true })} at this zoom</span>}
        {!active && (
          <button type="button" className="area-pick" onClick={() => zoom(1, true)}>
            Locate
          </button>
        )}
      </p>
      {compare && (
        <p className="soc-caption city-change-key">
          <strong>{surfaces[unit][0]}</strong>
          {Object.entries(cityChanges).map(([label, color]) => (
            <span key={label}>
              <i aria-hidden="true" style={{ backgroundColor: color }} />
              {label}
            </span>
          ))}
        </p>
      )}
    </figure>
  )
}
