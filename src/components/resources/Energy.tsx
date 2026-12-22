import { useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { published } from '../../model/atlas-sections.ts'
import { mapScale } from '../../model/map-scale.ts'
import {
  annualReading,
  charges,
  energySources as source,
  lastYear,
  price,
  scopeNote,
  supplyCurve,
  withinBudget,
  technology,
  technologies,
  potentials,
  units,
  type Deployment,
  type Form,
  type Pathway,
  type PotentialBook,
  type SolarProfiles,
  type Technology,
  type WindZone,
} from '../../model/resources/energy.ts'
import { amount, dollars, param, share as saveSection, total, valid } from '../../model/resources/format.ts'
import { energyLayers, type MapKey } from '../../model/resources/energy-fields.ts'
import energyCosts from '../../data/atlas/resources/energy-costs.json'
import worldwide from '../../data/atlas/resources/deployment.json'
import wbWind from '../../data/atlas/resources/offshore.json'
import wbSolar from '../../data/atlas/resources/solar.json'
import curves from '../../data/atlas/resources/potential.json'
import { ResourceMap } from './Shared.tsx'
import { EnergyMap } from './EnergyMap.tsx'
import { HydroHeat } from './HydroHeat.tsx'
import { Hydropower } from './Hydropower.tsx'
import { hydroMetric, riverLabels, type RiverBook } from '../../model/resources/hydropower.ts'
import hydroSource from '../../data/atlas/resources/hydro-potential.json'
import { Reliability } from './Reliability.tsx'
import { Matching } from './Matching.tsx'
import { Delivery } from './Delivery.tsx'
import { Supply } from './Supply.tsx'
import { Interconnection } from './Interconnection.tsx'
import './energy.css'

const profiles: SolarProfiles = wbSolar
const zones: WindZone[] = wbWind
const deployment = worldwide as unknown as Deployment
const sites: PotentialBook = curves
const water: RiverBook = hydroSource
const lookup = new Map(zones.flatMap((zone) => (zone.id ? [[zone.id, zone] as const] : [])))
const labels = {
  yield: 'PV output per kW',
  ghi: 'Sunlight',
  land: 'Land after physical exclusions',
  fraction: 'Share of land retained',
  season: 'Solar seasonality',
  cost: 'Modelled PV cost · 2018',
  fixed: 'Offshore wind · fixed',
  floating: 'Offshore wind · floating',
  installed: 'Installed capacity',
  generation: 'Annual generation',
  eligible: 'Output below cost limit',
  ...riverLabels,
}
type Metric = keyof typeof labels
const main: Record<MapKey, Metric> = {
  sun: 'ghi',
  pv: 'yield',
  physical: 'yield',
  land: 'land',
  zones: 'fraction',
  season: 'season',
  cost: 'cost',
  wind: 'fixed',
  heat: 'installed',
}
type View = { metric: Metric; tech: Technology; year: number }
type SupplyChoice = { path: Pathway; ceiling: number }
function initialView(initial: MapKey): View {
  const metric = valid({ key: 'measure', labels, fallback: main[initial] })
  const tech = valid({
    key: 'tech',
    labels: technology,
    fallback: initial === 'wind' ? 'offshore' : initial === 'heat' ? 'geothermal' : 'pv',
  })
  const release = metric === 'generation' ? 2024 : 2025
  const year = Number(param('year'))
  return { metric, tech, year: Number.isInteger(year) && year >= 2016 && year <= release ? year : release }
}
function displayValue(value: number) {
  return value > 0 && value < 0.01 ? '<0.01' : amount(value)
}
function countryMetric({ metric, tech, year, path, ceiling }: View & SupplyChoice) {
  if (metric === 'installed' || metric === 'generation') {
    const form: Form = metric === 'installed' ? 'mw' : 'gwh'
    const value = (id: string, t = year) => annualReading({ series: deployment[tech][id]?.[form], form, year: t })
    const unit = units[form]
    return {
      unit,
      source: source.statistics + '#page=' + deployment[tech].WLD[form]![2],
      credit: '© IRENA 2026',
      sourceFor: (id: string) => value(id)?.source,
      title: technology[tech] + ' · ' + labels[metric] + ' · ' + year,
      at: (id: string) => value(id)?.number,
      label: (v: number, id: string) => value(id)?.label + ' ' + unit,
      extra: (id: string) => value(id)?.note.split(' · ').at(-1),
      scale: mapScale({
        values: Object.values(deployment[tech]).flatMap((d) =>
          d === deployment[tech].WLD ? [] : (d[form]?.[0].flatMap((n) => (n == null ? [] : [n / 1000])) ?? []),
        ),
        unit,
      }),
    }
  }
  if (metric === 'river' || metric === 'under100' || metric === 'under500') return hydroMetric({ book: water, metric })
  if (metric === 'eligible') {
    const data = new Map(
      Object.keys(sites[path].rows).map((id) => [
        id,
        withinBudget({ curve: supplyCurve({ tech: sites[path], id }), ceiling }),
      ]),
    )
    return {
      unit: 'TWh/year',
      source: source.dlr,
      credit: 'DLR NoRaLock · 2030 cost case',
      title: potentials[path] + ' · Up to €' + amount(ceiling) + '/MWh',
      at: (id: string) => data.get(id)?.twh,
      label: (v: number) => displayValue(v) + ' TWh',
      extra: (id: string) => (data.has(id) ? amount(data.get(id)?.gw) + ' GW' : undefined),
    }
  }
  if (metric === 'fixed' || metric === 'floating') {
    return {
      unit: 'GW',
      source: source.zoneSource,
      credit: 'World Bank · 2021',
      title: labels[metric] + ' · Technical potential',
      at: (id: string) => lookup.get(id)?.[metric],
      label: (v: number) => displayValue(v) + ' GW',
      extra: (id: string) => lookup.get(id)?.name,
    }
  }
  const unit = { yield: 'kWh/kWp/day', ghi: 'kWh/m²/day', land: 'km²', fraction: '%', season: '×', cost: 'US$/MWh' }[
    metric
  ]
  const title = {
    yield: 'Utility-scale PV · Daily generation after physical exclusions',
    ghi: 'Daily irradiation on a horizontal surface',
    land: 'Evaluated land after physical exclusions',
    fraction: 'Share of evaluated land after physical exclusions',
    season: 'Mean local ratio · Best to worst month',
    cost: 'Lifetime generation cost · 2018 prices',
  }[metric]
  function at(id: string) {
    const row = profiles[id]
    if (!row) return
    if (metric === 'fraction') return row.fraction * 100
    if (metric === 'land') return row.fraction * row.area
    if (metric === 'season' || metric === 'yield' || metric === 'ghi' || metric === 'cost') return row[metric]
  }
  return {
    unit,
    source: source.workbook,
    credit: 'World Bank · Solargis · 2020',
    title,
    at,
    label: (v: number) =>
      metric === 'cost'
        ? dollars(v)
        : metric === 'fraction'
          ? v.toFixed(1) + '%'
          : metric === 'season'
            ? amount(v) + '×'
            : metric === 'land'
              ? amount(v)
              : v.toFixed(2),
    extra: (id: string) => profiles[id]?.scope,
  }
}

function DeploymentTable({
  name,
  id,
  active,
  open,
}: {
  name: string
  id: string
  active?: Technology
  open: (tech: Technology, form: Form) => void
}) {
  const ranking = useRanking('mw')
  const rows = technologies.map((tech) => {
    const country = deployment[tech][id]
    const at = (form: Form, year: number) => annualReading({ series: country?.[form], form, year })
    const installed = at('mw', 2025)
    const prior = at('mw', 2024)
    const generated = at('gwh', 2024)
    const change = prior && installed ? installed.number - prior.number : undefined
    return { tech, name: technology[tech], installed, prior, generated, change }
  })
  const ordered = ranking.sort(rows, {
    name: (r) => r.name,
    mw: (r) => r.installed?.number,
    prior: (r) => r.prior?.number,
    change: (r) => r.change,
    gwh: (r) => r.generated?.number,
  })
  return (
    <div>
      <div className="res-line">
        <h3>{name} · Operating fleet</h3>
        <a href={'/industries/electricity/?country=' + id}>Electricity →</a>
      </div>
      <p className="sub">
        Capacity at year end · Generation during 2024 · <a href={source.statistics}>© IRENA 2026</a>
      </p>
      <div className="scroll res-table-wrap">
        <table className="res-table energy-installed">
          <thead>
            <tr>
              <th>{ranking.heading('name', 'Technology', true)}</th>
              <th>{ranking.heading('prior', 'GW ’24')}</th>
              <th>{ranking.heading('mw', 'GW ’25')}</th>
              <th>{ranking.heading('change', 'Δ GW')}</th>
              <th>{ranking.heading('gwh', 'TWh ’24')}</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((r) => (
              <tr key={r.tech} className={r.tech === active ? 'selected' : ''}>
                <th scope="row">
                  <button type="button" onClick={() => open(r.tech, 'mw')}>
                    {r.name}
                  </button>
                </th>
                {[r.prior, r.installed].map((record, i) => (
                  <td key={i}>
                    {record ? (
                      <a href={record.source} title={record.note}>
                        {record.label}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                ))}
                <td>{r.change == null ? '—' : (r.change > 0 ? '+' : '') + total(+r.change.toFixed(3))}</td>
                <td>
                  {r.generated ? (
                    <button
                      type="button"
                      title={r.generated.note + ' · World map'}
                      aria-label={'Map ' + r.name + ' generation'}
                      onClick={() => open(r.tech, 'gwh')}
                    >
                      {r.generated.label}
                    </button>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="res-foot">
        Choose a technology or TWh value to map it. Pumped storage shifts electricity through time.
      </p>
      <details>
        <summary>Countries, sources and rounding</summary>
        <p>
          <a href={source.statistics + '#page=7'}>IRENA</a> combines questionnaire responses, official sources, industry
          reporting and estimates. The map shows the source type for each country. Capacity is maximum net power.
          Generation is annual energy. Figures include on-grid and off-grid systems.
        </p>
        <p>
          Source values round to MW or GWh. “~0” is below 0.5 in the source units. A dash means no figure in the table.
          The change subtracts rounded year-end observations and can include revisions. The renewable hydro row excludes
          pumped storage.
        </p>
      </details>
    </div>
  )
}
function PriceTable() {
  const ranking = useRanking('price')
  const regions = useRanking('pv')
  const costs = technology
  const ordered = ranking.sort(
    technologies.flatMap((tech) => {
      const row = charges[tech]
      return row ? [{ name: costs[tech], price: row[0], capex: row[1], factor: row[2] }] : []
    }),
    { name: (r) => r.name, price: (r) => r.price, capex: (r) => r.capex, factor: (r) => r.factor },
  )
  const regional: Record<'pv' | 'onshore', Record<string, number[]>> = energyCosts
  const geography = regions.sort(
    Object.keys(regional.pv).map((name) => ({ name, pv: regional.pv[name], onshore: regional.onshore[name] })),
    { name: (r) => r.name, pv: (r) => r.pv[1], wind: (r) => r.onshore?.[1] },
  )
  const reference = source.costs + '#page=14'
  function comparison(d: number[] | undefined, page: number) {
    return (
      <td>
        {d ? (
          <a href={source.costs + '#page=' + page}>
            <strong>{d[1]}</strong>{' '}
            <small>
              {d[0]}–{d[2]}
            </small>
          </a>
        ) : (
          '—'
        )}
      </td>
    )
  }
  return (
    <div>
      <h3>New projects worldwide · 2025</h3>
      <p className="sub">
        Weighted averages · 2025 US$ · <a href={reference}>© IRENA 2026</a>
      </p>
      <div className="scroll res-table-wrap">
        <table className="res-table">
          <thead>
            <tr>
              <th>{ranking.heading('name', 'Technology', true)}</th>
              <th>{ranking.heading('price', '$/MWh')}</th>
              <th>{ranking.heading('capex', '$/kW')}</th>
              <th>{ranking.heading('factor', 'Capacity factor')}</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((r) => (
              <tr key={r.name}>
                <th scope="row">{r.name}</th>
                <td>
                  <a href={reference}>{r.price}</a>
                </td>
                <td>
                  <a href={reference}>{total(r.capex)}</a>
                </td>
                <td>
                  <a href={reference}>{r.factor}%</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="res-foot">
        Lifetime cost per MWh · Cost to install one kW · Output relative to continuous full power. Prices cover
        generation at the plant.
      </p>
      <details>
        <summary>Regional costs · solar PV and onshore wind</summary>
        <p>Projects commissioned in 2025 · Weighted average and 5th–95th percentiles in US$/MWh.</p>
        <div className="scroll res-table-wrap">
          <table className="res-table">
            <thead>
              <tr>
                <th>{regions.heading('name', 'Region', true)}</th>
                <th>{regions.heading('pv', 'Utility PV')}</th>
                <th>{regions.heading('wind', 'Wind')}</th>
              </tr>
            </thead>
            <tbody>
              {geography.map((r) => (
                <tr key={r.name}>
                  <th scope="row">{r.name}</th>
                  {comparison(r.pv, 71)}
                  {comparison(r.onshore, 56)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <a href={source.costs + '#page=71'}>IRENA tables 2.3 and 3.2</a>. Other Asia excludes China and India. Other
          North America covers Canada and Mexico. Other South America excludes Brazil. The estimates use a different
          scope and price year from the 2018 solar study.
        </p>
      </details>
    </div>
  )
}

export default function Energy(props: DeskProps) {
  const { id } = props
  const [initial] = useState<MapKey>(() => valid<MapKey>({ key: 'layer', labels: energyLayers, fallback: 'pv' }))
  const [view, setView] = useState(() => initialView(initial))
  const { year, tech, metric } = view
  const [supply, setSupply] = useState<SupplyChoice>(() => ({
    path: valid({ key: 'path', labels: potentials, fallback: 'onshore' }),
    ceiling: price(param('limit')),
  }))
  const { path } = supply
  const name = props.countries.find((c) => c.id === id)?.name ?? id
  const map = countryMetric({ ...view, ...supply })
  const isAnnual = metric === 'installed' || metric === 'generation'
  const form = metric === 'generation' ? 'gwh' : 'mw'
  const zone = lookup.get(id)
  const solar = profiles[id]
  const wind = metric === 'fixed' || metric === 'floating'
  function update(next: View, scroll = false, layer?: MapKey) {
    setView(next)
    saveSection({
      section: layer ? 'energy-field' : 'energy-country',
      values: { measure: next.metric, tech: next.tech, year: next.year, ...(layer ? { layer } : {}) },
    })
    if (scroll) document.getElementById('energy-country')?.scrollIntoView()
  }
  function chooseMetric(next: Metric) {
    update({ metric: next, tech, year: next === 'generation' ? Math.min(year, 2024) : year })
  }
  function setLayer(layer: MapKey) {
    update(
      { ...view, metric: main[layer], tech: layer === 'wind' ? 'offshore' : layer === 'heat' ? 'geothermal' : 'pv' },
      false,
      layer,
    )
  }
  function change(next: SupplyChoice) {
    setSupply(next)
    saveSection({ section: 'energy-curves', values: { path: next.path, limit: next.ceiling } })
  }
  return (
    <div className="resources energy-book">
      <EnergyMap {...props} zones={zones} country={solar} initial={initial} onSwitch={setLayer} />
      <section id="energy-country" className="res-chapter">
        <div className="res-head">
          <h2>Country comparison</h2>
          <div>
            <select
              aria-label="Country energy map"
              value={metric}
              onChange={(event) => chooseMetric(event.target.value as Metric)}
            >
              {Object.entries(labels).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            {isAnnual && (
              <>
                <select
                  aria-label="Technology in operation"
                  value={tech}
                  onChange={(event) => update({ ...view, tech: event.target.value as Technology })}
                >
                  {technologies.map((k) => (
                    <option key={k} value={k}>
                      {technology[k]}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Energy year"
                  value={year}
                  onChange={(event) => update({ ...view, year: Number(event.target.value) })}
                >
                  {Array.from({ length: lastYear[form] - 2015 }, (_, i) => (
                    <option key={i}>{lastYear[form] - i}</option>
                  ))}
                </select>
              </>
            )}
            {metric === 'eligible' && <a href="#energy-curves">Change technology or cost ↓</a>}
          </div>
        </div>
        <p className="sub">
          {map.title} · {map.unit} · <a href={map.source}>{map.credit}</a>
        </p>
        <ResourceMap
          {...props}
          title={map.title}
          source={map.source}
          sourceFor={'sourceFor' in map ? map.sourceFor : undefined}
          values={map.at}
          label={map.label}
          unit={map.unit}
          column={map.unit}
          detail={map.extra}
          scale={'scale' in map ? map.scale : undefined}
        >
          {isAnnual ? (
            <p className="res-foot">
              {name} · {map.at(id) == null ? 'No figure' : map.label(map.at(id)!, id) + ' · ' + map.extra(id)} ·{' '}
              <a href={('sourceFor' in map ? map.sourceFor?.(id) : undefined) ?? map.source}>Reporting table</a>
            </p>
          ) : wind ? (
            <p className="res-foot">
              {zone ? zone.name : 'No separate zone'} · Main zones only. Other territories and shared claims stay
              separate.{' '}
              {zone?.floatingGIS != null && (
                <>The GIS data give {amount(zone.floatingGIS)} GW floating, different from the workbook.</>
              )}
            </p>
          ) : metric === 'river' || metric === 'under100' || metric === 'under500' ? (
            <p className="res-foot">
              {name} · {map.at(id) == null ? 'No matched estimate' : map.label(map.at(id)!, id)}
              {' · '}
              <a href="#hydro">Flow, cost and generating stations ↓</a>
            </p>
          ) : metric === 'eligible' ? (
            <p className="res-foot">
              Modelled generation before grid constraints · {scopeNote({ id, path })}{' '}
              <a href="#energy-curves">Cost assumptions ↓</a>
            </p>
          ) : (
            <p className="res-foot">
              {solar ? (
                <>
                  {name} · {solar.scope && <>{solar.scope} · </>}
                  <a href={source.workbook}>{total(Math.round(solar.area * solar.fraction))} km²</a> of{' '}
                  {total(solar.area)} km² pass the physical screen. PV yield, 10th to 90th percentile ·{' '}
                  {solar.distribution[0].toFixed(2)}–{solar.distribution[2].toFixed(2)} kWh/kWp/day.
                </>
              ) : (
                'No 2020 solar profile for ' + name + '.'
              )}
            </p>
          )}
        </ResourceMap>
        <div className="res-split res-rule">
          <DeploymentTable
            name={name}
            id={id}
            active={isAnnual ? tech : undefined}
            open={(k, f) =>
              update({ metric: f === 'mw' ? 'installed' : 'generation', tech: k, year: lastYear[f] }, true)
            }
          />
          <PriceTable />
        </div>
      </section>
      <Supply
        {...supply}
        name={name}
        id={id}
        book={sites}
        change={change}
        showMap={() => update({ ...view, metric: 'eligible' }, true)}
      />
      <Interconnection />
      <Reliability />
      <Matching />
      <Delivery />
      <Hydropower
        {...props}
        book={water}
        data={deployment}
        showMetric={(metric) => update({ ...view, metric }, true)}
        generation={() => update({ tech: 'hydro', metric: 'generation', year: 2024 }, true)}
      />
      <HydroHeat
        data={deployment}
        open={(k, f) => update({ metric: f === 'mw' ? 'installed' : 'generation', tech: k, year: lastYear[f] }, true)}
      />
      <p className="res-rule energy-links">
        <a href={'/planet/water/?country=' + id}>Freshwater</a>
        <a href={'/industries/solar/?country=' + id}>Solar industry</a>
        <a href={'/industries/wind/?country=' + id}>Wind</a>
        <a href={'/industries/batteries/?country=' + id}>Batteries</a>
        <a href={'/industries/nuclear/?country=' + id}>Nuclear</a>
        {published.includes('fuels') && <a href={'/planet/fuels/?country=' + id}>Fuel reserves & costs →</a>}
        <a href={'/industries/oil/?country=' + id}>Oil</a>
        <a href={'/industries/natural-gas/?country=' + id}>Gas</a>
        <a href={'/industries/coal/?country=' + id}>Coal</a>
      </p>
    </div>
  )
}
