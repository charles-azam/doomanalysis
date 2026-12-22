import { useState, useMemo, useRef, useEffect, type KeyboardEvent } from 'react'
import { useBinary } from '../earth/useGrid.ts'
import { useRanking } from '../useRanking.tsx'
import {
  accessNames,
  axisFor,
  drawCurve,
  keyboardBlock,
  nearBlock,
  plottedMap,
  priceCurve,
  readBlocks,
  readConnection,
  resourceNames,
  stateFile,
  stepFor,
  through,
  type Access,
  type ConnectionView,
  type CostStep,
  type Curve,
  type Resource,
  type StateFile,
} from '../../model/resources/interconnection.ts'
import { amount, total, share as saveSection } from '../../model/resources/format.ts'
import release from '../../data/atlas/resources/interconnection.json'
import './interconnection.css'

const { sources, summary } = release
const states: Record<string, string> = release.states
const options = Object.entries(states).sort((a, b) => a[1].localeCompare(b[1]))
const report = (page: number) => sources['rev-report.pdf'] + '#page=' + page
const reV = { pv: 'https://data.openei.org/submissions/8319', wind: 'https://data.openei.org/submissions/8314' }
const queue = 'https://emp.lbl.gov/publications/queued-2026-edition-characteristics/'
const eia = 'https://www.eia.gov/electricity/data/state/'
const file = ({ resource, access }: Pick<ConnectionView, 'resource' | 'access'>) =>
  sources[`rev-${resource}-${access}.csv` as keyof typeof sources]
const price = (v: number) => '$' + v.toFixed(2)
const twh = (v: number) => (v >= 100 ? total(Math.round(v)) : amount(v))
const gwh = (v: number) => amount(v * 1000)
const accessNote = {
  open: 'Physical obstacles and protected land excluded.',
  reference: 'Existing ordinances, known restrictions and common siting practices.',
  limited: 'Tighter setbacks, environmental exclusions and defence restrictions.',
}
type PickBlock = (id?: number) => void
type Shared = {
  curve: Curve
  active: CostStep
  hover: PickBlock
  pick: (id: number) => void
  gate: number
  source: string
}

