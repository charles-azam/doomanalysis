import { sortRows } from '../model/rank-order.ts'
import { useState, useEffect } from 'react'
import '../styles/france-sort.css'
import { amount } from '../model/atlas-present.ts'
import {
  accounts,
  baseYear,
  lastAccount,
  branches,
  labels,
  workbook,
  gdpAccount,
  netTaxes,
  gdp,
  energyBill,
  electricity,
  generation,
  rte,
  sdes,
} from '../data/atlas/france.ts'
import history from '../data/atlas/france-branches.json'
import type { Account } from '../model/economy.ts'
import { activities, companyRows, companySource, global500 } from '../model/company-profile.ts'

const series: Record<string, { current: number[]; real: number[] }> = history
// The same 2026 edition as the Companies table of the economic profile, in world rank order.
const french = companyRows({ id: 'FRA' })
const companies = french.slice(0, 10)
const end = lastAccount - baseYear
const euros = (v: number) =>
  '€' + v.toLocaleString('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + 'bn'
const usd = (v: number) => amount({ value: v, unit: 'USD' })
const pct = (v: number) => (v > 0 && v < 0.05 ? '<0.1' : v.toFixed(1)) + '%'
const delta = (v: number) => (v > 0 ? '+' : '') + v.toFixed(1) + '%'
const share = (code: string, i: number) => (100 * series[code].current[i]) / series._T.current[i]
const indexed = (code: string) => series[code].real.map((v) => (100 * v) / series[code].real[0])
const parent = (code: string) => Object.keys(branches).find((p) => branches[p].includes(code))!
function pathTo(code: string): string[] {
  return code === '_T' ? ['_T'] : [...pathTo(parent(code)), code]
}
function HistoryChart({ code }: { code: string }) {
  const [hover, inspect] = useState<number>()
  const i = hover ?? end
  const focus = indexed(code),
    total = indexed('_T')
  const span = Math.max(...focus, ...total) - Math.min(...focus, ...total)
  const step = [5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000].find((k) => span / k <= 4) ?? 5000
  const min = Math.floor(Math.min(...focus, ...total) / step) * step
  const max = Math.ceil(Math.max(...focus, ...total) / step) * step
  const x = (j: number) => 48 + (384 * j) / end
  const y = (v: number) => 166 - ((v - min) / (max - min)) * 148
  const path = (a: number[]) => a.map((v, j) => (j ? 'L' : 'M') + x(j) + ' ' + y(v)).join(' ')
  return (
    <figure className="fr-history">
      <div className="fr-cap">
        <h3>Real value added</h3>
        <a href={workbook}>INSEE · {baseYear} = 100 ↗</a>
      </div>
      <div className="fr-readout">
        <b>{baseYear + i}</b>
        <span>
          {labels[code]} <b>{focus[i].toFixed(1)}</b>
        </span>
        <span>
          France <b>{total[i].toFixed(1)}</b>
        </span>
      </div>
      <svg
        viewBox="0 0 450 196"
        role="img"
        aria-label={labels[code] + ' and all French industries, real value added since 2005, indexed to 100'}
        onPointerLeave={() => inspect(undefined)}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          inspect(
            Math.min(end, Math.max(0, Math.round(((((e.clientX - box.left) / box.width) * 450 - 48) * end) / 384))),
          )
        }}
      >
        {Array.from({ length: Math.round((max - min) / step) + 1 }, (_, j) => min + j * step).map((v) => (
          <g key={v}>
            <text x={39} y={y(v) + 4} textAnchor="end">
              {v}
            </text>
            <path
              d={'M48 ' + y(v) + 'H432'}
              stroke={v === 100 ? '#979e9a' : '#dfe2de'}
              strokeDasharray={v === 100 ? '' : '2 3'}
            />
          </g>
        ))}
        {[0, 5, 10, 15, 20].map((j) => (
          <text key={j} x={x(j)} y={188} textAnchor="middle">
            {baseYear + j}
          </text>
        ))}
        <path d={'M' + x(i) + ' 12V170'} stroke="#a3afab" />
        {[total, focus].map((line, j) => (
          <g key={j} color={j ? '#06614f' : '#8c6841'}>
            <path
              fill="none"
              stroke="currentColor"
              strokeDasharray={j ? '' : '5 3'}
              strokeWidth={j ? 2.45 : 1.75}
              d={path(line)}
            />
            <circle cx={x(i)} cy={y(line[i])} r={3.5} fill="currentColor" stroke="white" />
          </g>
        ))}
      </svg>
    </figure>
  )
}

