import { useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { ResourceMap } from './Shared.tsx'
import { LosPelambres } from './LosPelambres.tsx'
import { AustralianAccess } from './AustralianAccess.tsx'
import { CopperMines } from './CopperMines.tsx'
import { Uranium } from './Uranium.tsx'
import { MineralTrade } from './MineralTrade.tsx'
import { Refining } from './Refining.tsx'
import { published } from '../../model/atlas-sections.ts'
import { mapScale } from '../../model/map-scale.ts'
import book from '../../data/atlas/resources/minerals.json'
import {
  annual,
  basis,
  chapterGroups,
  chapterNotes,
  commodityNames,
  comparable,
  measures,
  measureTitle,
  mineralLabel,
  mineralShare,
  mineralSource,
  minerals,
  observed,
  resourceNotes,
  sourceFile,
  usgs,
  type Measure,
  type Mineral,
  type MineralData,
  type Observation,
} from '../../model/resources/minerals.ts'
import { mass, param, share as updateSection, total, valid } from '../../model/resources/format.ts'
import './minerals.css'

const data: MineralData = book
const stockDefinition = usgs + '#page=221'
const primary: Partial<Record<Mineral, [string, string]>> = {
  copper: ['copper', 'Copper industry'],
  iron: ['steel', 'Steel'],
  bauxite: ['aluminium', 'Aluminium'],
  phosphate: ['fertilizers', 'Fertilizers'],
  potash: ['fertilizers', 'Fertilizers'],
  gypsum: ['cement', 'Cement'],
  lithium: ['batteries', 'Batteries'],
  cobalt: ['batteries', 'Batteries'],
  graphite: ['batteries', 'Batteries'],
}
function heading({ mineral, measure, year }: { mineral: Mineral; measure: Measure; year: number }) {
  return (
    measureTitle({ mineral, measure }) + (annual(measure) ? ' · ' + (year === 2025 ? '2025 estimate' : '2024') : '')
  )
}
function measureValue(value?: Observation) {
  return typeof value === 'number' ? total(value) + ' t' : undefined
}
type Selection = { mineral: Mineral; measure: Measure; year: number }
type Props = Selection & {
  id: string
  name: string
  view: (mineral: Mineral, measure: Measure, scroll?: boolean) => void
}

function MineralSummary({ id, name, mineral, measure, year, view }: Props) {
  const chapter = data[mineral]
  const source = mineralSource(chapter)
  const all = measures(mineral).map((item) => ({
    key: item,
    name: measureTitle({ mineral, measure: item }),
    ...comparable({ mineral, measure: item, id, chapter, year }),
  }))
  const ranking = useRanking('stage')
  const sorted = ranking.sort(all, {
    name: (r) => r.name,
    value: (r) => r.metric,
    world: (r) => (typeof r.world === 'number' ? r.world : undefined),
    share: (r) => r.share,
  })
  const subject = primary[mineral]
  const hasRow = all.some((r) => r.value != null)
  return (
    <div>
      <div className="res-line">
        <h3>
          {commodityNames[mineral]} · {name}
        </h3>
        {subject && <a href={'/industries/' + subject[0] + '/?country=' + id}>{subject[1]} →</a>}
      </div>
      <p className="sub">
        Stocks in tonnes · Output in tonnes/year · {year === 2025 ? '2025 estimates' : '2024 output'}
      </p>
      <div className="scroll res-table-wrap">
        <table className="res-table ore-levels">
          <thead>
            <tr>
              <th>{ranking.heading('name', 'Measure', true)}</th>
              <th>{ranking.heading('value', id)}</th>
              <th>{ranking.heading('world', 'World')}</th>
              <th>{ranking.heading('share', 'Share')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.key} className={row.key === measure ? 'selected' : ''}>
                <th scope="row">
                  <button type="button" aria-pressed={row.key === measure} onClick={() => view(mineral, row.key, true)}>
                    {row.name}
                  </button>
                </th>
                <td>
                  <a href={source} title={measureValue(row.value)}>
                    {mineralLabel(row.value)}
                  </a>
                </td>
                <td>
                  <a href={source} title={measureValue(row.world)}>
                    {mineralLabel(row.world)}
                  </a>
                </td>
                <td>
                  <a href={source}>{mineralShare(row.share)}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!hasRow && (
        <p className="res-foot">
          USGS lists no separate {commodityNames[mineral].toLowerCase()} row for {name}.
        </p>
      )}
      {resourceNotes[mineral] && (
        <p className="res-foot">
          <a href={source}>Resources</a> · {resourceNotes[mineral]}
        </p>
      )}
      {chapterNotes[mineral] && <p className="res-foot">{chapterNotes[mineral]}</p>}
      {all.some((r) => r.excludesUs) && <p className="res-foot">USGS excludes US mine output from the world total.</p>}
      <details>
        <summary>Reserves, production and reporting limits</summary>
        <p>
          <a href={stockDefinition}>USGS definitions</a> · Resources include material with prospects for future
          recovery. Reserves are the portion recoverable economically at the time of estimation. Prices, technology and
          new drilling can change the boundary. National definitions vary.
        </p>
        <p>
          Annual mine and refinery figures are flows. A stock divided by a year’s output cannot date exhaustion. USGS
          reports 2024 output and estimates 2025 output. The stock columns use its 2026 edition in either view.
        </p>
        <p>
          The map ranks only named countries with quantities. “In total” means the world figure includes an undisclosed
          national amount. “N/A” means unavailable. A dash means no separate entry or no comparable share. A zero is
          explicit in the source.
        </p>
        <p>
          Shares divide the country amount by the corresponding published world figure. USGS rounds totals. We omit
          shares when the world figure is a lower bound or qualitative. Tonnages can refer to ore, a mineral compound or
          contained metal.
        </p>
        <p>
          <a href={sourceFile}>USGS tables</a> · Checked against{' '}
          <a href={source}>Mineral Commodity Summaries 2026, May edition, PDF p. {chapter.page}</a>. The revised
          publication takes precedence.
        </p>
      </details>
    </div>
  )
}