function keys({ active, curve, pick }: Shared) {
  return {
    role: 'slider',
    tabIndex: 0,
    'aria-valuemin': 1,
    'aria-valuemax': curve.rows.length,
    'aria-valuenow': active.rank + 1,
    'aria-valuetext':
      active.county + ', ' + price(active.price) + ' per MWh with grid, ' + gwh(active.twh) + ' GWh per year',
    onKeyDown: (e: KeyboardEvent) => {
      const next = keyboardBlock({ key: e.key, rank: active.rank, length: curve.rows.length })
      if (next == null) return
      e.preventDefault()
      pick(curve.rows[next].id)
    },
  }
}
function CostChart(props: Shared & { plant: Curve; observed: number }) {
  const { plant, observed, active, curve, gate, source, hover, pick } = props
  const { axis, site, grid, rank } = useMemo(() => {
    const axis = axisFor({ high: curve.rows.at(-1)!.price, low: plant.rows[0].site })
    return {
      axis,
      site: drawCurve({ curve: plant, basis: 'site', y: axis.y }),
      grid: drawCurve({ curve, basis: 'price', y: axis.y }),
      rank: new Map(plant.rows.map((r) => [r.id, r])),
    }
  }, [plant, curve])
  const { floor, top, y, ticks, log } = axis
  const atSite = rank.get(active.id)!
  const x = (r: CostStep) => (100 * (r.end - 0.5 * r.twh)) / curve.total
  const marker = (100 * observed) / curve.total
  function point(el: HTMLElement, clientX: number, clientY: number) {
    const area = el.getBoundingClientRect()
    const twh = curve.total * Math.min(1, Math.max(0, (clientX - area.left) / area.width))
    const py = (100 * (clientY - area.top)) / area.height
    const gridRow = stepFor({ curve, twh }),
      siteRow = stepFor({ curve: plant, twh })
    return Math.abs(y(gridRow.price) - py) <= Math.abs(y(siteRow.site) - py) ? gridRow.id : siteRow.id
  }
  return (
    <div className="rev-chart">
      <div className="res-line">
        <b>Cost per MWh{log ? ' · log scale' : ''}</b>
        <span>2022 US dollars</span>
      </div>
      <div className="rev-axis">
        {ticks.map((v) => (
          <span className="rev-y" key={v} style={{ top: y(v) + '%' }}>
            {v.toLocaleString('en')}
          </span>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <span
            className="rev-x"
            key={f}
            style={{ left: 100 * f + '%', transform: f === 0 ? 'none' : f === 1 ? 'translateX(-100%)' : undefined }}
          >
            {twh(f * curve.total)}
          </span>
        ))}
        <div
          className="rev-plot"
          {...keys(props)}
          aria-label="Select a site by cumulative generation. Arrow keys move by connected cost."
          onPointerMove={(e) => {
            if (e.pointerType === 'mouse') hover(point(e.currentTarget, e.clientX, e.clientY))
          }}
          onPointerLeave={() => hover()}
          onClick={(e) => pick(point(e.currentTarget, e.clientX, e.clientY))}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {ticks.map((t) => (
              <path key={t} d={'M0 ' + y(t) + 'H100'} stroke="#d7ddda" />
            ))}
            {gate >= floor && gate <= top && (
              <path d={'M0 ' + y(gate) + 'H100'} stroke="#9c5d22" strokeDasharray="3 3" />
            )}
            {marker <= 100 && <path d={'M' + marker + ' 0V100'} stroke="#555854" strokeDasharray="2 2" />}
            <path d={site} stroke="#687674" strokeWidth="1.7" strokeDasharray="6 3" />
            <path d={grid} stroke="#006055" strokeWidth="2" />
            <path d={'M' + x(active) + ' 100V' + y(active.price)} stroke="#006055" opacity=".65" />
          </svg>
          <i className="rev-marker" style={{ left: x(active) + '%', top: y(active.price) + '%' }} />
          <i className="rev-marker rev-plant" style={{ left: x(atSite) + '%', top: y(active.site) + '%' }} />
        </div>
      </div>
      <div className="rev-axis-label">Cumulative TWh/year</div>
      <p className="rev-tags">
        <span>
          <i />
          With grid <b>{price(active.price)}</b>
        </span>
        <span>
          <i />
          Plant only <b>{price(active.site)}</b>
        </span>
        {marker <= 100 && (
          <span>
            <i />
            2025 sales
          </span>
        )}
      </p>
      <div className="rev-footread">
        <a href={source}>
          #{active.id} · {active.county}
        </a>
        <span>+{gwh(active.twh)} GWh/yr</span>
      </div>
    </div>
  )
}
function SiteMap(props: Shared & { data: StateFile }) {
  const { data, curve, active, hover, pick, gate, source } = props
  const { paths, energy, box, edge } = useMemo(() => plottedMap({ curve, gate, box: data.box }), [data, curve, gate])
  const node = useRef<SVGSVGElement>(null)
  function nearest(clientX: number, clientY: number) {
    const transform = node.current?.getScreenCTM()
    if (!transform) return active.id
    const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(transform.inverse())
    return nearBlock({ curve, x, y }).id
  }
  const colors = ['#006055', '#bb7937', '#bfc9c7']
  return (
    <div className="rev-map">
      <div className="res-line">
        <b>
          {states[data.state]} · {total(curve.rows.length)} cells
        </b>
        <a href={source}>NREL data ↗</a>
      </div>
      <div
        className="rev-surface"
        {...keys(props)}
        aria-label="Select the nearest resource cell. Arrow keys move by connected cost."
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse') hover(nearest(e.clientX, e.clientY))
        }}
        onPointerLeave={() => hover()}
        onClick={(e) => pick(nearest(e.clientX, e.clientY))}
      >
        <svg ref={node} viewBox={box} aria-hidden>
          <path
            d={data.path}
            fill="#f3f5f2"
            stroke="#828e8a"
            fillRule="evenodd"
            vectorEffect="non-scaling-stroke"
            strokeWidth=".85"
          />
          {[2, 1, 0].map((i) => (
            <path
              key={i}
              d={paths[i]}
              fill="none"
              stroke={colors[i]}
              strokeLinecap="round"
              strokeWidth={Math.min(96, edge * 0.046)}
            />
          ))}
          <circle
            cx={active.x}
            cy={active.y}
            r={Math.max(22, edge * 0.024)}
            fill="none"
            stroke="white"
            vectorEffect="non-scaling-stroke"
            strokeWidth="4.3"
          />
          <circle
            cx={active.x}
            cy={active.y}
            r={Math.max(22, edge * 0.024)}
            fill="none"
            stroke="#111"
            vectorEffect="non-scaling-stroke"
            strokeWidth="1.65"
          />
        </svg>
      </div>
      <div className="rev-footread">
        <a href={source}>
          {active.county} · #{active.id}
        </a>
        <b>{price(active.price)}/MWh</b>
      </div>
      <div className="rev-key">
        {['Within $' + amount(gate) + ' with grid', 'Over after connection', 'Over at plant'].map((name, i) => (
          <div key={i}>
            <i style={{ background: colors[i] }} />
            {name}
            <b>{twh(energy[i])} TWh</b>
          </div>
        ))}
      </div>
    </div>
  )
}

