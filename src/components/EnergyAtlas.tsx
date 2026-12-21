import { useEffect, useMemo, useState, type PointerEvent } from 'react'
import { AtlasMap } from './AtlasMap.tsx'
import { mapScale } from '../model/map-scale.ts'
import { amount } from '../model/atlas-present.ts'
import { baci } from '../model/trade-products.ts'
import {
  coverage,
  energyFile,
  energyMetrics,
  energyStart,
  energyYear,
  formatEnergy as fmt,
  netOil,
  oilMetrics,
  unit,
  unSource,
  value,
  type Metric,
  type EnergyPlace,
  type EnergyDetail,
  type History,
  type Reading,
  type OilTrade,
} from '../model/energy.ts'

const explain: Record<Metric, string> = {
  production: 'Primary energy produced domestically',
  supply: 'Production plus net imports and stock changes, less international bunkers',
  endUse: 'Energy delivered to final users, excluding material uses',
  dependence: 'Net imports ÷ total energy supply · Negative values indicate net exports',
  power: 'Gross electricity generation',
  renewables: 'Renewable energy as a share of total supply',
  crude: 'Conventional crude oil extracted',
  crudeImports: 'Conventional crude oil imported',
  crudeExports: 'Conventional crude oil exported',
  refinery: 'Conventional crude oil processed at refineries',
  fuelFinal: 'Oil products delivered to final users, including material uses',
  oilDependence: 'Net imports ÷ domestic oil supply · Primary oil and products · Negative values indicate net exports',
}
const years = Array.from({ length: energyYear - energyStart + 1 }, (_, i) => energyStart + i)
type View = { id: string; metric: Metric }
type Props = { isOil: boolean; places: EnergyPlace[]; world: History; extra: Record<string, string> }
const label = (v: number | undefined, m: Metric) => fmt(v, unit(m))
function Trend({ history, metric, name, id }: { history: History; metric: Metric; name: string; id: string }) {
  const [hover, set] = useState<number>()
  const vals = years.map((y) => value({ r: history[y], metric }))
  const present = vals.filter((v): v is number => v != null)
  const high = Math.max(0, ...present),
    low = Math.min(0, ...present)
  const x = (i: number) => 66 + (i * 496) / (years.length - 1)
  const y = (v: number) => 12 + (117 * (high - v)) / (high - low || 1)
  const d = vals.map((v, i) => (v == null ? '' : (vals[i - 1] == null ? 'M' : 'L') + x(i) + ' ' + y(v))).join(' ')
  const i = hover ?? years.length - 1
  const v = vals[i]
  const estimated = history[years[i]]?.est?.length
  function inspect(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const t = (((e.clientX - box.left) * 580) / box.width - 66) / 496
    set(Math.max(0, Math.min(years.length - 1, Math.round(t * (years.length - 1)))))
  }
  return (
    <section className="en-trend">
      <div className="en-line">
        <h3>
          {name} · {{ ...energyMetrics, ...oilMetrics }[metric]}
        </h3>
        <a href={energyFile(id)} download>
          {years[i]} &nbsp; {label(v, metric)} ↧
        </a>
      </div>
      {!present.length ? (
        <p className="sub">No observations for this series.</p>
      ) : (
        <svg
          viewBox="0 0 580 158"
          role="img"
          aria-label={name + ' · ' + explain[metric] + ' from 2000 to 2024'}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') set(undefined)
          }}
          onPointerMove={inspect}
          onPointerDown={inspect}
        >
          {[...new Set([high, (high + low) / 2, low, 0])].map((t) => (
            <g key={t}>
              <path stroke={t === 0 ? '#88938f' : '#ddd'} d={'M65 ' + y(t) + 'H563'} />
              {(t === low || t === high || low === 0) && (
                <text x="59" y={y(t) + 5} textAnchor="end">
                  {fmt(t)}
                </text>
              )}
            </g>
          ))}
          <path d={d} stroke="#12675e" strokeWidth="2.25" fill="none" />
          {years.map((yr, j) => (
            <g key={yr}>
              {vals[j] != null && <circle cx={x(j)} cy={y(vals[j]!)} r={j === i ? 4.8 : 2.1} fill="#12675e" />}
              {j % 6 === 0 && (
                <text x={x(j)} y="151" textAnchor="middle">
                  {yr}
                </text>
              )}
            </g>
          ))}
          <path d={'M' + x(i) + ' 8V130'} stroke="#806a43" strokeDasharray="3,3" />
        </svg>
      )}
      <small>
        {unit(metric)} · UN Statistics{estimated ? ' · Includes estimates in the annual data' : ''}
      </small>
    </section>
  )
}

