import { useState, useEffect } from 'react'
import { amount } from '../model/atlas-present.ts'
import type { Economy } from '../data/atlas/metrics.ts'
import {
  accounts,
  baseYear,
  lastAccount,
  branches,
  labels,
  companies,
  fortune,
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
import { baci, productYear, classification, commonNames, industryFor } from '../model/trade-products.ts'
import names from '../data/atlas/product-names.json'
import { farmLabels } from '../data/atlas/farm-labels.ts'
import { crops, farmInputs } from '../model/agriculture.ts'
import { balance, sortProducts, concentrated, type Account, type TradeOrder, type Partner } from '../model/economy.ts'

const series: Record<string, { current: number[]; real: number[] }> = history
const end = lastAccount - baseYear
const euros = (v: number) => '€' + v.toLocaleString('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + 'bn'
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
          inspect(Math.min(end, Math.max(0, Math.round(((((e.clientX - box.left) / box.width) * 450 - 48) * end) / 384))))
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

function ValueAdded() {
  const [level, setLevel] = useState('_T')
  const [focus, setFocus] = useState('A5_BE')
  const children = [...branches[level]].sort((a, b) => share(b, end) - share(a, end))
  const peak = share(children[0], end)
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
          <div className="fr-sector fr-head">
            <span>Activity</span>
            <span>2005</span>
            <span>2025</span>
            <span>€bn</span>
            <span>Real Δ</span>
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

const short: Record<string, string> = {
  ...farmLabels,
  ...farmInputs,
  ...commonNames,
  '7113': 'Jewellery',
  '4202': 'Luggage, bags & cases',
  '3304': 'Cosmetics & skincare',
  '3303': 'Perfume & toilet water',
  '8544': 'Insulated wire & cable',
  '8901': 'Passenger & cargo ships',
  '3826': 'Biodiesel & blends',
  '9504': 'Consoles & table games',
  '9102': 'Watches, non-precious cases',
  '7219': 'Stainless steel sheet',
  '6907': 'Ceramic tiles',
  '9403': 'Furniture & parts',
  '8411': 'Jet engines & gas turbines',
}
const long = names as Record<string, string>
const name = (code: string) => short[code] ?? crops[code]?.[1] ?? long[code]
const modes: Record<TradeOrder, string> = {
  exports: 'Largest exports',
  imports: 'Largest imports',
  surplus: 'Largest surpluses',
  deficit: 'Largest deficits',
  majority: 'Majority suppliers',
}
type Props = { data: Account; countries: Map<string, Economy> }
function TradeBook({ data, countries }: Props) {
  const [order, sort] = useState<TradeOrder>('exports')
  const [limit, show] = useState(35)
  const [query, search] = useState('')
  const inbound = order === 'imports' || order === 'deficit' || order === 'majority'
  const sold = data.goods.reduce((a, g) => a + g.sold, 0)
  const bought = data.goods.reduce((a, g) => a + g.bought, 0)
  const majority = data.goods.filter(concentrated)
  const rows = sortProducts({ goods: data.goods, order }).filter((r) =>
    (r.code + ' ' + name(r.code) + ' ' + long[r.code]).toLowerCase().includes(query.trim().toLowerCase()),
  )
  const country = (p: Partner) => countries.get(p.id)?.name ?? (p.id === 'S19' ? 'Other Asia, nes' : p.id)
  const route = (p: Partner, code: string) =>
    countries.has(p.id) ? '/world/?country=FRA&partner=' + p.id + '&product=' + code + '#products' : baci
  return (
    <section className="fr-book">
      <div className="fr-cap">
        <h3>Goods by product</h3>
        <a href={baci}>CEPII · BACI {productYear} ↗</a>
      </div>
      <div className="fr-cap fr-filters">
        <select
          aria-label="Rank products by"
          value={order}
          onChange={(e) => {
            sort(e.target.value as TradeOrder)
            show(35)
          }}
        >
          {Object.entries(modes).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
        <input
          type="search"
          aria-label="Search French goods"
          placeholder={'Search ' + data.goods.length.toLocaleString('en-US') + ' products or HS codes'}
          value={query}
          onChange={(e) => {
            search(e.target.value)
            show(35)
          }}
        />
        <a href="/atlas/economy/FRA.json" download>
          Data ↧
        </a>
      </div>
      <p className="sub">
        {order === 'majority'
          ? majority.length +
            ' products with over half of import value from one country · ' +
            usd(majority.reduce((a, r) => a + r.bought, 0)) +
            ' in imports'
          : 'Exports ' + usd(sold) + ' · Imports ' + usd(bought) + ' · Balance ' + usd(sold - bought)}
      </p>
      <div className="fr-good fr-head">
        <span>Product</span>
        <span>Exports</span>
        <span>Imports</span>
        <span>Balance</span>
        <span>{inbound ? 'Top supplier' : 'Top buyer'}</span>
        <span>Share</span>
      </div>
      <div className="scroll fr-goods" key={order + query}>
        {rows.slice(0, limit).map((r) => {
          const partner = (inbound ? r.supplier : r.client)!
          const share = (partner.value * 100) / (inbound ? r.bought : r.sold)
          const slug = industryFor(r.code)
          return (
            <details key={r.code}>
              <summary className="fr-good">
                <span title={long[r.code]}>{name(r.code)}</span>
                <span>{r.sold ? usd(r.sold) : '—'}</span>
                <span>{r.bought ? usd(r.bought) : '—'}</span>
                <b className={balance(r) < 0 ? 'negative' : ''}>
                  {balance(r) > 0 ? '+' : ''}
                  {usd(balance(r))}
                </b>
                <span>{country(partner)}</span>
                <span style={{ backgroundSize: share + '% 100%' }}>{pct(share)}</span>
              </summary>
              <div className="fr-detail">
                <p>
                  <a href={classification}>HS {r.code} ↗</a> · {long[r.code]}
                </p>
                {[r.client, r.supplier].map(
                  (p, i) =>
                    p && (
                      <a key={i} href={route(p, r.code)}>
                        {i ? country(p) + ' → France' : 'France → ' + country(p)} · {usd(p.value)} ·{' '}
                        {pct((p.value * 100) / (i ? r.bought : r.sold))}
                      </a>
                    ),
                )}
                {slug && (
                  <a
                    href={
                      '/industries/' +
                      slug +
                      '/?country=FRA' +
                      (slug === 'agriculture'
                        ? '&product=' + r.code + '&view=' + (inbound ? 'imports' : 'exports') + '#product'
                        : '')
                    }
                  >
                    Industry →
                  </a>
                )}
              </div>
            </details>
          )
        })}
        {rows.length > limit && (
          <button type="button" className="more-goods" onClick={() => show((n) => n + 35)}>
            More products ↓
          </button>
        )}
        {!rows.length && <p>No products match this selection.</p>}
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
  return (
    <div className="fr-pair fr-capacity">
      <section>
        <div className="fr-cap">
          <h3>Resources & production</h3>
          <a href="/industries/">Industries →</a>
        </div>
        <div className="fr-output fr-head">
          <span>Measure</span>
          <span>Year</span>
          <span>France</span>
          <span>Rank</span>
        </div>
        {data.output.map((r) => (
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
          <a href={fortune}>Fortune Global 500 · 2025 ↗</a>
        </div>
        <div className="fr-firm fr-head">
          <span>Group</span>
          <span>Activity</span>
          <span>Revenue</span>
          <span>World</span>
        </div>
        {companies.map(([rank, name, sector, millions]) => (
          <a href={fortune} key={rank} className="fr-firm">
            <span>{name}</span>
            <small>{sector}</small>
            <b>{usd(millions * 1e6)}</b>
            <span>#{rank}</span>
          </a>
        ))}
      </section>
    </div>
  )
}
export function FranceProfile({ countries }: { countries: Map<string, Economy> }) {
  const [state, load] = useState<Account | null>()
  useEffect(() => {
    const request = new AbortController()
    fetch('/atlas/economy/FRA.json', { signal: request.signal })
      .then((response) => {
        if (!response.ok) throw Error('Missing product data')
        return response.json()
      })
      .then((data) => {
        if (!request.signal.aborted) load(data)
      })
      .catch(() => {
        if (!request.signal.aborted) load(null)
      })
    return () => request.abort()
  }, [])
  useEffect(() => {
    if (state !== undefined && ['#economy', '#trade', '#profile', '#products'].includes(location.hash))
      document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [state])

  return (
    <section id="economy" className="france">
      <ValueAdded />
      {state ? (
        <TradeBook data={state} countries={countries} />
      ) : (
        <p className="sub">
          {state === null ? 'Product and production tables unavailable. Reload to retry.' : 'Loading goods and production…'}
        </p>
      )}
      <Energy />
      {state && <Capacity data={state} />}
      <details className="notes">
        <summary>Economic profile · Sources & definitions</summary>
        <p>
          <a href={accounts}>INSEE national accounts</a> · <a href={workbook}>Tables 6.201 and 6.202</a> · 2005–2025. Share =
          branch value added ÷ national value added at current prices. The chart indexes each branch’s chain-linked volume to
          100 in 2005. The dashed line covers the whole economy. The volumes are not additive. 2025 figures are provisional.
        </p>
        <p>
          <a href={gdpAccount}>GDP at market prices</a> includes taxes on products less subsidies. The atlas above uses
          current US dollars. Net exports of goods exclude services.
        </p>
        <p>
          <a href={baci}>CEPII BACI 2024</a> · All destinations, including territories outside the atlas. Balance = exports
          less imports, with unrecorded directions counted as zero. Buyer shares use each product’s exports. Supplier shares
          measure the concentration of imports by value. Domestic production, stockpiles and alternative suppliers also
          affect exposure to shortages. The partner map below uses the IMF’s separate 2025 series.
        </p>
        <p>
          <a href={rte}>RTE, figure 2.2</a> · Generation in mainland France. Source figures are rounded.{' '}
          <a href={sdes}>SDES</a> covers trade in energy across France. A negative bill means net export earnings.
        </p>
        <p>
          Production ranks compare reporting countries in each linked industry table. Company ranks use consolidated
          worldwide revenue in the <a href={fortune}>2025 Fortune Global 500</a>, including operations abroad. Revenue is
          distinct from domestic value added.
        </p>
      </details>
    </section>
  )
}
