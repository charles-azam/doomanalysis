import { useState, useRef, useEffect, type KeyboardEvent, type PointerEvent } from 'react'
import { bounded, overview, zoomAt } from '../model/atlas-view.ts'
import type { DeskProps } from './AtlasDesk.tsx'
import type { Mark } from './AtlasMap.tsx'
import { missingColor, type MagnitudeScale } from '../model/map-scale.ts'
import type { Area } from '../model/europe-shapes.ts'
import '../styles/atlas-europe.css'

export function EuropeMap({
  id,
  preview,
  choose,
  marks,
  scale,
  title,
  shapes,
}: Pick<DeskProps, 'id' | 'choose'> & {
  preview?: string
  marks: Mark[]
  scale: MagnitudeScale
  title: string
  shapes: Area[]
}) {
  const [hover, setHover] = useState<string>()
  const [view, setView] = useState(overview)
  const svg = useRef<SVGSVGElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const drag = useRef({ id: -1, x: 0, y: 0, moved: false })
  const [pointer, setPointer] = useState(false)
  const rows = new Map(marks.map((m) => [m.numeric, m]))
  const selectable = shapes.flatMap((s) => {
    const row = rows.get(s.numeric)
    return row ? [{ s, row }] : []
  })
  const current = selectable.find(({ row }) => row.id === (hover || preview || id))
  const tab = marks.find((m) => m.id === id) ?? marks.find((m) => m.value != null)
  // Reuse AtlasMap's bounded camera in its own 832 × 380 coordinates.
  const xRatio = 640 / 832,
    yRatio = 490 / 380
  function zoom(ratio: number) {
    const c = current?.s.center
    setView((v) =>
      zoomAt({
        view: v,
        ratio,
        x: c ? Math.min(832, Math.max(0, (c[0] / xRatio) * v.k + v.x)) : 416,
        y: c ? Math.min(380, Math.max(0, (c[1] / yRatio) * v.k + v.y)) : 190,
      }),
    )
    setHover(undefined)
  }
  useEffect(() => {
    const el = svg.current
    if (!el) return
    function wheel(event: WheelEvent) {
      if (!el || !(event.ctrlKey || event.metaKey)) return
      event.preventDefault()
      const box = el.getBoundingClientRect()
      const x = ((event.clientX - box.left) * 832) / box.width
      const y = ((event.clientY - box.top) * 380) / box.height
      setView((v) => zoomAt({ view: v, x, y, ratio: Math.exp(-event.deltaY * 0.012) }))
      setHover(undefined)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])
  function move(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const d = drag.current
    if (d.id === event.pointerId && event.buttons && view.k > 1) {
      const dx = event.clientX - d.x,
        dy = event.clientY - d.y
      if (!d.moved && Math.hypot(dx, dy) < 4) return
      if (!d.moved) event.currentTarget.setPointerCapture(event.pointerId)
      d.moved = true
      d.x = event.clientX
      d.y = event.clientY
      setHover(undefined)
      setView((v) => bounded({ k: v.k, x: v.x + (dx * 832) / box.width, y: v.y + (dy * 380) / box.height }))
      return
    }
    if (!tip.current || event.pointerType === 'touch') return
    const x = event.clientX - box.left,
      y = event.clientY - box.top
    tip.current.style.left = x + 'px'
    tip.current.style.top = y + 'px'
    tip.current.style.transform =
      'translate(' +
      (x > box.width * 0.5 ? 'calc(-100% - 13px)' : '13px') +
      ',' +
      (y > box.height * 0.52 ? 'calc(-100% - 9px)' : '10px') +
      ')'
    setPointer(true)
    setHover((event.target as SVGElement).closest('g[data-member]')?.getAttribute('data-member') ?? undefined)
  }
  function keyboard(event: KeyboardEvent<SVGGElement>, row: Mark, here: Area) {
    setPointer(false)
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      choose(row.id)
      return
    }
    const dir = (
      { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as Record<string, number[]>
    )[event.key]
    if (!dir) return
    event.preventDefault()
    const near = selectable
      .flatMap(({ s, row }) => {
        const dx = s.center[0] - here.center[0],
          dy = s.center[1] - here.center[1]
        const forward = dx * dir[0] + dy * dir[1]
        if (forward <= 0) return []
        // Short steps near the arrow direction win over distant, off-axis states.
        return [{ id: row.id, distance: (dx * dx + dy * dy) / forward }]
      })
      .sort((a, b) => a.distance - b.distance)[0]
    if (near) {
      const spot = selectable.find(({ row }) => row.id === near.id)?.s.center
      if (spot && view.k > 1)
        setView((v) => bounded({ k: v.k, x: 416 - (spot[0] / xRatio) * v.k, y: 190 - (spot[1] / yRatio) * v.k }))
      event.currentTarget.ownerSVGElement?.querySelector<SVGGElement>('[data-member="' + near.id + '"]')?.focus()
    }
  }
  return (
    <div className="atlas-europe">
      <div className="map-frame">
        <svg
          ref={svg}
          viewBox="0 0 640 490"
          aria-label={title}
          role="group"
          style={{
            touchAction: view.k > 1 ? 'pinch-zoom' : 'pan-y pinch-zoom',
            cursor: view.k > 1 ? 'grab' : undefined,
          }}
          onPointerDown={(e) => {
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
            setPointer(e.pointerType !== 'touch')
          }}
          onPointerMove={move}
          onDoubleClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect()
            const x = ((e.clientX - box.left) * 832) / box.width,
              y = ((e.clientY - box.top) * 380) / box.height
            setView((v) => zoomAt({ view: v, x, y, ratio: 2 }))
            setHover(undefined)
          }}
          onPointerLeave={() => setHover(undefined)}
        >
          <g transform={`translate(${view.x * xRatio} ${view.y * yRatio}) scale(${view.k})`}>
            {shapes.map((s) => (
              <path
                key={s.name}
                d={s.d}
                fill={missingColor}
                stroke="white"
                strokeWidth={0.9 / Math.sqrt(view.k)}
                onPointerEnter={() => setHover(undefined)}
              />
            ))}
            {selectable.map(({ s, row }) => (
              <g
                key={row.id}
                data-member={row.id}
                role="button"
                tabIndex={row.id === tab?.id ? 0 : -1}
                aria-label={row.name + ' · ' + row.label + (row.detail ? ' · ' + row.detail : '')}
                aria-pressed={id === row.id}
                onFocus={() => {
                  setPointer(false)
                  setHover(row.id)
                }}
                onBlur={() => setHover(undefined)}
                onKeyDown={(e) => keyboard(e, row, s)}
                onClick={() => {
                  if (!drag.current.moved) {
                    setHover(undefined)
                    choose(row.id)
                  }
                }}
                fill={scale.shade(row.value)}
              >
                <path d={s.d} stroke="white" strokeWidth={0.9 / Math.sqrt(view.k)} />
                {s.area * view.k * view.k < 50 && (
                  <circle cx={s.center[0]} cy={s.center[1]} r={6 / view.k} stroke="white" strokeWidth={1.5 / view.k} />
                )}
              </g>
            ))}
            {selectable
              .filter(({ row }) => row.id === id || row.id === current?.row.id)
              .map(({ s, row }) => (
                <g
                  key={row.id}
                  className="region-outline"
                  pointerEvents="none"
                  fill="none"
                  stroke={id === row.id ? '#112927' : '#624114'}
                  strokeWidth={(id === row.id ? 2.1 : 1.7) / Math.sqrt(view.k)}
                >
                  {s.area * view.k * view.k < 50 ? (
                    <circle cx={s.center[0]} cy={s.center[1]} r={7 / view.k} />
                  ) : (
                    <path d={s.d} />
                  )}
                </g>
              ))}
          </g>
        </svg>
        <div ref={tip} className="map-hover" hidden={!hover || !pointer || !current} aria-hidden="true">
          <b>{current?.row.name}</b> {current?.row.label}
          {current?.row.detail && <small>{current.row.detail}</small>}
        </div>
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
      </div>
      <div className="magnitude-key">
        <div className="scale-caption">
          <span>{scale.unit}</span>
          <span>
            {current && (
              <>
                {current.row.name} <b>{current.row.label}</b>
                {current.row.detail && ' · ' + current.row.detail}
              </>
            )}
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
          {current?.row.value != null && <i style={{ left: scale.position(current.row.value) * 100 + '%' }} />}
        </div>
      </div>
    </div>
  )
}
