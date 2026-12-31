import { useEffect, useState } from 'react'
import { Breakdown, RankedMap, SeriesChart } from './IndustryCharts.tsx'
import { useRanking } from './useRanking.tsx'
import { amount } from '../model/atlas-present.ts'
import {
  construction,
  counts,
  coverage,
  isChange,
  measureKeys,
  measures,
  months,
  observation,
  offices,
  own,
  rentGaps,
  roomGaps,
  salePrice,
  sources,
  trends,
  type History,
  type Measure,
} from '../model/housing.ts'

type Place = { id: string; name: string; numeric: string; point?: [number, number] }
const digits = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 })
function figure({ id, key }: { id: string; key: Measure }) {
  const row = observation({ id, key })
  const reported = key === 'slum' ? own[id] : undefined
  if (!row) return reported ? digits.format(reported[0]) + '%†' : '—'
  // A change that rounds to zero carries no sign.
  const flat = Math.abs(row.value) < 0.05
  const sign = flat ? '' : row.value < 0 ? '−' : isChange(key) ? '+' : ''
  return sign + digits.format(Math.abs(row.value)) + (measures[key].unit.startsWith('%') ? '%' : '')
}
function period({ id, key }: { id: string; key: Measure }) {
  const year = observation({ id, key })?.year ?? (key === 'slum' ? own[id]?.[1] : undefined)
  if (key === 'rent' && id === 'WLD') return ' · 2024 or latest year'
  return isChange(key) || year == null ? '' : ' · ' + year
}

