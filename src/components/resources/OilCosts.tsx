import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import { fuelSources as sources, type Hydrocarbons } from '../../model/resources/fuels.ts'
import { dollars, param, replace } from '../../model/resources/format.ts'

const names = [
  'All responses',
  'Permian · all',
  'Large firms',
  'Small firms',
  'Permian · Midland',
  'Eagle Ford',
  'Permian · Delaware',
  'Other US shale',
  'Other US nonshale',
  'Other Permian',
]
const studies = [
  { condition: 'Cold production · horizontal wells', rate: 15 },
  { condition: 'Widespread thermal recovery', rate: 45 },
  { condition: 'Further recovery methods at scale', rate: 70 },
]
const years = Array.from({ length: 11 }, (_, i) => 2026 - i)
export function OilCosts({ reports }: { reports: Hydrocarbons['dallas'] }) {
  const [year, setYear] = useState(() => (years.includes(Number(param('survey'))) ? Number(param('survey')) : 2026))
  const ranking = useRanking('drill')
  const index = year - 2016
  const records = reports
    .map((r, i) => ({ name: names[i], operate: r.operate[index], drill: r.drill[index], area: r.area }))
    .filter((r) => r.drill != null || r.operate != null)
  const rows = ranking.sort(records, { area: (r) => r.name, operate: (r) => r.operate, drill: (r) => r.drill })
  return (
    <section className="res-chapter" id="drilling">
      <div className="res-head">
        <h2>Operating a well and drilling a new one</h2>
        <select
          aria-label="Dallas Fed survey year"
          value={year}
          onChange={(event) => {
            const survey = Number(event.target.value)
            setYear(survey)
            replace({ survey })
          }}
        >
          {years.map((n) => (
            <option key={n} value={n}>
              Q1 {n}
            </option>
          ))}
        </select>
      </div>
      <p className="sub">
        Dallas Fed survey · Average West Texas Intermediate price firms say they need · US dollars per barrel
      </p>
      <div className="res-split">
        <div>
          <table className="res-table oil-price">
            <thead>
              <tr>
                <th>{ranking.heading('area', 'Area or firm', true)}</th>
                <th>{ranking.heading('operate', 'Operate')}</th>
                <th className="oil-price-scale">
                  <span>$0</span>
                  <span>$80</span>
                </th>
                <th>{ranking.heading('drill', 'Drill')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.area} className={r.name === 'All responses' ? 'fuel-selected' : ''}>
                  <th scope="row">{r.name}</th>
                  <td>
                    <a href={sources.prices}>{dollars(r.operate)}</a>
                  </td>
                  <td>
                    {r.drill != null && r.operate != null && (
                      <div className="oil-range" aria-hidden="true">
                        <i style={{ left: r.operate * 1.25 + '%', width: (r.drill - r.operate) * 1.25 + '%' }} />
                      </div>
                    )}
                  </td>
                  <td>
                    <a href={sources.prices}>{dollars(r.drill)}</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="res-foot">
            Operating cost for an existing well and the price needed to drill profitably. Firm and area groups overlap.{' '}
            <a href={sources.drilling}>2026 survey</a> · <a href={sources.prices}>2016–26 data</a>
          </p>
          {year === 2026 && (
            <p className="res-foot">
              Large firms produced at least <a href={sources.drilling}>10,000 barrels a day</a> in Q4 2025.
            </p>
          )}
        </div>
        <div>
          <h3>Venezuela · Orinoco heavy oil</h3>
          <p className="sub">
            Illustrative recovery at <a href={sources.heavy + '#page=2'}>1,300 billion barrels</a> in place
          </p>
          {studies.map(({ condition, rate }) => (
            <div key={rate} className="orinoco-recovery">
              <div className="res-line">
                <span>{condition}</span>
                <a href={sources.heavy + '#page=2'}>
                  {rate}% · {13 * rate} bn bbl
                </a>
              </div>
              <div aria-hidden="true">
                <i style={{ width: rate + '%' }} />
              </div>
            </div>
          ))}
          <p className="res-foot">
            Fixed median volume × the low, median and high recovery assumptions from{' '}
            <a href={sources.heavy}>USGS 2009</a>. USGS combined six approaches for its own mean of{' '}
            <a href={sources.heavy}>513 billion technically recoverable barrels</a>. Neither calculation tests
            profitability.
          </p>
        </div>
      </div>
    </section>
  )
}
