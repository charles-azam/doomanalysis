import { useState, useEffect } from 'react'
import { RankedMap } from './IndustryCharts.tsx'
import { useRanking } from './useRanking.tsx'
import { amount } from '../model/atlas-present.ts'
import {
  spending,
  flags,
  worldDefense,
  sources,
  measures,
  suppliers,
  recipients,
  contractors,
  topHundredSales,
  type Measure,
} from '../model/defense.ts'

type Place = { id: string; name: string; numeric: string; point?: [number, number] }
const keys = Object.keys(measures) as Measure[]
const pct = (value: number) => amount({ value, unit: '%' })
const usd = (value?: number) => amount({ value, unit: 'USD' })
function figure(id: string, m: Measure) {
  const v = id === 'WLD' ? worldDefense[m] : spending[id]?.[m]
  const q = flags[id]?.[m]
  const s = amount({ value: m === 'person' && v != null ? Math.round(v) : v, unit: measures[m][1] })
  return (m === 'growth' && v != null && v > 0 ? '+' : '') + s + (q === 'estimate' ? '*' : q === 'uncertain' ? '†' : '')
}
/** A share of output never stands without the dollars it amounts to. */
const both = (id: string, m: Measure) => (m === 'gdp' && (id === 'WLD' || spending[id]?.gdp != null) ? `${figure(id, 'gdp')} · ${figure(id, 'spend')}` : figure(id, m))
function TradeTable({ outgoing, id, names }: { outgoing: boolean; id: string; names: Record<string, string> }) {
  const rows = outgoing ? suppliers : recipients
  const link = sources.trade + (outgoing ? 2 : 6)
  const { heading, sort } = useRanking()
  const partner = (key: string, share: number) => (
    <td className={id === key ? 'related' : ''}>
      <a href={link}>
        {names[key]} <b>{pct(share)}</b>
      </a>
    </td>
  )
  return (
    <section className="def-list">
      <div className="en-line">
        <h3>{outgoing ? 'Largest suppliers' : 'Largest recipients'}</h3>
        <a href={link}>SIPRI · table {outgoing ? 1 : 2} ↗</a>
      </div>
      <div>
        <table>
          <thead>
            <tr>
              <th>{heading('name', outgoing ? 'Supplier' : 'Recipient', true)}</th>
              <th>{heading('value', 'World share')}</th>
              <th>{heading('first', outgoing ? 'First recipient' : 'First supplier')}</th>
              <th>{heading('second', 'Second')}</th>
              <th>{heading('third', 'Third')}</th>
            </tr>
          </thead>
          <tbody>
            {sort(rows, {
              name: (r) => names[r[0]],
              value: (r) => r[1],
              first: (r) => r[3],
              second: (r) => r[5],
              third: (r) => r[7],
            }).map(([code, share, a, x, b, y, c, z]) => (
              <tr key={code} className={code === id ? 'related' : ''}>
                <td>
                  <a href={'?country=' + code + '#spending'}>{names[code]}</a>
                </td>
                <td>
                  <a href={link}>
                    <strong>{pct(share)}</strong>
                  </a>
                </td>
                {partner(a, x)}
                {partner(b, y)}
                {partner(c, z)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
export function DefenseAtlas({ places }: { places: Place[] }) {
  const names = Object.fromEntries(places.map((p) => [p.id, p.name]))
  const [id, setId] = useState('WLD')
  const [metric, setMetric] = useState<Measure>('spend')
  const { heading, sort } = useRanking('revenue')
  useEffect(() => {
    function read() {
      const params = new URLSearchParams(location.search)
      const next = params.get('country')
      setId(next && places.some((p) => p.id === next) ? next : 'WLD')
      setMetric(keys.find((m) => m === params.get('measure')) ?? 'spend')
    }
    read()
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [places])
  function choose({ country = id, key = metric }: { country?: string; key?: Measure }) {
    const url = new URL(location.href)
    if (country === 'WLD') url.searchParams.delete('country')
    else url.searchParams.set('country', country)
    if (key === 'spend') url.searchParams.delete('measure')
    else url.searchParams.set('measure', key)
    window.history.replaceState(window.history.state, '', url)
    setId(country)
    setMetric(key)
  }
  const marks = places.map((p) => ({ ...p, label: both(p.id, metric), value: spending[p.id]?.[metric] }))
  const [title, unit, line] = measures[metric]
  const country = id !== 'WLD'
  const revenue = sources.firms
  return (
    <>
      <section id="spending">
        <div className="en-line en-top">
          <h2>
            <label>
              {names[id] ?? 'World'}
              <select value={id} aria-label="Defence country" onChange={(e) => choose({ country: e.target.value })}>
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
                <button type="button" onClick={() => choose({ country: 'WLD' })}>
                  World
                </button>
                <a href={'/world/?country=' + id}>Country statistics →</a>
              </>
            )}
            <a href="#contractors">Companies ↓</a>
            <a href="#transfers">Transfers ↓</a>
          </div>
        </div>
        <div className="en-metrics">
          {keys.map((k) => (
            <button
              type="button"
              key={k}
              aria-pressed={metric === k}
              title={measures[k][2]}
              onClick={() => choose({ key: k })}
            >
              <span>{measures[k][0]}</span>
              <b>{figure(id, k)}</b>
            </button>
          ))}
        </div>
        <div className="en-line sub">
          <span>
            {line}
            {metric !== 'growth' && ' · 2025'}
          </span>
          <a href={!country && ['person', 'gdp'].includes(metric) ? sources.summary : sources.spend}>
            SIPRI · {both(id, metric)} ↗
          </a>
        </div>
        {country && spending[id]?.[metric] == null && (
          <p className="sub">No observation for {names[id]} on this measure.</p>
        )}
        <RankedMap
          year={2025}
          id={id}
          marks={marks}
          pick={(next) => choose({ country: next || 'WLD' })}
          metric={title}
          units={unit}
        />
        <div className="en-line sub">
          <span>* SIPRI estimate · † High uncertainty · Grey indicates missing data</span>
          <a href={sources.spend}>Military expenditure database ↗</a>
        </div>
      </section>
      <section className="def-list" id="contractors">
        <div className="en-line">
          <h2>Arms and military services</h2>
          <a href={revenue}>SIPRI · 2025 ↗</a>
        </div>
        <p className="sub">
          Ten largest contractors · <a href={revenue.split('#')[0]}>Top 100 revenue {usd(topHundredSales)}</a> · Defence
          share of each company’s sales
        </p>
        <div>
          <table>
            <thead>
              <tr>
                <th>{heading('name', 'Company', true)}</th>
                <th>{heading('country', 'Country', true)}</th>
                <th>{heading('role', 'Example activity', true)}</th>
                <th>{heading('revenue', 'Arms revenue')}</th>
                <th>{heading('growth', 'Real change, 1 yr')}</th>
                <th>{heading('defense', 'Defence share')}</th>
              </tr>
            </thead>
            <tbody>
              {sort(contractors, {
                name: (f) => f.name,
                country: (f) => names[f.id],
                role: (f) => f.role,
                revenue: (f) => f.revenue,
                growth: (f) => f.growth,
                defense: (f) => f.defense,
              }).map((f) => (
                <tr key={f.name} className={f.id === id ? 'related' : ''}>
                  <td>
                    <a href={f.url}>{f.name}</a>
                  </td>
                  <td>
                    <a href={'?country=' + f.id + '#spending'}>{names[f.id]}</a>
                  </td>
                  <td>
                    <a href={f.url}>{f.role} ↗</a>
                  </td>
                  <td>
                    <a href={revenue}>
                      <b>
                        {usd(f.revenue)}
                        {f.uncertain ? '†' : ''}
                      </b>
                    </a>
                  </td>
                  <td>
                    <a href={revenue}>
                      {f.growth > 0 ? '+' : ''}
                      {pct(f.growth)}
                    </a>
                  </td>
                  <td>
                    <a href={revenue}>
                      <i style={{ width: f.defense * 0.63 + '%' }} />
                      {pct(f.defense)}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="sub">
          † High uncertainty ·{' '}
          <a href={revenue.replace('page=9', 'page=11')}>
            SIPRI includes the Rostec holding company because Russian company data are scarce.
          </a>
        </p>
      </section>
      <section id="transfers">
        <h2>Major arms transfers · 2021–25</h2>
        <p className="sub">
          Shares of transfer volume · Each partner’s percentage refers to the country in that row.{' '}
          <a href={sources.trade + '1'}>SIPRI measures volume independently of price.</a>
        </p>
        <TradeTable outgoing id={id} names={names} />
        <TradeTable outgoing={false} id={id} names={names} />
      </section>
    </>
  )
}
