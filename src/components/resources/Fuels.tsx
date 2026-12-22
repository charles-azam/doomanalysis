import { lazy, useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { mapScale } from '../../model/map-scale.ts'
import { fraction, param, share as saveSection, total, valid } from '../../model/resources/format.ts'
import {
  annualUnit,
  coalNames,
  commodity,
  countryFuel,
  flowUnit,
  fuelIndustry,
  fuelNames,
  fuelSources as sources,
  fuelYear,
  fuelYears,
  metrics,
  normalizeFuel,
  reserveTotals,
  reserveUnit,
  seriesId,
  showFuel,
  startYear,
  type Fuel,
  type Hydrocarbons,
  type Metric,
  type ReserveFile,
  type ResourceView,
} from '../../model/resources/fuels.ts'
import raw from '../../data/atlas/resources/hydrocarbons.json'
import { ResourceMap, HistoryPlot, ProductTrade } from './Shared.tsx'
import { useFile } from './useFile.ts'
import { DeferredChapter } from './DeferredChart.tsx'
import { OilCosts } from './OilCosts.tsx'
import './fuels.css'

const PetroleumBasins = lazy(() => import('./PetroleumBasins.tsx').then((m) => ({ default: m.PetroleumBasins })))
const OffshoreFields = lazy(() => import('./OffshoreFields.tsx').then((m) => ({ default: m.OffshoreFields })))
const OffshoreCosts = lazy(() => import('./OffshoreCosts.tsx').then((m) => ({ default: m.OffshoreCosts })))
const data: Hydrocarbons = raw
const snapshot = '/atlas/resources/fuels/hydrocarbons.json'
const fuels = Object.keys(fuelNames) as Fuel[]
const coalTypes = Object.keys(coalNames) as (keyof typeof coalNames)[]
const scales = new Map(
  fuels.map((fuel) => [
    fuel,
    mapScale({
      values: Object.entries(data.eia[fuel]).flatMap(([code, series]) =>
        code === 'WLD' ? [] : series.filter((v): v is number => v != null),
      ),
      unit: flowUnit[fuel],
    }),
  ]),
)
const products = {
  oil: { '2709': 'Crude petroleum', '2710': 'Refined petroleum' },
  gas: { '2711': 'Petroleum gases incl. natural gas' },
  coal: { '2701': 'Coal', '2702': 'Lignite', '2704': 'Coke & semi-coke' },
}
function currentView() {
  return normalizeFuel({
    fuel: valid({ key: 'fuel', labels: fuelNames, fallback: 'oil' }),
    measure: (param('measure') ?? 'production') as Metric,
    year: Number(param('year')),
  })
}
function evidence({ fuel, measure }: ResourceView) {
  if (measure === 'shale') return sources.shale
  if (measure === 'reserves' && fuel !== 'coal') return sources.reserves
  return snapshot
}
function countryTitle({ fuel, measure, year }: ResourceView) {
  if (measure === 'shale')
    return 'Unproved ' + (fuel === 'oil' ? 'tight oil' : 'wet shale gas') + ' · Technical assessment · 2013–15'
  if (measure === 'reserves')
    return (fuel === 'coal' ? 'Coal reserves' : 'Proved ' + fuelNames[fuel].toLowerCase() + ' reserves') + ' · 2025'
  if (measure !== 'production') return coalNames[measure] + ' coal output · 2025'
  return commodity[fuel] + ' · ' + year
}
function DataCredit({ view, stocks }: { view: ResourceView; stocks?: ReserveFile | null }) {
  const { fuel, measure } = view
  if (measure === 'shale')
    return (
      <p className="res-foot">
        <a href={sources.shale}>EIA · Technically recoverable resources</a> · {Object.keys(data.shale).length} country
        assessments. Historical estimates include no allowance for production since assessment, economics or drilling
        restrictions.
      </p>
    )
  if (measure === 'reserves' && fuel !== 'coal') {
    const covered = stocks ? Object.values(stocks[fuel]).reduce((a, b) => a + b, 0) : undefined
    return (
      <p className="res-foot">
        <a href={sources.registry}>Global Registry of Fossil Fuels</a> · OPEC series ·{' '}
        <a href={sources.reserves}>Adapted data</a> under <a href={sources.license}>CC BY-SA 4.0</a>.{' '}
        {stocks ? (
          <>
            {Object.keys(stocks[fuel]).length} reports cover{' '}
            <a href={sources[fuel]}>{fraction({ value: covered, sum: reserveTotals[fuel] })} of the OPEC world total</a>
            . Unlisted countries are blank.
          </>
        ) : stocks === null ? (
          'Reserve data unavailable.'
        ) : (
          'Loading reserves…'
        )}
      </p>
    )
  }
  const key = measure === 'production' ? fuel : measure === 'reserves' ? 'coalRes' : measure
  return (
    <p className="res-foot">
      <a href={sources.browser}>US Energy Information Administration</a> ·{' '}
      <a href={sources.international}>INTL.{seriesId[key]}.A</a> · <a href={snapshot}>Atlas data</a>.{' '}
      {measure === 'reserves'
        ? 'The world total repeats the 2022 value through 2025. Reporting year can differ from survey year.'
        : measure === 'production'
          ? 'One scale for all years. Borders follow the present atlas.'
          : 'Output by EIA coal class, in million metric tonnes.'}
    </p>
  )
}
function CountryLedger({
  view,
  id,
  name,
  stocks,
  change,
}: {
  view: ResourceView
  id: string
  name: string
  stocks?: ReserveFile | null
  change: (next: ResourceView) => void
}) {
  const { fuel } = view
  function row(measure: Metric, label: string, unit: string) {
    const state = { fuel, measure, year: fuelYear }
    const value = countryFuel({ ...state, data, stocks, id })
    const href = measure === 'shale' ? data.shale[id]?.report : evidence(state)
    return (
      <div key={measure} className="fuel-ledger-row">
        <button type="button" className="res-link" onClick={() => change(state)} title="Show on map">
          {label}
        </button>
        {value != null ? (
          <a href={href} title={total(value) + ' ' + unit}>
            {showFuel(value)} {unit}
          </a>
        ) : (
          <span>{stocks === undefined && measure === 'reserves' ? '…' : '—'}</span>
        )}
      </div>
    )
  }
  return (
    <div className="fuel-ledger">
      <h3>{name}</h3>
      {row('production', 'Production · 2025', flowUnit[fuel])}
      {row('reserves', (fuel === 'coal' ? 'Reported' : 'Proved') + ' reserves · 2025', reserveUnit[fuel])}
      {fuel !== 'coal' &&
        row(
          'shale',
          (fuel === 'oil' ? 'Unproved tight oil' : 'Unproved wet shale gas') +
            (data.shale[id] ? ' · ' + data.shale[id].date.slice(0, 4) : ''),
          reserveUnit[fuel],
        )}
    </div>
  )
}
function ProductionPlot({
  view,
  change,
  id,
  name,
}: {
  view: ResourceView
  change: (view: ResourceView) => void
  id: string
  name: string
}) {
  const { fuel, year } = view
  const series = data.eia[fuel][id]
  const flow = series?.[year - startYear]
  const positive = series?.some((v) => v != null && v > 0)
  const world = data.eia[fuel].WLD[year - startYear]
  return (
    <div className="fuel-production">
      <div className="res-line">
        <h3>
          {name} · {year}
        </h3>
        <a href={snapshot}>{flow != null ? showFuel(flow) + ' ' + flowUnit[fuel] : 'No report'}</a>
      </div>
      {positive ? (
        <HistoryPlot
          start={startYear}
          year={year}
          values={series}
          setYear={(next) => change({ fuel, measure: 'production', year: next })}
          label={name + ' · ' + commodity[fuel]}
          format={showFuel}
        />
      ) : (
        <p className="sub">No positive output reported for {name} in this series.</p>
      )}
      {id !== 'WLD' && flow != null && world != null && world > 0 && (
        <p className="res-foot">
          <a href={snapshot}>{fraction({ value: flow, sum: world })}</a> of world output · {year}
        </p>
      )}
    </div>
  )
}
function NationalResources(props: DeskProps) {
  const { id, countries } = props
  const [view, setView] = useState<ResourceView>(currentView)
  const stocks = useFile<ReserveFile>(sources.reserves)
  const { fuel, measure, year } = view
  const name = countries.find((c) => c.id === id)?.name ?? id
  const production = measure === 'production'
  const shale = measure === 'shale'
  const reserves = measure === 'reserves'
  const unit = shale || reserves ? reserveUnit[fuel] : flowUnit[fuel]
  const description = countryTitle(view)
  const labels = metrics(fuel)
  const source = evidence(view)
  function change(next: ResourceView, section = 'fuel-map') {
    const normalized = normalizeFuel(next)
    saveSection({ section, values: normalized })
    setView(normalized)
  }
  function value(code: string) {
    return countryFuel({ ...view, data, stocks, id: code })
  }
  const world = shale ? undefined : reserves && fuel !== 'coal' ? reserveTotals[fuel] : value('WLD')
  return (
    <>
      <section id="fuel-map">
        <div className="res-head">
          <div>
            <h2>Fossil fuels</h2>
            <select
              value={fuel}
              aria-label="Fuel"
              onChange={(event) => change({ ...view, fuel: event.target.value as Fuel })}
            >
              {fuels.map((key) => (
                <option key={key} value={key}>
                  {fuelNames[key]}
                </option>
              ))}
            </select>
            <select
              value={measure}
              aria-label="Fuel measure"
              onChange={(event) => change({ ...view, measure: event.target.value as Metric })}
            >
              {Object.entries(labels).map(([key, title]) => (
                <option key={key} value={key}>
                  {title}
                </option>
              ))}
            </select>
            {production && (
              <select
                value={year}
                aria-label="Production year"
                onChange={(event) => change({ ...view, year: Number(event.target.value) })}
              >
                {fuelYears.map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            )}
          </div>
          <a href={'/industries/' + fuelIndustry[fuel] + '/?country=' + id}>
            {fuel === 'oil' ? 'Oil' : fuelNames[fuel]} industry →
          </a>
        </div>
        <div className="res-line">
          <p className="sub">
            {description} · {shale || reserves ? unit : annualUnit[fuel]}
          </p>
          {world != null && (
            <a href={reserves && fuel !== 'coal' ? sources[fuel] : source}>
              World {showFuel(world)} {unit}
            </a>
          )}
        </div>
        <ResourceMap
          {...props}
          title={description}
          values={value}
          source={source}
          sourceFor={(code) => (shale ? data.shale[code]?.report : undefined)}
          unit={unit}
          column={unit}
          scale={production ? scales.get(fuel) : undefined}
          label={(v) => showFuel(v) + ' ' + unit}
          detail={(code) =>
            shale
              ? data.shale[code]?.date
              : !reserves && world && value(code) != null
                ? fraction({ value: value(code), sum: world }) + ' of world output'
                : undefined
          }
        >
          <DataCredit view={view} stocks={stocks} />
          <nav aria-label="Oil and gas evidence" className="fuel-jumps">
            <a href="#fuel-output">History & trade</a>
            <a href="#basins">Geology</a>
            <a href="#norway">Norwegian fields</a>
            <a href="#offshore-cost">US shelf</a>
            <a href="#drilling">US drilling costs</a>
            <a href="#orinoco">Venezuela</a>
          </nav>
        </ResourceMap>
        <div className="res-split res-rule">
          <CountryLedger view={view} id={id} name={name} stocks={stocks} change={change} />
          <div>
            {fuel === 'oil' ? (
              <>
                <h3>Canada · two definitions</h3>
                <div className="fuel-ledger-row">
                  <span>Jan 2024 · including oil sands</span>
                  <a href={sources.oilSands}>163 bn bbl</a>
                </div>
                <div className="fuel-ledger-row">
                  <span>Dec 2023 · excluding oil sands</span>
                  <a href={sources.bulletin}>4.344 bn bbl</a>
                </div>
                <p className="res-foot">
                  Oil sands accounted for <a href={sources.oilSands}>97% of the EIA figure</a>. The OPEC series excludes
                  them.
                </p>
              </>
            ) : fuel === 'gas' ? (
              <>
                <h3>Gas volumes</h3>
                <div className="fuel-ledger-row">
                  <span>Reported production</span>
                  <a href={sources.international}>Dry gas</a>
                </div>
                <div className="fuel-ledger-row">
                  <span>Shale assessment</span>
                  <a href={sources.shale}>Wet gas</a>
                </div>
                <p className="res-foot">
                  Processing removes liquids. Wet gas and dry gas have different volumes. One trillion cubic feet equals
                  about 28.32 billion m³.
                </p>
              </>
            ) : (
              <>
                <h3>{name} · coal output in 2025</h3>
                <div className="fuel-grades">
                  {coalTypes.map((kind) => (
                    <div key={kind} className="fuel-ledger-row">
                      <button className="res-link" type="button" onClick={() => change({ ...view, measure: kind })}>
                        {coalNames[kind]}
                      </button>
                      <a href={snapshot}>{showFuel(data.eia[kind][id])} Mt</a>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
        <details className="res-rule fuel-note">
          <summary>Scope, units and sources</summary>
          <p className="res-foot">
            <a href={sources.international}>US Energy Information Administration · International Energy Statistics</a> ·
            December 2026 archive · <a href="https://www.eia.gov/about/copyrights_reuse.php">EIA reuse terms</a>.
            Production from 1980 to 2025. Crude oil includes lease condensate. Natural gas uses dry production. Coal
            reserves convert US short tons at 0.90718474 metric tonnes each. Missing entries stay blank, including
            countries with no separate historical series.
          </p>
          <p className="res-foot">
            <a href={sources.registry}>Global Registry of Fossil Fuels</a> ·{' '}
            <a href={sources.reserves}>OPEC series, 2025 reserve entries</a> · Adapted by Doom Analysis under{' '}
            <a href={sources.license}>CC BY-SA 4.0</a>. Converted ISO country codes and oil to billion barrels. Reserve
            definitions and production coverage differ. Dividing the two would give no reliable exhaustion date.
          </p>
          <p className="res-foot">
            <a href={sources.shale}>EIA shale assessments</a> · Wet shale gas and tight oil are unproved, technically
            recoverable resources on the stated dates. The joint Lithuania and Kaliningrad assessment has no country
            split. Technical resources and proved reserves from different vintages cannot be added.
          </p>
        </details>
      </section>
      <section className="res-chapter" id="fuel-output">
        <div className="res-head">
          <h2>{fuelNames[fuel]} production</h2>
          <a href={sources.browser}>
            EIA · {startYear}–{fuelYear} ↗
          </a>
        </div>
        <p className="sub">
          {commodity[fuel]} · {annualUnit[fuel]} · Select a year on either curve to map output
        </p>
        <div className="res-split">
          <ProductionPlot view={view} change={(n) => change(n, 'fuel-output')} id={id} name={name} />
          <ProductionPlot view={view} change={(n) => change(n, 'fuel-output')} id="WLD" name="World" />
        </div>
        <ProductTrade
          id={id}
          countries={countries}
          products={products[fuel]}
          title={name + ' · trade'}
          note={
            fuel === 'gas'
              ? 'The customs heading combines methane with propane, butane and other petroleum gases.'
              : undefined
          }
        />
      </section>
    </>
  )
}

export default function Fuels(props: DeskProps) {
  return (
    <div className="resources fuels">
      <NationalResources {...props} />
      <DeferredChapter id="basins" title="Conventional oil & gas">
        <PetroleumBasins {...props} guyana={data.eia.oil.GUY.at(-1)} />
      </DeferredChapter>
      <DeferredChapter id="norway" title="Norway · offshore fields">
        <OffshoreFields />
      </DeferredChapter>
      <DeferredChapter id="offshore-cost" title="US offshore resources · price and access">
        <OffshoreCosts />
      </DeferredChapter>
      <OilCosts reports={data.dallas} />
      <div className="res-rule res-line">
        <a href={'/planet/energy/?country=' + props.id}>Renewable energy potential →</a>
        <a href={'/planet/minerals/?country=' + props.id}>Mineral resources →</a>
        <a href={'/industries/energy/?country=' + props.id}>Energy balance →</a>
      </div>
    </div>
  )
}
