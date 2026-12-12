import { useSyncExternalStore } from 'react'
import {
  powerLink,
  powerPath,
  buildThresholds,
  readPowerSettings,
  type PowerBase,
  type PowerSettings,
} from '../../simulation/power.ts'

const controls: { key: keyof PowerSettings; name: string; values: number[]; unit: string }[] = [
  { key: 'load', name: 'Extra data centres by 2031', values: [0, 1, 2, 5, 10, 20, 30, 50, 100], unit: '%' },
  { key: 'growth', name: 'Existing demand growth / year', values: [-2, -1, 0, 1, 2, 3, 4, 5, 7, 10], unit: '%' },
  { key: 'build', name: 'Capacity started / year', values: [0, 1, 2, 3, 4, 5, 7, 8, 10, 12, 15, 20], unit: '%' },
  { key: 'delay', name: 'Construction time', values: [0, 1, 2, 3, 4, 5, 6, 8, 10, 15], unit: ' yr' },
  { key: 'retire', name: 'Opening capacity retired / year', values: [0, 1, 2, 3, 4, 5, 7, 10], unit: '%' },
  { key: 'utilization', name: 'New plant utilisation', values: [10, 15, 20, 25, 30, 35, 40, 50, 60, 70, 80, 90], unit: '%' },
]
const amount = (n: number) => n.toLocaleString('en-US', { maximumSignificantDigits: 4 })
const tick = (n: number) =>
  n > 0 && n < 0.01 ? n.toExponential(1) : n.toLocaleString('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
const pct = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 }) + '%'
function subscribe(update: () => void) {
  window.addEventListener('popstate', update)
  return () => window.removeEventListener('popstate', update)
}

function Chart({ rows }: { rows: ReturnType<typeof powerPath> }) {
  const high = Math.max(...rows.map((r) => Math.max(r.demand, r.available)))
  const x = (i: number) => 80 + i * 22
  const y = (v: number) => 252 - (230 * v) / high
  const curves = [
    { label: 'Available', key: 'available', color: '#006b64' },
    { label: 'Demand with new load', key: 'demand', color: '#a04723' },
    { label: 'Without new load', key: 'existing', color: '#59667f' },
  ] as const
  return (
    <>
      <p className="power-key">
        {curves.map((c) => (
          <b key={c.key} style={{ color: c.color }}>
            {c.label}
          </b>
        ))}
      </p>
      <a href="#years" aria-label="See yearly electricity values">
        <svg
          viewBox="0 0 620 290"
          role="img"
          aria-label="Annual electricity available and demand with and without added data centres"
        >
          {[0, 1, 2, 3, 4].map((t) => (
            <g key={t}>
              <line x1={x(0)} x2={x(23)} y1={y((t * high) / 4)} y2={y((t * high) / 4)} stroke="#dbe3df" />
              <text x="68" y={y((t * high) / 4) + 5} textAnchor="end">
                {tick((t * high) / 4)}
              </text>
            </g>
          ))}
          {[0, 4, 8, 13, 18, 23].map((i) => (
            <text x={x(i)} key={i} y="281" textAnchor="middle">
              {rows[i].year}
            </text>
          ))}
          <path
            d={
              'M' +
              rows.map((r, i) => x(i) + ',' + y(r.demand)).join('L') +
              'L' +
              rows
                .map((r, i) => x(i) + ',' + y(r.existing))
                .reverse()
                .join('L') +
              'Z'
            }
            fill="#f3e5d7"
          />
          {curves.map((c) => (
            <g key={c.key}>
              <path
                fill="none"
                stroke={c.color}
                strokeWidth={c.key === 'existing' ? 2 : 3}
                strokeDasharray={c.key === 'existing' ? '6 5' : undefined}
                d={'M' + rows.map((r, i) => x(i) + ',' + y(r[c.key])).join('L')}
              />
              {rows.map((r, i) => (
                <circle key={r.year} cx={x(i)} cy={y(r[c.key])} r={i % 4 === 0 || i === 23 ? 3 : 1.5} fill={c.color}>
                  <title>{r.year + ' · ' + c.label + ' · ' + amount(r[c.key]) + ' TWh'}</title>
                </circle>
              ))}
            </g>
          ))}
        </svg>
      </a>
    </>
  )
}

