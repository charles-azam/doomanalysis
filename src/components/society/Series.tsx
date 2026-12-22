import { useState, type PointerEvent } from 'react'
import { dateTicks } from '../../model/society/figures.ts'

type Line = {
  label: string
  values: (number | null | undefined)[]
  href: string | ((date: number) => string)
  breaks?: number[]
}

export function Waiting({ failed, retry, label }: { failed: boolean; retry: () => void; label: string }) {
  return (
    <p className="sub" role="status" aria-busy={!failed}>
      {failed ? (
        <>
          Couldn’t load {label}.{' '}
          <button type="button" onClick={retry}>
            Try again
          </button>
        </>
      ) : (
        <>Loading {label}…</>
      )}
    </p>
  )
}

export function Series({
  years,
  lines,
  year,
  select,
  title,
  unit,
  format,
  breaks,
  ticks,
  dateLabel = String,
  tickLabel = String,
  axisLabel = 'year',
  zero = false,
}: {
  years: number[]
  lines: Line[]
  year: number
  select: (year: number) => void
  title: string
  unit: string
  format: (value?: number | null, full?: boolean) => string
  breaks?: number[]
  ticks?: number[]
  dateLabel?: (date: number) => string
  tickLabel?: (date: number) => string
  axisLabel?: string
  zero?: boolean
}) {
  const [hover, inspect] = useState<number>()
  const active = hover != null && years.includes(hover) ? hover : year
  const selected = years.indexOf(year)
  const index = years.indexOf(active)
  const values = lines.flatMap((line) => line.values.filter((n): n is number => n != null))
  if (!values.length) return <p className="sub">No observations for this comparison.</p>
  const low = zero ? Math.min(0, ...values) : Math.min(...values)
  const high = zero ? Math.max(0, ...values) : Math.max(...values)
  const span = (high - low || Math.abs(high) || 1) / 4
  const order = 10 ** Math.floor(Math.log10(span))
  const step = ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((n) => n * order >= span) ?? 10) * order
  const top = Math.ceil(high / step) + (high === low ? 1 : 0)
  const bottom = Math.floor(low / step) - (high === low ? 1 : 0)
  const x = (yr: number) => ((yr - years[0]) * 100) / (years[years.length - 1] - years[0] || 1)
  const y = (v: number) => (100 * (top - v / step)) / (top - bottom)
  const labels =
    ticks ??
    (years.length > 10
      ? years.filter((year, i) => !i || i === years.length - 1 || (year % 20 === 0 && x(year) > 10 && x(year) < 90))
      : years)
  function closest(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const at = ((event.clientX - box.left) * 100) / box.width
    return years.reduce((best, yr) => (Math.abs(x(yr) - at) < Math.abs(x(best) - at) ? yr : best))
  }
  const valueText = (date: number) =>
    dateLabel(date) +
    ' · ' +
    lines.map((line) => line.label + ' ' + format(line.values[years.indexOf(date)], true)).join(' · ') +
    (unit ? ' · ' + unit : '')
  return (
    <section className="soc-series" aria-label={title}>
      <div className="soc-readout">
        <b>{dateLabel(active)}</b>
        {lines.map((line, n) => (
          <a
            key={n}
            href={typeof line.href === 'string' ? line.href : line.href(active)}
            title={format(line.values[index], true)}
          >
            {line.label} <b>{format(line.values[index])}</b>
          </a>
        ))}
        <small>{unit}</small>
      </div>
      <div
        className="soc-chart"
        role="slider"
        tabIndex={0}
        aria-label={title + ', change ' + axisLabel}
        aria-valuemin={years[0]}
        aria-valuemax={years[years.length - 1]}
        aria-valuenow={year}
        aria-valuetext={valueText(year)}
        onKeyDown={(e) => {
          const next = {
            ArrowLeft: selected - 1,
            ArrowDown: selected - 1,
            ArrowRight: selected + 1,
            ArrowUp: selected + 1,
            Home: 0,
            End: years.length - 1,
          }[e.key]
          if (next == null) return
          e.preventDefault()
          inspect(undefined)
          select(years[Math.max(0, Math.min(next, years.length - 1))])
        }}
        onPointerMove={(e) => inspect(closest(e))}
        onPointerLeave={() => inspect(undefined)}
        onPointerUp={(e) => {
          if (e.button === 0) {
            inspect(undefined)
            select(closest(e))
          }
        }}
        onPointerCancel={() => inspect(undefined)}
      >
        {Array.from({ length: top - bottom + 1 }, (_, i) => (
          <span
            key={i}
            className={'series-line' + (i === top ? ' soc-zero' : '')}
            style={{ top: (i * 100) / (top - bottom) + '%' }}
          >
            <span>{format(Number(((top - i) * step).toPrecision(9)))}</span>
          </span>
        ))}
        <svg width="100%" height="100%" aria-hidden="true">
          <line x1={x(active) + '%'} x2={x(active) + '%'} y1="0%" y2="100%" stroke="#8ba49a" />
          {lines.map((line, n) => (
            <g key={n} color={n ? '#936329' : '#075e51'}>
              {years.map((date, i) => {
                const v = line.values[i],
                  prev = line.values[i - 1]
                if (v == null) return null
                const starts = breaks?.includes(date) || line.breaks?.includes(date)
                const ends = breaks?.includes(years[i + 1]) || line.breaks?.includes(years[i + 1])
                return (
                  <g key={date}>
                    {prev != null && !starts && (
                      <line
                        x1={x(years[i - 1]) + '%'}
                        x2={x(date) + '%'}
                        y1={y(prev) + '%'}
                        y2={y(v) + '%'}
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeDasharray={n ? '5 3' : undefined}
                      />
                    )}
                    {(i === index ||
                      years.length <= 10 ||
                      starts ||
                      ends ||
                      (prev == null && line.values[i + 1] == null)) && (
                      <circle
                        cx={x(date) + '%'}
                        cy={y(v) + '%'}
                        r={i === index ? 4.7 : 3.2}
                        stroke="white"
                        fill="currentColor"
                      />
                    )}
                  </g>
                )
              })}
            </g>
          ))}
        </svg>
        {dateTicks({ dates: labels, position: x, text: tickLabel }).map((tick) => (
          <span
            key={tick.date}
            className="soc-date"
            style={{ left: tick.at + '%' }}
            data-small={tick.small || undefined}
            data-medium={tick.medium || undefined}
            data-large={tick.large || undefined}
          >
            {tick.text}
          </span>
        ))}
      </div>
    </section>
  )
}