function OtherMinerals({ id, name, mineral, year, view }: Props) {
  const ranking = useRanking('mine')
  const entries = minerals.flatMap((key) => {
    const chapter = data[key]
    if (!chapter.rows[id]) return []
    const pair = { mineral: key, chapter, id, year }
    const reserve = comparable({ ...pair, measure: 'reserve' })
    const flow: Measure = key === 'pgm' ? 'platinum' : 'mine'
    const mine = comparable({ ...pair, measure: flow })
    return [{ key, name: commodityNames[key], source: mineralSource(chapter), reserve, mine, flow }]
  })
  const ordered = ranking.sort(entries, {
    name: (r) => r.name,
    reserve: (r) => r.reserve.share,
    mine: (r) => r.mine.share,
  })
  const scale = Math.max(...entries.flatMap((r) => [r.reserve.share ?? 0, r.mine.share ?? 0]), 1)
  return (
    <div>
      <div className="res-line">
        <h3>{name} · Share of world total</h3>
        <a href={'/industries/critical-minerals/?country=' + id}>Critical minerals →</a>
      </div>
      {!ordered.length ? (
        <p className="sub">No separate entry in the {minerals.length} USGS chapters covered.</p>
      ) : (
        <>
          <p className="sub">
            {ordered.length} of {minerals.length} chapters · Mine output {year === 2025 ? '2025 estimate' : '2024'}
            {entries.some((r) => r.key === 'pgm') ? ' · Platinum only for PGM output' : ''}
          </p>
          <div className="scroll res-table-wrap ore-across" key={ranking.key + id}>
            <table className="res-table">
              <thead>
                <tr>
                  <th>{ranking.heading('name', 'Mineral', true)}</th>
                  <th>{ranking.heading('reserve', 'Reserves')}</th>
                  <th>{ranking.heading('mine', 'Mine output')}</th>
                </tr>
              </thead>
              <tbody>
                {ordered.map((row) => (
                  <tr key={row.key} className={row.key === mineral ? 'selected' : ''}>
                    <th scope="row">
                      <button
                        type="button"
                        aria-pressed={row.key === mineral}
                        onClick={() =>
                          view(
                            row.key,
                            row.mine.metric != null
                              ? row.flow
                              : row.reserve.metric != null
                                ? 'reserve'
                                : row.key === 'lithium'
                                  ? 'resource'
                                  : 'reserve',
                            true,
                          )
                        }
                      >
                        {row.name}
                      </button>
                    </th>
                    {(['reserve', 'mine'] as const).map((field) => {
                      const { share, value, world } = row[field]
                      return (
                        <td key={field}>
                          <a
                            className="ore-share"
                            href={row.source}
                            title={mineralLabel(value) + ' / ' + mineralLabel(world)}
                          >
                            <i aria-hidden>{share != null && <i style={{ width: (100 * share) / scale + '%' }} />}</i>
                            {mineralShare(share)}
                          </a>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {entries.some((r) => r.reserve.metric != null && r.reserve.share == null) && (
            <p className="res-foot">
              Shares require a numerical world total. Choose a mineral to see the reported tonnes.
            </p>
          )}
        </>
      )}
    </div>
  )
}

export default function Minerals(props: DeskProps) {
  const { countries, id } = props
  const [uranium, setUranium] = useState(() => param('mineral') === 'uranium')
  const [selection, set] = useState<Selection>(() => {
    const mineral = valid({ key: 'mineral', labels: commodityNames, fallback: 'copper' })
    const measure = measures(mineral).find((item) => item === param('measure')) ?? 'reserve'
    return { mineral, measure, year: param('period') === '2024' ? 2024 : 2025 }
  })
  const { mineral, measure, year } = selection
  const country = countries.find((c) => c.id === id)?.name ?? id
  const chapter = data[mineral]
  const source = mineralSource(chapter)
  const title = commodityNames[mineral] + ' · ' + heading(selection)
  const unit = annual(measure) ? 't/year' : 't'
  const record = (code: string, period = year) => observed({ row: chapter.rows[code], measure, year: period })
  const numeric = (code: string, period = year) => {
    const value = record(code, period)
    return typeof value === 'number' ? value : undefined
  }
  const scale = mapScale({
    values: countries.flatMap((c) => [numeric(c.id, 2024), numeric(c.id, 2025)].flatMap((v) => (v == null ? [] : [v]))),
    unit,
  })
  const share = (code: string) => comparable({ ...selection, chapter, id: code }).share
  const world = chapter.rows.WLD
  const global = observed({ row: world, measure, year })
  const detail = (code: string) => {
    const fraction = share(code)
    if (fraction != null) return mineralShare(fraction) + ' of world total'
    const value = record(code)
    if (typeof value === 'string') return mineralLabel(value)
    if (value != null) return basis(selection)
  }
  function view(next: Mineral | 'uranium', metric: Measure, scroll: boolean | 'refining' = false) {
    const changed = next !== (uranium ? 'uranium' : mineral)
    const reset: Record<string, null> = changed
      ? { goods: null, direction: null, auMineral: null, auState: null, auSurvey: null, auSite: null }
      : {}
    setUranium(next === 'uranium')
    if (next === 'uranium') {
      updateSection({
        section: 'mineral-map',
        values: { ...reset, mineral: next, cost: 130, measure: null, period: null },
      })
      return
    }
    const nextMeasure = !uranium && measures(next).includes(metric) ? metric : 'reserve'
    const focus = scroll === 'refining'
    const period = focus ? 2025 : year
    set({ mineral: next, measure: nextMeasure, year: period })
    updateSection({
      section: focus ? 'refining' : 'mineral-map',
      values: { mineral: next, measure: nextMeasure, ...reset, cost: null, ...(uranium || focus ? { period } : {}) },
    })
    if (scroll === true) document.getElementById('mineral-map')?.scrollIntoView({ block: 'start' })
  }
  const selector = (
    <select
      aria-label="Mineral"
      value={uranium ? 'uranium' : mineral}
      onChange={(e) => view(e.target.value as Mineral | 'uranium', measure)}
    >
      {Object.entries(chapterGroups).map(([label, group]) => (
        <optgroup key={label} label={label}>
          {group.map((k) => (
            <option key={k} value={k}>
              {commodityNames[k]}
            </option>
          ))}
        </optgroup>
      ))}
      <optgroup label="Nuclear fuel">
        <option value="uranium">Uranium</option>
      </optgroup>
    </select>
  )
  if (uranium)
    return (
      <div className="resources mineral-book">
        <Uranium {...props} selector={selector} />
        <AustralianAccess mineral="uranium" key="au-uranium" />
        <p className="res-rule ore-links">
          <a href={'/industries/nuclear/?country=' + id}>Nuclear industry →</a>
          <a href={'/planet/fuels/?country=' + id}>Fuel reserves & costs →</a>
          <a href={'/planet/energy/?country=' + id}>Energy potential →</a>
        </p>
      </div>
    )
  const profile = { ...selection, id, name: country, view }
  return (
    <div className="resources mineral-book">
      <section id="mineral-map">
        <div className="res-head">
          <div>
            <h2>Minerals</h2>
            {selector}
          </div>
          <div>
            <select
              aria-label="Mineral measure"
              value={measure}
              onChange={(e) => view(mineral, e.target.value as Measure)}
            >
              {measures(mineral).map((k) => (
                <option key={k} value={k}>
                  {measureTitle({ mineral, measure: k })}
                </option>
              ))}
            </select>
            {annual(measure) && (
              <select
                aria-label="Output year"
                value={year}
                onChange={(e) => {
                  const period = +e.target.value
                  set({ ...selection, year: period })
                  updateSection({ section: 'mineral-map', values: { period } })
                }}
              >
                <option value="2024">2024</option>
                <option value="2025">2025 estimate</option>
              </select>
            )}
          </div>
        </div>
        <p className="sub">
          {basis(selection)} ·{' '}
          {annual(measure)
            ? 'Tonnes per year'
            : measure === 'resource'
              ? 'Measured and indicated'
              : 'Economically recoverable at assessment'}{' '}
          · <a href={source}>USGS 2026</a> · World{' '}
          <a href={source} title={measureValue(global)}>
            {mineralLabel(global)}
          </a>
        </p>
        <ResourceMap
          {...props}
          title={title}
          unit={unit}
          column={annual(measure) ? 't/year' : 'Tonnes'}
          scale={scale}
          values={(code) => numeric(code)}
          label={(v) => mass(v)}
          source={source}
          detail={detail}
        >
          <p className="res-foot">
            {country} ·{' '}
            <a href={source} title={measureValue(record(id))}>
              {record(id) != null ? mineralLabel(record(id)) : 'No separate figure'}
            </a>
            {share(id) != null && ' · ' + mineralShare(share(id)) + ' of world total'}
          </p>
          <nav className="mineral-nav" aria-label="Mineral sections">
            <a href="#mineral-trade">{commodityNames[mineral]} trade ↓</a>
            <a href="#refining">Mining and refining ↓</a>
            <a href={mineral === 'copper' ? '#chile' : '/planet/minerals/?country=CHL&mineral=copper#chile'}>
              Chile · copper mines {mineral === 'copper' ? '↓' : '→'}
            </a>
            <a href="#australia">Australia · resource access ↓</a>
            <a href={'/planet/minerals/?country=' + id + '&mineral=uranium#mineral-map'}>Uranium costs →</a>
            {mineral === 'copper' && <a href="#pelambres">Los Pelambres · mill costs ↓</a>}
          </nav>
        </ResourceMap>
      </section>
      <section className="res-split res-rule">
        <MineralSummary {...profile} />
        <OtherMinerals {...profile} />
      </section>
      <MineralTrade {...props} mineral={mineral} key={mineral} />
      <Refining countries={countries} mineral={mineral} pick={(key) => view(key, 'mine', 'refining')} />
      {mineral === 'copper' && (
        <>
          <CopperMines />
          <LosPelambres />
        </>
      )}
      <AustralianAccess mineral={mineral} key={'au-' + mineral} />
      <p className="res-rule ore-links">
        <span>Fuel balances</span> <a href={'/industries/oil/?country=' + id}>Oil</a>
        <a href={'/industries/natural-gas/?country=' + id}>Natural gas</a>
        <a href={'/industries/coal/?country=' + id}>Coal</a>
        {published.includes('water') && <a href={'/planet/water/?country=' + id}>Freshwater →</a>}
        {published.includes('fuels') && <a href={'/planet/fuels/?country=' + id}>Fuel reserves & costs →</a>}
        {published.includes('energy') && <a href={'/planet/energy/?country=' + id}>Energy potential →</a>}
      </p>
    </div>
  )
}