type Item = [string, number | undefined]
function Breakdown({ items, title, units, base }: { items: Item[]; title: string; units: string; base?: number }) {
  const peak = base ?? Math.max(...items.map(([, v]) => Math.abs(v ?? 0)), 1)
  return (
    <section className="en-break">
      <div className="en-line">
        <h3>{title}</h3>
        <small>{units}</small>
      </div>
      {items.map(([name, v]) => (
        <a href={unSource} key={name}>
          <span>{name}</span>
          <i>
            <em
              style={{
                width: Math.min(100, (100 * Math.abs(v ?? 0)) / peak) + '%',
                background: v != null && v < 0 ? '#a16c37' : undefined,
              }}
            />
          </i>
          <b>{fmt(v)}</b>
          {base != null && <small>{fmt(v != null && base ? (100 * v) / base : undefined, '%')}</small>}
        </a>
      ))}
    </section>
  )
}
const ej = (v?: number) => (v == null ? undefined : v / 1e6)
const kilo = (v?: number) => (v == null ? undefined : v / 1000)
function OilPartners({
  id,
  oil,
  places,
  extra,
}: {
  id: string
  oil: OilTrade
  places: EnergyPlace[]
  extra: Record<string, string>
}) {
  const [code, select] = useState('2709')
  const byId = new Map(places.map((p) => [p.id, p.name]))
  return (
    <section className="oil-links">
      <div className="en-line">
        <h3>{byId.get(id)} · Oil trade</h3>
        <a href={baci}>CEPII · BACI 2024 ↗</a>
      </div>
      <div className="oil-options">
        {[
          ['2709', 'Crude · 2709'],
          ['2710', 'Refined & waste oils · 2710'],
        ].map(([key, title]) => (
          <button key={key} type="button" onClick={() => select(key)} aria-pressed={key === code}>
            {title}
          </button>
        ))}
      </div>
      <div className="en-pair">
        {(['imports', 'exports'] as const).map((flow) => {
          const list = oil[code]?.[flow] ?? []
          const total = list.reduce((sum, l) => sum + (l.tonnes ?? 0), 0)
          const url = '/economy/?country=' + id + '&product=' + code + '&flow=' + flow
          return (
            <section key={flow}>
              <div className="oil-peer">
                <b>{flow === 'imports' ? 'Suppliers' : 'Customers'}</b>
                <small>Mt</small>
                <small>Mass share</small>
                <small>Value</small>
              </div>
              {list.slice(0, 6).map((row) => (
                <a className="oil-peer" href={byId.has(row.id) ? url + '&partner=' + row.id : baci} key={row.id}>
                  <span>{byId.get(row.id) ?? extra[row.id] ?? row.id}</span>
                  <span>{fmt(row.tonnes == null ? undefined : row.tonnes / 1e6)}</span>
                  <span>{fmt(row.tonnes != null && total ? (100 * row.tonnes) / total : undefined, '%')}</span>
                  <span>{amount({ value: row.usd, unit: 'USD' })}</span>
                </a>
              ))}
              {list.length ? <a href={url}>All {flow} by value →</a> : <p className="sub">No reported flows</p>}
              {list.some((l) => l.tonnes == null) && (
                <small> · {list.filter((l) => l.tonnes == null).length} missing weights</small>
              )}
            </section>
          )
        })}
      </div>
    </section>
  )
}

