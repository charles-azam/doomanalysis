import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import {
  areaMines,
  companyIndex,
  copperMap,
  copperQuery,
  copperSources as refs,
  cuYears,
  isPin,
  localFocus,
  locationSource,
  mineReport,
  producerSource,
  readCopper,
  waterIntake,
  type CopperView,
  type Mine,
  type Pin,
} from '../../model/resources/copper.ts'
import { amount, fraction, share as saveSection, total } from '../../model/resources/format.ts'
import data from '../../data/atlas/resources/copper.json'
import minerals from '../../data/atlas/resources/minerals.json'
import { mineralSource } from '../../model/resources/minerals.ts'
import { HistoryPlot } from './Shared.tsx'
import { CopperRoutes, MineReports } from './CopperRoutes.tsx'
import './copper.css'

const { national, regions } = data
const usgs = mineralSource(minerals.copper)
const operations: Mine[] = data.mines
type Props = { site: Mine; year: number }
type Mission = { pick: (site: Mine) => void; over: (site?: Mine) => void; zoom: (area?: number) => void }
type Study = Props & Mission & { area?: number; local: Mine[] }

function MiningBelt({ site, year, area, local, pick, over, zoom }: Study) {
  const offset = year - 2000
  const region = area == null ? undefined : regions[area]
  const { viewBox, span, bar } = copperMap({ box: region?.box })
  const active = site.region
  const subtotal = Math.round(local.reduce((sum, m) => sum + m.output[offset], 0) * 10) / 10
  const pins = local.filter(isPin).sort((a, b) => b.output[offset] - a.output[offset])
  const marker = (m: Pin) => Math.sqrt(m.output[offset] / 1000) * span * 0.087
  const unit = span / 138
  const source = year >= 2016 ? refs.pdf + '#page=17' : refs.series
  return (
    <div className={'cu-map' + (region ? ' cu-zoom' : '')}>
      <div className="cu-belt">
        <svg
          viewBox={viewBox}
          aria-label={
            'Copper production in ' +
            (region?.name ?? 'Chile') +
            ' in ' +
            year +
            '. All operations are selectable in the ranking.'
          }
          role="img"
        >
          {regions.map(
            (r, j) =>
              (area == null || area === j) && (
                <path
                  key={r.name}
                  className={j === active ? 'selected' : ''}
                  d={r.path}
                  onClick={() => zoom(area == null ? j : undefined)}
                >
                  <title>
                    {`${r.name} · ${amount(r.output[offset])} kt · ${area == null ? 'Zoom in' : 'All regions'}`}
                  </title>
                </path>
              ),
          )}
          {pins.map((m) => (
            <g
              key={m.id}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') over(m)
              }}
              onPointerLeave={() => over()}
              onClick={() => pick(m)}
              className={'cu-dot' + (site.id === m.id ? ' chosen' : '')}
            >
              <title>{`${m.name} · ${amount(m.output[offset])} kt`}</title>
              <circle cx={m.x} cy={m.y} r={Math.max(marker(m), 4 * unit)} fill="transparent" />
              {m.output[offset] > 0 && <circle cx={m.x} cy={m.y} r={marker(m)} className="cu-output" />}
              <circle cx={m.x} cy={m.y} r={1.5 * unit} className={m.output[offset] > 0 ? 'cu-centre' : 'cu-empty'} />
            </g>
          ))}
          {isPin(site) && (
            <circle className="cu-locator" cx={site.x} cy={site.y} r={Math.max(marker(site) + unit * 2.7, unit * 5)} />
          )}
        </svg>
        {!region && (
          <div className="cu-labels">
            {regions.map((r, i) => (
              <button
                key={r.name}
                type="button"
                className={active === i ? 'current' : ''}
                title={'Focus on ' + r.name}
                onClick={() => zoom(i)}
                style={{ top: [6, 16, 34, 55, 72, 83, 90, 97][i] + '%' }}
              >
                {r.name}
                <small>{amount(r.output[offset])} kt</small>
              </button>
            ))}
          </div>
        )}
        <div className="cu-scale">
          <span style={{ width: (100 * bar) / span + '%' }} />
          {bar} km
        </div>
      </div>
      {region && (
        <div className="cu-zoom-label">
          <button className="res-link" type="button" onClick={() => zoom()}>
            ← Chile
          </button>
          <a href={source}>
            {region.name} · {amount(region.output[offset])} kt
          </a>
          {subtotal !== region.output[offset] && (
            <span className="cu-subtotal">
              Mapped sites · <a href={refs.series}>{amount(subtotal)} kt</a>
            </span>
          )}
        </div>
      )}
    </div>
  )
}
function Ranking({ local, pick, over, site, year, selected }: Study & { selected: Mine }) {
  const ranking = useRanking('output')
  const i = year - 2000
  const delta = (m: Mine) => (i > 0 ? Math.round((m.output[i] - m.output[i - 1]) * 10) / 10 : undefined)
  const sorted = ranking.sort(local, {
    name: (m) => m.name,
    output: (m) => m.output[i],
    share: (m) => m.output[i],
    delta,
  })
  return (
    <div>
      <div className="scroll res-table-wrap cu-ranking" onPointerLeave={() => over()}>
        <table className="res-table">
          <thead>
            <tr>
              <th>{ranking.heading('name', 'Operation', true)}</th>
              <th>{ranking.heading('output', 'kt')}</th>
              <th>{ranking.heading('share', 'Chile')}</th>
              <th>{ranking.heading('delta', 'Δ kt')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((m) => {
              const difference = delta(m)
              const url = producerSource({ site: m, year })
              const v = m.output[i]
              return (
                <tr
                  key={m.id}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') over(m)
                  }}
                  className={site.id === m.id ? 'selected' : ''}
                >
                  <th scope="row">
                    <button type="button" onClick={() => pick(m)} aria-pressed={m.id === selected.id}>
                      {m.name}
                    </button>
                  </th>
                  <td>
                    <a href={url}>{amount(v)}</a>
                  </td>
                  <td>
                    <a href={url}>{fraction({ value: v, sum: national.output[i] })}</a>
                  </td>
                  <td>
                    <a href={i < 17 ? refs.series : url}>
                      {difference == null ? '—' : (difference > 0 ? '+' : '') + amount(difference)}
                    </a>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="res-foot">
        Δ from previous year · <a href={refs.series}>COCHILCO 2.3 ↗</a>
      </p>
    </div>
  )
}
function WaterSplit({ site, year }: Props) {
  const area = site.region == null ? undefined : regions[site.region]
  const row = area ?? national
  const i = year - 2000
  const share = (v: number | null, base: number | null) => fraction({ value: v, sum: base })
  const output = row.output[i]
  const { water, continental, desal, raw, sea } = waterIntake({ row, year })
  const flows = [continental, desal, raw]
  const product = year >= 2016 ? refs.pdf + '#page=17' : refs.series
  return (
    <div className="cu-local">
      <strong>
        {area ? area.name + ' region' : 'Chile'} · {year}
      </strong>
      <dl>
        <div>
          <dt>Mine output</dt>
          <dd>
            <a href={product}>{amount(output)} kt</a>
          </dd>
        </div>
        <div>
          <dt>Leached cathodes</dt>
          <dd>
            <a href={product} title={total(row.sx[i]) + ' kt'}>
              {share(row.sx[i], output)}
            </a>
          </dd>
        </div>
        <div>
          <dt>External water intake</dt>
          <dd>
            <a href={refs.series}>{water == null ? 'From 2015' : total(water) + ' L/s'}</a>
          </dd>
        </div>
        {water != null && (
          <div>
            <dt>From the sea</dt>
            <dd>
              <a href={refs.series} title={total(sea) + ' L/s'}>
                {share(sea, water)}
              </a>
            </dd>
          </div>
        )}
      </dl>
      {water != null && water > 0 && (
        <div className="cu-water">
          <div aria-hidden="true">
            {flows.map((n, j) => (
              <i key={j} style={{ width: ((n ?? 0) / water) * 100 + '%' }} />
            ))}
          </div>
          {['Continental', 'Desalinated', 'Raw sea'].map((l, j) => (
            <a href={refs.series} key={l} title={l + ' · ' + total(flows[j]) + ' L/s'}>
              {l} <b>{share(flows[j], water)}</b>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}

function Profile({ site, year, setYear }: { setYear: (n: number) => void } & Props) {
  const i = year - 2000
  const url = producerSource({ site, year })
  const cost = companyIndex({ costs: data.costs, site })
  const peak = Math.max(...site.output)
  const when = 2000 + site.output.indexOf(peak)
  return (
    <div className="cu-profile">
      <h3>{site.name}</h3>
      <div className="cu-readout">
        <a href={url}>{amount(site.output[i])} kt</a>
        <span>{fraction({ value: site.output[i], sum: national.output[i] })} of Chile</span>
      </div>
      <p className="res-foot">
        {site.division && 'Codelco · '}
        {isPin(site) ? (
          <a
            href={locationSource(site)}
            title={site.usgs ? 'USGS row ' + site.usgs + ' · ' + site.survey : 'SMA · reference site'}
          >
            {Math.abs(site.lat).toFixed(2)}°S {Math.abs(site.lon).toFixed(2)}°W ↗
          </a>
        ) : site.id === 'other' ? (
          'Remaining producers'
        ) : (
          'Group total'
        )}
      </p>
      <HistoryPlot
        values={site.output}
        start={2000}
        year={year}
        setYear={setYear}
        label={site.name + ' · annual copper output in kt'}
        className="cu-history"
      />
      <p className="res-foot">
        Peak ·{' '}
        <a href={producerSource({ site, year: when })}>
          {amount(peak)} kt in {when}
        </a>
        {mineReport(site.id) && (
          <>
            {' '}
            · <a href="#ore-grades">Ore grade ↓</a>
          </>
        )}
        {!mineReport(site.id) && cost && (
          <>
            {' '}
            · <a href="#cu-costs">{cost} costs ↓</a>
          </>
        )}
      </p>
      <WaterSplit year={year} site={site} />
    </div>
  )
}

export function CopperMines() {
  const [view, set] = useState(() =>
    readCopper({
      mines: operations,
      query: new URLSearchParams(typeof location === 'undefined' ? '' : location.search),
    }),
  )
  const [hover, over] = useState<Mine>()
  const { year, area } = view
  const local = areaMines({ mines: operations, area })
  const site = local.find((m) => m.id === view.mine)!
  function show(next: CopperView, section = 'chile') {
    over(undefined)
    set(next)
    saveSection({
      section,
      values: { ...copperQuery(next), ...(next.mine === view.mine ? {} : { cuReport: null, cuOperator: null }) },
    })
  }
  const setYear = (n: number, section?: string) => show({ ...view, year: n }, section)
  const pick = (m: Mine, section?: string) =>
    show({ ...view, mine: m.id, area: area === m.region ? area : undefined }, section)
  const zoom = (next?: number) => show(localFocus({ mines: operations, mine: site.id, year, area: next }))
  const active = hover ?? site
  const state = { site: active, local, pick, over, year, area, zoom }
  return (
    <>
      <section className="res-chapter" id="chile">
        <div className="res-head">
          <div>
            <h2>Copper mines · Chile</h2>
            <select
              aria-label="Chilean mining region"
              value={area ?? -1}
              onChange={(e) => zoom(+e.target.value < 0 ? undefined : +e.target.value)}
            >
              <option value={-1}>All regions</option>
              {regions.map((r, i) => (
                <option key={i} value={i}>
                  {r.name}
                </option>
              ))}
            </select>
            <select aria-label="Chilean mine output year" value={year} onChange={(e) => setYear(+e.target.value)}>
              {cuYears.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </div>
          <a href={refs.yearbook}>Chilean Copper Commission ↗</a>
        </div>
        <p className="sub">
          Circle area · Thousands of tonnes of copper in mine products ·{' '}
          <a href={refs.series}>Chile {amount(national.output[year - 2000])} kt</a> ·{' '}
          <a href="#copper-use">Power &amp; vehicles ↓</a>
        </p>
        <div className="cu-atlas">
          <div className="cu-cartogram">
            <MiningBelt {...state} />
            <Profile site={active} year={year} setYear={setYear} />
          </div>
          <Ranking {...state} selected={site} />
        </div>
        <details>
          <summary>Site coordinates, regional totals and changes in reporting</summary>
          <p>
            Chile’s <a href={refs.pdf + '#page=16'}>2025 yearbook</a> reports {amount(national.output[25])} kt. The
            global map retains the earlier{' '}
            <a href={usgs}>USGS estimate of {amount(minerals.copper.rows.CHL.mine / 1000)} kt</a> for comparability
            across countries.
          </p>
          <p>
            Annual copper content by operation comes from <a href={refs.series}>COCHILCO tables 2.1–2.3</a>. A zero
            means the operation has no volume assigned in that year. Codelco counts its divisions only. Through 2009,
            Chuquicamata reported sulphides from Radomiro Tomic. Centinela combines Esperanza and El Tesoro.
          </p>
          <p>
            Regional output is reported independently. The pins can omit producers or exceed the regional total. In{' '}
            <a href={refs.series}>Coquimbo in 2012</a>, mapped producers totalled 511.4 kt against the region’s 497.8
            kt. COCHILCO does not reconcile the difference in these two tables.
          </p>
          <p>
            <a href={refs.pdf + '#page=65'}>Water intake</a> covers reporting copper operations across each region
            from 2015. It excludes water recovered or recirculated on site. In <a href={refs.series}>table 6.1</a>,
            continental water includes surface water, groundwater and third-party supplies. Desalinated seawater
            can also come from a supplier. See <a href="#pelambres">Los Pelambres and Coquimbo ↓</a>.
          </p>
          <p>
            <a href={refs.sites}>USGS facility records from 2014–15</a> mark 31 reference sites. They include Río Blanco
            for <a href={refs.andina}>Andina</a>, the Inca workings for <a href={refs.inca}>Salvador</a> and Portales
            for <a href={refs.negro}>Cerro Negro</a>. Two sites use Chilean inspection coordinates,{' '}
            <a href={refs.kozan}>Atacama Kozán</a> and <a href={refs.pampa}>Pampa Camarones</a>. Las Cenizas and the
            residual group have no single pin. Small centre dots remain visible at zero.
          </p>
          <p>
            Eight mainland regions · <a href={refs.areas}>geoBoundaries, BCN and OCHA ROLAC</a> ·{' '}
            <a href={refs.terms}>CC BY 3.0 IGO</a>. Boundaries simplified in UTM 19S. Pins identify operations.
            Excavation sites can move.
          </p>
        </details>
      </section>
      <MineReports site={site} key={site.id} />
      <CopperRoutes
        site={site}
        year={year}
        pick={(m) => pick(m, 'copper-use')}
        setYear={(n) => setYear(n, 'copper-use')}
      />
    </>
  )
}
