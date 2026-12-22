import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import {
  australiaQuery,
  ausSources as refs,
  coverage,
  readAustralia,
  reserveCoverage,
  resourceShares,
  viewAustralia,
  type Access,
  type AustralianView,
} from '../../model/resources/australia.ts'
import { commodityNames, type Mineral } from '../../model/resources/minerals.ts'
import { share as saveSection, total } from '../../model/resources/format.ts'
import source from '../../data/atlas/resources/australia.json'
import { AustralianSites } from './AustralianSites.tsx'
import './australia.css'

const items: Access[] = source.resources
const metals = [...items].sort((a, b) => a.name.localeCompare(b.name, 'en'))
const value = (n?: number | string | null) => (typeof n === 'string' ? n : total(n))
function percent(v?: number) {
  if (v == null) return '—'
  if (v > 0 && v < 0.1) return '<0.1%'
  if (v < 100 && v > 99.9) return '>99.9%'
  return Number(v.toFixed(1)) + '%'
}
const worldCode = (item: Access) => (Object.hasOwn(commodityNames, item.id) ? (item.id as Mineral) : undefined)
const table = (number: number) => refs.resources + '#table-' + number + '-section'
const observed = (item: Access) => coverage({ value: item.accessible, economic: item.economic })

function AccessProfile({ item }: { item: Access }) {
  const split = resourceShares(item)
  const world = worldCode(item)
  const figures = [
    ['Economic resources', item.economic, 3],
    ['Accessible', item.accessible, 3],
    ['Ore reserves', item.reserve, 2],
    ['Reserves at operating mines', item.operatingReserves, 1],
  ] as const
  return (
    <div className="au-profile">
      <div className="res-line">
        <h3>
          {item.name} · {item.unit}
        </h3>
        {world && <a href={'/planet/minerals/?country=AUS&mineral=' + world + '#mineral-map'}>World comparison →</a>}
      </div>
      <div className="au-measures">
        {figures.map(([label, number, sourceTable]) => {
          const width = coverage({ value: number, economic: item.economic })
          return (
            <a
              key={label}
              href={table(sourceTable)}
              title={number == null ? 'No separate figure' : label + ' · ' + total(number) + ' ' + item.unit}
            >
              <span>{label}</span>
              <i>{width != null && <b style={{ width: width + '%' }} />}</i>
              <strong>{value(number)}</strong>
            </a>
          )
        })}
      </div>
      <p className="res-foot">
        2025 mine output ·{' '}
        <a href={table(3)}>
          {value(item.production)}
          {item.production != null && ' ' + item.unit}
        </a>
        {item.operating != null && (
          <>
            {' '}
            ·{' '}
            <a href={table(1)}>
              {item.operating} operating {item.operating === 1 ? 'mine' : 'mines'}
            </a>
          </>
        )}
        {item.id === 'uranium' && (
          <>
            {' '}
            · <a href="/planet/minerals/?country=AUS&mineral=uranium#uranium">Recovery costs →</a>
          </>
        )}
        {world && (
          <>
            {' '}
            · <a href={'/planet/minerals/?country=AUS&mineral=' + world + '#mineral-trade'}>Trade →</a>
          </>
        )}
      </p>
      {split && (
        <div className="au-location">
          <strong>Where the economic resource sits</strong>
          <div className="au-band" aria-hidden="true">
            {Object.values(split).map((part, i) => (
              <i key={i} style={{ width: part + '%' }} />
            ))}
          </div>
          <div className="au-band-label">
            {(['Operating mines', 'Other mines', 'Other deposits'] as const).map((label, i) => (
              <a key={label} href={table(10)}>
                <b>{Object.values(split)[i]}%</b> {label}
              </a>
            ))}
          </div>
          <p className="res-foot">Other mines include projects under development and on care and maintenance.</p>
        </div>
      )}
      <div className="au-cost">
        <strong>Below the economic threshold · {item.unit}</strong>
        <dl>
          <div>
            <dt>Limited cost cut or price rise</dt>
            <dd>
              <a href={table(3)}>{value(item.limited)}</a>
            </dd>
          </div>
          <div>
            <dt>Major cost cut or price rise</dt>
            <dd>
              <a href={table(3)}>{value(item.major)}</a>
            </dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
function AccessOrder({ item, pick }: { item: Access; pick: (key: string) => void }) {
  const ranking = useRanking('active')
  const rows = ranking.sort(items, {
    name: (r) => r.name,
    access: observed,
    reserve: reserveCoverage,
    active: (r) => r.operatingShare,
    top: (r) => r.top10,
  })
  return (
    <div>
      <div className="res-line">
        <h3>Share of economic resources</h3>
        <a href={table(10)}>Tables 3, 10–12 ↗</a>
      </div>
      <div className="scroll res-table-wrap au-coverage" key={ranking.key}>
        <table className="res-table">
          <thead>
            <tr>
              <th>{ranking.heading('name', 'Mineral', true)}</th>
              <th title="Accessible for mining">{ranking.heading('access', 'Access')}</th>
              <th title="Ore reserves divided by economic resources">{ranking.heading('reserve', 'Reserve')}</th>
              <th title="Economic resources at operating mines">{ranking.heading('active', 'Active')}</th>
              <th title="Ten largest deposits">{ranking.heading('top', 'Top 10')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={r.id === item.id ? 'selected' : ''}>
                <th scope="row">
                  <button type="button" aria-pressed={item.id === r.id} onClick={() => pick(r.id)}>
                    {r.name}
                  </button>
                </th>
                {[observed(r), reserveCoverage(r), r.operatingShare, r.top10].map((v, i) => (
                  <td key={i}>
                    {v == null ? (
                      '—'
                    ) : (
                      <a
                        href={table([3, r.reserveShare != null ? 11 : 2, 10, 12][i])}
                        title={r.name + ' · ' + percent(v)}
                      >
                        {i === 2 && <i style={{ width: v + '%' }} />}
                        <span>{percent(v)}</span>
                      </a>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="res-foot">
        Active · resources at operating mines. Top 10 · resources in the ten largest deposits. Columns overlap.
      </p>
    </div>
  )
}
function AccessNotes({ item }: { item: Access }) {
  return (
    <details>
      <summary>Economic, accessible and reserved · {item.name}</summary>
      <div className="res-split">
        <div>
          <p>
            Geoscience Australia counts <a href={refs.guide}>economic demonstrated resources</a> where profitable
            extraction is established or reasonably expected under stated assumptions. They include reserves and most
            measured and indicated resources.
          </p>
          <p>
            Access excludes environmental restrictions, government policy limits and military land. An accessible
            resource can still lack permits or financing. Ore reserves require a viable mine plan. The four bars use one
            denominator. Do not add them.
          </p>
          <p>
            Subeconomic resources would require a price increase or a cost-saving advance. The survey distinguishes
            limited and major changes without assigning a break-even price.{' '}
            <a href={table(3)}>
              {value(item.inferred)} {item.unit}
            </a>{' '}
            of inferred resources have lower geological confidence and stay separate.
          </p>
        </div>
        <div>
          <h3>{item.name} · deposit counts</h3>
          <dl className="au-facts">
            {(
              [
                ['Deposits surveyed', item.deposits],
                ['With economic resources', item.edrDeposits],
                ['Mines with economic resources', item.allMines],
                ['Operating with economic resources', item.edrOperatingMines],
              ] as const
            ).map(([label, n], i) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  <a href={table(i === 0 || (i === 1 && item.deposits != null) ? 12 : 10)}>{total(n)}</a>
                </dd>
              </div>
            ))}
          </dl>
          <p>
            Mine counts at year end can differ from sites that produced during the year. A dash means no comparable
            figure. Zeroes and upper bounds retain the published precision.
          </p>
          <p>
            Coal and potash use recoverable amounts. Iron and phosphate use ore or rock mass. Rare earths use oxide
            mass. Titanium and the heavy mineral sands overlap. The USGS world tables use their own reserve definitions.
          </p>
        </div>
      </div>
    </details>
  )
}
function CostCases({ show }: { show: (metal: string, site: number) => void }) {
  return (
    <div className="res-split res-rule au-cases">
      <div>
        <div className="res-line">
          <h3>Nickel · suspended capacity</h3>
          <a href="#australian-sites" onClick={() => show('nickel', 1009)}>
            Mount Keith ↑
          </a>
        </div>
        <p className="sub">
          Western Australia Nickel · <a href={refs.bhp + '#page=35'}>BHP</a> · Years to June
        </p>
        <div className="scroll res-table-wrap">
          <table className="res-table">
            <thead>
              <tr>
                <th>Business unit</th>
                <th>2024</th>
                <th>2025</th>
                <th>2026</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Underlying EBITDA</th>
                {[302, 589, 255].map((n) => (
                  <td key={n}>
                    <a href={refs.bhp + '#page=35'}>−${n}m</a>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <p className="res-foot">
          US dollars · BHP cites <a href={refs.bhp + '#page=16'}>global oversupply</a>. Suspension covered{' '}
          <a href={refs.closure}>Mount Keith and Leinster, the smelter, refinery and West Musgrave development</a>. The
          figures cover the business, including the period before suspension in late 2024.
        </p>
      </div>
      <div>
        <div className="res-line">
          <h3>Lithium · processing costs</h3>
          <a href="#australian-sites" onClick={() => show('lithium', 615)}>
            Greenbushes ↑
          </a>
        </div>
        <p className="sub">
          Quarter ended September 2026 · <a href={refs.igo}>IGO joint venture</a>
        </p>
        <div className="scroll res-table-wrap">
          <table className="res-table">
            <thead>
              <tr>
                <th>Site</th>
                <th>Product</th>
                <th>Output</th>
                <th>A$/t</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Greenbushes</th>
                <td>Spodumene</td>
                <td>
                  <a href={refs.results + '#page=8'}>435 kt</a>
                </td>
                <td>
                  <a href={refs.results + '#page=8'}>418</a>
                </td>
              </tr>
              <tr>
                <th scope="row">Kwinana</th>
                <td>Li hydroxide</td>
                <td>
                  <a href={refs.results + '#page=9'}>918 t</a>
                </td>
                <td>
                  <a href={refs.results + '#page=9'}>33,677</a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="res-foot">
          IGO estimates · Mine cash cost per tonne of concentrate excludes royalties and off-site costs. Refinery
          conversion cost per tonne of hydroxide excludes concentrate purchases. Different products prevent adding these
          unit costs or calculating a recovery rate.
        </p>
      </div>
    </div>
  )
}

export function AustralianAccess({ mineral }: { mineral: Mineral | 'uranium' }) {
  const [view, set] = useState(() =>
    readAustralia({
      data: source,
      query: new URLSearchParams(typeof location === 'undefined' ? '' : location.search),
      mineral,
    }),
  )
  function update(next: AustralianView, section = 'australia') {
    set(next)
    saveSection({ section, values: australiaQuery(next.focus) })
  }
  function pick(metal: string, site?: number) {
    update(viewAustralia({ data: source, request: { metal, site } }), site == null ? 'australia' : 'australian-sites')
  }
  function select(change: Partial<AustralianView['focus']>) {
    update(viewAustralia({ data: source, request: { ...view.focus, ...change } }), 'australian-sites')
  }
  const { item, focus } = view
  return (
    <section id="australia" className="res-chapter au-access">
      <div className="res-head">
        <div>
          <h2>Mineral access · Australia</h2>
          <select aria-label="Australian commodity" value={item.id} onChange={(e) => pick(e.target.value)}>
            {metals.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </div>
        <a href="#australian-sites">Mine locations ↓</a>
      </div>
      <p className="sub">
        31 December 2025 · {items.length} commodities ·{' '}
        <a href={refs.resources}>Geoscience Australia, preliminary 2026 tables ↗</a>
      </p>
      <div className="res-split">
        <AccessProfile item={item} />
        <AccessOrder item={item} pick={pick} />
      </div>
      <AccessNotes item={item} />
      <AustralianSites view={view} select={select} key={item.id + focus.survey + focus.state} />
      <CostCases show={pick} />
      <p className="res-foot">
        © Commonwealth of Australia (Geoscience Australia) 2026 · <a href={refs.terms}>CC BY 4.0</a> · Selected national
        accounts, regrouped site records and projected coordinates.
      </p>
    </section>
  )
}
