import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import {
  flows,
  gridLabel,
  gridLayers,
  gridScale,
  gridYears,
  mapGrid,
  months,
  readGrid,
  seasons,
  type FrenchRegion,
  type GridLayer,
  type GridRow,
  type GridView,
} from '../../model/resources/delivery.ts'
import { amount, share as saveSection, total } from '../../model/resources/format.ts'
import release from '../../data/atlas/resources/delivery.json'
import { GridCost } from './GridCost.tsx'
import './delivery.css'

const { sources } = release
const regions: FrenchRegion[] = release.regions
const gridUrl = (name: 'grid-0.csv' | 'grid-1.csv' | 'grid-4.csv') =>
  'https://odre.opendatasoft.com/explore/dataset/' + sources[name].split('/datasets/')[1].split('/')[0] + '/'
const study = gridUrl('grid-1.csv')
const limits = gridUrl('grid-0.csv')
const ledger = gridUrl('grid-4.csv')
function record({ view, region }: { view: GridView; region: FrenchRegion }) {
  if (view.grid === 'limits') return study + 'table/?refine.region=' + encodeURIComponent(region.name.toUpperCase())
  const month = view.period ? '/' + String(view.period).padStart(2, '0') : ''
  return ledger + 'table/?refine.region=' + encodeURIComponent(region.name) + '&refine.mois=' + view.year + month
}
function outward(v: number) {
  return v === 0 ? 'Balanced' : v < 0 ? 'Net in' : 'Net out'
}
function netLabel(v: number) {
  return (v > 0 ? '+' : v < 0 ? '−' : '') + amount(Math.abs(v) / 1e6)
}
type PickRegion = (id: string) => void
type GridProps = {
  view: GridView
  rows: GridRow[]
  shown: GridRow
  pick: PickRegion
  preview: PickRegion
}
function regionLabel({ row, grid }: { row: GridRow; grid: GridLayer }) {
  if (row.value == null) return row.region.name + ' · Outside this study'
  return (
    row.region.name +
    ' · ' +
    (grid === 'limits'
      ? total(row.value) + ' GWh curtailed'
      : outward(row.value) + ' ' + total(Math.abs(row.value)) + ' TWh')
  )
}