function SiteTable({ curve, active, pick, source }: Pick<Shared, 'curve' | 'active' | 'pick' | 'source'>) {
  const [search, find] = useState('')
  const [limit, more] = useState(60)
  const rank = useRanking('energy')
  const term = search.trim().toLowerCase()
  const matches = curve.rows.filter((r) => r.county.toLowerCase().includes(term) || String(r.id).includes(term))
  const rows = rank.sort(matches, {
    id: (r) => r.id,
    county: (r) => r.county,
    mw: (r) => r.mw,
    cf: (r) => r.cf,
    energy: (r) => r.twh,
    plant: (r) => r.site,
    grid: (r) => r.grid,
    price: (r) => r.price,
    spur: (r) => r.spur,
    route: (r) => r.reinforcement,
  })
  return (
    <>
      <div className="rev-search">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            find(e.currentTarget.value)
            more(60)
          }}
          placeholder="County or cell ID"
          aria-label="Filter by county or cell ID"
        />
        <span>
          {total(rows.length)} cells · <a href={source}>Source CSV</a>
        </span>
      </div>
      <div className="scroll res-table-wrap" key={term + rank.key}>
        <table className="res-table">
          <thead>
            <tr>
              <th>{rank.heading('county', 'County', true)}</th>
              <th>{rank.heading('id', 'Cell')}</th>
              <th>{rank.heading('mw', 'MW')}</th>
              <th>{rank.heading('cf', 'CF %')}</th>
              <th>{rank.heading('energy', 'GWh/yr')}</th>
              <th>{rank.heading('plant', 'Plant $', true)}</th>
              <th>{rank.heading('grid', 'Grid $', true)}</th>
              <th>{rank.heading('price', 'Total $', true)}</th>
              <th>{rank.heading('spur', 'Spur km', true)}</th>
              <th>{rank.heading('route', 'Upgrade km', true)}</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((r) => (
              <tr key={r.id} className={r.id === active.id ? 'selected' : ''}>
                <th scope="row">
                  <button type="button" onClick={() => pick(r.id)} aria-pressed={active.id === r.id}>
                    {r.county}
                  </button>
                </th>
                <td>
                  <button type="button" aria-label={'Select cell ' + r.id} onClick={() => pick(r.id)}>
                    {r.id}
                  </button>
                </td>
                <td>{amount(r.mw)}</td>
                <td>{amount(r.cf * 100)}</td>
                <td>{gwh(r.twh)}</td>
                <td>{r.site.toFixed(2)}</td>
                <td>{r.grid.toFixed(2)}</td>
                <td>
                  <a href={source}>{r.price.toFixed(2)}</a>
                </td>
                <td>{amount(r.spur)}</td>
                <td>{amount(r.reinforcement)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length > limit && (
          <button type="button" className="res-link" onClick={() => more(limit + 120)}>
            Next {Math.min(rows.length - limit, 120)} cells
          </button>
        )}
      </div>
      <p className="res-foot">
        CF = capacity factor · Costs in 2022 US$/MWh · AC capacity · Each county name selects a cell
      </p>
    </>
  )
}