type Inputs = {
  bases: Record<string, PowerBase>
  names: Record<string, string>
  earlier: Record<string, number>
  flagged: string[]
}
export function Power({ bases, names, earlier, flagged }: Inputs) {
  const search = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => '',
  )
  const query = new URLSearchParams(search)
  const iso = (query.get('country') ?? 'WLD').toUpperCase()
  const settings = readPowerSettings({ query })
  const base = Object.hasOwn(bases, iso) ? bases[iso] : undefined
  function select({ id = iso, config = settings }: { id?: string; config?: PowerSettings }) {
    history.replaceState(null, '', powerLink({ iso: id, settings: config }))
    window.dispatchEvent(new Event('popstate'))
  }
  const selector = (
    <select aria-label="Country or territory" value={base ? iso : ''} onChange={(e) => select({ id: e.target.value })}>
      {!base && <option value="">Select a place</option>}
      <option value="WLD">World</option>
      {Object.keys(bases)
        .filter((key) => key !== 'WLD')
        .sort((a, b) => names[a].localeCompare(names[b], 'en'))
        .map((code) => (
          <option value={code} key={code}>
            {names[code]}
          </option>
        ))}
    </select>
  )
  if (!base)
    return (
      <>
        {selector}
        <p className="warning">
          No usable 2025 baseline for {iso}. Choose another place or{' '}
          <a className="link" href="/power.csv">
            inspect the source rows
          </a>
          .
        </p>
      </>
    )
  const rows = powerPath({ base, settings })
  const final = rows[rows.length - 1]
  const clean = (n: number) => (n < base.demand * 1e-10 ? 0 : n)
  const firstGap = rows.find((r) => clean(r.gap))
  const thresholds = buildThresholds({ base, settings })
  const util = (base.generation / (8.76 * base.capacity)) * 100
  const configLink = powerLink({ iso, settings })
  const columns = [
    'year',
    'opening',
    'started',
    'commissioned',
    'retired',
    'capacity',
    'queued',
    'generation',
    'netImports',
    'unshipped',
    'available',
    'existing',
    'compute',
    'demand',
    'gap',
    'surplus',
  ] as const
  const csv = [
    'year,opening_GW,started_GW,commissioned_GW,retired_GW,closing_GW,queued_GW,generation_TWh,net_imports_TWh,unshipped_TWh,available_TWh,existing_TWh,added_load_TWh,demand_TWh,gap_TWh,surplus_TWh',
    ...rows.map((row) => columns.map((k) => row[k]).join(',')),
  ].join('\r\n')
  const compare = [0, 5, 10, settings.build]
    .filter((v, i, a) => a.indexOf(v) === i)
    .sort((a, b) => a - b)
    .map((build) => {
      const params = { ...settings, build }
      const path = powerPath({ base, settings: params })
      const end = path[path.length - 1]
      return { build, params, end, years: path.filter((r) => clean(r.gap)).length }
    })
  const outputs = [
    ['Meet demand in 2050', thresholds.final],
    ['Meet demand every year', thresholds.annual],
    ['Double 2025 supply after new load in 2050', thresholds.double],
  ] as const
  return (
    <>
      <div className="between power-heading">
        {selector}
        <a className="action" href="#base">
          {base.year} · {amount(base.capacity)} GW · {amount(base.generation)} TWh generated ↓
        </a>
      </div>
      <div className="power-layout">
        <section>
          <h2>Annual electricity balance</h2>
          <p className="note">TWh · {names[iso]} · At assumed utilisation</p>
          <Chart rows={rows} />
          <p aria-live="polite">
            {firstGap ? (
              <>
                The first gap appears in{' '}
                <a className="link" href="#years">
                  {firstGap.year}
                </a>
                .
              </>
            ) : (
              <>Supply covers annual demand in all {rows.length} years.</>
            )}{' '}
            In 2050 there is {clean(final.gap) > 0 ? 'a gap of ' : 'potential headroom of '}
            <a className="link" href="#years">
              {amount(clean(final.gap || final.surplus))} TWh
            </a>
            .
          </p>
        </section>
        <section className="power-controls">
          <h3>Change the assumptions</h3>
          <p className="note">Extra load and annual starts are shares of 2025 demand and capacity respectively.</p>
          {controls.map((c) => {
            const v = settings[c.key]
            const options = v === undefined ? c.values : [...new Set([...c.values, v])].sort((a, b) => a - b)
            return (
              <label key={c.key}>
                {c.name}
                <select
                  value={v ?? ''}
                  onChange={(e) => {
                    const next = { ...settings }
                    if (!e.target.value) delete next.utilization
                    else next[c.key] = Number(e.target.value)
                    select({ config: next })
                  }}
                >
                  {c.key === 'utilization' && <option value="">Fleet · {pct(util)}</option>}
                  {options.map((n) => (
                    <option value={n} key={n}>
                      {n}
                      {c.unit}
                    </option>
                  ))}
                </select>
              </label>
            )
          })}
          <div className="between">
            <a className="action" href={configLink}>
              Link to this case
            </a>
            <a href={'?country=' + iso} className="action">
              Reset
            </a>
          </div>
        </section>
      </div>
      <p className="note">
        By 2031 the new data-centre load reaches {amount(final.compute)} TWh per year, equivalent to a constant{' '}
        {amount(final.compute / 8.76)} GW. These are assumptions about additional grid demand. Existing data centres are already
        in the baseline.
      </p>
      <details className="power-years">
        <summary>Annual capacity, construction and demand</summary>
        <p className="note" id="years">
          Capacity in GW · Electricity in TWh · Positive net imports add to generation ·{' '}
          <a className="link" href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)} download={'power-' + iso + '.csv'}>
            Download this path, CSV ↓
          </a>
        </p>
        <div className="table-wrap scroll">
          <table>
            <thead>
              <tr>
                {[
                  'Year',
                  'Opened with',
                  'Started',
                  'Online',
                  'Retired',
                  'Capacity',
                  'In progress',
                  'Generated',
                  'Net imports',
                  'Unshipped',
                  'Available',
                  'Existing',
                  'Extra load',
                  'Demand',
                  'Gap',
                  'Headroom',
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.year}>
                  {columns.map((k) => (
                    <td key={k}>{k === 'year' ? r.year : amount(k === 'gap' || k === 'surplus' ? clean(r[k]) : r[k])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <section className="block">
        <h2>How much construction would it take?</h2>
        <p className="note">
          Vary annual starts only · {names[iso]} · Commission new projects after {settings.delay} years
        </p>
        <div className="duo">
          <div>
            <h3>Supply in 2050</h3>
            <p className="note">Annual starts as % of base GW · Available TWh · Marker at demand</p>
            {compare.map((row) => {
              const max = Math.max(final.demand, ...compare.map((c) => c.end.available))
              return (
                <button
                  className="power-branch"
                  type="button"
                  aria-pressed={row.build === settings.build}
                  key={row.build}
                  onClick={() => select({ config: row.params })}
                >
                  <b>{pct(row.build)}</b>
                  <span>
                    <i style={{ width: (100 * row.end.available) / max + '%' }} />
                    <em style={{ left: (100 * final.demand) / max + '%' }} />
                  </span>
                  <b>{amount(row.end.available)}</b>
                  <small>{row.years} years with an annual gap</small>
                </button>
              )
            })}
          </div>
          <div>
            <h3>Minimum annual starts</h3>
            <p className="note">Constant construction pace beginning in 2027</p>
            {outputs.map(([label, rate]) => (
              <a href="#method" className="power-needed" key={label}>
                <span>{label}</span>
                <strong>
                  {rate === null ? 'Unreachable' : amount((rate * base.capacity) / 100) + ' GW'}
                  {rate !== null && <small>{pct(rate)} of 2025 capacity</small>}
                </strong>
              </a>
            ))}
            {thresholds.blocked && (
              <p className="note">No increase in starts at this delay and utilisation can fill the {thresholds.blocked} gap.</p>
            )}
          </div>
        </div>
      </section>
      <details>
        <summary>{names[iso]} · Where the starting values come from</summary>
        <p id="base">
          The EIA reports {amount(earlier[iso])} GW in 2020 and {amount(base.capacity)} GW in 2025. Assuming 2% annual retirement
          implies {amount(base.pipeline)} GW commissioned per year, floored at zero. The first three years each inherit this
          amount.
        </p>
        <p>
          {amount(base.generation)} TWh ÷ {amount(base.capacity)} GW gives {amount((1000 * base.generation) / base.capacity)}{' '}
          full-output hours in 2025. The modeled new fleet uses{' '}
          {settings.utilization === undefined ? 'this same ratio' : pct(settings.utilization) + ' utilisation'}.
        </p>
        <p>
          {iso === 'WLD'
            ? 'World trade is set to zero.'
            : 'The implied net electricity exchange is ' + amount(base.netImports) + ' TWh.'}{' '}
          The baseline demand is {amount(base.demand)} TWh.
          {flagged.includes(iso) ? ' The EIA flags time-series estimates in this year’s records.' : ''}
        </p>
        <a className="link" href="/power.csv">
          EIA observations, CSV ↓
        </a>
      </details>
    </>
  )
}
