import { memo, useRef, useState, type PointerEvent } from 'react'
import { missingColor, type MagnitudeScale } from '../../model/map-scale.ts'
import { areaText, type LocalReading, type RegionalSheet, type RegionSelection } from '../../model/society/regions.ts'

type View = { x: number; y: number; k: number }
const initial: View = { x: 900, y: 600, k: 1 }
const limit = (v: number, min: number, max: number) => Math.min(Math.max(min, v), max)
function constrain({ x, y, k }: View): View {
  const w = 900 / k,
    h = 600 / k
  return { x: limit(x, w, 1800 - w), y: limit(y, h, 1200 - h), k }
}

type SurfaceProps = {
  rows: LocalReading[]
  scale: MagnitudeScale
  pick: (id: string) => void
  show: (row?: LocalReading) => void
}

const Areas = memo(function Areas({ rows, scale, pick, show }: SurfaceProps) {
  const small = rows.filter((r) => r.area.tiny && r.area.point)
  const events = (row: LocalReading) => ({
    onPointerEnter: (e: PointerEvent<SVGElement>) => {
      if (e.pointerType !== 'touch' && !e.buttons) show(row)
    },
    onPointerLeave: () => show(),
    onClick: () => pick(row.area.id),
  })
  return (
    <>
      <g fillRule="evenodd" stroke="#fff" strokeWidth={rows.length > 200 ? 0.9 : 1.65} strokeLinejoin="round">
        {rows.map(
          (row) =>
            row.area.d && <path key={row.area.id} d={row.area.d} fill={scale.shade(row.value)} {...events(row)} />,
        )}
      </g>
      {small.map((row) => (
        <circle
          key={row.area.id}
          cx={row.area.point![0]}
          cy={row.area.point![1]}
          r={rows.length < 45 ? 15 : rows.length < 300 ? 8 : 3.5}
          stroke="#fff"
          strokeWidth={1}
          fill={scale.shade(row.value)}
          {...events(row)}
        />
      ))}
    </>
  )
})

export default function RegionalMap({
  rows,
  pick,
  selected,
  preview,
  scale,
  settings,
  labels,
  title,
  source = '#regional-method',
}: Omit<SurfaceProps, 'show'> & {
  selected: LocalReading
  preview?: LocalReading
  settings: Pick<RegionSelection, 'unit'>
  labels: RegionalSheet['labels']
  title: string
  source?: string
}) {
  const [view, move] = useState(initial)
  const [highlight, show] = useState<LocalReading>()
  const drag = useRef<{ x: number; y: number; moving: boolean; view: View } | undefined>(undefined)
  const suppress = useRef(false)
  const focus = highlight ?? preview ?? selected
  const { unit } = settings
  const { x, y, k } = view
  const w = 1800 / k,
    h = 1200 / k
  const { area } = focus
  const value = areaText({ value: focus.value, unit })
  const zoom = (factor: number) => {
    const [cx, cy] = area.point ?? [x, y]
    move(constrain({ x: factor > 1 ? cx : x, y: factor > 1 ? cy : y, k: limit(k * factor, 1, 24) }))
  }
  const over = (e: PointerEvent<SVGSVGElement>) => {
    const ref = drag.current
    if (!ref || k === 1) return
    const dx = e.clientX - ref.x,
      dy = e.clientY - ref.y
    if (!ref.moving && Math.hypot(dx, dy) < 5) return
    ref.moving = true
    e.currentTarget.setPointerCapture(e.pointerId)
    const factor = w / e.currentTarget.getBoundingClientRect().width
    move(constrain({ x: ref.view.x - dx * factor, y: ref.view.y - dy * factor, k }))
  }
  const dots = rows.some((r) => r.area.tiny)
  const pin = area.point
  const outside = pin && (Math.abs(pin[0] - x) > w / 2 || Math.abs(pin[1] - y) > h / 2)
  return (
    <figure className="regional-map">
      <figcaption className="soc-row">
        <span>
          <strong>{area.name}</strong>{' '}
          <a href={source} aria-label={area.name + ' · ' + value + ' · Source'}>
            {value}
          </a>
        </span>
        <span className="regional-tools">
          <button type="button" aria-label="Zoom out on regional map" disabled={k === 1} onClick={() => zoom(0.5)}>
            −
          </button>
          <button type="button" disabled={k === 1} onClick={() => move(initial)}>
            Reset
          </button>
          <button type="button" aria-label="Zoom into selected area" disabled={k >= 24} onClick={() => zoom(2)}>
            +
          </button>
        </span>
      </figcaption>
      <svg
        role="img"
        aria-label={title + '. Use the area table to choose by name.'}
        viewBox={[x - w / 2, y - h / 2, w, h].join(' ')}
        onPointerLeave={() => show(undefined)}
        onPointerDown={(e) => {
          suppress.current = false
          drag.current = { x: e.clientX, y: e.clientY, view, moving: false }
        }}
        onPointerMove={over}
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
        <Areas rows={rows} pick={pick} show={show} scale={scale} />
        <g pointerEvents="none">
          {labels.map(([left, top, label]) => (
            <text x={left} y={top} fontSize={42} textAnchor="middle" fill="#4d5550" key={label}>
              {label}
            </text>
          ))}
          {(focus === selected ? [selected] : [selected, focus]).map((row, i) => (
            <g key={row.area.id} fill="none" stroke={i === 0 ? '#3d3024' : '#1f2623'} opacity={focus === row ? 1 : 0.6}>
              {row.area.d && <path d={row.area.d} strokeWidth={4.6 / k} strokeLinejoin="round" />}
              {row.area.point && (
                <circle cx={row.area.point[0]} cy={row.area.point[1]} r={10 / k} fill="#fff" strokeWidth={4 / k} />
              )}
            </g>
          ))}
        </g>
      </svg>
      <div className="magnitude-key">
        <div className="scale-caption">
          <span>{scale.unit}</span>
          <span>
            {outside ? (
              <button type="button" onClick={() => move(initial)}>
                Show selected area
              </button>
            ) : (
              title
            )}
          </span>
          <span>
            <i style={{ background: missingColor }} />
            No data
          </span>
        </div>
        <div className="scale-strip" style={{ background: scale.gradient }}>
          {scale.ticks.map((t, i) => (
            <span key={t.value} style={{ left: t.at * 100 + '%' }}>
              {i === 0 && t.value !== 0 && '≤'}
              {t.label}
              {i === scale.ticks.length - 1 && '+'}
            </span>
          ))}
          {focus.value != null && <i style={{ left: scale.position(focus.value) * 100 + '%' }} />}
        </div>
      </div>
      {(dots || labels.length > 0) && (
        <p className="soc-caption">
          {[dots ? 'Dots mark small areas' : '', labels.length ? 'Insets use separate scales' : '']
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
    </figure>
  )
}