function RegionMap({ view, rows, shown, pick, preview }: GridProps) {
  const physical = view.grid === 'flows'
  const scale = gridScale(view)
  const { region, value, balance } = shown
  const label = (row: GridRow) => regionLabel({ row, grid: view.grid })
  return (
    <div>
      <div className="grid-readout">
        <b>{region.name}</b>
        {value == null ? (
          <small>Outside the study</small>
        ) : (
          <a href={record({ region, view })}>
            {physical ? outward(value) + ' ' + total(Math.abs(value)) + ' TWh' : total(value) + ' GWh'}
          </a>
        )}
      </div>
      <svg
        className="grid-map"
        role="group"
        aria-label={
          physical
            ? 'French regional transfers in terawatt-hours'
            : 'Modelled renewable curtailment by region in gigawatt-hours'
        }
        viewBox="0 0 1180 1092"
        onPointerLeave={() => preview('')}
      >
        {rows.map((row) => {
          const { id, path } = row.region
          const title = label(row)
          return (
            <path
              key={id}
              role="button"
              tabIndex={0}
              aria-label={title}
              aria-pressed={id === view.region}
              d={path}
              fill={scale.shade(row.value)}
              fillRule="evenodd"
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') preview(id)
              }}
              onPointerLeave={() => preview('')}
              onClick={() => pick(id)}
              onFocus={() => preview(id)}
              onBlur={() => preview('')}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  pick(id)
                }
              }}
            >
              <title>{title}</title>
            </path>
          )
        })}
        <g pointerEvents="none" aria-hidden="true">
          <path className="grid-outline" d={region.path} />
          <path className="grid-ink" d={region.path} />
          {rows.map((row) => {
            const { x, y, id } = row.region
            const text = gridLabel({ value: row.value, signed: physical })
            const position = row.value == null ? 0.5 : scale.position(row.value)
            const light = physical ? position < 0.22 || position > 0.78 : position > 0.47
            return (
              <text
                key={id}
                x={x}
                y={y + 12}
                textAnchor="middle"
                fill={light ? 'white' : '#15211e'}
                fontSize={text.length >= 5 ? 36 : 43}
              >
                {text}
              </text>
            )
          })}
        </g>
      </svg>
      <div className="grid-key">
        <div aria-hidden="true" style={{ background: scale.gradient }}>
          {scale.ticks.map((tick, i) => (
            <span
              key={tick.value}
              style={{
                left: tick.at * 100 + '%',
                transform: i === 0 ? 'none' : i === scale.ticks.length - 1 ? 'translateX(-100%)' : 'translateX(-50%)',
              }}
            >
              {tick.label}
            </span>
          ))}
          {value != null && <i style={{ left: scale.position(value) * 100 + '%' }} />}
        </div>
        <span>{scale.unit}</span>
        {rows.some((r) => r.value == null) && (
          <span className="res-empty-key">
            <i style={{ background: scale.shade() }} />
            {physical ? 'No data' : 'Outside study'}
          </span>
        )}
      </div>
      <p className="res-foot grid-map-note">
        {physical && balance ? (
          <>
            Generation <b>{total(balance.output / 1e6)}</b> · Demand <b>{total(balance.demand / 1e6)}</b> · Pumping{' '}
            <b>{total(balance.pumped / 1e6)}</b> TWh
          </>
        ) : region.study ? (
          <>
            Regional peak <b>{total(region.study.peak)} MW</b> ·{' '}
            <a href={limits + 'table/?refine.region=' + encodeURIComponent(region.name.toUpperCase())}>
              {region.study.limits} constraints
            </a>
          </>
        ) : (
          'Corsica appears only in the transfer records.'
        )}
      </p>
    </div>
  )
}
function GridTable({ view, rows, shown, pick, preview }: GridProps) {
  const physical = view.grid === 'flows'
  const { sort, heading } = useRanking('amount')
  const ordered = sort(rows, {
    region: (r) => r.region.name,
    amount: (r) => r.value,
    output: (r) => r.balance?.output,
    demand: (r) => r.balance?.demand,
    pipeline: (r) => r.region.study?.renewables,
    power: (r) => r.region.study?.peak,
  })
  return (
    <div>
      <table className="res-table grid-regions">
        <thead>
          <tr>
            <th>{heading('region', 'Region', true)}</th>
            {physical ? (
              <>
                <th>{heading('output', 'Made')}</th>
                <th>{heading('demand', 'Used')}</th>
              </>
            ) : (
              <>
                <th>{heading('pipeline', 'GW')}</th>
                <th>{heading('power', 'Peak MW')}</th>
              </>
            )}
            <th>{heading('amount', physical ? 'Net out' : 'Cut GWh')}</th>
          </tr>
        </thead>
        <tbody>
          {ordered.map((row) => {
            const { region, balance, value } = row
            const { id, name, study } = region
            const url = record({ region, view })
            return (
              <tr
                key={id}
                className={id === shown.region.id ? 'grid-active' : ''}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') preview(id)
                }}
                onPointerLeave={() => preview('')}
              >
                <th scope="row">
                  <button
                    type="button"
                    aria-pressed={id === view.region}
                    onClick={() => pick(id)}
                    onFocus={() => preview(id)}
                    onBlur={() => preview('')}
                  >
                    {name}
                  </button>
                </th>
                {value == null ? (
                  <td colSpan={3}>—</td>
                ) : physical && balance ? (
                  <>
                    <td>
                      <a href={url}>{amount(balance.output / 1e6)}</a>
                    </td>
                    <td>
                      <a href={url}>{amount(balance.demand / 1e6)}</a>
                    </td>
                    <td>
                      <a href={url}>
                        <b>{netLabel(balance.net)}</b>
                      </a>
                    </td>
                  </>
                ) : study ? (
                  <>
                    <td>
                      <a href={url}>{amount(study.renewables / 1000)}</a>
                    </td>
                    <td>
                      <a href={url}>{total(study.peak)}</a>
                    </td>
                    <td>
                      <a href={url}>
                        <b>{amount(value)}</b>
                      </a>
                    </td>
                  </>
                ) : null}
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="res-foot">
        {physical
          ? 'All figures in TWh. Positive means power left the region. Pumping is separate from demand.'
          : 'GW includes operating and declared renewable projects. Peak MW is the largest cut the region may need at once.'}
      </p>
    </div>
  )
}

type ProfileProps = { region: FrenchRegion; view: GridView; change: (next: GridView) => void }

function Transfers({ region, view, change }: ProfileProps) {
  const values = months.map((_, i) => flows({ region, year: view.year, period: i + 1 })!.net / 1e6)
  const [hovered, hover] = useState<number>()
  const annual = flows({ region, year: view.year })!
  const selected = view.grid === 'flows' ? view.period : 0
  const i = hovered ?? selected - 1
  const at = i < 0 ? annual.net / 1e6 : values[i]
  const top = Math.ceil(10 * Math.max(0, ...values)) / 10
  const bottom = Math.floor(10 * Math.min(0, ...values)) / 10
  const range = top - bottom
  const origin = (top * 100) / (range || 1)
  return (
    <div>
      <div className="res-line">
        <h3>Net transfers · {view.year}</h3>
        <a href={record({ region, view: { ...view, grid: 'flows', period: i + 1 } })}>
          {i < 0 ? 'Year' : months[i]} · {outward(at).toLowerCase()} <b>{total(Math.abs(at))} TWh</b>
        </a>
      </div>
      <div className="grid-months" onPointerLeave={() => hover(undefined)}>
        <span className="grid-axis" style={{ top: 0 }}>
          {top}
        </span>
        {origin > 17 && origin < 83 && (
          <span className="grid-axis" style={{ top: origin + '%' }}>
            0
          </span>
        )}
        <span className="grid-axis" style={{ top: '100%' }}>
          {String(bottom).replace('-', '−')}
        </span>
        <i style={{ top: origin + '%' }} />
        {values.map((v, j) => {
          const height = (Math.abs(v) * 100) / (range || 1)
          const title = months[j] + ' ' + view.year + ' · ' + outward(v) + ' ' + total(Math.abs(v)) + ' TWh'
          return (
            <button
              key={j}
              type="button"
              className={v < 0 ? 'in' : 'out'}
              aria-label={title}
              aria-pressed={selected === j + 1}
              title={title}
              onClick={() => change({ ...view, grid: 'flows', period: j + 1 })}
              onFocus={() => hover(j)}
              onBlur={() => hover(undefined)}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') hover(j)
              }}
            >
              <i style={{ top: (v > 0 ? origin - height : origin) + '%', height: height + '%' }} />
              <span>
                {months[j].slice(0, 1)}
                <span className="grid-month-rest">{months[j].slice(1)}</span>
              </span>
            </button>
          )
        })}
      </div>
      <p className="res-foot">
        <span className="grid-out">Net out</span> · <span className="grid-in">Net in</span> · All neighbours combined,
        including other French regions.
      </p>
    </div>
  )
}
function Seasons({ region, view, change }: ProfileProps) {
  const { study } = region
  const peak = Math.max(1, ...(study?.cuts ?? []))
  return (
    <div>
      <div className="res-line">
        <h3>Seasonal curtailment</h3>
        <a href={study ? record({ region, view: { ...view, grid: 'limits' } }) : limits + 'information/'}>
          RTE study · GWh
        </a>
      </div>
      {study ? (
        <>
          <div className="grid-seasons">
            {study.cuts.map((v, i) => (
              <button
                type="button"
                key={i}
                aria-pressed={view.grid === 'limits' && view.period === i + 1}
                onClick={() => change({ ...view, grid: 'limits', period: i + 1 })}
              >
                <span>{seasons[i]}</span>
                <i>
                  <b style={{ width: (100 * v) / peak + '%' }} />
                </i>
                <span>{total(v / 1000)}</span>
              </button>
            ))}
          </div>
          <p className="res-foot">
            {study.limits > 0 ? (
              <>
                <b>{study.durations[0] + study.durations[1]}</b> of {study.limits} constraints last at most four hours
                on average. <b>{study.daytime}</b> occur only between 08:00 and 20:00.
              </>
            ) : (
              'RTE identifies no residual constraint in this region in the study.'
            )}
          </p>
        </>
      ) : (
        <p className="res-foot">The transmission study excludes Corsica.</p>
      )}
    </div>
  )
}
function Background({ view, region }: Omit<ProfileProps, 'change'>) {
  const period = view.grid === 'flows' ? view.period : 0
  const { output, pumped, net, demand, residual } = flows({ region, year: view.year, period })!
  const market = record({ region, view: { ...view, grid: 'flows', period } })
  return (
    <details>
      <summary>Regional balance, study limits and source files</summary>
      <p>
        <a href={market}>
          {region.name} · {period ? months[period - 1] + ' ' : ''}
          {view.year} · MWh
        </a>{' '}
        · {total(output)} generated − {total(pumped)} for pumping {net >= 0 ? '−' : '+'} {total(Math.abs(net))} net{' '}
        {net >= 0 ? 'outflow' : 'inflow'} − {total(demand)} used = {total(residual)} residual. RTE’s regional entries
        can differ by up to 10,102 MWh in a month. We keep its reported transfers and reverse the sign so exports are
        positive. Net flows cannot identify which neighbour supplied the power.
      </p>
      <p>
        <a href={study + 'information/'}>RTE’s December 2024 study</a> includes declared projects. It estimates the
        power the grid may need to hold back, even after planned work. The annual energy estimate adds the four seasonal
        averages. Regional peaks can fall at different times.
      </p>
      {region.study && region.study.limits > 0 && (
        <p>
          <a href={limits + 'table/?refine.region=' + encodeURIComponent(region.name.toUpperCase())}>
            {region.name} · {region.study.limits} constraints
          </a>
          . RTE puts {region.study.frequent} in its two most frequent bands, 75–150 or more than 150 occurrences per
          year. The duration bands describe each constraint’s mean episode. Episodes may overlap.
        </p>
      )}
      <p>
        RTE · ODRÉ · <a href={ledger + 'information/'}>monthly balances</a> and{' '}
        <a href={sources['grid-geo.json']}>boundaries</a> · Feb 2026 · <a href={sources['grid-4.csv']}>CSV</a>.{' '}
        <a href={sources['grid-1.csv']}>Regional study</a> and <a href={sources['grid-0.csv']}>constraint counts</a> ·
        Jan 2025.{' '}
        <a href="https://www.etalab.gouv.fr/wp-content/uploads/2017/04/ETALAB-Licence-Ouverte-v2.0.pdf">
          Licence Ouverte 2.0
        </a>
        . Monthly sums and simplified boundaries by Doom Analysis.
      </p>
    </details>
  )
}
export function Delivery() {
  const [view, setView] = useState(() =>
    readGrid({ regions, query: new URLSearchParams(typeof location === 'undefined' ? '' : location.search) }),
  )
  const [hovered, preview] = useState('')
  const physical = view.grid === 'flows'
  const periods = physical ? months : seasons
  const rows = mapGrid({ regions, view })
  const selected = rows.find((row) => row.region.id === view.region)!
  const shown = rows.find((row) => row.region.id === hovered) ?? selected
  function change(next: GridView) {
    setView(next)
    preview('')
    saveSection({
      section: 'delivery',
      values: {
        grid: next.grid,
        gridyear: next.year === 2025 ? null : next.year,
        period: next.period || null,
        region: next.region,
      },
    })
  }
  const pick = (id: string) => change({ ...view, region: id })
  const props = { view, rows, shown, pick, preview }
  const detail = { view, region: selected.region, change }
  return (
    <section id="delivery" className="res-chapter delivery">
      <div className="res-head">
        <h2>Grid bottlenecks · France</h2>
        <div>
          <select
            aria-label="Grid map measure"
            value={view.grid}
            onChange={(event) => change({ ...view, grid: event.target.value as GridLayer, period: 0 })}
          >
            {Object.entries(gridLayers).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          {physical && (
            <select
              aria-label="Grid year"
              value={view.year}
              onChange={(event) => change({ ...view, year: Number(event.target.value) })}
            >
              {gridYears.map((year) => (
                <option key={year}>{year}</option>
              ))}
            </select>
          )}
          <select
            aria-label={physical ? 'Transfer month' : 'Curtailment season'}
            value={view.period}
            onChange={(event) => change({ ...view, period: Number(event.target.value) })}
          >
            <option value="0">Full year</option>
            {periods.map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="sub">
        {physical ? (
          <>
            <a href={ledger + 'information/'}>RTE · {view.year}</a> · Actual net flows across each region’s borders ·
            TWh
          </>
        ) : (
          <>
            <a href={study + 'information/'}>RTE · December 2024 study</a> · Renewable generation the grid may be unable
            to carry · 2027–29 horizon · GWh
          </>
        )}
      </p>
      <div className="grid-layout">
        <RegionMap {...props} />
        <GridTable key={view.grid} {...props} />
      </div>
      <div className="res-line res-rule">
        <h3>{selected.region.name}</h3>
        <a href={limits + 'information/'}>Transmission limits ↗</a>
      </div>
      <div className="res-split grid-profile">
        <Transfers {...detail} />
        <Seasons {...detail} />
      </div>
      <Background region={selected.region} view={view} />
      <GridCost />
    </section>
  )
}
