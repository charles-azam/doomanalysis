import { useNearbySection } from '../earth/useNearbySection.ts'
import { useState, useMemo } from 'react'
import { useFile } from './useFile.ts'
import { StoragePlants } from './StoragePlants.tsx'
import { useRanking } from '../useRanking.tsx'
import weeks from '../../data/atlas/resources/low-weeks.json'
import { energySources as source } from '../../model/resources/energy.ts'
import {
  balance,
  cyclicStorage,
  dates,
  gapSeries,
  weekAt,
  weekLength,
  type EnergyBalance,
  type PowerTrace,
} from '../../model/resources/reliability.ts'
import { amount, param, share as saveSection } from '../../model/resources/format.ts'

const reports: Record<string, EnergyBalance> = weeks
type Sample = { year: number; start: number }
type Week = NonNullable<ReturnType<typeof weekAt>>
const short = (v: number) => v.toFixed(2)
function selectedWeek(): Sample {
  const key = param('week') ?? '2025'
  const year = Object.hasOwn(reports, key) ? Number(key) : 2025
  const start = Number(param('half') ?? reports[year].start)
  return {
    year,
    start: Number.isInteger(start) && start >= 0 && start <= 17568 - weekLength ? start : reports[year].start,
  }
}
function weekTitle({ year, start }: Sample) {
  return dates({ year, index: start }) + ' – ' + dates({ year, index: start + weekLength }) + ' ' + year
}
function Sources({ year }: { year: number }) {
  return (
    <a
      href={
        'https://odre.opendatasoft.com/api/explore/v2.1/catalog/datasets/eco2mix-national-cons-def/exports/csv?select=perimetre,nature,date,heure,date_heure,consommation,eolien,solaire,nucleaire,hydraulique,pompage,ech_physiques&where=date%20like%20%27' +
        year +
        '-%25%27&timezone=UTC&order_by=date%2Cheure'
      }
    >
      RTE · {year} CSV ↗
    </a>
  )
}

