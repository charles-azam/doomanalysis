import { AtlasContents } from '../AtlasContents.tsx'
import { localMaps } from '../../model/atlas-period.ts'
import { useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { NationalMap } from './NationalMap.tsx'
import Series from './Series.tsx'
import { useJSON } from './useGrid.ts'
import { updateSearch } from '../../model/earth/field.ts'
import { datasetFile, quantity, series, type SeriesBook } from '../../model/earth/observations.ts'
import { longitudinal } from '../../model/earth/national.ts'
import {
  carbonSource as source,
  families,
  emissionLink,
  edgarAreas,
  emissionEdition as edition,
  chooseEmission,
  closestFootprint,
  contributions,
  gases,
  countryYears,
  sourcePath,
  type EmissionChoice,
  type Family,
  type GlobalCarbon,
} from '../../model/earth/carbon.ts'
import { GlobalBudget, Atmosphere, FluxMap } from './CarbonBudget.tsx'
import '../../styles/earth-carbon.css'

const colour = '#13685f',
  other = '#944e2d'
const fig = (x?: number) => quantity(x, 5)
const signed = (x?: number) => (x != null && x > 0 ? '+' : '') + fig(x)
type CountryProps = {
  data: SeriesBook
  selection: EmissionChoice
  name: string
  id: string
  pick: (k: string, y: number) => void
  map: (k: string, y: number) => void
}
function Comparison({ data, selection: { family, current, year, metric, years }, name, id, pick, map }: CountryProps) {
  const related = localMaps({ id, year, query: new URLSearchParams(location.search) })
  const order = useRanking('value')
  const rows = contributions({ data, year, family })
  const sorted = order.sort(rows, { name: (r) => r.name, value: (r) => r.value, share: (r) => r.share })
  const limit = Math.max(0, ...rows.map((r) => Math.abs(r.value ?? 0)))
  const land = family === 'land'
  const edgar = family === 'ch4' || family === 'n2o'
  const unit = family === 'ch4' ? 'kt CH₄' : family === 'n2o' ? 'kt N₂O' : 'Mt CO₂'
  const code = metric.code ?? current
  const relevant = Object.keys(data[code] ?? {})
    .map(Number)
    .filter((n) => n >= years.at(-1)!)
  const first = Math.min(...relevant, year, years[0] - 1)
  const values = (key: string) =>
    Array.from({ length: years[0] - first + 1 }, (_, i) =>
      longitudinal({ data, key, year: first + i, metric: land ? { ...metric, code: key } : metric }),
    )
  const chart = land
    ? ['landUse', 'BLUE', 'OSCAR', 'LUCE'].map((key, i) => ({
        label: key === 'landUse' ? 'Mean' : key,
        points: values(key),
        color: [colour, '#924225', '#526285', '#776830'][i],
        dashed: i > 0,
        href: source.change,
        digits: 3,
      }))
    : [{ label: metric.name, points: values(current), color: colour, href: emissionLink(current), digits: 3 }]
  const mixed =
    land && rows.some((r) => r.value != null && r.value > 0) && rows.some((r) => r.value != null && r.value < 0)
  return (
    <section id="by-source" className="earth-block">
      <header>
        <h2>
          {name} · {land ? 'Land-use change' : edgar ? 'Emissions by activity' : 'Fuels & industry'}
        </h2>
        <a href={emissionLink(code)}>
          {edgar ? 'EDGAR · IPCC 2006 groups' : land ? 'GCB · Land-use models' : 'Global Carbon Project'} ↗
        </a>
      </header>
      <p className="sub">
        {year} · {unit} ·{' '}
        {land
          ? 'Three national estimates and their mean'
          : edgar
            ? 'Gas mass · Share of the reporting area’s total'
            : 'Share of fossil & industrial emissions'}{' '}
        · Select a row to map it
      </p>
      <div className="carbon-pair">
        <div>
          {sorted.some((r) => r.value != null) ? (
            <div className="earth-scroll carbon-rows" tabIndex={0} role="region" aria-label="Emission sources">
              <table>
                <thead>
                  <tr>
                    <th>{order.heading('name', land ? 'Model' : edgar ? 'Activity' : 'Source', true)}</th>
                    <th aria-label="Relative magnitude" />
                    <th>{order.heading('value', unit)}</th>
                    {!land && <th>{order.heading('share', 'Share')}</th>}
                  </tr>
                </thead>
                <tbody>
                  {sorted.map(({ key, name: label, value, share }) => {
                    const path = sourcePath({ key, id, year })
                    return (
                      <tr key={key} className={key === code ? 'picked' : ''}>
                        <td>
                          <div className="carbon-activity">
                            <button
                              type="button"
                              onClick={() => map(key, year)}
                              title={String(edition.variables[key][0])}
                            >
                              {label}
                            </button>
                            {path && (
                              <a
                                href={path}
                                aria-label={label + ' · production and trade'}
                                title="Production and trade"
                              >
                                ↗
                              </a>
                            )}
                          </div>
                        </td>
                        <td>
                          {value != null && limit > 0 && (
                            <span className={'carbon-bar' + (land ? ' has-sign' : '')}>
                              <i
                                style={{
                                  width: (Math.abs(value) / limit) * (land ? 50 : 100) + '%',
                                  ...(value < 0 ? { right: '50%', background: other } : { left: land ? '50%' : 0 }),
                                }}
                              />
                            </span>
                          )}
                        </td>
                        <td>
                          {value == null ? (
                            '—'
                          ) : (
                            <a title={String(value)} href={emissionLink(key)}>
                              {fig(value)}
                            </a>
                          )}
                        </td>
                        {!land && (
                          <td>
                            {share == null ? (
                              '—'
                            ) : (
                              <button
                                type="button"
                                aria-label={'Map ' + label + ' share · ' + quantity(share, 4) + '%'}
                                title={
                                  fig(value) +
                                  ' ÷ ' +
                                  fig(data[family === 'co2' ? 'territorial' : family][year][0]) +
                                  ' × 100'
                                }
                                onClick={() => map(key + 'Share', year)}
                              >
                                {quantity(share)}%
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="sub">
              {id === 'MEX' && family === 'ch4' && year >= 2023
                ? 'EDGAR reports a negative solid-fuel entry. Only the published national total is shown for this year.'
                : 'No source breakdown for this country and year.'}
            </p>
          )}
          {land && (
            <p className="sub">
              Mean <a href={source.change}>{signed(data.landUse?.[year]?.[0])} Mt CO₂</a> ·{' '}
              {mixed
                ? 'The models disagree on the direction of the net flow.'
                : 'Negative values indicate net removal.'}
            </p>
          )}
          {edgar && edgarAreas[id] && (
            <p className="sub">
              <a href={source.report}>EDGAR</a> reports {name} together. Activity links open the selected country.
            </p>
          )}
          {edgar && (
            <p className="sub">
              Numbers open the source workbook. Percentages map the activity’s share. A dash means no estimate.
            </p>
          )}
        </div>
        <div>
          <Series
            selectOnClick
            title={name}
            unit={metric.unit}
            start={first}
            active={year}
            pick={(y) => pick(current, y)}
            axisZero
            lines={chart}
          />
          {family === 'co2' && (
            <>
              <p className="sub">
                The <a href={source.fossil}>territorial series</a> follows the producer. Historical figures can allocate
                a former state’s emissions to its successors.
              </p>
              <div className="earth-credit">
                <a href={'/industries/energy/?country=' + id + '#balance'}>Energy balance →</a>
                <a href={related('fuels')}>Fossil resources →</a>
                <a href={'/economy/?country=' + id}>Trade →</a>
              </div>
            </>
          )}
          {land && (
            <div className="earth-credit">
              <a href={related('forests') + '#inventory'}>Forest stock →</a>
              <a href={related('land') + '#land-account'}>Land use →</a>
            </div>
          )}
          {edgar && (
            <div className="earth-credit">
              <a href={'/industries/agriculture/?country=' + id}>Agriculture →</a>
              <a href={'/industries/fertilizers/?country=' + id}>Fertilizers →</a>
              <a href={related('fuels')}>Oil & gas →</a>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function Consumption({ data, name, id, selection: { year }, pick, map }: CountryProps) {
  const matched = closestFootprint({ data, year })
  const requested = year <= 2024 ? year : 2024
  const valid = matched === requested
  const inside = data.territorial?.[requested]?.[0],
    used = data.consumption?.[requested]?.[0],
    gap = data.gap?.[requested]?.[0],
    transfer = data.transfers?.[requested]?.[0]
  const differs = gap != null && transfer != null && Math.abs(transfer + gap) > 0.00001
  const f = (code: string) => series({ records: data, code, start: 1990, end: 2024 })
  return (
    <section className="earth-block" id="consumption">
      <header>
        <h2>{name} · Consumption & production</h2>
        <a href={source.footprint}>GCB 2026 · National accounts ↗</a>
      </header>
      <p className="sub">
        Fossil & industrial CO₂ · Final demand includes emissions embodied in imports and excludes exports · 1990–2024
      </p>
      {!data.consumption || year < 1990 ? (
        <p className="sub">
          {!data.consumption ? 'No consumption series for ' + name + '.' : 'Consumption estimates start in 1990.'}{' '}
          <a href={'?country=FRA&measure=consumption&year=2024#consumption'}>France · 2024 →</a>
        </p>
      ) : (
        <div className="carbon-pair">
          <Series
            selectOnClick
            title="Annual emissions"
            unit="Mt CO₂"
            start={1990}
            active={requested}
            pick={(y) => pick('consumption', y)}
            axisZero
            lines={[
              { label: 'Territory', color: colour, points: f('territorial'), href: source.fossil, digits: 2 },
              { label: 'Consumption', color: other, points: f('consumption'), href: source.footprint, digits: 2 },
            ]}
          />
          <div>
            <div className="carbon-list">
              <div>
                <h3>
                  {requested}
                  {year !== requested ? ' · Latest footprint year' : ''}
                </h3>
                <span>Mt CO₂</span>
              </div>
              <div>
                <button onClick={() => map('consumption', requested)}>Consumption</button>
                <a href={source.footprint}>{fig(used)}</a>
              </div>
              <div>
                <button onClick={() => map('territorial', requested)}>Territory</button>
                <a href={source.fossil}>{fig(inside)}</a>
              </div>
              <div>
                <button onClick={() => map('gap', requested)}>Consumption − territory</button>
                <a href={datasetFile('emissions', id)}>{signed(gap)}</a>
              </div>
            </div>
            {valid && inside != null && inside > 0 && gap != null && (
              <p className="sub">
                Difference relative to territorial emissions · {signed(gap)} ÷ {fig(inside)} × 100 ≈{' '}
                <a href={datasetFile('emissions', id)}>{signed((100 * gap) / inside)}%</a>
              </p>
            )}
            {!valid && (
              <p className="sub">
                {id === 'PAN' && [2006, 2008, 2016].includes(requested)
                  ? 'The workbook reports negative consumption in this year. This comparison is withheld.'
                  : 'No matched comparison in this year.'}
                {matched && (
                  <>
                    {' '}
                    <button type="button" onClick={() => pick('consumption', matched)}>
                      View {matched}
                    </button>
                  </>
                )}
              </p>
            )}
            {differs && (
              <p className="sub carbon-discrepancy">
                The <a href={source.footprint}>Emissions Transfers sheet</a> implies {signed(-transfer)} Mt CO₂ on the
                same sign convention. The chart subtracts the two published inventories.
              </p>
            )}
            <a href={'/economy/?country=' + id + '&flow=imports'}>Imports by trading partner →</a>
          </div>
        </div>
      )}
    </section>
  )
}

function Notes() {
  return (
    <details className="earth-block earth-method" id="emission-method">
      <summary>Definitions, discrepancies & source files</summary>
      <p>
        <a href={source.gcb}>Friedlingstein et al. · Global Carbon Budget 2026</a> · CO₂ from fuel use and industrial
        processes excludes land-use change. National totals exclude international aviation and shipping fuels. The
        global total includes both. Carbon mass × 3.664 gives CO₂ mass.
      </p>
      <p>
        <a href={source.fossil}>Andrew &amp; Peters · GCP fossil CO₂ 2026v11</a> ·{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Per-person values divide annual emissions
        in million tonnes by population in millions from 1950. Cumulative values require every year from 1990. A missing
        fuel stays blank. Earlier states can be partitioned using shares after separation.
      </p>
      <p>
        <a href="https://doi.org/10.5194/bg-9-3247-2012">Peters, Davis &amp; Andrew</a> · Consumption uses input–output
        estimates. In 53 country-years the difference between territory and consumption differs by over 1 Mt CO₂ from
        the <a href={source.footprint}>separate transfers sheet</a>. The comparison reverses that sheet’s sign and flags
        mismatches over 10 tonnes. Negative consumption readings for Panama in 2006, 2008 and 2016 are omitted.
      </p>
      <p>
        <a href={source.change}>Land-use change</a> · Mean of <a href="https://doi.org/10.1002/2014GB004997">BLUE</a>,{' '}
        <a href="https://doi.org/10.5194/bg-17-4075-2020">OSCAR</a> and{' '}
        <a href="https://doi.org/10.1016/j.oneear.2024.04.002">LUCE</a>. Estimates include regrowth and legacy
        emissions. The land sink in the global accounts is separate.
      </p>
      <p>
        © European Union 2026 · European Commission, JRC ·{' '}
        <a href={source.edgar}>EDGAR Community GHG Database, EDGAR_2026_GHG</a> with the IEA. Adapted{' '}
        <a href={source.ch4}>CH₄</a> and <a href={source.n2o}>N₂O</a> inventories under{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.{' '}
        <a href={source.report}>Crippa et al. (2026) · JRC147815</a>. Fossil and biogenic rows are summed within each
        IPCC code. One gigagram equals one kilotonne. Mexico’s 2023–25 methane totals include negative solid-fuel
        estimates. The activity breakdown is withheld for those years.
      </p>
      <p>
        The <a href={source.report}>EDGAR country table</a> combines six sets of territories in these maps. Each area
        appears once in the ranking. The export flag lists its members. Separately coded overseas territories keep their
        own records. Other unmatched historical units stay outside the rankings. The three gases use their own masses
        and cannot be added here. <a href="/atlas/earth/readme.txt">Units, sources & grid processing ↗</a>
      </p>
    </details>
  )
}
export default function Emissions(props: DeskProps) {
  const q = new URL(location.href).searchParams
  const [selection, select] = useState(() =>
    chooseEmission({ key: q.get('measure') ?? '', year: Number(q.get('year')) }),
  )
  const { id, countries } = props
  const { family, display, years, year, current } = selection
  const groups = family === 'ch4' || family === 'n2o' ? edgarAreas : undefined
  const reporter = groups?.[id]?.reporter ?? id
  const name = groups?.[id]?.name ?? countries.find((c) => c.id === id)?.name ?? id
  const reports = useJSON<SeriesBook>(
    Object.hasOwn(edition.original, reporter) ? datasetFile('emissions', reporter) : undefined,
  )
  const world = useJSON<GlobalCarbon>(source.world)
  function apply(next: EmissionChoice) {
    select(next)
    updateSearch({ measure: next.current, year: next.year })
  }
  function pick(key: string, at: number) {
    apply(chooseEmission({ key, year: at }))
  }
  const data = reports?.value
  const first = years[years.length - 1]
  function map(key: string, at: number) {
    pick(key, at)
    const url = new URL(location.href)
    url.hash = 'emissions-comparison'
    history.replaceState(null, '', url)
    const panel = document.getElementById('emissions-comparison')
    panel?.querySelector<HTMLSelectElement>('select[aria-label="Emissions measure"]')?.focus({ preventScroll: true })
    panel?.scrollIntoView({ block: 'start' })
  }
  const local = { selection, pick, map, name, id, data: data ?? {} }
  return (
    <div className="carbon">
      <AtlasContents label="Greenhouse gas accounts">
        <a href="#by-source">Sources</a>
        {family === 'co2' && Object.hasOwn(edition.original, id) && <a href="#consumption">Consumption</a>}
        <a href="#budget">World budget</a>
        <a href="#uptake">Land & ocean</a>
        <a href="#atmosphere">Atmosphere</a>
      </AtlasContents>
      <NationalMap
        {...props}
        title="Emissions"
        book="emissions"
        groups={groups}
        display={display}
        current={current}
        years={years}
        year={year}
        priorYear={year > first ? Math.max(first, year - 10) : undefined}
        series={data}
        showHistory={false}
        edition={edition}
        href={emissionLink}
        change={pick}
        groupTools={
          <select
            aria-label="Greenhouse gas inventory"
            value={family}
            onChange={(event) =>
              apply(countryYears({ family: event.target.value as Family, key: current, year, previous: family }))
            }
          >
            {gases.map((k) => (
              <option key={k} value={k}>
                {families[k]}
              </option>
            ))}
          </select>
        }
      />
      {data ? (
        <>
          <Comparison {...local} />
          {family === 'co2' && <Consumption {...local} />}
        </>
      ) : (
        <section id="by-source" className="earth-block">
          <p className="sub">
            {reports?.failed
              ? 'Country history unavailable.'
              : edition.original[id]
                ? 'Loading the country series…'
                : 'No matching national inventory for ' + name + '.'}
          </p>
        </section>
      )}
      {world?.value ? (
        <GlobalBudget data={world.value} />
      ) : (
        <p className="sub">{world?.failed ? 'World data unavailable.' : 'Loading the global budget…'}</p>
      )}
      <FluxMap {...props} />
      {world?.value && <Atmosphere data={world.value} />}
      <Notes />
    </div>
  )
}