function CostView({ data, view, select }: { data: StateFile; view: ConnectionView; select: (block: number) => void }) {
  const { resource, access, gate, block } = view
  const [over, hover] = useState<number>()
  const [table, expand] = useState(false)
  const { curve, plant, ids } = useMemo(() => {
    const blocks = readBlocks({ data, resource, access })
    const curve = priceCurve({ blocks, basis: 'price' })
    return { curve, plant: priceCurve({ blocks, basis: 'site' }), ids: new Map(curve.rows.map((r) => [r.id, r])) }
  }, [resource, access, data])
  if (!curve.rows.length)
    return (
      <p className="sub">
        No mapped cells for this case in {states[data.state]}. <a href={file(view)}>NREL data</a>
      </p>
    )
  const connected = through({ curve, basis: 'price', gate })
  const plantOnly = through({ curve: plant, basis: 'site', gate })
  const active = ids.get(over ?? block ?? -1) ?? connected.row ?? curve.rows[0]
  const source = file(view)
  function pick(id: number) {
    hover(undefined)
    select(id)
  }
  const shared = { curve, active, hover, pick, gate, source }
  const observed = data.observed
  const sales = observed.sales / 1e6
  const ref = observed[resource]
  const foregone = plantOnly.twh - connected.twh
  return (
    <>
      <div className="rev-measures">
        <a href={source}>
          Plant ≤ ${amount(gate)}
          <b>{twh(plantOnly.twh)} TWh</b>
        </a>
        <a href={source}>
          With grid ≤ ${amount(gate)}
          <b>{twh(connected.twh)} TWh</b>
        </a>
        <a href={sources['rev-eia-generation.xlsx']}>
          2025 {resource === 'pv' ? 'solar' : 'wind'} output<b>{ref == null ? '—' : twh(ref / 1e6) + ' TWh'}</b>
        </a>
        <a href={sources['rev-eia-sales.xlsx']}>
          All 2025 retail sales<b>{twh(sales)} TWh</b>
        </a>
      </div>
      <div className="rev-pair">
        <CostChart {...shared} plant={plant} observed={sales} />
        <SiteMap {...shared} data={data} />
      </div>
      <div className="rev-block">
        <div className="rev-block-title">
          <b>
            <a href={source}>
              {active.county} · {data.state} #{active.id}
            </a>
          </b>
          <span>
            {Math.abs(active.lat).toFixed(3)}°N {Math.abs(active.lon).toFixed(3)}°W
          </span>
          <span>
            Connected cost rank {total(active.rank + 1)} / {total(curve.rows.length)}
          </span>
        </div>
        <div className="rev-chain">
          <div>
            <b>{resource === 'wind' ? 'Wind at 115 m' : 'Horizontal sunlight'}</b>
            <span>
              {amount(active.intensity)} {resource === 'wind' ? 'm/s' : 'kWh/m²/day'} · {amount(active.area)} km²
              eligible
            </span>
          </div>
          <div>
            <b>Annual output</b>
            <span>
              {amount(active.mw)} MW × {amount(active.cf * 100)}% × 8,760 h ≈ {gwh(active.twh)} GWh
            </span>
          </div>
          <div>
            <b>Plant + grid per MWh</b>
            <span>
              {price(active.site)} + {price(active.grid)} ≈ <strong>{price(active.price)}</strong>
            </span>
          </div>
          <div>
            <b>Connection</b>
            <span>
              {amount(active.spur)} km spur · {amount(active.reinforcement)} km reinforcement
            </span>
          </div>
        </div>
      </div>
      <p className="res-foot">
        At ${amount(gate)}/MWh, connection costs put <b>{twh(Math.max(0, foregone))} TWh/yr</b> above the ceiling.{' '}
        <a href={report(49)}>NREL</a> routes each site to an in-state load centre. The model omits grid curtailment and
        hourly demand matching.
      </p>
      <details onToggle={(e) => expand(e.currentTarget.open)}>
        <summary>Rank {total(curve.rows.length)} cells · annual output, costs and line distances</summary>
        {table && <SiteTable {...shared} />}
      </details>
    </>
  )
}