export function EnergyAtlas({ places, world, isOil, extra }: Props) {
  const metrics = isOil ? oilMetrics : energyMetrics
  const keys = useMemo(() => Object.keys(metrics) as Metric[], [metrics])
  const initial: View = { id: 'WLD', metric: keys[0] }
  const [{ id, metric }, select] = useState(initial)
  const [loaded, save] = useState<{ id: string; detail: EnergyDetail | null }>()
  useEffect(() => {
    function restore() {
      const params = new URLSearchParams(location.search)
      const id = params.get('country') ?? 'WLD'
      const key = params.get('measure') as Metric
      select({ id: places.some((p) => p.id === id) ? id : 'WLD', metric: keys.includes(key) ? key : keys[0] })
    }
    restore()
    addEventListener('popstate', restore)
    return () => removeEventListener('popstate', restore)
  }, [places, keys])
  useEffect(() => {
    if (id === 'WLD') return
    const controller = new AbortController()
    fetch(energyFile(id), { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw Error('Missing energy series')
        return response.json()
      })
      .then((detail) => {
        if (!controller.signal.aborted) save({ id, detail })
      })
      .catch(() => {
        if (!controller.signal.aborted) save({ id, detail: null })
      })
    return () => controller.abort()
  }, [id])
  function show(next: View) {
    const url = new URL(location.href)
    if (next.id === 'WLD') url.searchParams.delete('country')
    else url.searchParams.set('country', next.id)
    url.searchParams.set('measure', next.metric)
    url.hash = ''
    if (next.id !== id) history.pushState(null, '', url)
    else history.replaceState(null, '', url)
    select(next)
  }
  const detail = id === 'WLD' ? { history: world, oil: {} } : loaded?.id === id ? loaded.detail : undefined
  const place = places.find((p) => p.id === id)
  const r: Reading = place?.current ?? world[energyYear]
  const name = place?.name ?? 'World'
  const marks = places.map((p) => {
    const v = value({ r: p.current, metric })
    return { ...p, value: v, label: label(v, metric) }
  })
  const ranked = marks.filter((p): p is typeof p & { value: number } => p.value != null).sort((a, b) => b.value - a.value)
  const scale = mapScale({ values: ranked.map((p) => p.value), unit: unit(metric) })
  const peak = Math.max(1, ...ranked.map((p) => Math.abs(p.value)))
  const partner = (code: string) => '/economy/?country=' + id + '&product=' + code + '&flow=imports'
  const query = place ? '?country=' + id : ''
  return (
    <section className="energy-atlas" id="balance">
      <div className="en-line en-top">
        <h2>
          <label>
            {name}
            <select value={id} aria-label="Energy country" onChange={(e) => show({ id: e.target.value, metric })}>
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
          {place && (
            <>
              <button type="button" onClick={() => show({ id: 'WLD', metric })}>
                World
              </button>
              <a href={'/world/' + query}>Country statistics →</a>
            </>
          )}
          <a href={'/industries/' + (isOil ? 'energy/' : 'oil/') + query + (place && isOil ? '#balance' : '')}>
            {isOil ? 'Energy' : 'Oil'} →
          </a>
        </div>
      </div>
      <div className="en-metrics">
        {keys.map((key) => (
          <button
            key={key}
            type="button"
            title={explain[key]}
            aria-pressed={key === metric}
            onClick={() => show({ id, metric: key })}
          >
            <span>{{ ...energyMetrics, ...oilMetrics }[key]}</span>
            <b>
              {!place && (key === 'dependence' || key === 'oilDependence')
                ? 'By country'
                : label(value({ metric: key, r }), key)}
            </b>
          </button>
        ))}
      </div>
      <div className="en-line sub">
        <span>
          {explain[metric]} · {unit(metric)}
          {place && coverage[id] ? ' · ' + coverage[id] : ''}
        </span>
        <a href={unSource}>UN Statistics · 2024 ↗</a>
      </div>
      {place && metric === (isOil ? 'oilDependence' : 'dependence') && value({ metric, r }) != null && (
        <p className="en-ratio">
          <a href={energyFile(id)} download>
            {fmt(ej(isOil ? netOil(r) : (r.imports ?? 0) + (r.exports ?? 0)), 'EJ')} net imports ÷{' '}
            {fmt(ej(isOil ? (r.primary ?? 0) + (r.refined ?? 0) : r.supply), 'EJ')} supply ={' '}
            {label(value({ metric, r }), metric)}
          </a>
          {(value({ metric, r }) ?? 0) > 100
            ? ' · Supply excludes fuel for international voyages and adjusts for stock changes.'
            : ''}
        </p>
      )}
      <div className="duo energy-map">
        <div>
          <AtlasMap
            marks={marks}
            chosen={id}
            interactive
            scale={scale}
            onPick={(next) => show({ id: next, metric })}
            title={explain[metric] + ' by country · 2024'}
          />
        </div>
        <div>
          <div className="en-line">
            <b>Country or territory</b>
            <small>
              {unit(metric)} · {ranked.length} observations
            </small>
          </div>
          <div key={metric} className="scroll en-ranking">
            {ranked.map((p, i) => (
              <button type="button" key={p.id} aria-pressed={id === p.id} onClick={() => show({ id: p.id, metric })}>
                <small>{i + 1}</small>
                <span>{p.name}</span>
                <i>
                  <em style={{ width: (100 * Math.abs(p.value)) / peak + '%', background: scale.shade(p.value) }} />
                </i>
                <b>{p.label}</b>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="en-history">
        {!place && (metric === 'dependence' || metric === 'oilDependence') ? (
          <section>
            <h3>Net import share</h3>
            <p className="sub">Select a country for its import history. World import and export reports differ.</p>
          </section>
        ) : detail ? (
          <Trend history={detail.history} id={id} name={name} metric={metric} key={id + metric} />
        ) : (
          <p>{detail === null ? 'History unavailable. Reload to retry.' : 'Loading history…'}</p>
        )}
        {isOil ? (
          <Breakdown
            title="Oil products · Final use"
            units="EJ"
            base={ej(r.fuelFinal)}
            items={[
              ['Transport', ej(r.fuelTransport)],
              ['Industry', ej(r.fuelIndustry)],
              ['Other energy uses', ej(r.fuelOther)],
              ['Non-energy use', ej(r.fuelMaterials)],
            ]}
          />
        ) : (
          <Breakdown
            title="Electricity generated"
            units="TWh"
            base={kilo(r.power)}
            items={(
              [
                ['Thermal', kilo(r.thermal)],
                ['Hydro', kilo(r.hydro)],
                ['Nuclear', kilo(r.reactors)],
                ['Wind', kilo(r.wind)],
                ['Solar', kilo(r.solar)],
                ['Geothermal', kilo(r.geo)],
                ['Ocean', kilo(r.marinePower)],
              ] as Item[]
            ).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))}
          />
        )}
      </div>
      {place && (
        <>
          <div className="en-pair en-accounts">
            {isOil ? (
              <Breakdown
                title="Crude oil"
                units="Mt"
                items={[
                  ['Production', kilo(r.crude)],
                  ['Imports', kilo(r.crudeImports)],
                  ['Exports', kilo(r.crudeExports)],
                  ['Refinery intake', kilo(r.refinery)],
                ]}
              />
            ) : (
              <Breakdown
                title="Supply account"
                units="EJ"
                items={[
                  ['Production', ej(r.production)],
                  ['Imports', ej(r.imports)],
                  ['Exports', ej(r.exports)],
                  ['International bunkers', r.supply ? ej((r.marine ?? 0) + (r.aviation ?? 0)) : undefined],
                  ['Stock changes', ej(r.stocks)],
                  ['Total supply', ej(r.supply)],
                ]}
              />
            )}
            {isOil ? (
              <Breakdown
                title="Oil & products"
                units="EJ"
                items={[
                  ['Primary oil output', ej(r.oilProduction)],
                  ['Net imports', r.supply ? ej(netOil(r)) : undefined],
                  [
                    'International bunkers',
                    r.supply ? ej((r.oilMarine ?? 0) + (r.oilAir ?? 0) + (r.fuelMarine ?? 0) + (r.fuelAir ?? 0)) : undefined,
                  ],
                  ['Stock changes', r.supply ? ej((r.oilStocks ?? 0) + (r.fuelStocks ?? 0)) : undefined],
                  ['Domestic supply', r.supply ? ej((r.primary ?? 0) + (r.refined ?? 0)) : undefined],
                  ['Final consumption', r.fuelFinal ? ej((r.oilFinal ?? 0) + r.fuelFinal) : undefined],
                ]}
              />
            ) : (
              <Breakdown
                title="Supply by source"
                units="EJ"
                items={[
                  ['Coal & peat', r.coal != null || r.coke != null ? ej((r.coal ?? 0) + (r.coke ?? 0)) : undefined],
                  [
                    'Oil & products',
                    r.primary != null || r.refined != null ? ej((r.primary ?? 0) + (r.refined ?? 0)) : undefined,
                  ],
                  ['Gas', ej(r.gas)],
                  ['Nuclear', ej(r.nuclear)],
                  ['Biofuels & waste', ej(r.bio)],
                  [
                    'Electricity & heat',
                    r.electric != null || r.heat != null ? ej((r.electric ?? 0) + (r.heat ?? 0)) : undefined,
                  ],
                ]}
              />
            )}
          </div>
          {isOil ? (
            detail && <OilPartners id={id} places={places} extra={extra} oil={detail.oil} />
          ) : (
            <div className="en-trade">
              Import partners by value{' '}
              {Object.entries({
                '2709': 'Crude',
                '2710': 'Refined oils',
                '2711': 'Petroleum gases',
                '2701': 'Coal',
                '2716': 'Electricity',
              }).map(([code, text]) => (
                <a key={code} href={partner(code)}>
                  {text} →
                </a>
              ))}
            </div>
          )}
        </>
      )}
      <div className="en-line sub en-foot">
        <span>
          {!place
            ? 'Select a country for its balance and trading partners.'
            : 'Negative net imports indicate a net exporter.'}
        </span>
        <a href={energyFile(id)} download>
          {name} · Data ↧
        </a>
      </div>
    </section>
  )
}
