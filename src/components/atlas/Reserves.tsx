import { useSyncExternalStore } from 'react'
import {
  grains,
  grainNames,
  reserveArea,
  reserveErrors,
  reservePath,
  reserveReplay,
  type GrainBalance,
  type ReserveData,
} from '../../atlas/reserves.ts'

const copper = '#a04723'
const green = '#006b64'
const mass = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 1 })
const pct = (v: number) => (v * 100).toFixed(1) + '%'
const season = (year: number) => year + '/' + String(year + 1).slice(-2)
const changes = [10, 25, 50, 100]
const access = [0, 25, 50, 75, 100]
const durations = [1, 2, 3]

function subscribe(listener: () => void) {
  window.addEventListener('popstate', listener)
  return () => window.removeEventListener('popstate', listener)
}

function Timeline({ rows, stock }: { rows: GrainBalance[]; stock: boolean }) {
  const first = rows[0].year
  const last = rows[rows.length - 1].year
  const span = Math.max(last - first, 1)
  const x = (year: number) => 70 + (426 * (year - first)) / span
  const high = Math.max(...rows.map((r) => (stock ? r.closing : Math.max(r.production, r.use))))
  const y = (v: number) => 185 - (158 * v) / (high || 1)
  const ticks = high ? [0, high / 2, high] : [0]
  return (
    <section>
      <h2>{stock ? 'Closing stocks' : 'Harvest and domestic use'}</h2>
      <p className="note">
        {stock ? (
          'Grain carried into the next local year'
        ) : (
          <>
            <b style={{ color: green }}>Harvest</b> · <b style={{ color: copper }}>Domestic use</b> including feed and industry
          </>
        )}
      </p>
      <svg
        viewBox="0 0 530 222"
        role="img"
        aria-label={
          (stock ? 'Closing stocks' : 'Production and domestic use') + ' in thousand tonnes from ' + first + ' to ' + last
        }
      >
        {ticks.map((v) => (
          <g key={v}>
            <text x="54" textAnchor="end" y={y(v) + 5}>
              {v.toLocaleString('en-US', { maximumSignificantDigits: 3, notation: 'compact' })}
            </text>
            <line x1="62" x2="505" y1={y(v)} y2={y(v)} stroke="#dbe3df" />
          </g>
        ))}
        {[...new Set([first, Math.floor((last + first) / 2), last])].map((year) => (
          <text key={year} x={x(year)} y="213" textAnchor="middle">
            {year}
          </text>
        ))}
        {stock
          ? rows.map((r) => {
              const w = Math.min(20, 300 / span)
              return (
                <rect key={r.year} x={x(r.year) - w / 2} y={y(r.closing)} width={w} height={185 - y(r.closing)} fill={green}>
                  <title>{season(r.year) + ' · ' + mass(r.closing) + ' thousand t'}</title>
                </rect>
              )
            })
          : (['production', 'use'] as const).map((key) => (
              <g key={key} fill={key === 'production' ? green : copper}>
                <path
                  stroke={key === 'production' ? green : copper}
                  fill="none"
                  strokeWidth="2.6"
                  d={rows
                    .map((r, i) => (i && r.year === rows[i - 1].year + 1 ? 'L' : 'M') + x(r.year) + ',' + y(r[key]))
                    .join('')}
                />
                {rows.map((r) => (
                  <circle key={r.year} cx={x(r.year)} cy={y(r[key])} r="3.3">
                    <title>{season(r.year) + ' · ' + key + ' · ' + mass(r[key]) + ' thousand t'}</title>
                  </circle>
                ))}
              </g>
            ))}
      </svg>
    </section>
  )
}

function Comparison({ paths, metric }: { paths: ReturnType<typeof reservePath>[]; metric: 'use' | 'closing' }) {
  const high = Math.max(...paths.flatMap((rows) => rows.map((r) => r[metric])))
  return (
    <section>
      <h3>{metric === 'use' ? 'Domestic use' : 'Closing stocks'}</h3>
      <p className="note">Thousand tonnes · Zero to {mass(high)}</p>
      {paths[0].map((r, i) => (
        <a href="#ledger" className="grain-pair" key={r.year}>
          <span>Year {i + 1}</span>
          {paths.map((path, j) => (
            <div key={j} className="grain-pair-data">
              <i style={{ width: (100 * path[i][metric]) / (high || 1) + '%', background: j ? copper : green }} />
              <b>{mass(path[i][metric])}</b>
            </div>
          ))}
        </a>
      ))}
    </section>
  )
}