function LoadPlot({ week, year }: { week: Week; year: number }) {
  const { rows } = week
  const [index, focus] = useState(week.peak)
  const now = rows[index]
  const when = dates({ year, index: now.at, clock: true })
  const high = 10 * Math.ceil(Math.max(...rows.map((r) => Math.max(r.load, r.scaled))) / 10)
  const x = (i: number) => (100 * i) / (weekLength - 1)
  const y = (v: number) => 100 - (100 * v) / high
  const line = (field: (r: Week['rows'][number]) => number) =>
    rows.map((r, i) => x(i).toFixed(3) + ',' + y(field(r)).toFixed(3)).join(' ')
  const demand = line((r) => r.load)
  const low = line((r) => Math.min(r.load, r.scaled))
  const gap = demand + ' ' + low.split(' ').reverse().join(' ')
  function move(el: HTMLElement, clientX: number) {
    const area = el.getBoundingClientRect()
    focus(Math.max(0, Math.min(weekLength - 1, Math.round(((clientX - area.left) * (weekLength - 1)) / area.width))))
  }
  const tracks = [
    ['load', 'Demand'],
    ['scaled', 'Annual match'],
    ['actual', 'Actual wind + solar'],
  ] as const
  return (
    <div className="power-week">
      <div className="res-line">
        <b>{when}</b>
        <span>
          Residual <b>{amount(now.gap)} GW</b>
        </span>
      </div>
      <div className="power-legend">
        {tracks.map(([key, label]) => (
          <span key={key} className={'line-' + key}>
            <i />
            {label} <b>{now[key].toFixed(1)}</b>
          </span>
        ))}
      </div>
      <div
        className="power-week-zone"
        role="slider"
        aria-label="Half-hour power comparison in gigawatts"
        tabIndex={0}
        aria-valuemin={0}
        aria-valuemax={weekLength - 1}
        aria-valuenow={index}
        aria-valuetext={
          when +
          ', demand ' +
          now.load.toFixed(1) +
          ' GW, scaled output ' +
          now.scaled.toFixed(1) +
          ' GW, measured output ' +
          now.actual.toFixed(1) +
          ' GW'
        }
        onKeyDown={(e) => {
          const next = {
            Home: 0,
            End: weekLength - 1,
            PageUp: index + 48,
            PageDown: index - 48,
            ArrowRight: index + 1,
            ArrowLeft: index - 1,
            ArrowUp: index + 1,
            ArrowDown: index - 1,
          }[e.key]
          if (next == null) return
          e.preventDefault()
          focus(Math.max(0, Math.min(weekLength - 1, next)))
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          move(e.currentTarget, e.clientX)
        }}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' || e.buttons === 1) move(e.currentTarget, e.clientX)
        }}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <polygon points={gap} fill="#f3e7d9" />
          {[0, 25, 50, 75, 100].map((level) => (
            <line
              key={level}
              x1={0}
              x2={100}
              y1={level}
              y2={level}
              stroke="#bfc6c3"
              strokeWidth={0.65}
              strokeDasharray="2 3"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {tracks.map(([key]) => (
            <polyline
              key={key}
              points={line((r) => r[key])}
              fill="none"
              className={'line-' + key}
              stroke="currentColor"
              strokeWidth={key === 'actual' ? 1.4 : 1.75}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
          ))}
        </svg>
        <div className="power-hair" style={{ left: x(index) + '%' }}>
          {tracks.map(([key]) => (
            <i key={key} className={'line-' + key} style={{ top: y(now[key]) + '%' }} />
          ))}
        </div>
        {[0, 50, 100].map((n) => (
          <span key={n} className="power-y" style={{ top: n + '%' }}>
            {n === 0 ? high + ' GW' : ((100 - n) * high) / 100}
          </span>
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className="power-x" style={{ left: ((i + 0.5) * 100) / 7 + '%' }}>
            {dates({ year, index: rows[48 * i + 24].at }).split(' ')[0]}
          </span>
        ))}
      </div>
    </div>
  )
}

function WeekProfile({
  profile,
  year,
  start,
  change,
}: { profile: PowerTrace; change: (next: Sample) => void } & Sample) {
  const benchmark = reports[year]
  const reference = balance(benchmark)
  const multiplier = reference.multiplier
  const series = useMemo(() => gapSeries({ profile, multiplier }), [profile, multiplier])
  const first = series[start] != null ? start : benchmark.start
  const week = weekAt({ profile, start: first, multiplier })!
  const peak = week.rows[week.peak]
  const gap = week.load - week.scaled
  const worst = first === benchmark.start
  const scope = (index: number) => dates({ year, index, clock: true })
  const actual = [
    ['Demand', week.load],
    ['Wind + solar', week.actual],
    ['Nuclear', week.nuclear],
    ['Hydro', week.hydro],
    ['Pumping', week.pump],
    ['Net imports', week.exchange],
  ] as const
  const slots = series.length
  const magnitude = Math.max(...series.map((v) => Math.abs(v ?? 0)))
  const band = Array.from({ length: Math.ceil(slots / 48) }, (_, i) => {
    const dates = series.slice(i * 48, (i + 1) * 48)
    const value = dates.reduce<number>((best, n, j) => (n != null && (best < 0 || n > dates[best]!) ? j : best), -1)
    return value < 0 ? null : { index: i * 48 + value, n: dates[value]! }
  })
  function slide(el: HTMLElement, clientX: number) {
    const rect = el.getBoundingClientRect()
    const day =
      band[Math.max(0, Math.min(band.length - 1, Math.floor((band.length * (clientX - rect.left)) / rect.width)))]
    if (day) change({ year, start: day.index })
  }
  function setDay(next: number, delta: number) {
    for (let i = next; i >= 0 && i < band.length; i += delta)
      if (band[i]) {
        change({ year, start: band[i]!.index })
        return
      }
  }
  return (
    <>
      <div className="res-line">
        <h3>{weekTitle({ year, start: first })}</h3>
        {worst ? (
          <span>Largest weekly gap</span>
        ) : (
          <button type="button" className="res-link" onClick={() => change({ year, start: benchmark.start })}>
            Largest weekly gap →
          </button>
        )}
      </div>
      <div className="power-account">
        <span>
          Demand <b>{short(week.load)} TWh</b>
        </span>
        <span>
          Annual match <b>{short(week.scaled)} TWh</b>
        </span>
        <span>
          {gap < 0 ? 'Net surplus' : 'Net gap'} <b>{short(Math.abs(gap))} TWh</b>
        </span>
      </div>
      <LoadPlot week={week} year={year} key={String(year) + '-' + first} />
      <div className="res-line">
        <h3>Seven-day balance · {year}</h3>
        <span>
          {gap > 0 ? 'Gap' : 'Surplus'} {short(Math.abs(gap))} TWh
        </span>
      </div>
      <div
        className="power-calendar"
        role="slider"
        aria-label="Starting day of the seven-day comparison"
        tabIndex={0}
        aria-valuemin={0}
        aria-valuemax={band.length - 1}
        aria-valuenow={Math.floor(first / 48)}
        aria-valuetext={weekTitle({ year, start: first })}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          slide(e.currentTarget, e.clientX)
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) slide(e.currentTarget, e.clientX)
        }}
        onKeyDown={(e) => {
          const day = Math.floor(first / 48)
          const next = {
            Home: 0,
            End: band.length - 1,
            ArrowLeft: day - 1,
            ArrowRight: day + 1,
            ArrowUp: day + 1,
            ArrowDown: day - 1,
            PageUp: day + 7,
            PageDown: day - 7,
          }[e.key]
          if (next == null) return
          e.preventDefault()
          setDay(next, e.key === 'Home' ? 1 : e.key === 'End' ? -1 : Math.sign(next - day) || 1)
        }}
      >
        <svg viewBox={'0 -1 ' + band.length + ' 2'} preserveAspectRatio="none" aria-hidden>
          {band.map(
            (v, i) =>
              v && (
                <rect
                  key={i}
                  x={i}
                  y={Math.min(-v.n / magnitude, 0)}
                  width={1}
                  height={Math.abs(v.n) / magnitude}
                  fill={v.n > 0 ? '#ab5837' : '#268076'}
                />
              ),
          )}
        </svg>
        <i style={{ left: (first * 100) / slots + '%' }} />
        {['Jan', 'Apr', 'Jul', 'Oct'].map((m, i) => (
          <span key={m} style={{ left: 25 * i + '%' }}>
            {m}
          </span>
        ))}
      </div>
      <p className="res-foot">
        Choose a start day · Brown above zero shows a net gap. Green below shows excess energy. Clock-change weeks are
        blank.
      </p>
      <details>
        <summary>Half-hour records and sources of supply</summary>
        <p>
          {scope(first)} to {scope(first + weekLength)} local time. At {scope(peak.at)} the annual-match case needs{' '}
          {amount(Math.max(0, peak.gap))} GW from other sources.
        </p>
        <div className="scroll res-table-wrap">
          <table className="res-table">
            <thead>
              <tr>
                <th>RTE · observed</th>
                <th>Selected week</th>
                <th>At peak gap</th>
              </tr>
            </thead>
            <tbody>
              {actual.map(([name, value], i) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>
                    <a href={source.rte}>{short(value)} TWh</a>
                  </td>
                  <td>{short([peak.load, peak.actual, peak.nuclear, peak.hydro, peak.pump, peak.exchange][i])} GW</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          The table includes selected sources only. Negative net imports mean exports. Pumping draws power. The modelled
          line multiplies measured wind and solar by {multiplier.toFixed(3)} and leaves the demand trace unchanged.
        </p>
      </details>
      <p className="res-foot">
        In the annual-match case, output falls short for <b>{week.hours} h</b> of 168 h. The longest continuous
        shortfall lasts <b>{week.consecutive} h</b>.
      </p>
    </>
  )
}

