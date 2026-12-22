import { useState } from 'react'
import { paper, supplement } from '../../model/resources/oceans.ts'
import { amount, param, share as saveSection } from '../../model/resources/format.ts'
import demand from '../../data/atlas/resources/sea-demand.json'
import points from '../../data/atlas/resources/sea-supply.json'
import { useRanking } from '../useRanking.tsx'

const title = {
  effort: 'Existing fishing pressure',
  reform: 'Manage for profit',
  msy: 'Maximum sustainable yield',
  original: 'Original feed mix',
  half: '50% less fishmeal & oil',
  low: '95% less fishmeal & oil',
  bivalves: 'New sites permitted',
}
const curves = { ...points, msy: points.effort.map(([price]) => [price, 57.4]) }
type Curve = keyof typeof curves
const cases: { label: string; keys: Curve[]; ref: number; source: number; range: [number, number]; top: number }[] = [
  { label: 'Wild fisheries', keys: ['reform', 'effort', 'msy'], ref: 1154, source: 49.44, range: [200, 2300], top: 60 },
  {
    label: 'Farmed finfish',
    keys: ['low', 'half', 'original'],
    ref: 4408,
    source: 6.77,
    range: [3100, 5800],
    top: 180,
  },
  { label: 'Farmed bivalves', keys: ['bivalves'], ref: 1700, source: 2.86, range: [750, 2400], top: 105 },
]
const palette = ['#006156', '#497a95', '#75552b']
const sectors = ['wild', 'finfish', 'bivalves'] as const
type Case = 'base' | 'flat' | 'growth' | 'high'
const headings: Record<Case, string> = { base: 'Base', flat: 'Unchanged', growth: 'Growth', high: 'Double' }
const columns = Object.keys(headings) as Case[]
const source = paper + '#Fig3'
function CurvePlot({ scenario }: { scenario: (typeof cases)[number] }) {
  const { label, keys, ref, range, source: before, top } = scenario
  const price = curves[keys[0]].map(([x]) => x)
  const original = price.indexOf(ref)
  const gap = keys[0] === 'low'
  const field = gap ? 'finfishPrice' : keys[0] === 'reform' ? 'catchPrice' : 'shellPrice'
  const [pinned, select] = useState(() => {
    const position = price.indexOf(Number(param(field)))
    return position >= 0 ? position : original
  })
  function pin(next: number) {
    select(next)
    saveSection({ section: 'supply', values: { [field]: next === original ? null : price[next] } })
  }
  const [hover, preview] = useState<number>()
  const ix = hover ?? pinned
  const at = (p: number) => (100 * (p - range[0])) / (range[1] - range[0])
  const height = (q: number) => 100 * (1 - q / top)
  const url = (key: Curve) => (key === 'msy' || (key !== 'effort' && price[ix] === ref) ? paper : source)
  function closest(el: HTMLElement, x: number) {
    const box = el.getBoundingClientRect()
    const pct = (100 * (x - box.left)) / box.width
    return price.reduce((best, p, i) => (Math.abs(at(p) - pct) < Math.abs(at(price[best]) - pct) ? i : best), 0)
  }
  return (
    <div className="sea-model">
      <h3>{label}</h3>
      <div className="sea-model-caption">
        <a href={source}>USD {amount(price[ix])}/t</a>
        <button
          type="button"
          disabled={pinned === original && hover == null}
          onClick={() => {
            preview(undefined)
            pin(original)
          }}
        >
          Reference price
        </button>
      </div>
      <div className="res-plot sea-curve">
        <span className="res-plot-peak">{top}</span>
        <span className="res-plot-floor">0</span>
        <div
          className="res-plot-zone"
          role="slider"
          aria-label={label + ' model price, US dollars per tonne'}
          tabIndex={0}
          aria-valuemin={price[0]}
          aria-valuemax={price.at(-1)}
          aria-valuenow={price[ix]}
          aria-valuetext={
            'USD ' +
            price[ix] +
            ' per tonne · ' +
            keys.map((key) => title[key] + ' ' + curves[key][ix][1] + ' Mt').join(', ')
          }
          onKeyDown={(e) => {
            const next = {
              Home: 0,
              End: price.length - 1,
              ArrowRight: ix + 1,
              ArrowUp: ix + 1,
              ArrowLeft: ix - 1,
              ArrowDown: ix - 1,
            }[e.key]
            if (next == null) return
            e.preventDefault()
            preview(undefined)
            pin(Math.max(0, Math.min(price.length - 1, next)))
          }}
          onPointerMove={(e) => {
            if (e.pointerType !== 'touch') preview(closest(e.currentTarget, e.clientX))
          }}
          onPointerDown={(e) => {
            preview(undefined)
            pin(closest(e.currentTarget, e.clientX))
          }}
          onPointerLeave={() => preview(undefined)}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <path
              d="M0 0H100M0 50H100"
              stroke="#d7ddda"
              strokeDasharray="2 2"
              vectorEffect="non-scaling-stroke"
              fill="none"
            />
            {gap && <rect x={at(price[0])} y={0} width={at(price[1]) - at(price[0])} height={100} fill="#d9e3df" />}
            {keys.map((key, i) => (
              <path
                key={key}
                d={curves[key]
                  .map(([x, y], j) => (j === 0 || (gap && j === 1) ? 'M' : 'L') + at(x) + ' ' + height(y))
                  .join('')}
                stroke={palette[i]}
                fill="none"
                strokeWidth="1.8"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                strokeDasharray={i === 2 ? '5 3' : undefined}
              />
            ))}
          </svg>
          {gap && (
            <i style={{ left: at(price[0]) + '%', top: height(curves.low[0][1]) + '%', background: '#7f9791' }} />
          )}
          <span className="res-plot-hair" style={{ left: at(price[ix]) + '%' }} />
          {keys.map((key, i) => (
            <i
              key={key}
              style={{ left: at(price[ix]) + '%', top: height(curves[key][ix][1]) + '%', background: palette[i] }}
            />
          ))}
          {[range[0], ref, range[1]].map((p) => (
            <span key={p} className="res-plot-year" style={{ left: at(p) + '%' }}>
              {amount(p)}
            </span>
          ))}
        </div>
      </div>
      <dl className="sea-model-key">
        {keys.map((key, i) => (
          <div key={key}>
            <dt>
              <i style={{ borderColor: palette[i], borderTopStyle: i === 2 ? 'dashed' : 'solid' }} />
              {title[key]}
            </dt>
            <dd>
              <a href={url(key)}>
                {key !== 'msy' && (price[ix] !== ref || key === 'effort') ? '≈' : ''}
                {amount(curves[key][ix][1])} Mt
              </a>
            </dd>
          </div>
        ))}
        <div>
          <dt>Study baseline</dt>
          <dd>
            <a href={supplement + '#page=37'}>{amount(before)} Mt</a>
          </dd>
        </div>
      </dl>
      {gap && (
        <p className="res-foot">
          <a href={source}>Shaded · $3,130–3,260/t</a>. The printed curve is too steep to read between these prices.
        </p>
      )}
    </div>
  )
}
export function SeaSupply() {
  const [pooled, setMarket] = useState(() => param('market') === 'shared')
  const [live, setWeight] = useState(() => param('weight') === 'live')
  const table = demand[(live ? 2 : 0) + (pooled ? 1 : 0)]
  const cite = supplement + '#page=' + table.page
  const values = sectors.map((key, i) => ({ name: cases[i].label, ...table.rows[key] }))
  const totals = columns.map((key) => values.reduce((sum, row) => sum + row[key], 0))
  const rank = useRanking('growth')
  const order = rank.sort(values, {
    name: (r) => r.name,
    base: (r) => r.base,
    flat: (r) => r.flat,
    growth: (r) => r.growth,
    high: (r) => r.high,
  })
  return (
    <section className="res-chapter" id="supply">
      <h2>Food from the sea in 2050</h2>
      <p className="sub">
        Research scenarios · Global annual supply in million tonnes of <b>edible meat</b> at each producer price ·{' '}
        <a href={source}>Costello et al., Nature (2020), fig. 3</a>
      </p>
      <div className="res-cols sea-models">
        {cases.map((s) => (
          <CurvePlot scenario={s} key={s.label} />
        ))}
      </div>
      <div className="res-split res-rule">
        <div>
          <div className="res-line">
            <h3>Market equilibrium</h3>
            <a href={cite}>Table S{table.number} · Mt/year</a>
          </div>
          <div className="sea-demand">
            <select
              aria-label="Aquatic food markets"
              value={pooled ? 'shared' : 'separate'}
              onChange={(e) => {
                setMarket(e.currentTarget.value === 'shared')
                saveSection({ section: 'supply', values: { market: e.currentTarget.value } })
              }}
            >
              <option value="separate">Separate markets</option>
              <option value="shared">Perfect substitutes</option>
            </select>
            <select
              aria-label="Market output weight"
              value={live ? 'live' : 'edible'}
              onChange={(e) => {
                setWeight(e.currentTarget.value === 'live')
                saveSection({ section: 'supply', values: { weight: e.currentTarget.value } })
              }}
            >
              <option value="edible">Edible meat</option>
              <option value="live">Live weight</option>
            </select>
          </div>
          <div className="scroll res-table-wrap">
            <table className="res-table">
              <thead>
                <tr>
                  <th>{rank.heading('name', 'Sector', true)}</th>
                  {columns.map((key) => (
                    <th key={key}>{rank.heading(key, headings[key])}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {order.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    {columns.map((key) => (
                      <td key={key}>
                        <a href={cite}>{row[key].toFixed(2)}</a>
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="total">
                  <th scope="row">Sea total</th>
                  {totals.map((v, i) => (
                    <td key={columns[i]}>
                      <a href={cite}>{v.toFixed(2)}</a>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Inland</th>
                  {columns.map((key) => (
                    <td key={key}>
                      <a href={cite}>{table.rows.inland[key].toFixed(2)}</a>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="res-foot">
            {pooled ? (
              <>
                <a href={supplement + '#page=35'}>One price</a> for all four sectors, including inland fish. The model
                lets buyers substitute freely.
              </>
            ) : (
              <>
                Buyers respond to <a href={supplement + '#page=35'}>each sector’s own price</a>. Inland food remains
                outside the sea total.
              </>
            )}
          </p>
        </div>
        <div className="sea-economics">
          <h3>Farmed finfish · edible meat</h3>
          <dl className="sea-model-key">
            <div>
              <dt>
                Supply at <a href={supplement + '#page=8'}>$4,408/t</a>
              </dt>
              <dd>
                <a href={paper}>174.5 Mt</a>
              </dd>
            </div>
            <div>
              <dt>Demand growth · separate markets</dt>
              <dd>
                <a href={supplement + '#page=37'}>{demand[0].rows.finfish.growth.toFixed(2)} Mt</a>
              </dd>
            </div>
            <div>
              <dt>Demand growth · perfect substitutes</dt>
              <dd>
                <a href={supplement + '#page=38'}>{demand[1].rows.finfish.growth.toFixed(2)} Mt</a>
              </dd>
            </div>
          </dl>
          <p className="res-foot">
            All three assume <a href={source}>95% less fishmeal and oil</a> in feed. With full substitution, cheaper
            bivalves reach <a href={supplement + '#page=38'}>{demand[1].rows.bivalves.growth.toFixed(2)} Mt</a> and
            farmed finfish drop out at the common price.
          </p>
          <p className="res-foot">
            Base is the historical estimate. <a href={supplement + '#page=35'}>Growth</a> uses the study’s 2050
            population and income. Double means twice that demand at every price.
          </p>
        </div>
      </div>
      <details>
        <summary>Prices, estimated readings and limits</summary>
        <p>
          The <a href={supplement + '#page=8'}>reference prices</a> use 2012 wild catch, 2017 production weights for
          salmon, milkfish and barramundi, and a blue mussel price. The model maintains existing fishing pressure only
          where profitable. Maximum sustainable yield ignores profitability.
        </p>
        <p>
          <a href={supplement + '#page=25'}>Salmon feed</a> stays at 1.15 kg per kg of fish. Fishmeal falls from 18.3%
          to 9.2% or 0.9% of the feed. Oil falls from 10.9% to 5.5% or 0.5%. The equilibrium tables assume the largest
          reduction, fishing reform and access to profitable sites.
        </p>
        <p>
          <a href={supplement + '#page=35'}>Demand growth</a> uses 9.8 billion people and $28,484 income per person. The
          study treats wild catch, finfish, bivalves and inland foods as separate markets or as perfect substitutes. The
          sea total adds the three rounded marine rows only.
        </p>
        <p>
          ≈ marks our readings of the published curves, rounded to the nearest million tonnes. Lines connect sampled
          prices outside the shaded gap. At $3,200/t the printed line itself spans most of the finfish scale. The
          original-feed figure adds the paper’s 1.4 Mt gain to its rounded 6.8 Mt baseline.
        </p>
        <p>
          The authors model global supply. The <a href="#rights">Norwegian permit auctions</a> and{' '}
          <a href="#farm-costs">grower surveys</a> above cover local operating conditions and enter none of these
          figures. <a href={supplement + '#page=8'}>Price inputs</a> · <a href={paper + '#Sec6'}>Methods</a> ·{' '}
          <a href="https://doi.org/10.25349/D96G6H">Research archive</a>
        </p>
      </details>
    </section>
  )
}
