import { AtlasContents } from '../AtlasContents.tsx'
import { lazy, useState, useSyncExternalStore } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { AtlasMap, type Mark } from '../AtlasMap.tsx'
import FieldMap from '../earth/FieldMap.tsx'
import { reading, type Coordinate } from '../../model/earth/field.ts'
import { useBinary } from '../earth/useGrid.ts'
import { gridChoice, gridDates, settlementLayer, pinLinks, type GridDate } from '../../model/society/settlement.ts'
import { published } from '../../model/atlas-sections.ts'
import { stockReturn, lebanonLink, referenceYear } from '../../model/society/links.ts'
import {
  ageFile,
  ageComparison,
  censusSeries,
  comparisonTables,
  description,
  firstYear,
  isMetric,
  metricIds,
  metrics,
  populationAccount,
  populationFile,
  populationMethod,
  populationScale,
  yearIn,
  years,
  type Metric,
  type PopulationProfile,
  type PopulationSeries,
} from '../../model/society/population.ts'
import { figure } from '../../model/society/figures.ts'
import { useData, useQuery, updateQuery } from './useData.ts'
import Ranking from './Ranking.tsx'
import { Series, Waiting } from './Series.tsx'
import Pyramid from './Pyramid.tsx'
import Nearby from './Nearby.tsx'
import { UrbanMap } from './Urban.tsx'
import { areaIds, isUrban, urbanAreas, type UrbanArea } from '../../model/society/urban.ts'
import './society.css'
import './regions.css'

const RegionalAge = lazy(() => import('./RegionalAge.tsx'))
const Cities = lazy(() => import('./Cities.tsx'))

const chooseYear = (year: number) => updateQuery({ year, referenceYear: null })
const sourceFile = (metric: Metric) => (metrics[metric][2].startsWith('PopTotal') ? ageFile : populationFile)

function Year({ year, map = false }: { year: number; map?: boolean }) {
  return (
    <select
      aria-label={map ? 'Population map year' : 'Population estimate year'}
      value={year}
      onChange={(e) => chooseYear(Number(e.target.value))}
    >
      {years
        .slice()
        .reverse()
        .map((yr) => (
          <option key={yr}>{yr}</option>
        ))}
    </select>
  )
}

function Indicator({
  metric,
  change,
  grid = false,
}: {
  metric?: Metric | UrbanArea
  change: (value?: Metric) => void
  grid?: boolean
}) {
  return (
    <select
      className="soc-measure"
      aria-label={grid ? 'Population map' : 'Population trend'}
      value={metric ?? 'grid'}
      onChange={(e) => {
        const key = e.target.value
        if (grid && isUrban(key)) updateQuery({ metric: key, urbanTopic: key, trend: null })
        else change(isMetric(key) ? key : undefined)
      }}
    >
      {grid && <option value="grid">Density grid</option>}
      {grid && (
        <optgroup label="Settlement types · UN WUP">
          {areaIds.map((id) => (
            <option key={id} value={id}>
              {urbanAreas[id][0]}
            </option>
          ))}
        </optgroup>
      )}
      <optgroup label="Country estimates">
        {metricIds.map((id) => (
          <option key={id} value={id}>
            {metrics[id][0]} · {metrics[id][1]}
          </option>
        ))}
      </optgroup>
    </select>
  )
}

function PinnedValue({ point, year }: { point: Coordinate; year: GridDate }) {
  const layer = settlementLayer(year)
  const bytes = useBinary(layer.url, layer.width * layer.width)
  const value = bytes?.result ? reading({ point, layer, data: new Uint16Array(bytes.result) }) : undefined
  return (
    <tr>
      <th scope="row">
        <button type="button" onClick={() => updateQuery({ gridYear: year })}>
          {year}
        </button>
      </th>
      <td>
        <a href={layer.url} download>
          {bytes?.error ? 'Unavailable' : !bytes?.result ? '…' : figure({ value, decimals: 1 })}
        </a>
      </td>
    </tr>
  )
}

function watchPosition(notify: () => void) {
  window.addEventListener('atlas-position', notify)
  return () => window.removeEventListener('atlas-position', notify)
}