function Gaps({
  title,
  line,
  rows,
  names,
  source,
  ends,
  id,
  pick,
}: {
  title: string
  line: string
  rows: typeof rentGaps
  names: Record<string, string>
  source: string
  ends: [string, string]
  id: string
  pick: (id: string) => void
}) {
  const { heading, sort } = useRanking('low')
  const peak = Math.max(...rows.flatMap((r) => [r.low, r.high]))
  const at = (v: number) => (100 * v) / peak + '%'
  return (
    <section className="gaps">
      <div className="en-line">
        <h3>{title}</h3>
        <a href={source}>OECD ↗</a>
      </div>
      <p className="sub">{line}</p>
      <div className="gap-row gap-head">
        <small>{heading('name', 'Country', true)}</small>
        <i />
        <small className="low">{heading('low', ends[0])}</small>
        <small className="high">{heading('high', ends[1])}</small>
      </div>
      <div className="scroll">
        {sort(rows, { name: (r) => names[r.id], low: (r) => r.low, high: (r) => r.high }).map((r) => {
          const average = r.id === 'OECD' || r.id === 'EU'
          return (
            <button
              type="button"
              className={'gap-row' + (average ? ' average' : '')}
              key={r.id}
              disabled={average}
              aria-pressed={average ? undefined : id === r.id}
              title={names[r.id] + ' · ' + r.year}
              onClick={() => pick(r.id)}
            >
              <span>{names[r.id]}</span>
              <i>
                <em style={{ left: at(Math.min(r.low, r.high)), width: at(Math.abs(r.low - r.high)) }} />
                <u className="low" style={{ left: at(r.low) }} />
                <u className="high" style={{ left: at(r.high) }} />
              </i>
              <b>{digits.format(r.low)}%</b>
              <b>{digits.format(r.high)}%</b>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function Completions({ id, names, pick }: { id: string; names: Record<string, string>; pick: (id: string) => void }) {
  const { heading, sort } = useRanking('rate')
  const rows = Object.entries(counts).map(([code, [year, homes]]) => ({
    code,
    year,
    homes,
    rate: observation({ id: code, key: 'built' })!.value,
    counted: offices[code][0],
    source: offices[code][1],
  }))
  const peak = Math.max(...rows.map((r) => r.rate))
  return (
    <section className="built" id="completions">
      <div className="en-line">
        <h2>Homes completed</h2>
        <small>Statistics offices · World Bank population</small>
      </div>
      <p className="sub">Homes finished in the year · Offices differ in what they count</p>
      <div className="built-table">
        <table>
          <thead>
            <tr>
              <th>{heading('name', 'Country', true)}</th>
              <th>{heading('rate', 'Per 1,000 people')}</th>
              <th>{heading('homes', 'Homes')}</th>
              <th>{heading('year', 'Year')}</th>
              <th>{heading('counted', 'What is counted', true)}</th>
            </tr>
          </thead>
          <tbody>
            {sort(rows, {
              name: (r) => names[r.code],
              rate: (r) => r.rate,
              homes: (r) => r.homes,
              year: (r) => r.year,
              counted: (r) => r.counted,
            }).map((r) => (
              <tr key={r.code} className={r.code === id ? 'related' : ''}>
                <td>
                  <button type="button" onClick={() => pick(r.code)}>
                    {names[r.code]}
                  </button>
                </td>
                <td>
                  <i>
                    <em style={{ width: (100 * r.rate) / peak + '%' }} />
                  </i>
                  <b>{digits.format(r.rate)}</b>
                </td>
                <td>{amount({ value: r.homes, full: true })}</td>
                <td>{r.year}</td>
                <td>
                  <a href={r.source}>{r.counted} ↗</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function HousingAtlas({ places, world, behind }: { places: Place[]; world: History; behind: Partial<Record<Measure, Record<string, number>>> }) {
  const names: Record<string, string> = {
    ...Object.fromEntries(places.map((p) => [p.id, p.name])),
    OECD: 'OECD average',
    EU: 'EU average',
  }
  const [id, setId] = useState('WLD')
  const [metric, setMetric] = useState<Measure>('price')
  const [loaded, save] = useState<{ id: string; history: History }>()
  useEffect(() => {
    function read() {
      const params = new URLSearchParams(location.search)
      const next = params.get('country')
      setId(next && places.some((p) => p.id === next) ? next : 'WLD')
      setMetric(measureKeys.find((m) => m === params.get('measure')) ?? 'price')
    }
    read()
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [places])
  useEffect(() => {
    if (id === 'WLD') return
    const controller = new AbortController()
    fetch('/atlas/housing/' + id + '.json', { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : {}))
      .then((history: History) => save({ id, history }))
      .catch(() => {
        if (!controller.signal.aborted) save({ id, history: {} })
      })
    return () => controller.abort()
  }, [id])
  function choose({ country = id, key = metric }: { country?: string; key?: Measure }) {
    const url = new URL(location.href)
    if (country === 'WLD') url.searchParams.delete('country')
    else url.searchParams.set('country', country)
    if (key === 'price') url.searchParams.delete('measure')
    else url.searchParams.set('measure', key)
    window.history.replaceState(window.history.state, '', url)
    setId(country)
    setMetric(key)
  }
  const pick = (country: string) => choose({ country: country || 'WLD' })
  const { title, unit, line, base, source } = measures[metric]
  const country = id !== 'WLD'
  const charts = trends({ key: metric, history: country ? (loaded?.id === id ? loaded.history : {}) : world })
  const marks = places.map((p) => ({
    ...p,
    label: figure({ id: p.id, key: metric }) + (behind[metric]?.[p.id] === undefined ? '' : ' · ' + amount({ value: behind[metric][p.id] })),
    value: observation({ id: p.id, key: metric })?.value,
  }))
  const seen = observation({ id, key: metric })
  return (
    <>
      <section id="measures">
        <div className="en-line en-top">
          <h2>
            <label>
              {names[id] ?? 'World'}
              <select value={id} aria-label="Housing country" onChange={(e) => pick(e.target.value)}>
                <option value="WLD">World</option>
                {places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          </h2>
          <div>
            {country && (
              <>
                <button type="button" onClick={() => pick('WLD')}>
                  World
                </button>
                <a href={'/world/?country=' + id}>Country statistics →</a>
              </>
            )}
            <a href="#incomes">Rich and poor ↓</a>
            <a href="#costs">Building costs ↓</a>
            <a href="#completions">Homes completed ↓</a>
          </div>
        </div>
        <div className="en-metrics">
          {measureKeys.map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={metric === key}
              title={measures[key].line}
              onClick={() => choose({ key })}
            >
              <span>{measures[key].title}</span>
              <b>
                {figure({ id, key })}
                {!country && <small>{measures[key].base}</small>}
              </b>
            </button>
          ))}
        </div>
        <div className="en-line sub">
          <span>
            {line}
            {period({ id, key: metric })}
          </span>
          <a href={source[1]}>
            {source[0]} · {!country && base + ' '}
            {figure({ id, key: metric })} {source[1].startsWith('#') ? '↓' : '↗'}
          </a>
        </div>
        {country && !seen && (
          <p className="sub">
            {metric === 'slum' && own[id]
              ? '† ' + names[id] + ' reports this figure on its own definition of a slum. It stays off the map.'
              : 'No observation for ' + names[id] + ' on this measure.'}
          </p>
        )}
        <RankedMap
          year={Math.max(...coverage(metric).map((p) => observation({ id: p, key: metric })!.year))}
          id={id}
          marks={marks}
          pick={pick}
          metric={title}
          units={unit}
        />
        {charts.length > 0 && (
          <div className="en-history house-trends">
            {charts.map(({ metric: key, vals, years }) => (
              <SeriesChart
                key={id + key}
                years={years}
                vals={vals}
                name={country ? names[id] : measures[key].base}
                title={measures[key].trend[0]}
                units={measures[key].unit.startsWith('%') ? '%' : 'per 1,000'}
                source={measures[key].trend[1] + ' · ' + measures[key].source[0]}
                file={'/atlas/housing/' + id + '.json'}
              />
            ))}
          </div>
        )}
      </section>
      <section className="en-pair" id="incomes">
        <Gaps
          title="Rent burden by income"
          line="Rent of the median tenant · % of disposable income"
          rows={rentGaps}
          ends={['Poorest fifth', 'Middle fifth']}
          names={names}
          source={sources.costs}
          id={id}
          pick={pick}
        />
        <Gaps
          title="Overcrowding by income"
          line="Households with too few rooms · % of each income group"
          rows={roomGaps}
          ends={['Poorest fifth', 'Richest fifth']}
          names={names}
          source={sources.space}
          id={id}
          pick={pick}
        />
      </section>
      <section id="costs">
        <div className="en-line">
          <h2>Building a home in the United States</h2>
          <small>
            <a href={sources.nahb}>NAHB · 41 builders · 2024 ↗</a> &nbsp;{' '}
            <a href={sources.months}>US Census · 2025 ↗</a>
          </small>
        </div>
        <div className="house-costs">
          <Breakdown title="Price of a new house" units="% of $665,298" items={salePrice} source={sources.nahb} />
          <Breakdown title="Construction cost" units="% of $428,215" items={construction} source={sources.nahb} />
          <Breakdown title="Building time" units="Months" items={months} source={sources.months} />
        </div>
      </section>
      <Completions id={id} names={names} pick={pick} />
    </>
  )
}
