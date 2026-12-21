import { useState } from 'react'
import { paper, supplement } from '../../model/resources/oceans.ts'
import { amount } from '../../model/resources/format.ts'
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
const values = [
  { name: 'Wild fisheries', base: 49.44, flat: 50.6, growth: 57.03, high: 57.41 },
  { name: 'Farmed finfish', base: 6.77, flat: 7.67, growth: 13.98, high: 27.94 },
  { name: 'Farmed bivalves', base: 2.86, flat: 3.85, growth: 9.07, high: 17.61 },
]
type Case = 'base' | 'flat' | 'growth' | 'high'
const headings: Record<Case, string> = { base: 'Base', flat: 'Unchanged', growth: 'Growth', high: 'Double' }
const columns = Object.keys(headings) as Case[]
const totals = columns.map((key) => values.reduce((sum, row) => sum + row[key], 0))
const source = paper + '#Fig3'
function CurvePlot({ scenario }: { scenario: (typeof cases)[number] }) {
  const { label, keys, ref, range, source: before, top } = scenario
  const price = curves[keys[0]].map(([x]) => x)
  const original = price.indexOf(ref)
  const [pinned, pin] = useState(original)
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
            {keys.map((key, i) => (
              <path
                key={key}
                d={curves[key].map(([x, y], j) => (j ? 'L' : 'M') + at(x) + ' ' + height(y)).join('')}
                stroke={palette[i]}
                fill="none"
                strokeWidth="1.8"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                strokeDasharray={i === 2 ? '5 3' : undefined}
              />
            ))}
          </svg>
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
    </div>
  )
}
export function SeaSupply() {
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
          <h3>How much could sell</h3>
          <p className="sub">
            Annual edible output in Mt under three levels of demand · <a href={supplement + '#page=37'}>Table S13</a>
          </p>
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
                        <a href={supplement + '#page=37'}>{row[key].toFixed(2)}</a>
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="total">
                  <th scope="row">Sea total</th>
                  {totals.map((v) => (
                    <td key={v}>
                      <a href={supplement + '#page=37'}>{v.toFixed(2)}</a>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div className="sea-economics">
          <h3>Feed, price and demand</h3>
          <p>
            At the study’s <a href={supplement + '#page=8'}>$4,408/t</a>, cutting fishmeal and fish oil requirements by{' '}
            <a href={source}>95%</a> raises potential finfish supply to <a href={paper}>174.5 Mt</a>. At the price
            buyers would pay under demand growth, the model sells <a href={supplement + '#page=37'}>13.98 Mt</a>.
          </p>
          <p className="res-foot">
            All three demand cases assume that feed change, fishing reform and access to suitable sites. “Double” means
            twice projected 2050 demand. The base is the study’s historical estimate.
          </p>
        </div>
      </div>
      <details>
        <summary>Prices, estimated readings and limits</summary>
        <p>
          Prices use the study’s historical US$ per tonne, with separate bases for wild catch, finfish farms and bivalve
          farms. Wild fishing pressure follows the study baseline where fishing is profitable. Maximum sustainable yield
          ignores profitability. Sea farms open at profitable, ecologically suitable sites, using salmon and mussel
          production models.
        </p>
        <p>
          ≈ marks our readings of the published curves, rounded to the nearest million tonnes. Lines connect sampled
          prices. Small price differences move the finfish model sharply around $3,200. Use the arrow keys to inspect
          close samples. The original-feed figure adds the paper’s 1.4 Mt gain to its rounded 6.8 Mt baseline.
        </p>
        <p>
          The cases concern the world as a whole. Ports, licensing, financing and actual site expansion would need local
          study. <a href={supplement + '#page=8'}>Price inputs</a> · <a href={paper + '#Sec6'}>Methods</a> ·{' '}
          <a href="https://doi.org/10.25349/D96G6H">Research archive</a>
        </p>
      </details>
    </section>
  )
}