function PinnedLinks({ id, point, year }: { id: string; point: Coordinate; year: GridDate }) {
  const view = useSyncExternalStore(
    watchPosition,
    () => new URLSearchParams(location.search).get('view') ?? '',
    () => '',
  )
  const links = pinLinks({ id, point, year, view })
  return (
    <p className="soc-caption">
      At the pin
      {published.includes('water') && (
        <>
          {' '}
          · <a href={links.water}>River basin{year !== 2020 && ' · 2020'} →</a>
        </>
      )}
      {published.includes('land') && (
        <>
          {' '}
          · <a href={links.land}>Cropland{year !== 2020 && ' · c. 2020'} →</a>
        </>
      )}
      {published.includes('climate') && (
        <>
          {' '}
          · <a href={links.climate}>Climate →</a>
        </>
      )}
    </p>
  )
}

function PinnedHistory({ point }: { point: Coordinate }) {
  const [open, read] = useState(false)
  return (
    <details className="soc-notes" onToggle={(e) => read(e.currentTarget.open)}>
      <summary>Five dates at the pin · up to 12 MB</summary>
      {open && (
        <>
          <table className="soc-account">
            <thead>
              <tr>
                <th>Show grid</th>
                <th>People/km²</th>
              </tr>
            </thead>
            <tbody>
              {gridDates.map((year) => (
                <PinnedValue key={year} {...{ point, year }} />
              ))}
            </tbody>
          </table>
          <p>
            Same cell including water · GHSL estimates. Grid values and changes are rounded separately. UN country
            figures below use land area.
          </p>
        </>
      )}
    </details>
  )
}

function CountryMap({ desk, metric, year }: { desk: DeskProps; metric?: Metric; year: number }) {
  const query = useQuery()
  const grid = gridChoice(query.get('gridYear'))
  const [preview, show] = useState<string>()
  const measure = metric ?? 'density'
  const mapYear = metric ? year : grid === 'change' ? 2020 : grid
  const comparing = !metric && grid === 'change'
  const period = comparing ? 'Δ 1975–2020' : String(mapYear)
  const series = useData<PopulationSeries>('population/' + measure)
  const scale = populationScale({ metric: measure })
  const [label, unit] = metrics[measure]
  const marks: Mark[] = desk.countries.map((country) => {
    const cells = series.data?.[country.id]
    const last = cells?.[mapYear - firstYear]
    const value = comparing && cells && last != null ? last - cells[1975 - firstYear] : last
    return {
      ...country,
      value,
      label: comparing ? figure({ value, signed: true, decimals: 1 }) : description({ metric: measure, value }),
      detail: description({ metric: measure, value, full: true }) + ' · ' + unit + ' · ' + period,
    }
  })
  const tools = (
    <>
      <Indicator grid metric={metric} change={(next) => updateQuery({ metric: next, trend: null })} />
      {metric ? (
        <Year year={year} map />
      ) : (
        <select
          aria-label="Settlement grid period"
          value={grid}
          onChange={(e) => updateQuery({ gridYear: e.target.value })}
        >
          {gridDates
            .slice()
            .reverse()
            .map((yr) => (
              <option key={yr}>{yr}</option>
            ))}
          <option value="change">Δ 1975–2020</option>
        </select>
      )}
    </>
  )
  const ranking = series.data ? (
    <Ranking
      caption={period + ' · UN country estimates · ' + unit}
      heading="Value"
      href={sourceFile(measure)}
      scale={metric ? scale : undefined}
      rows={marks}
      chosen={desk.id}
      onPick={desk.choose}
      onPreview={metric ? show : undefined}
    />
  ) : (
    <Waiting {...series} label="country estimates" />
  )
  if (!metric) {
    return (
      <FieldMap {...desk} layer={settlementLayer(grid)} tools={tools} streams>
        {({ point }) => (
          <>
            <PinnedLinks id={desk.id} point={point} year={grid === 'change' ? 2020 : grid} />
            <PinnedHistory point={point} />
            {ranking}
          </>
        )}
      </FieldMap>
    )
  }
  return (
    <section>
      <div className="earth-field-title">
        <div>
          <h2>{label}</h2>
          <p className="sub">
            {unit} · {year} · <a href={censusSeries}>UN WPP 2024</a>
          </p>
        </div>
        <div className="earth-field-tools">{tools}</div>
      </div>
      <div className="duo soc-map">
        <div>
          <AtlasMap
            title={label + ' in ' + year}
            marks={marks}
            scale={scale}
            interactive
            chosen={desk.id}
            onPick={desk.choose}
            preview={preview}
          />
          {series.data && (
            <p className="soc-caption">
              <a href={sourceFile(metric)}>
                World · {description({ metric, value: series.data.WLD[year - firstYear], full: true })}
              </a>
              {' · '}
              {unit} · {marks.filter((m) => m.value != null).length}/{desk.countries.length} countries and areas
            </p>
          )}
        </div>
        {ranking}
      </div>
    </section>
  )
}