type SortField<T> = [label: string, value: (row: T) => string | number, description?: string] | [label: string]
function useOrderedRows<T>({
  rows,
  columns,
  initial,
}: {
  rows: readonly T[]
  columns: SortField<T>[]
  initial?: number
}) {
  const [sort, setSort] = useState({ column: initial, descending: true })
  const value = sort.column == null ? undefined : columns[sort.column][1]
  const ordered = value ? sortRows({ rows, value, ascending: !sort.descending }) : rows
  const headers = columns.map(([label, key, description], column) => {
    if (!key)
      return (
        <span key={label} title="Values use different units">
          {label}
        </span>
      )
    const active = sort.column === column
    const descending = active ? !sort.descending : rows.length > 0 && typeof key(rows[0]) === 'number'
    const direction = descending ? 'descending' : 'ascending'
    const status = active ? ', sorted ' + (sort.descending ? 'descending' : 'ascending') : ''
    return (
      <button
        key={label}
        type="button"
        className="fr-sort"
        title={'Sort by ' + (description ?? label) + ' ' + direction}
        aria-label={(description ?? label) + status + ', sort ' + direction}
        aria-pressed={active}
        onClick={() => setSort({ column, descending })}
      >
        {label}
        {active && <span aria-hidden="true">{sort.descending ? '↓' : '↑'}</span>}
      </button>
    )
  })
  return { ordered, headers }
}

function ValueAdded() {
  const [level, setLevel] = useState('_T')
  const [focus, setFocus] = useState('A5_BE')
  const { ordered: children, headers } = useOrderedRows({
    rows: branches[level],
    initial: 2,
    columns: [
      ['Activity', (code) => labels[code]],
      ['2005', (code) => share(code, 0), '2005 share'],
      ['2025', (code) => share(code, end), '2025 share'],
      ['€bn', (code) => series[code].current[end], '€bn in 2025'],
      ['Real Δ', (code) => indexed(code)[end] - 100, 'Real change since 2005'],
    ],
  })
  const peak = Math.max(...children.map((code) => share(code, end)))
  function open(code: string) {
    setFocus(code)
    setLevel(branches[code] ? code : parent(code))
  }
  return (
    <section>
      <div className="chapter">
        <h2>France’s economy</h2>
        <a href={accounts}>INSEE · 2025 provisional ↗</a>
      </div>
      <div className="fr-bridge">
        <a href={workbook}>
          Gross value added <b>{euros(series._T.current[end])}</b>
        </a>
        <span>+</span>
        <a href={gdpAccount}>
          Net taxes on products <b>{euros(netTaxes)}</b>
        </a>
        <span>=</span>
        <a href={gdpAccount}>
          GDP <b>{euros(gdp)}</b>
        </a>
      </div>
      <div className="fr-pair fr-sectors">
        <div>
          <div className="fr-cap">
            <h3>
              {pathTo(level).map((id, j) => (
                <span key={id}>
                  {j > 0 ? ' / ' : ''}
                  {id === level ? (
                    id === '_T' ? (
                      'Share of value added'
                    ) : (
                      labels[id]
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setLevel(id)
                        setFocus(pathTo(level)[j + 1])
                      }}
                    >
                      {j === 0 ? 'All sectors' : labels[id]}
                    </button>
                  )}
                </span>
              ))}
            </h3>
            <select aria-label="Find an economic activity" value="" onChange={(e) => open(e.target.value)}>
              <option disabled value="">
                All activities
              </option>
              {Object.keys(labels)
                .filter((id) => id !== '_T')
                .sort((a, b) => labels[a].localeCompare(labels[b], 'en'))
                .map((id) => (
                  <option key={id} value={id}>
                    {labels[id]}
                  </option>
                ))}
            </select>
          </div>
          <div className="fr-sector fr-head" role="group" aria-label="Sort economic activities">
            {headers}
          </div>
          {children.map((code) => {
            const growth = indexed(code)[end] - 100
            return (
              <button
                type="button"
                key={code}
                className={'fr-sector ' + (focus === code ? 'selected' : '')}
                title={labels[code] + ' · ' + euros(series[code].current[end]) + ' in 2025'}
                onClick={() => open(code)}
                onPointerMove={(e) => {
                  if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) setFocus(code)
                }}
                onFocus={() => setFocus(code)}
              >
                <span>
                  {labels[code]}
                  {branches[code] ? ' ›' : ''}
                  <i style={{ width: (share(code, end) / peak) * 100 + '%' }} />
                </span>
                <span>{pct(share(code, 0))}</span>
                <b>{pct(share(code, end))}</b>
                <span>{series[code].current[end].toFixed(1)}</span>
                <span className={growth < 0 ? 'negative' : ''}>{delta(growth)}</span>
              </button>
            )
          })}
          <p className="sub">
            Shares at current prices <span className="fr-unit">· €bn in 2025 </span>· Real change since 2005
          </p>
        </div>
        <HistoryChart code={focus} />
      </div>
    </section>
  )
}

