import { AtlasContents } from '../AtlasContents.tsx'
import TableScroll from './TableScroll.tsx'
import { lazy, useState } from 'react'
import { AtlasMap, type Mark } from '../AtlasMap.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import { published } from '../../model/atlas-sections.ts'
import { registerPlaces } from '../../model/society/registers.ts'
import { annualMigrationLink, societyParams, partnerContext } from '../../model/society/links.ts'
import { useRanking } from '../useRanking.tsx'
import { figure, share } from '../../model/society/figures.ts'
import {
  basis,
  countryStock,
  internationalStock,
  numberOf,
  pairStock,
  reportedPartners,
  reportedTotal,
  stockArchives,
  stockFigure,
  stockScale,
  stockSources,
  tradeSelection,
  valueOf,
  type Measurement,
  type Scope,
  type StockAtlas,
  type StockProfile,
  type StockPartner,
  type Unit,
} from '../../model/society/migration.ts'
import { yearIn } from '../../model/society/population.ts'
import { useData, useQuery, updateQuery } from './useData.ts'
import { Series, Waiting } from './Series.tsx'
import Ranking from './Ranking.tsx'
import Nearby from './Nearby.tsx'
import './society.css'
import './migration.css'

const Registers = lazy(() => import('./Registers.tsx'))
const Births = lazy(() => import('./Births.tsx'))
const Flows = lazy(() => import('./Flows.tsx'))
const Outcomes = lazy(() => import('./Outcomes.tsx'))
const Protection = lazy(() => import('./Protection.tsx'))
const Displacement = lazy(() => import('./Displacement.tsx'))
const SameOrigin = lazy(() => import('./SameOrigin.tsx'))

const chooseYear = (year: number) => updateQuery({ year, referenceYear: null })
const choosePartner = (partner: string) => updateQuery({ partner })

type View = DeskProps & {
  atlas: StockAtlas
  profile: StockProfile
  partner: string
  trade: string
  index: number
  name: string
  peer: string
  year: number
  scope: Scope
  unit: Unit
  rows: StockPartner[]
  names: Map<string, string>
}

function StockValue({
  cell,
  href,
  unit = 'people',
  full = false,
}: {
  cell: Measurement
  href: string
  unit?: Unit
  full?: boolean
}) {
  const value = valueOf({ cell, unit })
  return value == null ? (
    <span title="No separate figure">—</span>
  ) : (
    <a href={href} title={numberOf({ cell })}>
      {stockFigure(value, unit, full)}
    </a>
  )
}

function Direction({
  origin,
  destination,
  cell,
  year,
}: {
  origin: string
  destination: string
  cell: Measurement
  year: number
}) {
  return (
    <section className="migration-direction">
      <h3>
        {origin} → {destination}
      </h3>
      {cell.count == null ? (
        <p className="sub">No separate estimate for {year}.</p>
      ) : (
        <>
          <p>
            <b>
              <StockValue cell={cell} full href={stockSources.pairs} />
            </b>{' '}
            people
            {cell.count > 0 && cell.female != null && (
              <>
                {' '}
                ·{' '}
                <a href={stockSources.pairs} title={figure({ value: cell.female }) + ' female'}>
                  {stockFigure(share({ count: cell.female, total: cell.count }), 'share')} female
                </a>
              </>
            )}
          </p>
          <p>
            <StockValue cell={cell} unit="share" href={stockSources.destinations} /> of{' '}
            <a href={stockSources.destinations}>{figure({ value: cell.population })}</a> residents
          </p>
          <p className="soc-caption">{basis({ code: cell.basis })}</p>
        </>
      )}
    </section>
  )
}

function Pair({ view }: { view: View }) {
  const { id, partner, names, name, peer, year, scope } = view
  const linked = societyParams({ from: 'migration', to: 'relations', id, countries: view.countries, query: useQuery() })
  if (!linked.has('year')) linked.set('year', String(year))
  const pair = pairStock(view)
  const local = <Direction origin={peer} destination={name} cell={pair.origins} year={year} />
  const abroad = <Direction origin={name} destination={peer} cell={pair.destinations} year={year} />
  const pairUrl = '?country=' + id + '&partner=' + partner + view.trade
  return (
    <aside className="migration-pair">
      <div className="soc-row">
        <b>1 July {year}</b>
        <button type="button" className="migration-back" onClick={() => choosePartner('')}>
          All partners
        </button>
      </div>
      {scope === 'origins' ? (
        <>
          {local}
          {abroad}
        </>
      ) : (
        <>
          {abroad}
          {local}
        </>
      )}
      {names.has(partner) && (
        <p className="migration-links">
          <a href={'/economy/' + pairUrl}>Trade →</a>
          {published.includes('relations') && (
            <a href={'/societies/relations/?country=' + id + '&' + linked.toString()}>Alliances and treaties →</a>
          )}
          <button
            type="button"
            className="migration-back"
            onClick={() => {
              view.choose(partner)
              choosePartner(id)
            }}
          >
            Open {peer} →
          </button>
        </p>
      )}
      {!names.has(partner) && <p className="soc-caption">The UN lists this entry outside the atlas map.</p>}
    </aside>
  )
}