function Account({
  profile,
  year,
  id,
  change,
}: {
  profile: PopulationProfile
  year: number
  id: string
  change: (metric: Metric) => void
}) {
  const { local } = profile
  const query = useQuery()
  const stock = stockReturn({ id, query })
  const residentsYear = referenceYear({ from: 'population', year, query })
  const account = populationAccount({ local, year })
  const rows: [Metric, number, string, Metric][] = [
    ['births', account.births, 'Births', 'birthRate'],
    ['deaths', account.deaths, 'Deaths', 'deathRate'],
    ['natural', account.natural, 'Births less deaths', 'naturalRate'],
    ['migration', account.migration, 'Net migration', 'migrationRate'],
    ['growth', account.change, 'Population change', 'growthRate'],
  ]
  return (
    <section>
      <h3>Population change</h3>
      <p className="soc-caption">Calendar year · Rates per 1,000 residents · Growth in %</p>
      <table className="soc-account">
        <thead>
          <tr>
            <th>Measure</th>
            <th>People</th>
            <th>Rate</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([key, count, label, rate]) => (
            <tr key={key}>
              <th scope="row">
                <button title={'Show ' + label.toLowerCase() + ' over time'} onClick={() => change(key)}>
                  {label}
                </button>
              </th>
              <td>
                <a href={populationFile}>{figure({ value: count, signed: key !== 'births' && key !== 'deaths' })}</a>
              </td>
              <td>
                <a href={populationFile}>{description({ metric: rate, value: local.stats[rate][year - firstYear] })}</a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <details className="soc-notes">
        <summary>Reconcile the change · difference {figure({ value: account.residual, signed: true })}</summary>
        <p>
          Births − deaths + net migration = {figure({ value: account.change - account.residual })}. The published
          January-to-January change is {figure({ value: account.change })}.
        </p>
        <p>
          The UN estimates these series separately. We keep the difference outside net migration. The annual growth rate
          uses the natural logarithm of the ratio of January populations.
        </p>
      </details>
      {published.includes('migration') && (
        <p className="soc-caption">
          <a href={stock.href}>Migrant stock · {stock.year} →</a>
          {id === 'LBN' && residentsYear >= 1975 && published.includes('lebanon') && (
            <>
              {' '}
              ·{' '}
              <a href={lebanonLink({ year: residentsYear, section: 'residents' })}>
                Lebanon · Residents & voters · {residentsYear} →
              </a>
            </>
          )}
        </p>
      )}
    </section>
  )
}

function Profile({
  profile,
  countries,
  selection,
  second,
  year,
  id,
  name,
  trend,
  change,
}: {
  profile: PopulationProfile
  countries: DeskProps['countries']
  selection: ReturnType<typeof ageComparison>
  second: ReturnType<typeof useData<PopulationProfile>>
  year: number
  id: string
  name: string
  trend: Metric
  change: (key: Metric) => void
}) {
  const { local, region } = profile
  const i = year - firstYear
  const [label, unit, field] = metrics[trend]
  const source = sourceFile(trend)
  const { age, series } = comparisonTables({ profile, selection, peer: second.data, year, trend })
  const lines = [{ label: name, values: local.stats[trend], href: source }]
  if (series) lines.push({ label: series.label, values: series.table.stats[trend], href: source })
  const observations: Metric[] = ['population', 'median', 'fertility', 'life']
  return (
    <>
      <div className="soc-overview">
        {observations.map((key) => (
          <button type="button" key={key} aria-pressed={key === trend} onClick={() => change(key)}>
            <small>{key === 'population' ? 'Residents · 1 July' : metrics[key][0]}</small>
            <b>{description({ metric: key, value: local.stats[key][i], full: key === 'population' })}</b>
            {key !== 'population' && <span> {metrics[key][1]}</span>}
          </button>
        ))}
      </div>
      <div className="soc-columns">
        <Pyramid
          {...{ profile, year, countries, name, id }}
          value={selection.value}
          comparison={age}
          pending={selection.peer && !age && <Waiting {...second} label={selection.peer.name + ' comparison'} />}
        />
        <div>
          <div className="soc-row">
            <h3>1950–2023</h3>
            <Indicator metric={trend} change={(value) => value && change(value)} />
          </div>
          <Series
            years={years}
            year={year}
            select={chooseYear}
            lines={lines}
            title={label}
            unit={unit}
            format={(value, full) => description({ metric: trend, value, full })}
          />
          <Account profile={profile} year={year} id={id} change={change} />
        </div>
      </div>
      <details className="soc-notes">
        <summary>UN estimates · geography, dates and calculations</summary>
        <p>
          {local.name} · UN location {local.code} · {region.name}. {local.boundary}
        </p>
        {selection.peer && second.data && (
          <p>
            {second.data.local.name} · UN location {second.data.local.code} · {second.data.region.name}.{' '}
            {second.data.local.boundary}
          </p>
        )}
        <p>
          <a href={source}>
            {label} · {field} ↓
          </a>{' '}
          · {year} · {description({ metric: trend, value: local.stats[trend][i], full: true })}{' '}
          {unit.startsWith('%') ? '' : unit}
        </p>
        <p>
          The estimates use the UN’s statistical geographies across the full series. A date can precede a country’s
          independence. UN regional figures include places outside this atlas.
        </p>
        <p>
          Age shares divide each group’s count by the July population. The pyramid uses the male and female counts
          separately. Small differences from total population reflect rounding.
        </p>
        <p>
          Fertility applies the year’s age-specific birth rates across a lifetime. Life expectancy uses the year’s
          mortality rates. Death probabilities refer to a newborn under those rates.
        </p>
        <p>
          Country density uses land area. The settlement grid divides estimated residents by the full cell area,
          including water. The grid and UN country estimates come from separate releases.
        </p>
        <p>
          <a href={populationMethod}>UN methods</a> · <a href={populationFile}>Demographic indicators ↓</a> ·{' '}
          <a href={ageFile}>Age and sex ↓</a> · Estimates end in 2023.
        </p>
      </details>
    </>
  )
}

export default function Population(desk: DeskProps) {
  const query = useQuery()
  const requested = query.get('metric')
  const metric = isMetric(requested) ? requested : undefined
  const history = query.get('trend')
  const trend = metric ?? (isMetric(history) ? history : 'population')
  const year = yearIn({ requested: query.get('year'), available: years })
  const profile = useData<PopulationProfile>('age/' + desk.id)
  const selection = ageComparison({ id: desk.id, countries: desk.countries, query })
  const second = useData<PopulationProfile>(selection.peer && 'age/' + selection.peer.id)
  const name = desk.countries.find((c) => c.id === desk.id)?.name ?? desk.id
  return (
    <div className="soc-data">
      <AtlasContents label="Population figures">
        <a href="#settlement">Settlement & indicators</a>
        <a href="#population">National trends</a>
        <a href="#regions">Regional age profiles</a>
        <a href="#cities">Cities</a>
        <a href="#urban">Settlement types</a>
      </AtlasContents>
      <Nearby ids={['settlement']} title="Settlement & indicators" first>
        <div id="settlement">
          {isUrban(requested) ? (
            <UrbanMap
              desk={desk}
              area={requested}
              indicator={
                <Indicator grid metric={requested} change={(next) => updateQuery({ metric: next, trend: null })} />
              }
            />
          ) : (
            <CountryMap desk={desk} metric={metric} year={year} />
          )}
        </div>
      </Nearby>
      <section id="population">
        <div className="chapter">
          <h2>{name} · Population</h2>
          <Year year={year} />
        </div>
        <p className="sub">
          <a href={censusSeries}>UN World Population Prospects 2024</a> · Annual estimates · {year}
        </p>
        {profile.data ? (
          <Profile
            profile={profile.data}
            countries={desk.countries}
            selection={selection}
            second={second}
            year={year}
            trend={trend}
            name={name}
            id={desk.id}
            change={(key) => updateQuery(metric ? { metric: key } : { trend: key })}
          />
        ) : (
          <Waiting {...profile} label="age and population estimates" />
        )}
      </section>
      <p className="soc-credit">
        UN DESA, Population Division · <a href="https://population.un.org/wpp/">World Population Prospects 2024</a> ·
        Aggregated age groups and shares · <a href="https://creativecommons.org/licenses/by/3.0/igo/">CC BY 3.0 IGO</a>
      </p>
      <Nearby ids={['regions', 'regional-method']} title={name + ' · Regional age profiles'} key={desk.id}>
        <RegionalAge id={desk.id} name={name} />
      </Nearby>
      <Nearby ids={['cities', 'urban']} title="Cities & settlement types" key={'cities-' + desk.id}>
        <Cities {...desk} />
      </Nearby>
    </div>
  )
}
