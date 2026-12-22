import { useEffect, useState } from 'react'
import { anto, oreCase, waterDuty } from '../../model/resources/minerals.ts'
import { amount, dollars, fraction, param, share, total } from '../../model/resources/format.ts'
import { copperSources, pelambresWater } from '../../model/resources/copper.ts'
import book from '../../data/atlas/resources/copper.json'
import { useRanking } from '../useRanking.tsx'
import { Tailings } from './Tailings.tsx'
import { project } from '../../model/resources/pelambres.ts'
const update = anto.current + '#page=4'
const plan = anto.report + '#page=39'
const waterProject = anto.report + '#page=38'
const water = pelambresWater({ book })
const intake = copperSources.pdf + '#page=65'
const coefficients = anto.commission + '#page=31'
const observations = [
  { label: 'Mill feed', unit: 'kt/day', dp: 1, values: [185.6, 172.5, 169.6, 165.6] },
  { label: 'Copper grade', unit: '%', dp: 2, values: [0.55, 0.54, 0.54, 0.54] },
  { label: 'Recovery', unit: '%', dp: 1, values: [88.8, 90, 89.7, 91.1] },
  { label: 'Payable Cu', unit: 'kt', dp: 1, values: [319.6, 295.3, 216.2, 213.1] },
  { label: 'Cash cost', unit: '$/lb', dp: 2, values: [2.09, 2.21, 2.23, 2.53] },
  { label: 'After credits', unit: '$/lb', dp: 2, values: [1.27, 0.82, 0.88, 0.86] },
]
const times = ['2024', '2025', '’25', '’26']
const samples = [0.3, 0.4, 0.5, 0.54, 0.6]
const recoveries = [85, 90, 95]
const tariffs = [25, 50, 100, 150]
function useQuantity({ key, values, initial }: { key: string; values: number[]; initial: number }) {
  const [value, setValue] = useState(() => values.find((v) => String(v) === param(key)) ?? initial)
  function apply(next: number) {
    setValue(next)
    share({ section: 'pelambres', values: { [key]: next } })
  }
  return [value, apply] as const
}
function GradeSensitivity() {
  const ranking = useRanking('grade')
  const [recovery, set] = useQuantity({ key: 'recovery', values: recoveries, initial: 90 })
  const rows = samples.map((grade) => ({ grade, ...oreCase({ grade, recovery }) }))
  const ordered = ranking.sort(rows, { grade: (r) => r.grade, ore: (r) => r.tonnes, required: (r) => r.throughput })
  const capacity = project.proposedMean
  const max = Math.max(rows[0].throughput, capacity)
  const threshold = (rows[0].reference * 10000) / (capacity * 1000 * recovery)
  return (
    <div>
      <div className="res-line">
        <h3>Ore needed at lower grades</h3>
        <select value={recovery} onChange={(e) => set(+e.target.value)} aria-label="Illustrative copper recovery">
          {recoveries.map((n) => (
            <option key={n} value={n}>
              {n}% recovery
            </option>
          ))}
        </select>
      </div>
      <p className="sub">Hold recovered copper at {amount(rows[0].reference)} t/day · Illustrative</p>
      <table className="res-table ore-table">
        <thead>
          <tr>
            <th>{ranking.heading('grade', 'Grade')}</th>
            <th>{ranking.heading('ore', 'Ore per t Cu')}</th>
            <th colSpan={2}>{ranking.heading('required', 'Mill feed · kt/day')}</th>
          </tr>
        </thead>
        <tbody>
          {ordered.map((row) => (
            <tr key={row.grade} className={row.grade === 0.54 ? 'selected' : ''}>
              <th scope="row">{row.grade.toFixed(2)}%</th>
              <td>{Math.round(row.tonnes)} t</td>
              <td className="ore-cell">
                <div>
                  <i style={{ width: (100 * row.throughput) / max + '%' }} />
                  <span style={{ left: (100 * capacity) / max + '%' }} />
                </div>
              </td>
              <td>{row.throughput.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="res-foot">
        <i className="ore-rule" /> <a href={plan}>205 kt/day average under study</a> · At {recovery}% recovery the mill
        would need about <b>{threshold.toFixed(3)}% copper</b> to match the reference.
      </p>
      <details>
        <summary>Grade, recovery and copper output</summary>
        <p>
          One tonne of recovered copper requires 1 ÷ (grade × recovery) tonnes of ore. At 0.50% grade and 90% recovery
          that is 1 ÷ (0.005 × 0.90) ≈ 222 t. At 0.30% grade it rises to 370 t.
        </p>
        <p>
          The reference uses <a href={anto.actual}>2025 operating averages</a>. Multiplying 172,500 t/day × 0.0054 ×
          0.90 gives 838.35 t/day at the mill. The chart varies grade and recovery to preserve that result. Reported
          payable output excludes <a href={anto.report + '#page=265'}>metallurgical deductions</a>. Timing and rounding
          also matter. For example, <a href={update}>Q3 2026 output</a> includes an inventory drawdown.
        </p>
        <p>
          Harder ore can reduce mill throughput. Power, cash cost and water per tonne can all change independently. The
          operator’s proposal also requires more tailings storage.
        </p>
      </details>
    </div>
  )
}
function WaterCost() {
  const [price, set] = useQuantity({ key: 'power', values: tariffs, initial: 50 })
  const flow = water.plant.capacity
  const lift = 1000
  const distance = 61
  const duty = waterDuty({ litresPerSecond: flow, lift, distance, price })
  const portion = (kwh: number) => (duty.m3 * kwh) / 1e6
  return (
    <div>
      <div className="res-line">
        <h3>Power at {flow} L/s</h3>
        <select aria-label="Illustrative power price" value={price} onChange={(e) => set(+e.target.value)}>
          {tariffs.map((n) => (
            <option key={n} value={n}>
              US${n}/MWh
            </option>
          ))}
        </select>
      </div>
      <p className="sub">
        Illustrative · Coast to El Mauro · <a href={anto.design}>2016 design</a>
      </p>
      <dl className="ore-energy">
        {[
          ['Desalination', duty.desal],
          ['First pumping stage', duty.pump],
          ['Combined', duty.pump + duty.desal],
        ].map(([label, v]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <a href={coefficients}>{amount(+v)} kWh/m³</a>
            </dd>
            <dd>{amount(portion(+v))} GWh/yr</dd>
          </div>
        ))}
      </dl>
      <p className="res-foot">
        At design flow for 365 days, desalinating {amount(duty.m3 / 1e6)} million m³ and pumping it to the first
        reservoir would cost <b>{dollars(duty.electricity)}</b> in electricity.
      </p>
      <details>
        <summary>Power calculation and excluded costs</summary>
        <p>
          The calculation assumes uninterrupted flow at rated capacity. It uses no metered deliveries.{' '}
          {flow} L/s × 86,400 s/day × 365 days ÷ 1,000 L/m³ = {total(duty.m3)} m³.{' '}
          <a href={coefficients}>Cochilco’s model</a> uses 3.27 kWh/m³ for desalination. Its pumping term is 0.004696 ×{' '}
          {lift} m + 0.001592 × {distance} km = {duty.pump.toFixed(3)} kWh/m³. Multiplying annual power use by ${price}
          /MWh gives the displayed cost.
        </p>
        <p>
          The <a href={anto.design}>original design</a> lifts water about 1,000 m over 61 km.{' '}
          <a href={anto.equipment}>Bechtel</a> describes a 65 km system. The example uses the design geometry and
          national coefficients. It excludes the second lift to the mill, plant and pipeline capital, maintenance,
          downtime and brine handling. Site electricity bills remain unknown.
        </p>
      </details>
    </div>
  )
}

export function LosPelambres() {
  const { year, region, plant, mineSeaPercent } = water
  useEffect(() => {
    if (location.hash === '#pelambres') document.getElementById('pelambres')?.scrollIntoView()
  }, [])
  return (
    <section id="pelambres" className="res-chapter ore-study">
      <div className="res-head">
        <h2>Los Pelambres · Chile</h2>
        <a href={anto.company}>Antofagasta Minerals ↗</a>
      </div>
      <p className="sub">
        Copper concentrate · Coquimbo ·{' '}
        <a href={anto.report + '#page=24'}>Maintenance, harder rock and lower grades cut 2025 production</a>.
      </p>
      <div className="res-split">
        <div>
          <h3>Mine operations</h3>
          <div className="scroll res-table-wrap">
            <table className="res-table ore-actual">
              <thead>
                <tr>
                  <th></th>
                  <th colSpan={2}>
                    <a href={anto.actual}>Full year</a>
                  </th>
                  <th colSpan={2}>
                    <a href={update}>Jan–Sep</a>
                  </th>
                </tr>
                <tr>
                  <th></th>
                  {times.map((t) => (
                    <th key={t} scope="col">
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {observations.map((r) => (
                  <tr key={r.label}>
                    <th scope="row">
                      {r.label} <small>{r.unit}</small>
                    </th>
                    {r.values.map((n, i) => (
                      <td key={i}>
                        <a href={i < 2 ? anto.actual : update}>{n.toFixed(r.dp)}</a>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="res-foot">
            In 2025 COCHILCO recorded <a href={copperSources.pdf + '#page=19'}>305.9 kt contained</a>. The operator
            reported <a href={anto.water.split('#')[0] + '#page=66'}>295.3 kt payable</a> after{' '}
            <a href={anto.report + '#page=265'}>metallurgical deductions</a>.{' '}
            <a href={anto.report + '#page=24'}>Gold and molybdenum credits</a> lower net cash costs. Capital spending is
            separate.
          </p>
        </div>
        <GradeSensitivity />
      </div>
      <div className="res-split res-rule">
        <div>
          <h3>Water and investment</h3>
          <dl className="ore-facts">
            <div>
              <dt>Plant · {year}</dt>
              <dd>
                Antofagasta reports its <a href={anto.water}>{plant.capacity}&nbsp;L/s desalination plant</a> ran at
                full capacity.
              </dd>
            </div>
            <div>
              <dt>Mine · {year}</dt>
              <dd>
                Seawater supplied <a href={anto.report + '#page=55'}>{mineSeaPercent}% of withdrawals</a> at Los
                Pelambres.
              </dd>
            </div>
            <div>
              <dt>{region.name}</dt>
              <dd>
                In {year}, copper operations reported <a href={copperSources.series}>{amount(region.desal)}&nbsp;L/s</a>{' '}
                of desalinated seawater,{' '}
                <a href={intake}>
                  {fraction({ value: region.desal, sum: region.water })} of their {total(region.water)}&nbsp;L/s intake
                </a>.
              </dd>
            </div>
            <div>
              <dt>Q3 2026</dt>
              <dd>
                <a href={anto.current + '#page=2'}>Hydraulic tests began on the lower concentrate pipeline</a>.
                The desalination expansion was in pre-commissioning.
              </dd>
            </div>
            <div>
              <dt>2027 target</dt>
              <dd>
                <a href={anto.water}>{plant.target}&nbsp;L/s</a> of desalination capacity. Antofagasta budgets{' '}
                <a href={waterProject}>about $1B each</a> for the expansion and for the pipeline and enclosures.
              </dd>
            </div>
            <div>
              <dt>Under study</dt>
              <dd>
                <a href={plan}>205 kt/day</a> milling option, pit extension and{' '}
                <a href="#tailings">more tailings storage ↓</a>
              </dd>
            </div>
          </dl>
          <details>
            <summary>Plant capacity, mine withdrawals and regional intake</summary>
            <p>
              COCHILCO’s <a href={intake}>regional survey</a> counts water entering copper operations from outside.
              It excludes internal recirculation. In <a href={copperSources.series}>table 6.1</a>, Coquimbo reported{' '}
              {total(region.continental)}&nbsp;L/s of continental water and {total(region.raw)}&nbsp;L/s of untreated
              seawater. Mines can produce or buy desalinated water.
            </p>
            <p>
              The survey gives no flow from the <a href={anto.report + '#page=54'}>Los Vilos plant</a> to the mine.
              Subtracting regional intake from plant capacity cannot identify sales, losses or downtime.
            </p>
            <p>
              Across Chilean copper mines, <a href={anto.forecast + '#page=2'}>COCHILCO projects seawater demand</a>{' '}
              rising from 7.5&nbsp;m³/s in 2024 to 13.9&nbsp;m³/s in 2034, including untreated water.
            </p>
          </details>
        </div>
        <WaterCost />
      </div>
      <Tailings />
    </section>
  )
}