function StockMap({ view }: { view: View }) {
  const { countries, id, partner, scope, atlas, unit, year, index, name, rows, choose } = view
  const [preview, show] = useState<string>()
  const world = scope === 'global'
  const links = new Map(rows.map((r) => [r.id, r]))
  const scale = stockScale({ scope, unit })
  const local = countryStock(view)
  const marks: Mark[] = countries.map((country) => {
    const cell = world ? countryStock({ atlas, id: country.id, index }).origins : links.get(country.id)?.[scope]
    return {
      ...country,
      value: cell && valueOf({ cell, unit }),
      label: !world && country.id === id ? 'Selected country' : stockFigure(cell && valueOf({ cell, unit }), unit),
      detail:
        cell?.count != null ? numberOf({ cell }) : !world && country.id === id ? undefined : 'No separate estimate',
    }
  })
  const points = marks.filter((m) => m.value != null && m.value > 0).sort((a, b) => b.value! - a.value!)
  const origin = marks.find((m) => m.id === id)
  const pick = (code: string) => (world ? choose(code) : choosePartner(code === id || code === partner ? '' : code))
  const who =
    scope === 'origins'
      ? 'Origins in ' + name
      : scope === 'destinations'
        ? 'Destinations from ' + name
        : 'All destinations'
  const complete = countries.filter((c) => atlas.places[c.id]?.residents[index] != null).length
  const title = world ? 'Migrant population' : who
  return (
    <section id="stocks">
      <div className="soc-row migration-heading">
        <h2>International migrants</h2>
        <div className="migration-tools">
          <select
            aria-label="Migration map"
            value={scope}
            onChange={(e) => {
              const next = e.target.value
              show(undefined)
              updateQuery({ scope: next, partner: next === 'global' ? null : partner })
            }}
          >
            <option value="origins">Origins in {name}</option>
            <option value="destinations">Destinations from {name}</option>
            <option value="global">All destinations</option>
          </select>
          <select aria-label="Migration map units" value={unit} onChange={(e) => updateQuery({ unit: e.target.value })}>
            <option value="people">People</option>
            <option value="share">% of destination</option>
          </select>
          <select
            aria-label="Migration estimate year"
            value={year}
            onChange={(e) => chooseYear(Number(e.target.value))}
          >
            {atlas.years
              .slice()
              .reverse()
              .map((yr) => (
                <option key={yr}>{yr}</option>
              ))}
          </select>
        </div>
      </div>
      <p className="sub">
        <a href={internationalStock}>UN DESA</a> · Residents on 1 July {year} ·{' '}
        {world ? complete + ' of ' + countries.length + ' countries and areas' : 'Origin → residence'}
      </p>
      {local.origins.count == null ? (
        <p className="sub">
          No separate UN migrant stock estimate for {name}. Choose another country on the world map.
        </p>
      ) : (
        <div className="migration-totals">
          <span>
            In {name}{' '}
            <b>
              <StockValue cell={local.origins} href={stockSources.destinations} full />
            </b>{' '}
            · <StockValue cell={local.origins} href={stockSources.destinations} unit="share" /> of residents
          </span>
          <span>
            From {name} abroad{' '}
            <b>
              <StockValue cell={local.destinations} href={stockSources.origins} full />
            </b>
          </span>
          <small>
            {basis({ code: local.origins.basis })} in {name}
          </small>
        </div>
      )}
      <div className="duo soc-map">
        <div>
          <AtlasMap
            marks={marks}
            chosen={world ? id : partner}
            origin={world ? undefined : origin}
            connections={world ? undefined : points.slice(0, 6)}
            direction={world ? undefined : scope === 'origins' ? 'imports' : 'exports'}
            scale={scale}
            title={title + ', ' + year}
            interactive
            preview={preview}
            onPick={pick}
          />
          <p className="soc-caption">
            {world ? (
              <button type="button" className="migration-back" onClick={() => updateQuery({ scope: 'origins' })}>
                Origins in {name} →
              </button>
            ) : partner ? (
              <>
                {view.name} · {view.peer} · {year}
              </>
            ) : (
              <>Largest {Math.min(points.length, 6)} mapped links · Choose a country to isolate the pair</>
            )}
            {' · '}
            <a href="#stock-method">Definitions</a>
            {' · '}
            <a href={world ? stockArchives.destinations : stockArchives.pairs}>UN workbook · OWID archive ↓</a>
            {world && (
              <>
                {' '}
                · World <a href={stockSources.destinations}>{figure({ value: atlas.places.WLD.residents[index] })}</a>
              </>
            )}
          </p>
        </div>
        <div>
          {!world && (
            <select
              className="migration-picker"
              aria-label="Migration partner"
              value={partner}
              onChange={(e) => choosePartner(e.target.value)}
            >
              <option value="">All partners</option>
              {countries
                .filter((c) => c.id !== id)
                .map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              {rows
                .filter((r) => !view.names.has(r.id))
                .map((r) => (
                  <option value={r.id} key={r.id}>
                    {r.name}
                  </option>
                ))}
            </select>
          )}
          {partner ? (
            <Pair view={view} />
          ) : (
            <Ranking
              caption={
                world
                  ? 'All origins · ' + scale.unit
                  : (scope === 'origins' ? 'Into ' : 'From ') + name + ' · ' + scale.unit
              }
              heading={world ? 'Residents' : scope === 'origins' ? 'Origins' : 'Destinations'}
              href={world ? stockSources.destinations : stockSources.pairs}
              scale={scale}
              rows={marks}
              chosen={world ? id : ''}
              onPick={pick}
              onPreview={show}
            />
          )}
        </div>
      </div>
    </section>
  )
}

function StockHistory({ view }: { view: View }) {
  const { atlas, name, peer, partner, year } = view
  const annual = annualMigrationLink({ id: view.id, countries: view.countries, year, query: useQuery() })
  const records = atlas.years.map((_, index) =>
    partner ? pairStock({ ...view, index }) : countryStock({ ...view, index }),
  )
  const unit = !partner && view.scope === 'destinations' ? 'people' : view.unit
  const lines = [
    {
      label: partner ? peer + ' → ' + name : 'In ' + name,
      href: partner ? stockSources.pairs : stockSources.destinations,
      values: records.map((r) => valueOf({ cell: r.origins, unit })),
    },
    {
      label: partner ? name + ' → ' + peer : 'From ' + name + ' abroad',
      href: partner ? stockSources.pairs : stockSources.origins,
      values: records.map((r) => valueOf({ cell: r.destinations, unit })),
    },
  ]
  if (!partner && unit === 'share') lines.pop()
  if (view.scope === 'destinations') lines.reverse()
  return (
    <section className="migration-history">
      <div className="soc-row">
        <h3>{partner ? name + ' & ' + peer : name} · 1990–2024</h3>
        <a href={annual}>Annual net migration · {Math.min(year, 2023)} →</a>
      </div>
      <Series
        years={atlas.years}
        lines={lines}
        year={year}
        select={chooseYear}
        title="International migrant stock"
        unit={unit === 'people' ? 'people' : '% of destination population'}
        format={(value, full) => stockFigure(value, unit, full)}
        zero
      />
      <p className="soc-caption">
        Each point counts residents. Annual arrivals count moves into the country. Net migration subtracts departures.
        Deaths and changes in coverage also affect the stock.
      </p>
    </section>
  )
}

function AllPartners({ view }: { view: View }) {
  const { name, year, partner, rows, scope, unit } = view
  const [term, find] = useState('')
  const params = useQuery()
  const context = partnerContext({ id: view.id, countries: view.countries, query: params })
  const regions = [...new Set(rows.map((r) => r.region).filter(Boolean))].sort()
  const region = regions.find((r) => r === params.get('region')) ?? ''
  const search = term.trim().toLowerCase()
  const shown = rows.filter(
    (r) => (!region || r.region === region) && (r.name + ' ' + r.id).toLowerCase().includes(search),
  )
  const ranking = useRanking((scope === 'destinations' ? 'away' : 'here') + (unit === 'share' ? 'Share' : ''))
  const sorted = ranking.sort(shown, {
    place: (r) => r.name,
    here: (r) => r.origins.count,
    hereShare: (r) => r.origins.percentage,
    away: (r) => r.destinations.count,
    awayShare: (r) => r.destinations.percentage,
  })
  const totals = (['origins', 'destinations'] as const).map((key) =>
    reportedTotal({ cells: shown.map((row) => row[key]) }),
  )
  return (
    <section id="partners">
      <div className="chapter">
        <h2>Reported pairs · {year}</h2>
        <div className="migration-tools">
          <input
            type="search"
            aria-label="Filter partner table"
            placeholder="Country or area"
            value={term}
            onChange={(e) => find(e.target.value)}
          />
          <select value={region} aria-label="Partner region" onChange={(e) => updateQuery({ region: e.target.value })}>
            <option value="">All regions</option>
            {regions.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>
      <p className="soc-caption">
        Shares use the population where people live · {shown.length} of {rows.length} entries ·{' '}
        <a href={stockSources.pairs}>UN pairs ↓</a> · <a href={stockSources.destinations}>Population ↓</a>
      </p>
      <TableScroll
        label="migration partner table"
        className="scroll migration-table"
        resetOn={term + region + ranking.key}
      >
        <table>
          <thead>
            <tr>
              <td />
              <th colSpan={2}>In {name}</th>
              <th colSpan={2}>From {name} abroad</th>
            </tr>
            <tr>
              <th>{ranking.heading('place', 'Partner', true)}</th>
              <th>{ranking.heading('here', 'People')}</th>
              <th>{ranking.heading('hereShare', 'Share')}</th>
              <th>{ranking.heading('away', 'People')}</th>
              <th>{ranking.heading('awayShare', 'Share')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.id} className={r.id === partner ? 'selected' : ''}>
                <th scope="row">
                  <a
                    href={
                      '?country=' +
                      view.id +
                      '&partner=' +
                      r.id +
                      '&year=' +
                      year +
                      '&scope=' +
                      (scope === 'destinations' ? 'destinations' : 'origins') +
                      '&unit=' +
                      unit +
                      context
                    }
                  >
                    {r.name}
                  </a>
                </th>
                <td>
                  <StockValue cell={r.origins} href={stockSources.pairs} full />
                </td>
                <td>
                  <StockValue cell={r.origins} unit="share" href={stockSources.destinations} />
                </td>
                <td>
                  <StockValue cell={r.destinations} href={stockSources.pairs} full />
                </td>
                <td>
                  <StockValue cell={r.destinations} unit="share" href={stockSources.destinations} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <p className="sub">No matches.</p>}
      </TableScroll>
      <p className="soc-caption">
        Sum of listed counts · {figure({ value: totals[0].total })} in {name}
        {totals[0].total != null && (
          <>
            {' '}
            (
            {stockFigure(
              share({ count: totals[0].total, total: view.atlas.places[view.id].population[view.index] }),
              'share',
            )}{' '}
            of residents)
          </>
        )}
        {' · '}
        {figure({ value: totals[1].total })} abroad. A dash means no separate estimate. “Other origins” is the UN
        remainder.
      </p>
    </section>
  )
}

function Notes({ view }: { view: View }) {
  const { name, peer, partner, id, atlas } = view
  return (
    <section>
      <div className="chapter">
        <h3>Coverage & sources</h3>
        <a href={internationalStock}>International Migrant Stock 2024 ↗</a>
      </div>
      <div className="migration-notes">
        {[id, partner]
          .filter((code) => code && code !== 'OTH')
          .map((code) => {
            const entry = atlas.places[code]
            return (
              <p key={code}>
                <b>{code === id ? name : peer}</b> · {basis({ code: entry?.basis })}. {entry?.boundary}{' '}
                {entry?.coverage}
              </p>
            )
          })}
        <p>
          UN DESA uses birthplace or foreign citizenship, depending on the destination. It adds refugee, asylum and
          other displacement records in the indicated estimates. Imputed figures fill gaps without national data.
        </p>
        <p>
          The 2024 edition reassessed 60 destinations and extrapolated the others from the 2020 edition. The arcs
          connect origins and residences, regardless of routes or date of arrival.
        </p>
        <p>
          UN DESA, Population Division · <a href="https://creativecommons.org/licenses/by/3.0/igo/">CC BY 3.0 IGO</a> ·
          Table 1 counts, Table 2 destination populations · Shares calculated here.
        </p>
        <p>
          Original workbooks · <a href={stockSources.pairs}>Pairs</a> ·{' '}
          <a href={stockSources.destinations}>Destinations</a> · <a href={stockSources.origins}>Origins</a>
        </p>
        <p>
          Our World in Data archive · <a href={stockArchives.pairs}>Pairs</a> ·{' '}
          <a href={stockArchives.destinations}>Destinations</a> · <a href={stockArchives.origins}>Origins</a>
        </p>
      </div>
    </section>
  )
}

function Stocks(desk: DeskProps) {
  const query = useQuery()
  const directory = useData<StockAtlas>('migration')
  const comparison = useData<StockProfile>('migration/' + desk.id)
  if (!directory.data || !comparison.data)
    return (
      <section id="stocks">
        <h2>Migrant stock</h2>
        <Waiting {...(!directory.data ? directory : comparison)} label="migration estimates" />
      </section>
    )
  const atlas = directory.data
  const profile = comparison.data
  const names = new Map(desk.countries.map((c) => [c.id, c.name]))
  const year = yearIn({ requested: query.get('year'), available: atlas.years })
  const index = atlas.years.indexOf(year)
  const hasData = atlas.places[desk.id]?.residents[index] != null
  const rows = reportedPartners({ atlas, profile, id: desk.id, index, names })
  const requested = query.get('scope')
  const scope =
    !hasData || requested === 'global' ? 'global' : requested === 'destinations' ? 'destinations' : 'origins'
  const choice = query.get('partner') ?? ''
  const partner =
    scope !== 'global' && choice !== desk.id && (names.has(choice) || rows.some((r) => r.id === choice)) ? choice : ''
  const view: View = {
    ...desk,
    atlas,
    profile,
    names,
    year,
    index,
    scope,
    rows,
    partner,
    trade: tradeSelection({ query }),
    unit: query.get('unit') === 'share' ? 'share' : 'people',
    name: names.get(desk.id) ?? desk.id,
    peer: names.get(partner) ?? atlas.places[partner]?.name ?? '',
  }
  return (
    <>
      <StockMap view={view} />
      {hasData && (
        <>
          <StockHistory view={view} />
          <AllPartners key={desk.id + scope + view.unit} view={view} />
        </>
      )}
      <details className="soc-notes" id="stock-method">
        <summary>UN migrant stock · Sources & definitions</summary>
        <Notes view={view} />
      </details>
    </>
  )
}

function focused(desk: DeskProps, anchor: string): DeskProps {
  return {
    ...desk,
    choose: (next: string) => {
      desk.choose(next)
      if (next === desk.id) return
      // Keep the selected lower map in view as the sections above it change height.
      history.replaceState(history.state, '', '#' + anchor)
      window.dispatchEvent(new Event('hashchange'))
    },
  }
}

export default function Migration(desk: DeskProps) {
  const covered = registerPlaces.includes(desk.id)
  const heading = covered ? 'Birthplace & citizenship' : 'European registers'
  const france = desk.id === 'FRA' ? ['france', 'france-areas', 'fr-origins', 'fr-family'] : []
  return (
    <div className="soc-data">
      <AtlasContents label="Migration figures">
        <a href="#stocks">Migrant stock</a>
        <a href="#flows">Annual migration</a>
        <a href="#refugees">Refugees & asylum</a>
        <a href="#displacement">Internal displacement</a>
        <a href="#registers">{heading}</a>
        <a href="#births">Births</a>
        <a href="#outcomes">Work & education</a>
        <a href="#same-origin">The same origin</a>
      </AtlasContents>
      <Stocks {...desk} />
      <Nearby ids={['flows', 'moves-method']} title="Annual migration">
        <Flows {...focused(desk, 'flows')} />
      </Nearby>
      <Nearby ids={['refugees']} title="Refugees & asylum">
        <Protection {...focused(desk, 'refugees')} />
      </Nearby>
      <Nearby ids={['displacement']} title="Internal displacement">
        <Displacement {...focused(desk, 'displacement')} />
      </Nearby>
      <Nearby
        ids={['registers', 'euro-register', 'nordic-register', 'nordic-fertility', ...france]}
        title={heading}
        compact={!covered}
      >
        <Registers {...focused(desk, 'registers')} />
      </Nearby>
      <Nearby ids={['births', 'birth-method']} title="Births by mother’s birthplace">
        <Births {...focused(desk, 'births')} />
      </Nearby>
      <Nearby ids={['outcomes', 'work-method', 'compare-work', 'journeys']} title="Employment & education">
        <Outcomes {...focused(desk, 'outcomes')} />
      </Nearby>
      <Nearby ids={['same-origin']} title="The same origin, in different countries">
        <SameOrigin />
      </Nearby>
    </div>
  )
}
