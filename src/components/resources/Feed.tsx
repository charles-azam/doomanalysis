import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import { HistoryPlot } from './Shared.tsx'
import { FeedInputs } from './FeedInputs.tsx'
import { fraction, mass, param, share, total } from '../../model/resources/format.ts'
import source from '../../data/atlas/resources/feed.json'
import costs from '../../data/atlas/resources/salmon-costs.json'

const { series, sources } = source
const { survey } = costs
const names = { salmon: 'Salmon', trout: 'Rainbow trout' }
type Fish = keyof typeof names
const first = 2005
function initial() {
  const y = Number(param('feedyear'))
  return Number.isInteger(y) && y >= first && y <= 2025 ? y : 2025
}
const kgToTonnes = (v: number) => (v === 0 ? '0' : v < 1000 ? total(v / 1000) : total(Math.round(v / 1000)))
function Areas() {
  const { sort, heading } = useRanking('salmon')
  const rows = sort(source.areas, {
    name: (r) => r.name,
    code: (r) => r.code || undefined,
    salmon: (r) => r.salmon,
    trout: (r) => r.trout,
  })
  return (
    <details>
      <summary>Reported feed by production area · 2025</summary>
      <table className="res-table">
        <thead>
          <tr>
            <th>{heading('name', 'Area', true)}</th>
            <th>{heading('salmon', 'Salmon · t')}</th>
            <th>{heading('trout', 'Trout · t')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.code}>
              <th scope="row">
                {row.code ? row.code + ' · ' : ''}
                {row.name}
              </th>
              <td>
                <a href={sources.areaCsv}>{kgToTonnes(row.salmon)}</a>
              </td>
              <td>
                <a href={sources.areaCsv}>{kgToTonnes(row.trout)}</a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        National feed totals by species agree across both <a href={sources.production}>production area</a> and{' '}
        <a href={sources.counties}>county</a> records in each month from 2018 to 2025. The{' '}
        <a href={sources.workbook}>2025 workbook</a> reports {total(source.combined)} t combined, {total(source.gap)} t
        below the sum of its two species columns. We keep those species separate.
      </p>
    </details>
  )
}
export function Feed() {
  const [fish, setFish] = useState<Fish>(() => (param('feed') === 'trout' ? 'trout' : 'salmon'))
  const [year, setYear] = useState(initial)
  const values = series[fish].map((v) => v / 1000)
  const report = costs.report + '#page=45'
  const { heading, sort } = useRanking('year')
  const rows = sort(
    survey.factor.map((factor, i) => ({ year: 2023 + i, factor, price: survey.unit[i], cost: costs.annual.Feed[i] })),
    { year: (r) => r.year, factor: (r) => r.factor, price: (r) => r.price, cost: (r) => r.cost },
  )
  return (
    <div id="feed" className="res-rule">
      <div className="res-split">
        <div>
          <div className="res-line">
            <h3>Feed at sea farms</h3>
            <select
              aria-label="Farmed species"
              value={fish}
              onChange={(event) => {
                const next = event.target.value as Fish
                setFish(next)
                share({ section: 'feed', values: { feed: next } })
              }}
            >
              {Object.entries(names).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <p className="sub">
            Norway · {year} · <a href={sources.csv}>{total(Math.round(values[year - first]))} tonnes</a>
          </p>
          <HistoryPlot
            values={values}
            start={first}
            year={year}
            setYear={(next) => {
              setYear(next)
              share({ section: 'feed', values: { feedyear: next } })
            }}
            label={names[fish] + ' feed used in Norwegian seawater farms'}
            format={mass}
          />
          <p className="res-foot">
            <a href="#feed-origins">Ingredient origins · 2020 survey ↓</a> ·{' '}
            <a href="#anchoveta">Peru · Export markets ↑</a>
          </p>
          <Areas />
        </div>
        <div>
          <div className="res-line">
            <h3>Feed per kg of fish</h3>
            <a href={report}>Survey · E.1.5–6</a>
          </div>
          <p className="sub">Salmon and rainbow trout · Whole fish produced</p>
          <table className="res-table">
            <thead>
              <tr>
                <th>{heading('year', 'Year')}</th>
                <th>{heading('factor', 'kg feed')}</th>
                <th>{heading('price', 'NOK/kg feed')}</th>
                <th>{heading('cost', 'NOK/kg fish')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.year}>
                  <th scope="row">{r.year}</th>
                  <td>
                    <a href={report}>{r.factor.toFixed(2)}</a>
                  </td>
                  <td>
                    <a href={report}>{r.price.toFixed(2)}</a>
                  </td>
                  <td>
                    <a href={report}>{r.cost.toFixed(2)}</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="res-foot">
            In 2025 feed accounted for{' '}
            <a href={report}>{fraction({ value: costs.annual.Feed[2], sum: costs.annual.Total[2] })}</a> of cost
            including slaughter and freight. The survey reports each average separately.
          </p>
          <details>
            <summary>How the survey counts production</summary>
            <p>
              <a href={costs.report + '#page=26'}>Feed used</a> equals purchases plus opening inventories less closing
              inventories. Output includes sales and changes in fish stocks, adjusting live biomass for newly stocked
              juveniles and converting to round weight. This survey uses different records from the national feed
              register.
            </p>
          </details>
        </div>
      </div>
      <FeedInputs />
    </div>
  )
}
