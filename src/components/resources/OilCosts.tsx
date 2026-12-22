import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import { fuelSources as sources, type Hydrocarbons } from '../../model/resources/fuels.ts'
import { dollars, param, share as saveSection } from '../../model/resources/format.ts'

import { firstSurvey, reportedPrices, releases } from '../../model/resources/wells.ts'

function Spread({ release }: { release: (typeof releases)[number] }) {
  const ranking = useRanking('drillCount')
  const rows = ranking.sort(release.rows, {
    area: (r) => r.name,
    operateCount: (r) => r.operate.n,
    drillCount: (r) => r.drill.n,
    operate: (r) => r.operate.max - r.operate.min,
    drill: (r) => r.drill.max - r.drill.min,
  })
  return (
    <details>
      <summary>Range of replies by area · Q1 {release.year}</summary>
      <div className="scroll res-table-wrap">
        <table className="res-table well-responses">
          <thead>
            <tr>
              <th></th>
              <th colSpan={2}>Operate</th>
              <th colSpan={2}>New well</th>
            </tr>
            <tr>
              <th>{ranking.heading('area', 'Area', true)}</th>
              <th>{ranking.heading('operateCount', 'N')}</th>
              <th>{ranking.heading('operate', 'Range')}</th>
              <th>{ranking.heading('drillCount', 'N')}</th>
              <th>{ranking.heading('drill', 'Range')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <th scope="row">{row.name}</th>
                {[row.operate, row.drill].flatMap((q, i) => [
                  <td key={'n' + i}>
                    <a href={release.source}>{q.n}</a>
                  </td>,
                  <td key={'r' + i}>
                    <a href={release.source}>
                      {dollars(q.min)}–{dollars(q.max)}
                    </a>
                  </td>,
                ])}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        <a href={release.source}>Dallas Fed · Special Questions 1 and 2 ↓</a>. N counts area replies. Ranges span the
        lowest and highest replies. Click Range to sort by width.
      </p>
      {rows.some((r) => r.operate.n < 5 || r.drill.n < 5) && (
        <p>The original survey includes groups with just four responses.</p>
      )}
    </details>
  )
}
const studies = [
  { condition: 'Cold production · horizontal wells', rate: 15 },
  { condition: 'Widespread thermal recovery', rate: 45 },
  { condition: 'Further recovery methods at scale', rate: 70 },
]
const years = Array.from({ length: 11 }, (_, i) => 2026 - i)
export function OilCosts({ reports }: { reports: Hydrocarbons['dallas'] }) {
  const [year, setYear] = useState(() => (years.includes(Number(param('survey'))) ? Number(param('survey')) : 2026))
  const ranking = useRanking('drill')
  const { prices, count, release } = reportedPrices({ reports, year })!
  const rows = ranking.sort(prices, { area: (r) => r.name, operate: (r) => r.operate, drill: (r) => r.drill })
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
            saveSection({ section: 'drilling', values: { survey } })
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
                <tr key={r.name} className={r.name === 'All responses' ? 'fuel-selected' : ''}>
                  <th scope="row">{r.name}</th>
                  <td>
                    {r.operate == null ? (
                      '—'
                    ) : (
                      <a href={r.source}>
                        {dollars(r.operate)}
                        {year === 2016 && r.name === 'All responses' ? '*' : ''}
                      </a>
                    )}
                  </td>
                  <td>
                    {r.drill != null && r.operate != null && (
                      <div className="oil-range" aria-hidden="true">
                        <i style={{ left: r.operate * 1.25 + '%', width: (r.drill - r.operate) * 1.25 + '%' }} />
                      </div>
                    )}
                  </td>
                  <td>
                    {r.drill == null ? (
                      '—'
                    ) : (
                      <a href={r.source}>
                        {dollars(r.drill)}
                        {year === 2018 && r.name === 'Other US nonshale' ? '*' : ''}
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="res-foot">
            The survey asks about existing operating expenses and profitable drilling. Firms could answer for two areas.{' '}
            {count && release && (
              <>
                <a href={release.source}>
                  {count.operate} operating and {count.drill} drilling replies
                </a>{' '}
                across the listed areas.{' '}
              </>
            )}
            <a href={sources.prices}>2016–26 means ↓</a>
          </p>
          {year === 2016 && (
            <p className="res-foot">
              * The <a href={firstSurvey.source}>original release</a> reports $34 for the whole sample. The{' '}
              <a href={sources.prices}>historical series</a> reports $29. We use the original release.
            </p>
          )}
          {year === 2018 && release && (
            <p className="res-foot">
              * <a href={release.source}>34 nonshale replies</a> averaged $54.76 for new wells. The{' '}
              <a href={sources.prices}>historical series</a> gives $40.13 for both questions. We use the original
              release.
            </p>
          )}
          {year === 2026 && (
            <p className="res-foot">
              Large firms produced at least <a href={sources.drilling}>10,000 barrels a day</a> in Q4 2025.
            </p>
          )}
          {release && <Spread release={release} />}
        </div>
        <div id="orinoco">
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