function assumptions({
  query,
  key,
  values,
  fallback,
}: {
  query: URLSearchParams
  key: string
  values: number[]
  fallback: number
}) {
  const value = Number(query.get(key))
  return query.has(key) && values.includes(value) ? value : fallback
}

export function Reserves({ data }: { data: ReserveData }) {
  const locationQuery = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => '',
  )
  const query = new URLSearchParams(locationQuery)
  const requested = (query.get('country') ?? 'NGA').toUpperCase()
  const iso = reserveArea({ iso: requested })
  const country = Object.hasOwn(data.countries, iso) ? data.countries[iso] : undefined
  const grain =
    grains.find((g) => g === query.get('grain')) ?? (country?.maize ? 'maize' : (grains.find((g) => country?.[g]) ?? 'wheat'))
  const rows = country?.[grain] ?? []
  const last = rows.at(-1)
  const replay = reserveReplay({ data, grain })
  const firstYear = replay.cases.filter((r) => r.horizon === 1)
  const biggest = firstYear.reduce((a, b) =>
    Math.abs(a.model.closing - a.actual.closing) > Math.abs(b.model.closing - b.actual.closing) ? a : b,
  )
  const local = firstYear.filter((c) => c.iso === iso)
  const cut = assumptions({ query, key: 'cut', values: changes, fallback: 25 })
  const draw = assumptions({ query, key: 'access', values: access, fallback: 100 })
  const duration = assumptions({ query, key: 'duration', values: durations, fallback: 1 })
  const eligible = last?.year === 2024 && rows.at(-5)?.year === 2020
  const paths = eligible
    ? [0, cut].map((loss) =>
        reservePath({ history: rows, persistence: replay.fit.persistence, cut: loss / 100, drawFraction: draw / 100, duration }),
      )
    : []
  const label = (code: string) => (code === 'EU27' ? 'European Union (27)' : data.names[code])
  const choices = Object.keys(data.countries).sort((a, b) => label(a).localeCompare(label(b), 'en'))
  function change({ key, value }: { key: string; value: string }) {
    const next = new URLSearchParams(location.search)
    next.set(key, value)
    if (key === 'country' && !data.countries[value]?.[grain]) next.delete('grain')
    else if (key === 'country') next.set('grain', grain)
    history.replaceState(null, '', '?' + next.toString() + location.hash)
    window.dispatchEvent(new Event('popstate'))
  }
  const scores = replay.eligible.map((eligible, i) => {
    const cases = replay.cases.filter((c) => c.horizon === i + 1)
    return {
      eligible,
      horizon: i + 1,
      metrics: [
        { label: 'Harvest', score: reserveErrors({ cases, key: 'production' }) },
        { label: 'Harvest after ≥20% fall', score: reserveErrors({ cases: cases.filter((c) => c.decline), key: 'production' }) },
        { label: 'Domestic use', score: reserveErrors({ cases, key: 'use' }) },
        { label: 'Closing stocks', score: reserveErrors({ cases, key: 'closing' }) },
      ],
    }
  })
  return (
    <>
      <div className="grain-nav">
        <select
          aria-label="Country or customs area"
          value={country ? iso : ''}
          onChange={(e) => change({ key: 'country', value: e.target.value })}
        >
          {!country && <option value="">Choose an area</option>}
          {choices.map((code) => (
            <option key={code} value={code}>
              {label(code)}
            </option>
          ))}
        </select>
        <div className="tabs">
          {grains.map((g) => (
            <button key={g} aria-pressed={grain === g} onClick={() => change({ key: 'grain', value: g })}>
              {grainNames[g]}
            </button>
          ))}
        </div>
      </div>
      {iso !== requested && (
        <p className="note">USDA reports {requested} within the EU27 balance. The figures below cover the entire bloc.</p>
      )}
      {!last ? (
        <p className="warning">
          No usable {grainNames[grain].toLowerCase()} series for {country ? label(iso) : requested}. Choose another grain or area.
        </p>
      ) : (
        <>
          <p className="note">
            {label(iso)} · {grainNames[grain]} · Thousand metric tonnes · {rows.length} local marketing years ·{' '}
            <a className="link" href="#history">
              Annual balances ↓
            </a>
          </p>
          <div className="duo">
            <Timeline rows={rows} stock={false} />
            <Timeline rows={rows} stock={true} />
          </div>
          <a className="grain-equation" href="#history">
            <strong>{season(last.year)}</strong>
            {(
              [
                ['Opening', last.opening],
                ['+ Harvest', last.production],
                ['+ Imports', last.imports],
                ['− Exports', last.exports],
                ['− Domestic use', last.use],
                ['= Closing', last.closing],
              ] as const
            ).map(([name, value]) => (
              <div key={name}>
                <small>{name}</small>
                <b>{mass(value)}</b>
              </div>
            ))}
          </a>
          <p className="note">
            Closing stocks were <b>{pct(last.closing / last.use)}</b> of annual domestic use. They can include private stocks.
            Availability for emergency release is unknown.
          </p>
          <details id="history">
            <summary>
              Annual balances · {season(rows[0].year)} to {season(last.year)}
            </summary>
            <div className="table-wrap scroll">
              <table>
                <thead>
                  <tr>
                    <th>Season</th>
                    <th>Opening</th>
                    <th>Harvest</th>
                    <th>Imports</th>
                    <th>Exports</th>
                    <th>Domestic use</th>
                    <th>Closing</th>
                    <th>Closing / use</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.toReversed().map((r) => (
                    <tr key={r.year}>
                      <td>{season(r.year)}</td>
                      {[r.opening, r.production, r.imports, r.exports, r.use, r.closing].map((v, i) => (
                        <td key={i}>{mass(v)}</td>
                      ))}
                      <td>{pct(r.closing / r.use)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>

          <section id="experiment" className="block">
            <h2>How much could stocks cover?</h2>
            {!eligible ? (
              <p className="note">This calculation needs all five balances from 2020/21 through 2024/25.</p>
            ) : (
              <>
                <p>
                  Start both paths with {mass(last.closing)} thousand tonnes in storage. Hold domestic demand and trade requests
                  at {season(last.year)} levels. A smaller harvest affects later harvests and leaves less grain to carry forward.
                </p>
                <div className="grain-nav">
                  {[
                    { key: 'cut', label: 'Harvest cut', value: cut, options: changes },
                    { key: 'duration', label: 'Apply cut for', value: duration, options: durations },
                    { key: 'access', label: 'Opening stocks accessible each year', value: draw, options: access },
                  ].map((s) => (
                    <label key={s.key}>
                      {s.label}
                      <select value={s.value} onChange={(e) => change({ key: s.key, value: e.target.value })}>
                        {s.options.map((v) => (
                          <option value={v} key={v}>
                            {v}
                            {s.key === 'duration' ? (v === 1 ? ' year' : ' years') : '%'}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
                <p className="note">
                  <b style={{ color: green }}>No extra cut</b> · <b style={{ color: copper }}>With cut</b> · Conditional scenarios
                  ·{' '}
                  <a className="link" href="#method">
                    How harvests recover ↓
                  </a>
                </p>
                <div className="duo">
                  <Comparison paths={paths} metric="use" />
                  <Comparison paths={paths} metric="closing" />
                </div>
                <details id="ledger">
                  <summary>Check both stock balances, year by year</summary>
                  {paths.map((path, j) => (
                    <div key={j}>
                      <p>{j ? 'With cut' : 'No extra cut'} · Thousand tonnes</p>
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Year</th>
                              <th>Opening</th>
                              <th>Harvest</th>
                              <th>Imports</th>
                              <th>Shipped</th>
                              <th>Use</th>
                              <th>Closing</th>
                              <th>Drawn</th>
                              <th>Use gap</th>
                              <th>Unshipped</th>
                            </tr>
                          </thead>
                          <tbody>
                            {path.map((r, i) => (
                              <tr key={r.year}>
                                <td>{i + 1}</td>
                                {[
                                  r.opening,
                                  r.production,
                                  r.imports,
                                  r.exports,
                                  r.use,
                                  r.closing,
                                  r.release,
                                  r.shortfall,
                                  r.unshipped,
                                ].map((v, k) => (
                                  <td key={k}>{mass(v)}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </details>
              </>
            )}
          </section>
        </>
      )}
      <section id="replay" className="block">
        <h2>Where the model missed</h2>
        <p>
          For {grainNames[grain].toLowerCase()}, repeating last year’s stock was more accurate than the model at one and three
          years. The model carries trade and demand forward unchanged. Errors in those flows accumulate in storage.
        </p>
        <p className="note">
          Largest one-year stock error ·{' '}
          <a className="link" href={'?country=' + biggest.iso + '&grain=' + grain + '#history'}>
            {label(biggest.iso)}, {season(biggest.origin + 1)}
          </a>{' '}
          · Model {mass(biggest.model.closing)} · USDA {mass(biggest.actual.closing)} thousand tonnes
        </p>
        <p className="note">
          All eligible areas · 2018/19–2024/25 · Sum of absolute errors divided by total observed mass · Lower is better
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Years ahead</th>
                <th>Measure</th>
                <th>Cases</th>
                <th>Model</th>
                <th>Repeat last</th>
                <th>5-year mean</th>
                <th>Known inputs*</th>
              </tr>
            </thead>
            <tbody>
              {scores.flatMap((r) =>
                r.metrics.map(
                  ({ label, score: s }) =>
                    s && (
                      <tr key={r.horizon + label}>
                        <td>{r.horizon}</td>
                        <td>{label}</td>
                        <td>{s.n}</td>
                        <td>
                          <strong>{pct(s.model)}</strong>
                        </td>
                        <td>{pct(s.repeat)}</td>
                        <td>{pct(s.mean)}</td>
                        <td>{s.conditional === undefined ? '—' : pct(s.conditional)}</td>
                      </tr>
                    ),
                ),
              )}
            </tbody>
          </table>
        </div>
        <p className="note">
          *Diagnostic only. Supply the actual harvests, imports and requested exports for every step and keep the demand rule
          unchanged. The other columns use only earlier years from one revised release.
        </p>
        <p className="note">
          Cases with missing outcomes by horizon ·{' '}
          {scores.map((r) => r.horizon + ' yr ' + (r.eligible - (r.metrics[0].score?.n ?? 0)) + ' of ' + r.eligible).join(' · ')}{' '}
          ·{' '}
          <a className="link" href="/reserves-test.csv">
            All comparisons, CSV ↓
          </a>
        </p>
        <p className="note">
          Harvest response fitted through 2017/18 · {mass(replay.fit.n)} earlier cases · {pct(replay.fit.persistence)} of the
          deviation persists each year
          {replay.fit.raw !== replay.fit.persistence && ' (uncapped estimate ' + pct(replay.fit.raw) + ')'}.
        </p>
        {local.length > 0 && (
          <details id="local-test">
            <summary>{label(iso)} · One-year closing stock errors in thousand tonnes</summary>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Season</th>
                    <th>USDA</th>
                    <th>Model</th>
                    <th>Absolute error</th>
                    <th>Repeat last</th>
                    <th>5-year mean</th>
                    <th>Known inputs</th>
                  </tr>
                </thead>
                <tbody>
                  {local.map((r) => (
                    <tr key={r.origin}>
                      <td>{season(r.origin + 1)}</td>
                      {[
                        r.actual.closing,
                        r.model.closing,
                        Math.abs(r.actual.closing - r.model.closing),
                        r.repeat.closing,
                        r.mean.closing,
                        r.conditional.closing,
                      ].map((v, i) => (
                        <td key={i}>{mass(v)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </section>
    </>
  )
}
