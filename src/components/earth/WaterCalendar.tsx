import { useState, type KeyboardEvent } from 'react'
import { displayMonth, responseColor, waterMonth, type Datum, type Scale } from '../../model/earth/storage.ts'
import { clamp } from '../../model/earth/field.ts'
type Props = {
  data: Datum[]
  index: number
  title: string
  stops: Scale
  label: (value: number) => string
  pick: (index: number) => void
  source: string
}
// One row per calendar month, one column per year. Keep two real observation
// windows in the same month as two half-cells instead of averaging them.
export default function WaterCalendar({ data, index, title, stops, label, pick, source }: Props) {
  const [hover, inspect] = useState<number>()
  const date = (i: number) => data[i]?.stamp ?? ''
  const read = hover != null && data[hover] ? hover : index
  const item = data[read]
  const first = Number(date(0).slice(0, 4)),
    last = Number(date(data.length - 1).slice(0, 4))
  const years = last - first + 1
  const w = 348,
    h = 186,
    start = 24,
    xstep = (w - start - 1) / years,
    ystep = 13.8,
    y0 = 17
  const coords = (i: number) => {
    const stamp = date(i)
    const left = date(i - 1).slice(0, 7) === stamp.slice(0, 7)
    const paired = left || date(i + 1).slice(0, 7) === stamp.slice(0, 7)
    return {
      x: start + (Number(stamp.slice(0, 4)) - first) * xstep + (left ? xstep / 2 : 0),
      y: y0 + (Number(stamp.slice(5, 7)) - 1) * ystep,
      width: (paired ? 0.5 : 1) * xstep - 1,
      height: ystep - 1,
    }
  }
  const jump = (e: KeyboardEvent) => {
    const m = Number(date(index).slice(5, 7))
    const delta = (key: 'ArrowLeft' | 'ArrowRight') => {
      let x = index
      do {
        x += key === 'ArrowLeft' ? -1 : 1
      } while (data[x] && Number(date(x).slice(5, 7)) !== m)
      return data[x] ? x : index
    }
    let next: number
    if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = data.length - 1
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') next = delta(e.key)
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
      next = clamp(index + (e.key === 'ArrowUp' ? -1 : 1), 0, data.length - 1)
    else return
    e.preventDefault()
    inspect(undefined)
    pick(next)
  }
  if (!item) return null
  const text = displayMonth(item.stamp, item.stamp.length > 7)
  const result = item.value == null ? 'No data' : label(item.value)
  const marker = (n: number) => {
    const a = coords(n)
    return (
      <g pointerEvents="none">
        <rect {...a} fill="none" stroke="#181714" strokeWidth="2.6" />
        <rect {...a} fill="none" stroke="white" strokeWidth="1.1" />
      </g>
    )
  }
  return (
    <div className="store-calendar">
      <div className="store-now">
        <span>
          {text}
          {item.interpolated ? ' · Interpolated' : ''}
          {item.initial ? ' · Filling' : ''}
        </span>
        <a href={source}>{result}</a>
      </div>
      <svg
        viewBox={'0 0 ' + w + ' ' + h}
        role="slider"
        aria-label={title + '. Up and down change observations. Left and right change years.'}
        aria-valuetext={text + ', ' + result}
        aria-valuemin={1}
        aria-valuemax={data.length}
        aria-valuenow={index + 1}
        tabIndex={0}
        onKeyDown={jump}
        onPointerLeave={() => inspect(undefined)}
      >
        <g fontSize="12" fill="#494f4c">
          {waterMonth.map((s, i) => (
            <text key={s} x="0" y={y0 + (i + 0.72) * ystep}>
              {s}
            </text>
          ))}
          {Array.from({ length: years }, (_, i) => i)
            .filter((i) => i === 0 || i === years - 1 || (i >= 3 && i <= years - 4 && (i + first) % 5 === 0))
            .map((i) => (
              <text
                key={i}
                x={i === 0 ? start : i === years - 1 ? w - 1 : start + (i + 0.5) * xstep}
                textAnchor={i === 0 ? 'start' : i === years - 1 ? 'end' : 'middle'}
                y="12"
              >
                {first + i}
              </text>
            ))}
        </g>
        {data.map((r, i) => {
          const g = coords(i)
          return (
            <g
              key={r.stamp}
              onPointerEnter={() => inspect(i)}
              onClick={() => {
                pick(i)
                inspect(undefined)
              }}
            >
              <rect {...g} fill={responseColor({ stops, value: r.value })} />
              {r.initial && (
                <path
                  d={'M' + g.x + ',' + (g.y + g.height) + 'l' + g.width + ',-' + g.height}
                  stroke="#242927"
                  opacity=".8"
                  pointerEvents="none"
                />
              )}
              {r.interpolated && (
                <circle
                  cx={g.x + g.width / 2}
                  cy={g.y + g.height / 2}
                  r="1.6"
                  stroke="white"
                  strokeWidth=".55"
                  fill="#2c332e"
                  pointerEvents="none"
                />
              )}
            </g>
          )
        })}
        {marker(index)}
        {read !== index && (
          <rect {...coords(read)} fill="none" stroke="#1b1b1a" strokeWidth="1.7" pointerEvents="none" />
        )}
      </svg>
    </div>
  )
}