function Method({ view }: { view: ConnectionView }) {
  const { resource, access } = view
  const full = summary[resource][access]
  return (
    <details>
      <summary>Cost basis, siting and time to connect</summary>
      <p>
        <a href={report(16)}>NREL 2024 Annual Technology Baseline</a> · Moderate 2035 costs, 30-year recovery, regional
        adjustments.{' '}
        {resource === 'wind' ? (
          <a href={report(17)}>6 MW turbine · 170 m rotor · 115 m hub</a>
        ) : (
          <a href={report(28)}>1-axis tracking PV · DC/AC ratio 1.34</a>
        )}
        .
      </p>
      <p>
        <a href={report(49)}>NREL’s grid model</a> adds a spur, new or upgraded substation and network reinforcement to
        the nearest modelled load centre within the state. Upgrades cost half a new line in this case. The{' '}
        <a href={sources[resource === 'pv' ? 'rev-pv-fields.csv' : 'rev-wind-fields.csv']}>data</a> give distances,
        without a destination name or a connection date.
      </p>
      <p>
        Each step spans one cell’s mean annual AC output. The curves rank those same cells independently. Cells can
        compete for land, transmission and customers. The ceiling is an illustrative cost test. It excludes firming and
        retail charges.
      </p>
      <p>
        <a href={report(31)}>Open</a> excludes physical obstacles and protected land. Reference uses existing
        restrictions. Limited adds tighter setbacks, environmental constraints and defence restrictions. Cases overlap.
        A boundary cell’s assigned county or state can vary by case.
      </p>
      <p>
        <a href={report(9)}>
          Contiguous US · {resourceNames[resource]} · {accessNames[access]}
        </a>{' '}
        · {total(full.rows)} cells yield {total(full.twh)} TWh/yr in the full model. Both curves omit {full.omitted}{' '}
        cells nationally ({amount(full.removed)} TWh/yr) with missing spur distance or geographic tags. Dots mark 11.5
        km grid centroids.
      </p>
      <p>
        <a href={eia}>EIA 2025</a> · State net generation includes{' '}
        {resource === 'pv' ? 'solar thermal and photovoltaic plants' : 'onshore and offshore wind'}. Retail sales cover
        all sources and can include imports. A dash marks missing generation.
      </p>
      <p>
        <a href={queue}>Berkeley Lab and GridTracker · 2026</a> · In reporting US regions, projects completed in 2025
        took a median of more than five years from connection request to commercial operation. That benchmark covers
        multiple technologies.
      </p>
      <p>
        Adapted from <a href={reV[resource]}>NREL Geospatial Data Science · 2024 reV curves</a> under{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.{' '}
        <a href={sources['rev-state.zip']}>US Census 2024</a> boundaries simplified for display.{' '}
        <a href="#delivery">Measured grid constraints in France ↓</a>
      </p>
    </details>
  )
}

export function Interconnection() {
  const [view, set] = useState(() =>
    readConnection({ states, query: new URLSearchParams(typeof location === 'undefined' ? '' : location.search) }),
  )
  const [ready, load] = useState(
    () =>
      typeof window !== 'undefined' &&
      (typeof IntersectionObserver === 'undefined' || location.hash === '#interconnection'),
  )
  const anchor = useRef<HTMLElement>(null)
  useEffect(() => {
    if (ready || !anchor.current) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          load(true)
          observer.disconnect()
        }
      },
      { rootMargin: '900px' },
    )
    observer.observe(anchor.current)
    return () => observer.disconnect()
  }, [ready])
  const request = useBinary(ready ? stateFile(view.state) : undefined)
  const data = useMemo(
    () => (request?.result ? (JSON.parse(new TextDecoder().decode(request.result)) as StateFile) : undefined),
    [request],
  )
  function update(next: Partial<ConnectionView>) {
    const revised = { ...view, block: undefined, ...next }
    set(revised)
    saveSection({ section: 'interconnection', values: { ...revised, block: revised.block ?? null } })
  }
  const { resource, access, gate, state } = view
  return (
    <section className="res-chapter rev" id="interconnection" ref={anchor}>
      <div className="res-head">
        <h2>US grid connection costs</h2>
        <div>
          <select
            value={state}
            aria-label="US resource state"
            onChange={(e) => update({ state: e.currentTarget.value })}
          >
            {options.map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={resource}
            aria-label="US generation technology"
            onChange={(e) => update({ resource: e.currentTarget.value as Resource })}
          >
            {Object.entries(resourceNames).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={access}
            aria-label="US land access"
            onChange={(e) => update({ access: e.currentTarget.value as Access })}
          >
            {Object.entries(accessNames).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="rev-tools">
        <p className="sub">
          <a href={report(16)}>NREL · 2035 cost case</a> · Annual potential before curtailment
          <br />
          <a href={report(31)}>{accessNote[access]}</a>
        </p>
        <label className="energy-cap">
          Ceiling $
          <input
            type="number"
            defaultValue={gate}
            aria-label="Example maximum US dollars per MWh"
            min={0}
            step="any"
            max={3000}
            inputMode="decimal"
            onChange={(e) => {
              const gate = e.currentTarget.valueAsNumber
              if (Number.isFinite(gate) && gate >= 0 && gate <= 3000) update({ gate })
            }}
            onBlur={(e) => {
              e.currentTarget.value = String(gate)
            }}
          />
          /MWh
        </label>
      </div>
      {request?.error ? (
        <p role="status">
          State file unavailable. <a href={file(view)}>Open source data</a>
        </p>
      ) : data ? (
        <CostView key={state + resource + access} data={data} view={view} select={(block) => update({ block })} />
      ) : (
        <p className="sub rev-wait" role="status">
          Loading {states[state]} cells…
        </p>
      )}
      <Method view={view} />
    </section>
  )
}
