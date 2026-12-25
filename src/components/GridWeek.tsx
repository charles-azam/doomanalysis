import { useState } from 'react'
import observations from '../data/atlas/grid-weeks.json'
import { grids, gridSource, type Grid, type Windows, type Week, type Hour } from '../model/grid-weeks.ts'

const days = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const date = (week: Week, h: number) => days.format((week.start + 3600 * h) * 1000)
const tick = (week: Week, i: number) => {
  const label = date(week, 24 * i)
  return i === 0 || label.startsWith('1 ') ? label : label.split(' ')[0]
}
const gw = (mw: number) => (mw / 1000).toFixed(1)
const pct = (week: Week) => (100 * week.share).toFixed(1) + '%'
const sum = (r: Hour) => r[1] + r[2] + r[3]
const isGrid = (country: string): country is Grid => Object.hasOwn(grids, country)

/** The hours of one grid. Three countries have them: on any other page the reader picks one of the three. */
export function GridWeek({ country }: { country: string }) {
  const [id, pick] = useState(isGrid(country) ? country : undefined)
  return (
    <section className="grid-week" id="grid-week">
      <div className="en-line">
        <h2>One week on the grid</h2>
        <select
          aria-label="Grid example"
          value={id ?? ''}
          onChange={(e) => {
            if (isGrid(e.target.value)) pick(e.target.value)
          }}
        >
          {!id && (
            <option value="" disabled>
              Choose a country
            </option>
          )}
          {Object.entries(grids).map(([k, [name]]) => (
            <option key={k} value={k}>
              {name}
            </option>
          ))}
        </select>
      </div>
      {id && <Hours key={id} id={id} />}
    </section>
  )
}

function Hours({ id }: { id: Grid }) {
  const [mode, setMode] = useState<'low' | 'high'>('low')
  const [index, point] = useState<number>()
  const data = observations[id] as Windows
  const week = data[mode],
    rows = week.hours
  const max =
    10000 * Math.ceil(Math.max(...[...data.low.hours, ...data.high.hours].map((r) => Math.max(r[0], sum(r)))) / 10000)
  const x = (i: number) => (100 * i) / 168
  const y = (n: number) => 100 - (100 * n) / max
  // One flat step per hourly mean. Both weeks share the same vertical scale.
  const line = (value: (h: Hour) => number) =>
    rows.map((h, i) => (i ? 'V' : 'M0 ') + y(value(h)) + 'H' + x(i + 1)).join('')
  const net = rows.map((r) => r[0] - r[1] - r[2])
  const peak = Math.max(...net),
    hour = index ?? net.indexOf(peak)
  const active = rows[hour]
  const source = gridSource(id)
  return (
    <>
      <div className="en-line week-options">
        <span>Wind + solar as a share of demand · 2024</span>
        <div>
          {(['low', 'high'] as const).map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={mode === key}
              onClick={() => {
                setMode(key)
                point(undefined)
              }}
            >
              {key === 'low' ? 'Lowest' : 'Highest'} <b>{pct(data[key])}</b>
            </button>
          ))}
        </div>
      </div>
      <div className="week-legend">
        <b>
          {date(week, hour)} · {String(hour % 24).padStart(2, '0')}:00 UTC
        </b>
        {['Demand', 'Wind', 'Solar', 'Nuclear'].map((label, i) => (
          <span key={label} className={'swatch s' + i}>
            {label} <b>{gw(active[i])}</b>
          </span>
        ))}
        <span>GW</span>
      </div>
      <div className="week-plot">
        {[0, 1, 2, 3, 4].map((t) => (
          <div className="week-rule" key={t} style={{ bottom: 25 * t + '%' }}>
            <span>{(max * t) / 4000}</span>
          </div>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {[sum, (h: Hour) => h[1] + h[2], (h: Hour) => h[1]].map((value, i) => (
            <path key={i} className={'s' + (3 - i)} fill="var(--swatch)" d={line(value) + 'V100H0Z'} />
          ))}
          {Array.from({ length: 6 }, (_, i) => (
            <path
              key={i}
              d={'M' + x(24 * (i + 1)) + ' 0V100'}
              vectorEffect="non-scaling-stroke"
              stroke="#222"
              opacity=".17"
            />
          ))}
          <path
            d={line((r) => r[0])}
            stroke="#242421"
            strokeWidth="1.8"
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
          <path
            d={'M' + x(hour + 0.5) + ' 0V100'}
            stroke="#242421"
            strokeDasharray="3 2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <input
          type="range"
          min="0"
          max="167"
          value={hour}
          aria-label="Hour of the week"
          aria-valuetext={
            date(week, hour) +
            ' ' +
            (hour % 24) +
            ':00 UTC, demand ' +
            gw(active[0]) +
            ', wind ' +
            gw(active[1]) +
            ', solar ' +
            gw(active[2]) +
            ', nuclear ' +
            gw(active[3]) +
            ' GW'
          }
          onChange={(e) => point(+e.target.value)}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            if (e.pointerType === 'mouse')
              point(Math.max(0, Math.min(167, Math.floor(((e.clientX - rect.left) * 168) / rect.width))))
          }}
        />
        <div className="week-days">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i}>{tick(week, i)}</span>
          ))}
        </div>
      </div>
      <div className="en-line">
        <span>
          Peak load after wind + solar{' '}
          <a href={source}>
            <b>{gw(peak)} GW</b>
          </a>
        </span>
        <a href={source}>Fraunhofer ISE · Energy-Charts ↗</a>
      </div>
      <details className="notes">
        <summary>How the weeks were selected</summary>
        <p>
          {grids[id][0]} · {data.count} complete seven-day windows starting at midnight UTC in the 2024 extract. Windows
          with missing readings are excluded. Quarter-hourly power readings are averaged by hour. We divide total wind
          and solar generation by total load across each window. The stacked areas show selected net public generation.
          Other plants, storage and cross-border flows also balance demand. Output above the line can serve exports or
          charging.
        </p>
        <p>
          <a href={source}>Hourly or quarter-hourly observations</a> from{' '}
          <a href="https://api.energy-charts.info/">Energy-Charts</a>, aggregated and adapted under{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Annual rankings use gross UN generation.
        </p>
      </details>
    </>
  )
}
