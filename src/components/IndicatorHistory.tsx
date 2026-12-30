import { useState } from 'react'
import { breaksFor, breakSource } from '../data/atlas/breaks.ts'
import { firstYear, historyStart, lastYear, sourceFor, type Economy, type Series } from '../data/atlas/metrics.ts'
import { axisYears, recordYears, type SeriesFile } from '../model/atlas-history.ts'
import { amount, ranked } from '../model/atlas-present.ts'
import { amountSaid } from '../model/atlas-units.ts'
import { YearSlider } from './YearSlider.tsx'

const colors = ['#036452', '#966936']

export function IndicatorHistory({
  country,
  other,
  code,
  sourceCode = code,
  title,
  unit,
  beside,
  year,
  select,
  rows,
  world,
  from,
  file,
  early,
  failed,
  retry,
}: {
  country: Economy
  other?: Economy
  code: string
  sourceCode?: string
  title: string
  unit: string
  /** The other way to say it: the dollars behind a share of output, or the share behind the dollars. */
  beside?: { unit: string; lines: Record<string, Series | undefined> }
  year: number
  select: (y: number) => void
  /** Every place, with its series from 1960. */
  rows: Economy[]
  world?: Series
  /** The first year of the axis: the first with any observation, in any place. */
  from: number
  file?: SeriesFile
  early: boolean
  failed: boolean
  retry: () => void
}) {
  const [hover, inspect] = useState<number>()
  const when = hover ?? year
  const places = [country, ...(other ? [other] : [])].map((p) => ({
    ...p,
    line: rows.find((row) => row.id === p.id)?.series[code] ?? [],
  }))
  const waiting = early && !file
  const values = places.flatMap((p) => p.line).filter((v): v is number => v != null)
  const retryButton = failed && (
    <button type="button" className="history-retry" onClick={retry}>
      {from}–{firstYear - 1} did not load · Retry
    </button>
  )
  if (!values.length)
    return (
      <p className="sub">
        {waiting && !failed ? 'Loading ' + from + '–' + (firstYear - 1) + '…' : 'No observations for ' + title + '.'}{' '}
        {retryButton}
      </p>
    )
  const low = Math.min(...values),
    high = Math.max(...values)
  const raw = (high - low || Math.abs(high) * 0.1 || 1) / 4
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((n) => n * magnitude >= raw) ?? 10) * magnitude
  const bottom = Math.floor(low / step) - (low === high ? 2 : 0)
  const top = Math.ceil(high / step) + (low === high ? 2 : 0)
  const y = (value: number) => (100 * (top - value / step)) / (top - bottom)
  const x = (yr: number) => ((yr - from) * 100) / (lastYear - from)
  const years = recordYears.filter((yr) => yr >= from)
  const dense = years.length > 20
  const ranks = ranked({ rows, code, year: when, start: historyStart })
  const label = (v?: number | null) => amount({ value: v, unit })
  const besideOf = (id: string) => { const v = beside?.lines[id]?.[when - historyStart]; return v == null ? '' : ' · ' + amountSaid({ value: v, unit: beside!.unit }) }
  const total = world?.[when - historyStart]
  const at = (line: Series, yr: number) => line[yr - historyStart] ?? undefined
  const notes = places.flatMap((p) => breaksFor({ id: p.id, code, from }).map((note) => ({ ...note, name: p.name })))
  return (
    <section className="indicator-history">
      <div className="series-readout">
        <b>{when}</b>
        {places.map((p) => {
          const value = at(p.line, when)
          const rank = ranks.findIndex((r) => r.id === p.id)
          return (
            <a
              key={p.id}
              href={sourceFor({ code: sourceCode, iso2: p.iso2 })}
              title={amount({ value, unit, full: true })}
            >
              {p.name} <b>{label(value)}{value != null && besideOf(p.id)}</b>{' '}
              {rank >= 0 ? (
                <small>
                  #{rank + 1} of {ranks.length}
                  {total && value != null
                    ? ' · ' + amount({ value: (100 * value) / total, unit: '%' }) + ' of world'
                    : ''}
                </small>
              ) : (
                <small>
                  {when < firstYear && waiting
                    ? failed
                      ? 'Not loaded'
                      : 'Loading'
                    : file?.withheld[p.id]?.includes(when)
                      ? 'Withheld · see sources'
                      : 'No data'}
                </small>
              )}
            </a>
          )
        })}
        <a className="indicator-source" href={sourceFor({ code: sourceCode })}>
          {code === 'WHR' ? 'World Happiness Report · 3-year mean' : 'World Bank'} ·{' '}
          {unit === 'USD' ? 'current US$' : unit} ↗
        </a>
      </div>
      <div className="history-plot">
        {Array.from({ length: top - bottom + 1 }, (_, i) => (
          <span key={i} className="series-line" style={{ top: (100 * i) / (top - bottom) + '%' }}>
            <span>{label(Number(((top - i) * step).toPrecision(10)))}</span>
          </span>
        ))}
        <svg
          width="100%"
          height="100%"
          role="img"
          aria-label={title + ' · ' + places.map((p) => p.name).join(' and ') + ' · ' + from + '–' + lastYear}
        >
          <line x1={x(when) + '%'} x2={x(when) + '%'} y1="0%" y2="100%" stroke="#8ba49a" />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%">
            {places.map((p, n) => (
              <path
                key={p.id}
                d={years
                  .flatMap((yr) => {
                    const v = at(p.line, yr)
                    if (v == null) return []
                    return (at(p.line, yr - 1) == null ? 'M' : 'L') + x(yr).toFixed(3) + ' ' + y(v).toFixed(3)
                  })
                  .join('')}
                fill="none"
                stroke={colors[n]}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeDasharray={n ? '5 3' : undefined}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {places.map((p, n) =>
            years.map((yr) => {
              const v = at(p.line, yr)
              if (v == null) return null
              const alone = at(p.line, yr - 1) == null && at(p.line, yr + 1) == null
              if (dense && !alone && when !== yr) return null
              return (
                <circle
                  key={p.id + yr}
                  cx={x(yr) + '%'}
                  cy={y(v) + '%'}
                  r={when === yr ? 5 : 3}
                  fill={colors[n]}
                  stroke="white"
                />
              )
            }),
          )}
        </svg>
        {waiting && (
          <span className="history-wait" style={{ width: x(firstYear) + '%' }}>
            {!failed && <span role="status">Loading {from}–{firstYear - 1}…</span>}
          </span>
        )}
        <div className="history-years" aria-hidden="true">
          {axisYears({ from, to: lastYear, selected: when }).map(({ year: yr, close }) => (
            <span key={yr} className={yr === when ? 'current' : close ? 'close' : undefined} style={{ left: x(yr) + '%' }}>
              {yr}
            </span>
          ))}
        </div>
        <YearSlider
          label={'Year · ' + title}
          years={years}
          from={from}
          to={lastYear}
          year={year}
          text={year + ' · ' + places.map((p) => p.name + ' ' + label(at(p.line, year))).join(' · ')}
          inspect={inspect}
          select={select}
        />
      </div>
      {retryButton}
      {notes.length > 0 && (
        <p className="history-notes">
          {notes.map((note) => (
            <span key={note.id + note.text}>
              {note.name} · {note.text}{' '}
              <a href={breakSource({ id: note.id })} aria-label={'World Bank metadata for ' + note.name}>
                ↗
              </a>
            </span>
          ))}
        </p>
      )}
    </section>
  )
}
