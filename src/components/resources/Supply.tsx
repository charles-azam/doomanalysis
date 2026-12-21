import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import {
  energySources as source,
  pathways,
  potentials,
  pathwayDetails,
  scopeNote,
  supplyCurve,
  withinBudget,
  type Pathway,
  type PotentialBook,
  type Step,
  type Potential,
} from '../../model/resources/energy.ts'
import { amount, fraction, total } from '../../model/resources/format.ts'

type Settings = { path: Pathway; ceiling: number }
export type SupplyProps = Settings & { change: (next: Settings) => void }
type Props = SupplyProps & { name: string; id: string; book: PotentialBook; showMap: () => void }
const price = (n: number) => '€' + n.toFixed(2)
const energy = (n: number) =>
  n >= 1e6 ? amount(n / 1e6) + ' TWh' : n >= 1000 ? amount(n / 1000) + ' GWh' : amount(n) + ' MWh'
const power = (n: number) => (n >= 1000 ? amount(n / 1000) + ' GW' : amount(n) + ' MW')
const selector = 'Technical potential · technology'
export function Budget({ ceiling, path, change }: SupplyProps) {
  return (
    <label className="energy-cap">
      Up to €
      <input
        type="number"
        min={0}
        step="any"
        max={10000}
        inputMode="decimal"
        aria-label="Maximum modelled euros per megawatt-hour"
        defaultValue={ceiling}
        onChange={(e) => {
          const next = e.currentTarget.valueAsNumber
          if (Number.isFinite(next) && next >= 0 && next <= 1e4) change({ path, ceiling: next })
        }}
        onBlur={(e) => {
          e.currentTarget.value = String(ceiling)
        }}
      />
      /MWh
    </label>
  )
}
export function SupplyPicker({ ceiling, path, change }: SupplyProps) {
  return (
    <select value={path} aria-label={selector} onChange={(e) => change({ ceiling, path: e.target.value as Pathway })}>
      {pathways.map((k) => (
        <option key={k} value={k}>
          {potentials[k]}
        </option>
      ))}
    </select>
  )
}
function CurveFigure({ rows, ceiling }: { rows: Step[]; ceiling: number }) {
  const [active, focus] = useState<number>()
  const last = rows.length - 1
  const cap = rows[last].end
  const focusIndex =
    active ??
    Math.max(
      0,
      rows.findLastIndex((r) => r.cost <= ceiling),
    )
  const row = rows[focusIndex]
  const high = Math.ceil((Math.max(ceiling, rows[last].cost) * 1.12) / 10) * 10
  const x = (mw: number) => (100 * mw) / cap
  const logarithmic = high >= 180
  const y = (n: number) => 100 - 100 * (logarithmic ? Math.log1p(n / 10) / Math.log1p(high / 10) : n / high)
  const ticks = logarithmic
    ? [0, 20, 60, 150, 300, 600, 1200, 2400, 4800, 9600].filter((v) => v <= high)
    : [0, high / 2, high]
  function pick(el: HTMLElement, clientX: number) {
    const area = el.getBoundingClientRect()
    const energy = cap * Math.min(1, Math.max(0, (clientX - area.left) / area.width))
    const found = rows.findIndex((r) => r.end >= energy)
    focus(found < 0 ? last : found)
  }
  return (
    <div className="supply-figure">
      <div className="res-line">
        <b>€ per MWh{logarithmic ? ' · log scale' : ''}</b>
        <span>{energy(cap)} per year</span>
      </div>
      <div
        className="supply-zone"
        role="slider"
        aria-label="Explore the modelled generation cost blocks"
        tabIndex={0}
        aria-valuemin={1}
        aria-valuemax={last + 1}
        aria-valuenow={focusIndex + 1}
        aria-valuetext={price(row.cost) + ' per MWh · ' + energy(row.mwh) + ' per year'}
        onPointerMove={(event) => {
          if (event.pointerType === 'mouse' || event.buttons === 1) pick(event.currentTarget, event.clientX)
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          pick(event.currentTarget, event.clientX)
        }}
        onKeyDown={(e) => {
          const next = {
            Home: 0,
            End: last,
            PageDown: focusIndex - 10,
            PageUp: focusIndex + 10,
            ArrowLeft: focusIndex - 1,
            ArrowRight: focusIndex + 1,
            ArrowUp: focusIndex + 1,
            ArrowDown: focusIndex - 1,
          }[e.key]
          if (next == null) return
          e.preventDefault()
          focus(Math.max(0, Math.min(last, next)))
        }}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {ticks.map((t) => (
            <line
              key={t}
              x1={0}
              x2={100}
              y1={y(t)}
              y2={y(t)}
              stroke="#b8c2bc"
              strokeDasharray="2 2"
              vectorEffect="non-scaling-stroke"
              strokeWidth={0.65}
            />
          ))}
          {rows.map((r, i) => (
            <rect
              key={i}
              x={x(r.start)}
              y={y(r.cost)}
              width={x(r.mwh)}
              height={100 - y(r.cost)}
              fill={
                r.cost > ceiling ? (i === focusIndex ? '#736150' : '#d7cbbc') : i === focusIndex ? '#1a625b' : '#75aaa0'
              }
              stroke="white"
              strokeWidth={0.45}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <line
            x1={0}
            x2={100}
            y1={y(ceiling)}
            y2={y(ceiling)}
            stroke="#953a1f"
            strokeDasharray="4 2"
            vectorEffect="non-scaling-stroke"
            strokeWidth={1.4}
          />
        </svg>
        {ticks.map((n) => (
          <span key={n} className="power-y" style={{ top: y(n) + '%' }}>
            {amount(n)}
          </span>
        ))}
        {[0, 0.5, 1].map((n) => (
          <span key={n} className="power-x" style={{ left: n * 100 + '%' }}>
            {n ? energy(cap * n) : '0'}
          </span>
        ))}
      </div>
      <div className="res-line">
        <span>
          Block {focusIndex + 1} of {rows.length} · <b>{price(row.cost)}/MWh</b>
        </span>
        <span>
          {power(row.mw)} · {energy(row.mwh)}/yr
        </span>
      </div>
      <p className="res-foot">
        Width shows annual generation. Green meets the price limit.
        {logarithmic && ' Vertical spacing follows log(1 + cost / 10).'}
      </p>
    </div>
  )
}
function SourceMath({ tech, rows, path }: { tech: Potential; rows: Step[]; path: Pathway }) {
  const first = rows[0]
  return (
    <details>
      <summary>Cost per block, geography and omissions</summary>
      <p>
        <a href={source.dlr}>Scholz, Straub and colleagues · DLR NoRaLock · 2026</a>. Each row groups locations by the
        source’s 2050 cost classes. We use 2030 capacity, annual output and costs, then sort the resulting blocks by
        their recalculated average cost. Individual sites within a block can cost more or less.
      </p>
      <p>
        <a href={source.dlrParams}>2030 inputs</a> · €{total(tech.capex)}/kW installed · {tech.years} years · 6%
        discount rate · {(100 * tech.annuity).toFixed(3)}% annual capital charge · {(100 * tech.fixed).toFixed(2)}%
        fixed operating cost · €{amount(1000 * tech.variable)}/MWh variable cost.
      </p>
      {first && (
        <p>
          First block · {total(first.mw)} MW × 1,000 × €{total(tech.capex)}/kW × ({(tech.annuity * 100).toFixed(3)}% +{' '}
          {(tech.fixed * 100).toFixed(2)}%) ÷ {total(first.mwh)} MWh + €{amount(1000 * tech.variable)}/MWh ≈{' '}
          {price(first.cost)}/MWh. The capital charge uses 0.06 ÷ (1 − 1.06<sup>−{tech.years}</sup>).
        </p>
      )}
      <p>
        The <a href={source.dlrMetadata}>metadata</a> gives the annual cost column in millions of euros. Across all five
        technologies the stored values imply thousands when checked against the parameter sheet. We calculate costs
        independently from capacity, generation and those parameters.
      </p>
      <p>
        {pathwayDetails[path]} The source groups countries and several island territories separately. Each comparison
        uses just the named row. There is no addition across technologies. The same land or sea may qualify for more
        than one technology.
      </p>
      <p>
        These are site potentials under the model’s assumptions. They include no deduction for existing turbines or
        panels. The price ceiling covers generation. Connections, storage, backup, curtailment, permits and competing
        uses can change the outcome.
      </p>
      <p>
        <a href={source.cc}>CC BY 4.0</a> · Calculations adapted from EnDAT. Country rows are matched to this atlas.{' '}
        <a href="#reliability">Annual energy and winter coverage ↓</a>
      </p>
    </details>
  )
}
export function Supply({ name, id, path, ceiling, book, change, showMap }: Props) {
  const ranking = useRanking('output')
  const controls = { path, ceiling, change }
  const rows = pathways.map((k) => {
    const curve = supplyCurve({ tech: book[k], id })
    return { key: k, name: potentials[k], curve, budget: withinBudget({ curve, ceiling }) }
  })
  const ordered = ranking.sort(rows, {
    name: (r) => r.name,
    output: (r) => r.budget?.twh,
    capacity: (r) => r.budget?.gw,
    share: (r) => r.budget?.share,
  })
  const selected = rows.find((r) => r.key === path)!
  const note = scopeNote({ id, path })
  return (
    <section className="res-chapter energy-supply" id="energy-curves">
      <div className="res-head">
        <h2>Generation at a given cost · {name}</h2>
        <div>
          <SupplyPicker {...controls} />
          <Budget {...controls} />
        </div>
      </div>
      <p className="sub">
        <a href={source.dlr}>DLR · 2030 study assumptions</a> · Technical potential · Before grid, storage and balancing
        costs · Each technology stands alone
      </p>
      <div className="res-split">
        <div>
          {selected.curve.length ? (
            <CurveFigure key={id + path} rows={selected.curve} ceiling={ceiling} />
          ) : (
            <p className="sub">
              No {potentials[path].toLowerCase()} blocks in the DLR row for {name}.
            </p>
          )}
          <SourceMath tech={book[path]} rows={selected.curve} path={path} />
        </div>
        <div>
          <h3>At or below €{amount(ceiling)}/MWh</h3>
          <p className="sub">Share of modelled generation that meets the limit</p>
          <div className="scroll res-table-wrap">
            <table className="res-table">
              <thead>
                <tr>
                  <th>{ranking.heading('name', 'Technology', true)}</th>
                  <th>{ranking.heading('capacity', 'GW')}</th>
                  <th>{ranking.heading('output', 'TWh/yr')}</th>
                  <th>{ranking.heading('share', 'Share')}</th>
                </tr>
              </thead>
              <tbody>
                {ordered.map((r) => (
                  <tr key={r.key} className={r.key === path ? 'selected' : ''}>
                    <th scope="row">
                      <button
                        type="button"
                        aria-pressed={r.key === path}
                        onClick={() => change({ path: r.key, ceiling })}
                      >
                        {r.name}
                      </button>
                    </th>
                    <td>
                      <a href={source.dlr}>{amount(r.budget?.gw)}</a>
                    </td>
                    <td>
                      <a href={source.dlr}>{amount(r.budget?.twh)}</a>
                    </td>
                    <td>{fraction({ value: r.budget?.share, sum: 1 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="res-foot">
            {pathwayDetails[path]} {note}
          </p>
          <p className="res-foot">
            <button type="button" className="res-link" onClick={showMap}>
              {potentials[path]} · World map ↑
            </button>{' '}
            · <a href="#reliability">France · Weekly balance ↓</a>
          </p>
        </div>
      </div>
    </section>
  )
}