function YearList({ year, change }: { year: number; change: (next: Sample) => void }) {
  const order = useRanking('year')
  const sorted = order.sort(
    Object.entries(reports).map(([id, row]) => ({ year: Number(id), start: row.start, ...balance(row) })),
    {
      year: (r) => r.year,
      match: (r) => r.multiplier,
      load: (r) => r.load,
      supplied: (r) => r.supplied,
      gap: (r) => r.gap,
    },
  )
  return (
    <>
      <h3>Largest seven-day gap in each year</h3>
      <p className="sub">TWh · Demand less scaled wind and solar</p>
      <div className="scroll res-table-wrap power-years" key={order.key}>
        <table className="res-table">
          <thead>
            <tr>
              <th>{order.heading('year', 'Start')}</th>
              <th>{order.heading('match', 'Scale')}</th>
              <th>{order.heading('load', 'Load')}</th>
              <th>{order.heading('supplied', 'Scaled')}</th>
              <th>{order.heading('gap', 'Gap')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.year} className={r.year === year ? 'selected' : ''}>
                <th scope="row">
                  <button
                    type="button"
                    aria-pressed={r.year === year}
                    onClick={() => change({ year: r.year, start: r.start })}
                  >
                    {dates({ year: r.year, index: r.start })} {r.year}
                  </button>
                </th>
                <td>{short(r.multiplier)}×</td>
                <td>{short(r.load)}</td>
                <td>{short(r.supplied)}</td>
                <td>
                  <a href={source.rte}>{short(r.gap)}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function IdealStorage({
  year,
  week,
  profile,
  multiplier,
}: {
  year: number
  week: Week
  profile: PowerTrace
  multiplier: number
}) {
  const yearStore = useMemo(() => cyclicStorage({ profile, multiplier }), [profile, multiplier])
  if (!yearStore) return null
  const { capacity, levels, high, low, discharge, charge } = yearStore
  const x = (t: number) => (100 * t) / (levels.length - 1)
  const y = (n: number) => 100 - (100 * n) / (capacity || 1)
  const trace = levels
    .flatMap((v, i) => (i % 48 === 0 || i === low || i === high ? [x(i).toFixed(3) + ',' + y(v).toFixed(3)] : []))
    .join(' ')
  const start = week.rows[0].at
  const at = (index: number) => dates({ year, index })
  const peak = week.rows[week.peak]
  const label = (energy: number) => (energy >= 1 ? short(energy) + ' TWh' : amount(energy * 1000) + ' GWh')
  return (
    <div className="res-rule">
      <h3>Storage with wind and solar alone</h3>
      <p className="sub">Ideal lossless store · Usable energy and peak discharge</p>
      <table className="res-table">
        <thead>
          <tr>
            <th>Period</th>
            <th>Energy</th>
            <th>Power out</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Selected week</th>
            <td>
              <a href="#storage-method">{label(week.storage)}</a>
            </td>
            <td>
              <a href="#storage-method">{amount(Math.max(0, peak.gap))} GW</a>
            </td>
          </tr>
          <tr>
            <th scope="row">Full year · {year}</th>
            <td>
              <a href="#storage-method">{label(capacity)}</a>
            </td>
            <td>
              <a href="#storage-method">{amount(discharge)} GW</a>
            </td>
          </tr>
          <tr>
            <th scope="row">
              <a href={source.storage}>French pumped storage</a>
            </th>
            <td>
              <a href={source.storage}>≈100 GWh</a>
            </td>
            <td>
              <a href={source.storage}>≈5 GW</a>
            </td>
          </tr>
        </tbody>
      </table>
      <div className="energy-charge">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          role="img"
          aria-label={'Energy in store during ' + year + ', full ' + at(high) + ', empty ' + at(low)}
        >
          <polygon points={'0,100 ' + trace + ' 100,100'} fill="#dbece8" />
          <polyline points={trace} stroke="#27685f" fill="none" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
          <rect x={x(start)} width={x(weekLength)} y={0} height={100} fill="#b56130" opacity={0.45} />
        </svg>
        <span>{label(capacity)}</span>
        <span>0</span>
        {['Jan', 'Apr', 'Jul', 'Oct'].map((m, i) => (
          <i key={m} style={{ left: i * 25 + '%' }}>
            {m}
          </i>
        ))}
      </div>
      <p className="res-foot">
        Full on {at(high)} · Empty on {at(low)} · The band marks the selected week. The annual cycle starts and ends
        with {label(levels[0])}. Charging reaches {amount(charge)} GW.
      </p>
    </div>
  )
}

export function Reliability() {
  const [choice, select] = useState(selectedWeek)
  const { year, start } = choice
  const { active, ref } = useNearbySection({ ids: ['reliability', 'storage-method'] })
  const profile = useFile<PowerTrace>(active ? '/atlas/resources/reliability/' + year + '.json' : undefined)
  const original = reports[year]
  const base = balance(original)
  const week = profile
    ? (weekAt({ profile, start, multiplier: base.multiplier }) ??
      weekAt({ profile, start: original.start, multiplier: base.multiplier }))
    : undefined
  function change(next: Sample) {
    select(next)
    saveSection({
      section: 'reliability',
      values: { week: next.year, half: next.start === reports[next.year].start ? null : next.start },
    })
  }
  return (
    <section ref={ref} id="reliability" className="res-chapter reliability">
      <div className="res-head">
        <h2>Annual output and winter demand · France</h2>
        <div>
          <Sources year={year} />
          <a href="#delivery">Regional flows and grid costs ↓</a>
        </div>
      </div>
      <p className="sub">
        Mainland France · {year} · {amount(base.annualObserved)} TWh of wind and solar ×{' '}
        <b>{base.multiplier.toFixed(2)}</b> ≈ {amount(base.annual)} TWh annual demand · Illustrative scaling
      </p>
      <div className="res-split">
        <div>
          {profile ? (
            <WeekProfile {...choice} profile={profile} change={change} />
          ) : (
            <p className="sub">{profile === null ? 'RTE data unavailable.' : 'Loading half-hourly records…'}</p>
          )}
        </div>
        <div>
          <YearList year={year} change={change} />
          {week && profile && <IdealStorage profile={profile} week={week} year={year} multiplier={base.multiplier} />}
        </div>
      </div>
      <StoragePlants weeklyTwh={week?.storage} peakGw={week?.rows[week.peak].gap} />
      <details id="storage-method">
        <summary>Annual matching, storage and actual grid reliability</summary>
        <p>
          Each year, multiply the sum of observed wind and solar by annual consumption divided by their annual output.
          Their mix and timing stay fixed. RTE records actual demand and generation every half hour. A reading of 1 MW
          contributes 0.5 MWh. The case ignores curtailment changes, new locations, transmission constraints and demand
          response.
        </p>
        <p>
          Search each complete 336-reading window within the year. Rank by net energy deficit, allowing a surplus to
          cancel a shortfall. For each calendar start day the small chart uses the window with the highest gap. No week
          crosses years. RTE publishes 48 local-time readings per date. We retain those in annual sums, but omit windows
          touching daylight-saving changes. The annual series includes the small negative solar readings in some earlier
          years.
        </p>
        <p>
          <b>One week.</b> Start full and allow the store to end at any level. Track the cumulative deficit over each
          run, subtracting surpluses and spilling any surplus above full. The largest draw gives the minimum usable
          energy for that week.
        </p>
        <p>
          <b>One repeating year.</b> At each half hour add scaled generation minus load, in GW, divided by 2,000 to
          obtain TWh. The difference between the highest and lowest cumulative balances is the minimum usable energy.
          Set the starting inventory so the lowest point is zero. Daily levels and the two extremes appear in the chart.
        </p>
        <p>
          Only this ideal store covers residual demand. It can absorb and release power as fast as needed. The largest
          half-hour surplus and shortfall give the charging and discharging rates required at this resolution. Sub-hour
          peaks can be higher. Real storage incurs losses, so the annual match would require additional generation.
        </p>
        {week && (
          <p>
            The selected week has {short(week.deficit)} TWh of shortfalls and {short(week.surplus)} TWh of surpluses at
            half-hour resolution. Real plants, cross-border exchanges and flexibility also contribute to the grid. These
            residuals alone cannot establish outage risk or an optimal storage fleet.
          </p>
        )}
        <p>
          <a href={source.rte}>RTE éCO2mix · final records</a> · 2012–2025 ·{' '}
          <a href="https://www.etalab.gouv.fr/wp-content/uploads/2017/04/ETALAB-Licence-Ouverte-v2.0.pdf">
            Licence Ouverte 2.0
          </a>
          . RTE excludes Corsica. Pumped storage is an order-of-magnitude comparison using{' '}
          <a href={source.storage}>RTE’s 2026 consultation</a>.
        </p>
      </details>
    </section>
  )
}
