import { useMemo, useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import {
  carbonSource as source,
  fluxes,
  fluxInfo,
  carbonLayer,
  carbonLayerNames,
  historicalBudget,
  type GlobalCarbon,
  type Flux,
  type Budget,
  type Forcing,
} from '../../model/earth/carbon.ts'
import { param, updateSearch, reading, compass, type Coordinate } from '../../model/earth/field.ts'
import { quantity, changeDates } from '../../model/earth/observations.ts'
import Series from './Series.tsx'
import FieldMap from './FieldMap.tsx'
import { useNearbySection } from './useNearbySection.ts'
import { useBinary } from './useGrid.ts'

const green = '#185e52',
  clay = '#97431e',
  blue = '#305177'
const number = (n?: number) => quantity(n, 4)
function urlDate(key: string, first: number) {
  const value = Number(new URL(location.href).searchParams.get(key))
  return value >= first && value <= 2025 && Number.isInteger(value) ? value : 2025
}
const periodNames = { one: 'Year', ten: 'Last 10 years', all: 'Since 1959' }
type Period = keyof typeof periodNames
const terms = [
  ['industry', 'Fossil fuels & industry'],
  ['landUse', 'Net land-use change'],
  ['air', 'Atmosphere'],
  ['ocean', 'Ocean uptake'],
  ['land', 'Land uptake'],
  ['cement', 'Cement carbonation'],
  ['residual', 'Imbalance'],
] as const
const labels: Record<string, string> = Object.fromEntries(terms)

export function GlobalBudget({ data: { budget } }: { data: GlobalCarbon }) {
  const [year, date] = useState(() => urlDate('budgetYear', 1959))
  const [period, choose] = useState<Period>(() =>
    param({ key: 'budgetSpan', values: ['one', 'ten', 'all'] as const, fallback: 'one' }),
  )
  const from = period === 'all' ? 1959 : period === 'ten' ? Math.max(1959, year - 9) : year
  const summary = historicalBudget({ budget, start: from, end: year })!
  const list = changeDates({ from: 1959, to: 2025 })
  const years = list.slice().reverse()
  function select(y: number) {
    date(y)
    updateSearch({ budgetYear: y })
  }
  const history = (key: keyof Budget, color: string, dashed = false) => ({
    label: labels[key],
    color,
    dashed,
    points: years.map((y) => budget[y][key]),
    href: source.global,
    digits: 2,
  })
  return (
    <section id="budget" className="earth-block">
      <header>
        <h2>World carbon budget</h2>
        <div className="earth-field-tools">
          <select
            aria-label="World budget period"
            value={period}
            onChange={(e) => {
              choose(e.target.value as Period)
              updateSearch({ budgetSpan: e.target.value })
            }}
          >
            {Object.entries(periodNames).map(([k, label]) => (
              <option value={k} key={k}>
                {k === 'ten' && year < 1968
                  ? 'Since 1959 · ' + (year - 1958) + (year === 1959 ? ' year' : ' years')
                  : label}
              </option>
            ))}
          </select>
          <select value={year} aria-label="World budget end year" onChange={(e) => select(Number(e.target.value))}>
            {list.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </div>
      </header>
      <p className="sub">
        Worldwide · {from === year ? year : from + '–' + year + ' total'} · Billion tonnes of CO₂ ·{' '}
        <a href={source.global}>Global Carbon Budget 2026 ↗</a>
      </p>
      <div className="carbon-pair">
        <div>
          <div className="carbon-list">
            <div>
              <h3>Released</h3>
              <span>
                <a href={source.world}>{number(summary.released)} Gt</a>
              </span>
            </div>
            {terms.map(([key, label], i) => {
              const value = summary[key]
              return (
                <div key={key} className={i === 2 || i === 6 ? 'carbon-divider' : ''}>
                  <span>{label}</span>
                  <span className="carbon-bar">
                    <i
                      style={{
                        width: Math.min(100, Math.abs(value / summary.released) * 100) + '%',
                        background: i < 2 ? clay : i === 2 ? blue : i === 6 ? '#86877a' : green,
                        ...(value < 0 ? { right: 0 } : { left: 0 }),
                      }}
                    />
                  </span>
                  <a href={source.global} title={String(value) + ' Gt CO₂'}>
                    {value.toFixed(2)}
                  </a>
                </div>
              )
            })}
          </div>
          <p className="sub">
            Added to the atmosphere ·{' '}
            <a href={source.world}>
              {number(summary.air)} ÷ {number(summary.released)} × 100 ≈ {number(summary.airborne)}%
            </a>
            . The imbalance is the remainder after accounting for growth in the atmosphere and the three sinks.
          </p>
          {from === year && budget[year].aviation != null && budget[year].shipping != null && (
            <p className="sub">
              International fuels included worldwide ·{' '}
              <a href={source.fossil}>
                Shipping {number(budget[year].shipping)} Gt · Aviation {number(budget[year].aviation)} Gt
              </a>
            </p>
          )}
        </div>
        <div>
          <Series
            title="Annual flows"
            unit="Gt CO₂/yr"
            start={1959}
            active={year}
            pick={select}
            axisZero
            lines={[
              {
                label: 'Released',
                points: years.map((y) => budget[y].industry + budget[y].landUse),
                color: clay,
                href: source.global,
                digits: 2,
              },
              history('air', blue, true),
              {
                label: 'Sinks',
                points: years.map((y) => budget[y].land + budget[y].ocean + budget[y].cement),
                color: green,
                href: source.global,
                digits: 2,
              },
            ]}
          />
          <details className="earth-method">
            <summary>Annual uptake · Land, ocean and cement</summary>
            <Series
              title="Annual uptake"
              unit="Gt CO₂/yr"
              start={1959}
              active={year}
              pick={select}
              axisZero
              lines={[history('land', green), history('ocean', blue), history('cement', clay, true)]}
            />
          </details>
        </div>
      </div>
      <details className="earth-method">
        <summary>Estimates and uncertainty</summary>
        <p>
          Annual one-standard-deviation uncertainties from <a href={source.global}>GCB 2026</a> are about ±5% for fossil
          fuel and industry, ±2.6 Gt CO₂ for land-use change and, on average, ±2.2 Gt for ocean uptake and ±2.6 Gt for
          land uptake. Uncertainty in atmospheric growth is around ±0.73 Gt CO₂ a year from 1980. Multi-year totals sum
          the central values.
        </p>
        <p>
          Atmospheric growth draws on{' '}
          <a href="https://scrippsco2.ucsd.edu/data/atmospheric_co2/">Scripps observations</a> and{' '}
          <a href="https://gml.noaa.gov/ccgg/trends/gl_gr.html">Lan et al. · NOAA</a>. Ocean uptake combines ten models
          and ten observation-based products. The land estimate uses 23 vegetation models with a global adjustment.
          Cement carbonation tracks CO₂ taken up by cement materials.
        </p>
        <p>
          World figures use the international budget directly. Each bar spans the magnitude of the row divided by CO₂
          released. Its printed sign determines the balance.{' '}
          <a href={source.world} download>
            Annual data ↓
          </a>
        </p>
      </details>
    </section>
  )
}

function FluxRow({
  k,
  point,
  selected,
  change,
}: {
  k: Flux
  point: Coordinate
  selected: boolean
  change: (k: Flux) => void
}) {
  const layer = useMemo(() => carbonLayer(k), [k])
  const raw = useBinary(layer.url, layer.width ** 2)
  const value = reading({ layer, point, data: raw?.result ? new Uint16Array(raw.result) : undefined })
  return (
    <div className={selected ? 'carbon-picked' : ''}>
      <button type="button" onClick={() => change(k)} aria-pressed={selected}>
        {carbonLayerNames[k]}
      </button>
      <a href={fluxInfo(k).href} title={360 / layer.width + '° cell · t CO₂/km²/yr'}>
        {raw?.error ? 'Unavailable' : !raw?.result ? '…' : value == null ? '—' : layer.format?.(value)}
      </a>
    </div>
  )
}

export function FluxMap(props: DeskProps) {
  const { active, ref } = useNearbySection({ ids: ['uptake'] })
  const [key, set] = useState<Flux>(() => param({ key: 'flux', values: fluxes, fallback: 'land' }))
  const layer = useMemo(() => carbonLayer(key), [key])
  const { sea, description, driver, positive, negative } = fluxInfo(key)
  function change(k: Flux) {
    set(k)
    updateSearch({ flux: k })
  }
  const link = (flux: Flux, lon: number, lat: number) => {
    const u = new URL(location.href)
    u.searchParams.set('flux', flux)
    u.searchParams.set('lon', String(lon))
    u.searchParams.set('lat', String(lat))
    u.searchParams.delete('view')
    u.hash = 'uptake'
    return u.pathname + u.search + u.hash
  }
  return (
    <section className="earth-block" id="uptake" ref={ref}>
      <FieldMap
        {...props}
        active={active}
        startPoint={sea ? [-34.5, 53.5] : undefined}
        layer={layer}
        heading="Land & ocean carbon flows"
        tools={
          <select value={key} aria-label="Carbon flux" onChange={(e) => change(e.target.value as Flux)}>
            {fluxes.map((k) => (
              <option key={k} value={k}>
                {carbonLayerNames[k]}
              </option>
            ))}
          </select>
        }
      >
        {({ point, value, cell, loading }) => (
          <>
            <h3>{carbonLayerNames[key]}</h3>
            <p className="sub">
              {compass(cell)} · {360 / layer.width}° cell ·{' '}
              {loading
                ? 'Loading…'
                : value == null
                  ? 'No data here'
                  : value === 0
                    ? 'Within rounding of zero'
                    : value > 0
                      ? positive
                      : negative}
            </p>
            <p className="sub">{description}</p>
            {active && (
              <div className="carbon-list carbon-flux">
                {fluxes
                  .filter((k) => fluxInfo(k).sea === sea)
                  .map((k) => (
                    <FluxRow k={k} key={k} point={point} selected={key === k} change={change} />
                  ))}
              </div>
            )}
            <p className="sub">
              {driver
                ? 'The two effects need not add to total uptake.'
                : 'Local estimates use the model grids. The global totals use separate accounts.'}
            </p>
            <div className="earth-credit">
              <a href={link('land', -59.7, -3.1)}>Amazon</a>
              <a href={link('ocean', -34.5, 53.5)}>North Atlantic</a>
              <a href={link('ocean', -123.5, -1.5)}>Equatorial Pacific</a>
            </div>
          </>
        )}
      </FieldMap>
      <details className="earth-method">
        <summary>What the grids show</summary>
        <p>
          Tonnes of CO₂ per square kilometre per year. The two uptake maps show a positive value for carbon moving into
          land or water. The land-use map shows a positive value for emissions to the air. Warm colours indicate release
          or reduced uptake. Blue-green indicates removal or increased uptake. Each map has its own numerical scale.
        </p>
        <p>
          <a href={source.guide}>GCB 2026 · Simulation definitions</a> · The ocean maps use ten biogeochemical models.
          Climate effects compare runs with changing and fixed climate. The CO₂ effect isolates changing atmospheric
          concentration. The half-degree land maps use vegetation models. The quarter-degree land-use grid averages
          BLUE, OSCAR and LUCE, with OSCAR distributed using BLUE’s spatial pattern. The masks and cell sizes differ.
        </p>
      </details>
    </section>
  )
}

const plots = {
  total: ['Effective radiative forcing', 'W/m²'],
  ppm: ['Carbon dioxide', 'ppm'],
  methane: ['Methane', 'ppb'],
  nitrous: ['Nitrous oxide', 'ppb'],
  index: ['Greenhouse Gas Index', '1990 = 1'],
} as const
type Plot = keyof typeof plots
const gasRows = [
  ['CO₂', 'co2', 'ppm', 'ppm'],
  ['CH₄', 'ch4', 'methane', 'ppb'],
  ['N₂O', 'n2o', 'nitrous', 'ppb'],
  ['CFC group', 'cfc'],
  ['HCFCs', 'hcfc'],
  ['HFC group', 'hfc'],
] as const
export function Atmosphere({ data: { forcing } }: { data: GlobalCarbon }) {
  const [year, date] = useState(() => urlDate('airYear', 1979))
  const [plot, choose] = useState<Plot>(() =>
    param({ key: 'gasLine', values: Object.keys(plots) as Plot[], fallback: 'total' }),
  )
  const years = changeDates({ from: 1979, to: 2025 })
  const air = forcing[year]
  const [title, unit] = plots[plot]
  const line = (k: keyof Forcing, label: string, color: string) => ({
    color,
    label,
    points: years
      .slice()
      .reverse()
      .map((y) => forcing[y][k]),
    href: ['ppm', 'methane', 'nitrous'].includes(k) ? source.ambient : source.forcing,
    digits: 3,
  })
  const select = (y: number) => {
    date(y)
    updateSearch({ airYear: y })
  }
  return (
    <section id="atmosphere" className="earth-block">
      <header>
        <h2>Atmospheric greenhouse gases</h2>
        <div className="earth-field-tools">
          <select
            value={plot}
            aria-label="Atmosphere history"
            onChange={(e) => {
              choose(e.target.value as Plot)
              updateSearch({ gasLine: e.target.value })
            }}
          >
            {Object.entries(plots).map(([k, [label]]) => (
              <option value={k} key={k}>
                {k === 'ten' && year < 1968
                  ? 'Since 1959 · ' + (year - 1958) + (year === 1959 ? ' year' : ' years')
                  : label}
              </option>
            ))}
          </select>
          <select value={year} aria-label="Atmosphere year" onChange={(e) => select(Number(e.target.value))}>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </div>
      </header>
      <p className="sub">
        <a href={source.noaa}>NOAA · AGGI</a> · {year} global mean · Extra energy retained per square metre from changes
        in long-lived gases since 1750
      </p>
      <div className="carbon-pair">
        <div>
          <div className="carbon-list">
            <div>
              <h3>Gas</h3>
              <span>Concentration</span>
              <span>W/m²</span>
            </div>
            {gasRows.map(([name, force, abundance, units]) => (
              <div key={name}>
                <span>{name}</span>
                <span>
                  {abundance ? (
                    <a href={source.ambient}>
                      {air[abundance].toLocaleString('en', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}{' '}
                      {units}
                    </a>
                  ) : (
                    'Multiple gases'
                  )}
                </span>
                <a href={source.forcing}>{air[force].toFixed(3)}</a>
              </div>
            ))}
            <div>
              <strong>All groups</strong>
              <span />
              <a href={source.forcing}>{air.total.toFixed(3)}</a>
            </div>
          </div>
          <p className="sub">
            AGGI · <a href={source.forcing}>{air.index.toFixed(3)}</a> · {number(Math.abs(air.index - 1) * 100)}%{' '}
            {air.index < 1 ? 'below' : air.index > 1 ? 'above' : 'change from'} 1990. NOAA calculates the total before
            rounding.
          </p>
        </div>
        <Series
          title={title}
          unit={unit}
          start={1979}
          active={year}
          pick={select}
          axisZero={plot === 'total'}
          lines={
            plot === 'total'
              ? [line('total', 'All groups', green), line('co2', 'CO₂', clay)]
              : [line(plot, title, green)]
          }
        />
      </div>
      <details className="earth-method">
        <summary>Concentrations and forcing</summary>
        <p>
          <a href={source.ambient}>NOAA Global Monitoring Laboratory · Dry-air mole fractions</a> · ppm means parts per
          million. ppb means parts per billion. The series combines measurements and historical records. The HFC and CFC
          groups include additional gases defined by NOAA.
        </p>
        <p>
          <a href={source.noaa}>NOAA’s Annual Greenhouse Gas Index</a> compares the effective radiative forcing of
          long-lived greenhouse gases with 1990. Clouds, aerosols and other drivers of surface temperature are outside
          the index.{' '}
          <a href={source.forcing} download>
            Annual forcing ↓
          </a>
        </p>
      </details>
    </section>
  )
}
