import { useState } from 'react'
import { firstYear, sourceFor, type Economy, type Series } from '../data/atlas/metrics.ts'
import { amount, ranked, years } from '../model/atlas-present.ts'

export function IndicatorHistory({
  country,
  other,
  code,
  sourceCode = code,
  title,
  unit,
  year,
  select,
  rows,
  world,
}: {
  country: Economy
  other?: Economy
  code: string
  sourceCode?: string
  title: string
  unit: string
  year: number
  select: (y: number) => void
  rows: Economy[]
  world?: Series
}) {
  const [hover, inspect] = useState<number>()
  const when = hover ?? year
  const active = when - firstYear
  const places = other ? [country, other] : [country]
  const values = places.flatMap((p) => p.series[code] ?? []).filter((v): v is number => v != null)
  if (!values.length) return <p className="sub">No observations for {title} in this period.</p>
  const low = Math.min(...values),
    high = Math.max(...values)
  const raw = (high - low || Math.abs(high) * 0.1 || 1) / 4
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((n) => n * magnitude >= raw) ?? 10) * magnitude
  const bottom = Math.floor(low / step) - (low === high ? 2 : 0)
  const top = Math.ceil(high / step) + (low === high ? 2 : 0)
  const y = (value: number) => (100 * (top - value / step)) / (top - bottom)
  const x = (index: number) => (index * 100) / (years.length - 1)
  const ranks = ranked({ rows, code, year: when })
  const label = (v?: number | null) => amount({ value: v, unit })
  const total = world?.[active]
  return (
    <section className="indicator-history">
      <div className="series-readout">
        <b>{when}</b>
        {places.map((p) => {
          const value = p.series[code]?.[active]
          const rank = ranks.findIndex((r) => r.id === p.id)
          return (
            <a
              key={p.id}
              href={sourceFor({ code: sourceCode, iso2: p.iso2 })}
              title={amount({ value, unit, full: true })}
            >
              {p.name} <b>{label(value)}</b>{' '}
              {rank >= 0 ? (
                <small>
                  #{rank + 1} of {ranks.length}
                  {total && value != null
                    ? ' · ' + amount({ value: (100 * value) / total, unit: '%' }) + ' of world'
                    : ''}
                </small>
              ) : (
                <small>No data</small>
              )}
            </a>
          )
        })}
        <a className="indicator-source" href={sourceFor({ code: sourceCode })}>
          {code === 'WHR' ? 'World Happiness Report · 3-year mean' : 'World Bank'} ·{' '}
          {unit === 'USD' ? 'current US$' : unit} ↗
        </a>
      </div>
      <div className="history-plot" onPointerLeave={() => inspect(undefined)}>
        {Array.from({ length: top - bottom + 1 }, (_, i) => (
          <span key={i} className="series-line" style={{ top: (100 * i) / (top - bottom) + '%' }}>
            <span>{label(Number(((top - i) * step).toPrecision(10)))}</span>
          </span>
        ))}
        <svg
          width="100%"
          height="100%"
          role="img"
          aria-label={title + ' · ' + places.map((p) => p.name).join(' and ') + ' · ' + years[0] + '–' + years.at(-1)}
        >
          <line x1={x(active) + '%'} x2={x(active) + '%'} y1="0%" y2="100%" stroke="#8ba49a" />
          {places.map((p, n) => (
            <g key={p.id} color={n ? '#966936' : '#036452'}>
              {years.map((yr, j) => {
                const s = p.series[code],
                  v = s?.[j],
                  previous = s?.[j - 1]
                if (v == null) return null
                return (
                  <g key={yr}>
                    {previous != null && (
                      <line
                        x1={x(j - 1) + '%'}
                        y1={y(previous) + '%'}
                        x2={x(j) + '%'}
                        y2={y(v) + '%'}
                        stroke="currentColor"
                        strokeDasharray={n ? '5 3' : undefined}
                        strokeWidth="2"
                      />
                    )}
                    <circle
                      cx={x(j) + '%'}
                      cy={y(v) + '%'}
                      r={active === j ? 5 : 3}
                      fill="currentColor"
                      stroke="white"
                    />
                  </g>
                )
              })}
            </g>
          ))}
        </svg>
        {years.map((yr, i) => (
          <button
            type="button"
            key={yr}
            className="series-year"
            style={{ left: x(i) + '%' }}
            aria-pressed={year === yr}
            aria-label={yr + ' · ' + places.map((p) => p.name + ' ' + label(p.series[code]?.[i])).join(' · ')}
            onPointerEnter={() => inspect(yr)}
            onFocus={() => inspect(yr)}
            onBlur={() => inspect(undefined)}
            onClick={() => select(yr)}
          >
            <span>{yr}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