function Energy() {
  const bill = energyBill.reduce((a, [, v]) => a + v, 0)
  return (
    <div className="fr-pair fr-energy">
      <section>
        <div className="fr-cap">
          <h3>Electricity generation</h3>
          <a href={rte}>RTE · 2025 ↗</a>
        </div>
        <p className="sub">Mainland France · {electricity} TWh</p>
        {generation.slice(0, 5).map(([label, v]) => (
          <a key={label} href={rte} className="fr-bar">
            <span>{label}</span>
            <i>
              <em style={{ width: (100 * v) / generation[0][1] + '%' }} />
            </i>
            <b>{v.toFixed(1)} TWh</b>
            <span>{pct((100 * v) / electricity)}</span>
          </a>
        ))}
        <details>
          <summary>Other sources</summary>
          {generation.slice(5).map(([label, v]) => (
            <a key={label} href={rte}>
              {label} · {v} TWh ↗
            </a>
          ))}
        </details>
      </section>
      <section>
        <div className="fr-cap">
          <h3>Energy trade</h3>
          <a href={sdes}>SDES · 2025 ↗</a>
        </div>
        <p className="sub">France · Imports less exports · €bn</p>
        {energyBill.map(([label, value]) => (
          <a key={label} href={sdes} className="fr-bar bill">
            <span>{label}</span>
            <i>
              <em
                style={{
                  marginLeft: ((value < 0 ? 6 + value : 6) / 41) * 100 + '%',
                  width: (Math.abs(value) / 41) * 100 + '%',
                  background: value < 0 ? '#006753' : '#a66b40',
                }}
              />
            </i>
            <b>{value.toFixed(1)}</b>
          </a>
        ))}
        <a className="fr-cap fr-total" href={sdes}>
          Net energy bill <b>{euros(bill)}</b>
        </a>
      </section>
    </div>
  )
}
function Capacity({ data }: { data: Account }) {
  const production = useOrderedRows({
    rows: data.output,
    columns: [['Measure', (r) => r.title], ['Year', (r) => Number(r.period)], ['France'], ['Rank', (r) => r.rank]],
  })
  const firms = useOrderedRows({
    rows: companies,
    initial: 2,
    columns: [
      ['Group', (r) => r[1]],
      ['Activity', (r) => activities[r[2]]],
      ['Revenue', (r) => r[3]],
      ['World', (r) => r[0], 'World rank'],
    ],
  })
  return (
    <div className="fr-pair fr-capacity">
      <section>
        <div className="fr-cap">
          <h3>Resources & production</h3>
          <a href="/industries/">Industries →</a>
        </div>
        <div className="fr-output fr-head" role="group" aria-label="Sort resources and production">
          {production.headers}
        </div>
        {production.ordered.map((r) => (
          <div key={r.code} className="fr-output">
            <a href={'/industries/' + r.slug + '/?country=FRA&measure=' + r.code + '#ranking'}>{r.title}</a>
            <span>{r.period}</span>
            <a href={r.source} title={amount({ value: r.value, full: true }) + ' ' + r.unit}>
              {amount({ value: r.value })}{' '}
              {['robots-factories', 'IS.AIR.PSGR'].includes(r.code) ? '' : r.unit.replace(' a year', '')}
            </a>
            <span>#{r.rank}</span>
          </div>
        ))}
      </section>
      <section>
        <div className="fr-cap">
          <h3>French companies</h3>
          <span>
            <a href="/economy/profile/?country=FRA#companies">All {french.length} →</a> ·{' '}
            <a href={global500}>Fortune Global 500 · 2026 ↗</a>
          </span>
        </div>
        <div className="fr-firm fr-head" role="group" aria-label="Sort French companies">
          {firms.headers}
        </div>
        {firms.ordered.map(([rank, name, activity, millions]) => (
          <a href={companySource({ name })} key={rank} className="fr-firm">
            <span>{name}</span>
            <small>{activities[activity]}</small>
            <b>{usd(millions * 1e6)}</b>
            <span>#{rank}</span>
          </a>
        ))}
      </section>
    </div>
  )
}
export function FranceProfile({ state }: { state?: Account | null }) {
  useEffect(() => {
    if (location.hash === '#economy' && state !== undefined) document.getElementById('economy')?.scrollIntoView()
  }, [state])
  return (
    <section id="economy" className="france">
      <ValueAdded />
      <Energy />
      {state && <Capacity data={state} />}
      <details className="notes">
        <summary>Economic profile · Sources & definitions</summary>
        <p>
          <a href={accounts}>INSEE national accounts</a> · <a href={workbook}>Tables 6.201 and 6.202</a> · 2005–2025.
          Share = branch value added ÷ national value added at current prices. The chart indexes each branch’s
          chain-linked volume to 100 in 2005. The dashed line covers the whole economy. The volumes are not additive.
          2025 figures are provisional.
        </p>
        <p>
          <a href={gdpAccount}>GDP at market prices</a> includes taxes on products less subsidies. The world atlas uses
          current US dollars. Net exports of goods exclude services.
        </p>
        <p>
          <a href={rte}>RTE, figure 2.2</a> · Generation in mainland France. Source figures are rounded.{' '}
          <a href={sdes}>SDES</a> covers trade in energy across France. A negative bill means net export earnings.
        </p>
        <p>
          Production ranks compare reporting countries in each linked industry table. Company ranks use consolidated
          worldwide revenue for fiscal 2025 in the <a href={global500}>2026 Fortune Global 500</a>, including operations
          abroad. The table shows the ten largest French groups of the {french.length} listed. Revenue is distinct from
          domestic value added.
        </p>
      </details>
    </section>
  )
}
