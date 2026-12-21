import { useState, type PointerEvent } from 'react'
import { clamp } from '../../model/earth/field.ts'
type Value = number | null | undefined
export type Line = { label: string; color: string; points: Value[]; dashed?: boolean; href: string; digits?: number }
type Props = {
  lines: Line[]
  start: number
  title: string
  unit: string
  active: number
  pick: (year: number) => void
  dates?: number[]
  percentScale?: boolean
  selectOnClick?: boolean
  axisZero?: boolean
  compact?: boolean
}
export default function Series({
  lines,
  start,
  title,
  unit,
  active,
  pick,
  dates,
  axisZero = false,
  compact = false,
  percentScale = false,
  selectOnClick = false,
}: Props) {
  const [preview, inspect] = useState<number>()
  const n = Math.max(...lines.map((r) => r.points.length)),
    end = start + n - 1
  const values = lines.flatMap((r) => r.points.filter((v): v is number => v != null && isFinite(v)))
  if (!values.length) return <p className="sub">{title} · No observations in this series.</p>
  const min = Math.min(...values),
    max = Math.max(...values)
  const delta = max === min ? Math.max(1, Math.abs(max) * 0.25) : max - min
  const raw = (axisZero ? Math.max(max, 0) - Math.min(min, 0) : delta) / 3 || 1
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = percentScale ? 25 : ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((a) => a * power >= raw) ?? 10) * power
  const low = Math.floor((axisZero ? Math.min(min, 0) : max === min ? min - delta / 2 : min) / step) * step
  const high = percentScale
    ? 100
    : Math.ceil((axisZero ? Math.max(max, 0) : max === min ? max + delta / 2 : max) / step) * step ||
      (low === 0 ? step : 0)
  const scale = high - low || step
  const ticks = Array.from({ length: Math.round(scale / step) + 1 }, (_, i) => low + i * step)
  const w = 540,
    h = compact ? 110 : 144,
    left = 55,
    pad = 21
  const x = (i: number) => left + (i * (w - left - pad)) / (n - 1)
  const y = (number: number) => h - ((h - 14) * (number - low)) / scale
  const index = clamp((preview ?? active) - start, 0, n - 1)
  function yearAt(e: PointerEvent<SVGSVGElement>) {
    const pos = e.currentTarget.getBoundingClientRect()
    return (
      start +
      clamp(Math.round(((((e.clientX - pos.left) / pos.width) * w - left) * (n - 1)) / (w - left - pad)), 0, n - 1)
    )
  }
  function stepYear(direction: number) {
    if (!dates) return clamp(active + direction, start, end)
    const valid = dates.filter((v) => (v - active) * direction > 0)
    return valid.length ? (direction < 0 ? Math.max(...valid) : Math.min(...valid)) : active
  }
  const labels = new Intl.NumberFormat('en', {
    maximumSignificantDigits: 4,
    notation: Math.max(Math.abs(min), Math.abs(max)) >= 10000 ? 'compact' : 'standard',
  })
  const interval = n > 105 ? 25 : n > 55 ? 15 : n > 30 ? 10 : n > 15 ? 5 : n > 9 ? 3 : 2
  const years =
    dates && dates.length <= 8
      ? [...dates].sort((a, b) => a - b)
      : Array.from(
          new Set([
            start,
            ...Array.from({ length: n }, (_, i) => i + start).filter(
              (v) => v % interval === 0 && v - start >= interval * 0.62 && end - v >= interval * 0.62,
            ),
            end,
          ]),
        )
  return (
    <figure className="earth-series">
      <figcaption>
        <h3>
          {title} <small>{unit}</small>
        </h3>
        <b>{start + index}</b>
      </figcaption>
      <div>
        {lines.map((line) => {
          const value = line.points[index]
          return (
            <a key={line.label} href={line.href} target="_blank" rel="noreferrer" style={{ color: line.color }}>
              <i style={{ borderTopStyle: line.dashed ? 'dashed' : 'solid' }} />
              {line.label}{' '}
              <b>{value == null ? '—' : value.toLocaleString('en', { maximumFractionDigits: line.digits ?? 1 })}</b>
            </a>
          )
        })}
      </div>
      <svg
        viewBox={'0 0 ' + w + ' ' + (h + 27)}
        role="slider"
        aria-label={title + ' by year'}
        aria-valuemin={start}
        aria-valuemax={end}
        aria-valuenow={index + start}
        tabIndex={0}
        onPointerDown={(e) => {
          inspect(undefined)
          pick(yearAt(e))
        }}
        onPointerLeave={() => {
          if (selectOnClick) inspect(undefined)
        }}
        onPointerMove={(e) => {
          if (selectOnClick) {
            if (e.pointerType === 'mouse') inspect(yearAt(e))
          } else if (e.pointerType === 'mouse' || e.buttons) pick(yearAt(e))
        }}
        onKeyDown={(e) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
          e.preventDefault()
          inspect(undefined)
          pick(e.key === 'Home' ? start : e.key === 'End' ? end : stepYear(e.key === 'ArrowLeft' ? -1 : 1))
        }}
      >
        {ticks.map((t) => (
          <g key={t}>
            <text x={left - 7} y={y(t) + 5} textAnchor="end">
              {labels.format(Math.abs(t) < step * 1e-5 ? 0 : t)}
            </text>
            <line x1={left} x2={w - pad} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#aaa' : '#e2e4df'} />
          </g>
        ))}
        {years.map((yr) => (
          <text key={yr} x={x(yr - start)} y={h + 21} textAnchor="middle">
            {yr}
          </text>
        ))}
        {lines.map((row) => (
          <g key={row.label} fill={row.color}>
            <path
              d={row.points
                .map((v, i) =>
                  v == null
                    ? ''
                    : (i === 0 || row.points[i - 1] == null ? 'M' : 'L') + x(i).toFixed(2) + ',' + y(v).toFixed(2),
                )
                .join('')}
              stroke={row.color}
              strokeWidth={1.85}
              strokeDasharray={row.dashed ? '4,3' : undefined}
              fill="none"
              strokeLinejoin="round"
            />
            {row.points.map((v, i) =>
              v != null && ((row.points[i - 1] == null && row.points[i + 1] == null) || n < 15) ? (
                <circle key={i} cx={x(i)} cy={y(v)} r={3.1} />
              ) : null,
            )}
          </g>
        ))}
        <line x1={x(index)} x2={x(index)} y1={7} y2={h} stroke="#555" strokeDasharray="2,2" />
        {lines.map(
          (row) =>
            row.points[index] != null && (
              <circle
                key={row.label}
                cx={x(index)}
                cy={y(row.points[index]!)}
                r={4.5}
                fill={row.color}
                stroke="white"
                strokeWidth={1.6}
              />
            ),
        )}
      </svg>
    </figure>
  )
}
