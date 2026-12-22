import TableScroll from './TableScroll.tsx'
import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { chapterPath, published, type Place } from '../../model/atlas-sections.ts'
import { globalView, magnify } from '../../model/earth/field.ts'
import { mapToPixel } from '../../model/earth/projection.ts'
import { closestGrid } from '../../model/society/settlement.ts'
import {
  cityColor,
  cityRows,
  citySettings,
  confidence,
  findCity,
  getSample,
  type City,
  type CityRow,
} from '../../model/society/cities.ts'
import {
  measure,
  measures,
  surfaces,
  urbanText,
  wup,
  type Surface,
  type UrbanProfile,
} from '../../model/society/urban.ts'
import { figure } from '../../model/society/figures.ts'
import { useRanking } from '../useRanking.tsx'
import { useData, useQuery, updateQuery } from './useData.ts'
import { UrbanTrends } from './Urban.tsx'
import { Series, Waiting } from './Series.tsx'
import './cities.css'

const CityMap = lazy(() => import('./CityMap.tsx'))
type Settings = ReturnType<typeof citySettings>
const extra: Record<string, string> = {
  JEY: 'Jersey',
  MTQ: 'Martinique',
  ESH: 'Western Sahara',
  GUF: 'French Guiana',
  REU: 'Réunion',
  MYT: 'Mayotte',
  GLP: 'Guadeloupe',
}
const percent = (value?: number) => figure({ value, signed: true, decimals: 1, suffix: '%' })
const setYear = (cityYear: number) => updateQuery({ cityYear })
const setMeasure = (cityMeasure: Surface) => updateQuery({ cityMeasure })
const pick = (row: CityRow) => updateQuery({ city: row.city.id })
const pickPlace = (owner: string, city: number | null) =>
  updateQuery({ cityScope: owner === 'WLD' ? 'world' : null, city })
const title = (city: City) => city.name + ' · ' + city.owner + ' · UN ' + city.id

function Controls({ settings, place }: { settings: Settings; place: Place }) {
  const { world, from, year, unit, dates, earlier } = settings
  return (
    <div className="regional-options">
      <select
        aria-label="City map scope"
        value={world ? 'WLD' : place.id}
        onChange={(e) => pickPlace(e.target.value, null)}
      >
        <option value={place.id}>{place.name}</option>
        <option value="WLD">World</option>
      </select>
      <select aria-label="City comparison measure" value={unit} onChange={(e) => setMeasure(e.target.value as Surface)}>
        {measures.map((key) => (
          <option key={key} value={key}>
            {surfaces[key][0]}
          </option>
        ))}
      </select>
      {from != null && (
        <label>
          From{' '}
          <select
            aria-label="City comparison start"
            value={from}
            onChange={(e) => updateQuery({ cityFrom: e.target.value })}
          >
            {earlier.map((date) => (
              <option key={date}>{date}</option>
            ))}
          </select>
        </label>
      )}
      <label>
        {from != null ? 'to ' : 'Year '}
        <select aria-label="City map year" value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {dates
            .slice()
            .reverse()
            .map((date) => (
              <option key={date}>{date}</option>
            ))}
        </select>
      </label>
    </div>
  )
}

type TableProps = {
  rows: readonly CityRow[]
  selected: CityRow
  year: number
  world: boolean
  unit: Surface
  from?: number
  show: (row?: CityRow) => void
  names: Map<string, string>
}

function CityPage({
  rows,
  selected,
  year,
  world,
  unit,
  from,
  show,
  query,
  heading,
}: Omit<TableProps, 'names'> & {
  query: string
  heading: ReturnType<typeof useRanking>['heading']
}) {
  const [size, extend] = useState(60)
  return (
    <TableScroll label="city list" className="scroll regional-scroll" onPointerLeave={() => show()}>
      <table>
        <thead>
          <tr>
            <th>{heading('city', 'Centre', true)}</th>
            <th>{heading('value', String(year))}</th>
            {from != null && (
              <>
                <th>{heading('delta', 'Δ')}</th>
                <th>{heading('change', 'Δ %')}</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, size).map((row) => {
            const active = selected.city.id === row.city.id
            return (
              <tr
                className={active ? 'selected' : ''}
                key={row.city.id}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') show(row)
                }}
              >
                <th scope="row">
                  <button
                    type="button"
                    className="area-pick"
                    title={title(row.city)}
                    aria-label={title(row.city)}
                    aria-pressed={active}
                    onClick={() => pick(row)}
                    onFocus={() => show(row)}
                    onBlur={() => show()}
                  >
                    <i aria-hidden="true" style={{ backgroundColor: cityColor({ row, compare: from != null }) }} />
                    {row.city.name}
                    {world && <small> · {row.city.owner}</small>}
                  </button>
                </th>
                <td>
                  <a href={wup.cities} title={urbanText({ unit, value: row.value, full: true })}>
                    {urbanText({ unit, value: row.value })}
                  </a>
                </td>
                {from != null && (
                  <>
                    <td title={urbanText({ unit, value: row.delta, signed: true, full: true })}>
                      {urbanText({ unit, value: row.delta, signed: true })}
                    </td>
                    <td>{percent(row.change)}</td>
                  </>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
      {!rows.length && <p className="sub">No centres match “{query}”.</p>}
      {size < rows.length && (
        <button type="button" className="area-pick" onClick={() => extend(size + 80)}>
          Show {Math.min(80, rows.length - size)} more · {figure({ value: rows.length - size })} remaining
        </button>
      )}
    </TableScroll>
  )
}

const CityTable = memo(function CityTable({ names, ...props }: TableProps) {
  const [term, search] = useState('')
  const rank = useRanking()
  const { rows, from, unit } = props
  const lexicon = useMemo(
    () =>
      rows.map((row) => ({
        row,
        text: findCity({ text: [row.city.name, row.city.owner, names.get(row.city.owner), row.city.id].join(' ') }),
      })),
    [rows, names],
  )
  const query = findCity({ text: term })
  const filtered = query ? lexicon.filter((item) => item.text.includes(query)).map((item) => item.row) : rows
  const sorted =
    rank.key === 'valuefalse'
      ? filtered
      : rank.sort(filtered, {
          city: (r) => r.city.name,
          value: (r) => r.value,
          delta: (r) => r.delta,
          change: (r) => r.change,
        })
  return (
    <div className="regional-ranking city-ranking">
      <div className="soc-row">
        <h3>{figure({ value: rows.length })} centres</h3>
        <small>
          {surfaces[unit][1]}
          {from != null && ' · Δ since ' + from}
        </small>
      </div>
      <input
        type="search"
        aria-label="Find a city"
        value={term}
        placeholder={props.world ? 'Find a city or country' : 'Find a city'}
        onChange={(e) => search(e.target.value)}
      />
      <CityPage key={query + rank.key} {...props} rows={sorted} query={term} heading={rank.heading} />
    </div>
  )
})

function CityDetail({
  selected,
  settings,
  owner,
  choose,
}: {
  selected: CityRow
  settings: Settings
  owner?: Place
  choose: DeskProps['choose']
}) {
  const { city, sample, point } = selected
  const { unit, year, from, dates, world } = settings
  const [label, suffix] = surfaces[unit]
  const old = from == null ? undefined : getSample({ city, year: from })
  const pivot = mapToPixel({ point, view: globalView })
  const view = magnify({ view: globalView, pivot, ratio: 22, center: true })
  const map =
    '&lat=' +
    point[1] +
    '&lon=' +
    point[0] +
    '&view=' +
    [view.k, view.x, view.y].map((n) => Number(n.toFixed(3))).join(',')
  const country = owner?.name ?? extra[city.owner] ?? city.owner
  const surfaceYear = Math.min(2020, year)
  const surface = getSample({ city, year: surfaceYear })
  const source = unit === 'people' ? wup.cityList : wup.cities
  const values = dates.map((date) => measure({ reading: getSample({ city, year: date }), unit }))
  const end = city.first + (city.samples.length - 1) * 5
  return (
    <div className="soc-columns regional-detail city-detail">
      <div>
        <div className="soc-row">
          <h3>
            {city.name}
            {world && ' · ' + country}
          </h3>
          <small>
            № {figure({ value: selected.rank })} · {label}
          </small>
        </div>
        <p className="soc-caption">
          <a href={wup.cityList}>UN centre {city.id} ↓</a> · {city.first === end ? end : city.first + '–' + end} ·{' '}
          <a href={wup.methods + '#page=45'}>{confidence[sample[5]]} plausibility</a>
        </p>
        <table className="area-composition">
          <thead>
            <tr>
              <th>Measure</th>
              {from != null && <th>{from}</th>}
              <th>{year > 2020 ? 'End' : year}</th>
              {from != null && <th>Δ %</th>}
            </tr>
          </thead>
          <tbody>
            {measures.map((key) => {
              const isSurface = key !== 'people'
              const current = measure({ reading: isSurface ? surface : sample, unit: key })
              const prior = measure({ reading: old, unit: key })
              const compare =
                prior && current != null && (!isSurface || surfaceYear !== from)
                  ? (current / prior - 1) * 100
                  : undefined
              return (
                <tr key={key} className={key === unit ? 'selected' : ''}>
                  <th scope="row">
                    <button
                      type="button"
                      disabled={current == null}
                      aria-pressed={key === unit}
                      onClick={() => setMeasure(key)}
                    >
                      {key === 'people'
                        ? 'Residents'
                        : key === 'area'
                          ? 'Area · km²'
                          : key === 'built'
                            ? 'Built · km²'
                            : key === 'density'
                              ? 'People/km²'
                              : 'Built m²/person'}
                      {year > 2020 && current != null && (
                        <>
                          {' '}
                          <small>· {isSurface ? surfaceYear : year}</small>
                        </>
                      )}
                    </button>
                  </th>
                  {from != null && <td>{urbanText({ unit: key, value: prior, full: true })}</td>}
                  <td>
                    <a href={wup.cities}>{urbanText({ unit: key, value: current, full: true })}</a>
                  </td>
                  {from != null && <td>{percent(compare)}</td>}
                </tr>
              )
            })}
          </tbody>
        </table>
        {year > 2020 && !surface && <p className="soc-caption">No 2020 area record.</p>}
        {from != null && !old && (
          <p className="soc-caption">
            First listed in {city.first} · No baseline in {from}.
          </p>
        )}
        {owner && (
          <p className="soc-caption city-links">
            {world && (
              <>
                <button
                  type="button"
                  className="urban-open"
                  onClick={() => {
                    choose(city.owner)
                    pickPlace(city.owner, city.id)
                  }}
                >
                  {country} →
                </button>
                {' · '}
              </>
            )}
            <a
              href={
                chapterPath({ key: 'population', id: owner.id }) +
                map +
                '&city=' +
                city.id +
                '&cityYear=' +
                year +
                '&gridYear=' +
                closestGrid(year) +
                '#settlement'
              }
            >
              Density at centre · {closestGrid(year)} ↑
            </a>
            {published.includes('climate') && (
              <>
                {' '}
                ·{' '}
                <a href={chapterPath({ key: 'climate', id: owner.id }) + map + '&year=' + year}>
                  Local climate · {year} →
                </a>
              </>
            )}
            {published.includes('exposure') && (
              <>
                {' '}
                ·{' '}
                <a href={chapterPath({ key: 'exposure', id: owner.id }) + map + '&year=' + Math.min(year, 2024)}>
                  Exposure · {Math.min(year, 2024)} →
                </a>
              </>
            )}
          </p>
        )}
      </div>
      <div>
        <div className="soc-row">
          <h3>{label}</h3>
          <span>
            {dates[0]}–{dates[dates.length - 1]}
          </span>
        </div>
        <Series
          years={dates}
          year={year}
          select={(date) => setYear(Math.max(city.first, Math.min(end, date)))}
          tickLabel={(date) =>
            dates.length > 10 || date === dates[0] || date === dates[dates.length - 1] || date % 20 === 0
              ? String(date)
              : ''
          }
          lines={[{ label: city.name, values, href: source }]}
          title={city.name + ' · ' + label}
          unit={suffix}
          format={(value, full) => urbanText({ unit, value, full })}
          zero={unit === 'people'}
        />
        <p className="soc-caption">
          {from != null && selected.delta != null && (
            <>
              Δ {from}–{year} ·{' '}
              <a href={source}>
                {urbanText({ unit, value: selected.delta, signed: true, full: true })} {suffix}
              </a>
              {' · '}
            </>
          )}
          <a href={wup.cities}>
            Population centre · {point[1]}°, {point[0]}°
          </a>
        </p>
      </div>
    </div>
  )
}

function Notes({ profile, rows, year }: { profile: UrbanProfile; rows: CityRow[]; year: number }) {
  const people = rows.reduce((n, r) => n + r.sample[0], 0)
  const publishedTotal = profile.series[3].p[year - 1950]
  const delta = people - publishedTotal
  return (
    <details className="soc-notes">
      <summary>
        City boundaries & totals · {figure({ value: delta, signed: true })} people vs the UN settlement table
      </summary>
      <p>
        {year} · <a href={wup.cityList}>{figure({ value: people })} in the named centres ↓</a> ·{' '}
        <a href={wup.level1}>{figure({ value: publishedTotal })} in the city class ↓</a>. Each total comes from its own
        file. For shares we use the settlement table.
      </p>
      <p>
        <a href={wup.methods + '#page=30'}>Border treatment</a> · The UN normally splits clusters at borders, with
        exceptions for Macao, Hong Kong, Monaco, Gibraltar and the Holy See. The city file assigns Macau–Zhuhai to
        Macao. Other gaps can remain, including centres near the size threshold.
      </p>
      <p>
        <a href={wup.methods + '#page=44'}>City IDs</a> · The UN links changing footprints to a 2025 reference. Several
        earlier centres can share one ID. Growth includes changes in boundaries. An absent centre has no reported
        measurement for that date.
      </p>
      <p>
        <a href={wup.methods + '#page=45'}>Plausibility</a> compares population estimates with independent population
        and land grids. Density divides residents by the full area. Built m²/person divides built-up km² × 1,000,000 by
        residents. Change divides the difference by the earlier value.
      </p>
    </details>
  )
}

function Loaded({
  cities,
  place,
  desk,
  settings,
  profile,
}: {
  cities: City[]
  place: Place
  desk: DeskProps
  settings: Settings
  profile: UrbanProfile
}) {
  const query = useQuery()
  const [preview, hover] = useState<CityRow>()
  const { world, unit, year, from } = settings
  const rows = useMemo(() => cityRows({ cities, year, unit, from }), [cities, year, unit, from])
  const selectID = Number(query.get('city'))
  const selected = rows.find((r) => r.city.id === selectID) ?? rows[0]
  const absent = selected?.city.id !== selectID && cities.find((c) => c.id === selectID)
  const names = useMemo(
    () => new Map([...desk.countries.map((c) => [c.id, c.name] as const), ...Object.entries(extra)]),
    [desk.countries],
  )
  const show = useCallback((row?: CityRow) => hover(row), [])
  return (
    <>
      {absent && (
        <p className="soc-caption">
          No {year} record for {absent.name}. The ranking shows centres listed in {year}.
        </p>
      )}
      {selected ? (
        <>
          <div className="regional-panels city-panels">
            <Suspense fallback={<div className="city-map-loading">Loading map…</div>}>
              <CityMap
                {...{ cities, rows, selected, preview, pick, unit }}
                compare={from != null}
                numeric={world ? undefined : place.numeric}
              />
            </Suspense>
            <CityTable key={year + '-' + unit} {...{ rows, selected, year, world, unit, from, show, names }} />
          </div>
          <CityDetail
            {...{ selected, settings }}
            owner={desk.countries.find((c) => c.id === selected.city.owner)}
            choose={desk.choose}
          />
        </>
      ) : (
        <p className="sub">
          No named centre in the UN list for {place.name} in {year}.
        </p>
      )}
      <Notes {...{ profile, rows, year }} />
    </>
  )
}

function CityContent({ desk, place }: { desk: DeskProps; place: Place }) {
  const query = useQuery()
  const settings = citySettings({ query })
  const { year, world } = settings
  const scope = world ? 'WLD' : place.id
  const cityData = useData<City[]>('cities/' + scope)
  const nation = useData<UrbanProfile>('urban/' + place.id)
  const global = useData<UrbanProfile>('urban/WLD')
  const profile = world ? global : nation
  return (
    <>
      <section id="cities" className="regional-profiles">
        <div className="chapter">
          <h2>{world ? 'World' : place.name} · Cities</h2>
          <Controls {...{ settings, place }} />
        </div>
        <p className="sub">
          <a href={wup.cityList}>UN WUP 2025 ↓</a> · Dense clusters from 50,000 residents · Five-year intervals
          {year > 2020 && ' · 2025 uses modelled grids and projected country totals'}
        </p>
        {!cityData.data ? (
          <Waiting {...cityData} label="city locations and estimates" />
        ) : !profile.data ? (
          <Waiting {...profile} label="city totals" />
        ) : (
          <Loaded key={scope} {...{ desk, place, settings }} cities={cityData.data} profile={profile.data} />
        )}
      </section>
      <section id="urban">
        {!nation.data ? (
          <Waiting {...nation} label="settlement profiles" />
        ) : !global.data ? (
          <Waiting {...global} label="world estimates" />
        ) : (
          <UrbanTrends profile={nation.data} name={place.name} world={global.data} />
        )}
      </section>
      <p className="soc-credit">
        © United Nations, DESA, Population Division (2025) ·{' '}
        <a href={wup.root}>World Urbanization Prospects, 2025 Revision, Online Edition</a>
        {' · '}Converted to people, recalculated ratios and changes ·{' '}
        <a href="https://creativecommons.org/licenses/by/3.0/igo/">CC BY 3.0 IGO</a>
      </p>
    </>
  )
}

export default function Cities(desk: DeskProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [ready, begin] = useState(
    () =>
      typeof window !== 'undefined' &&
      (!('IntersectionObserver' in window) || ['#cities', '#urban'].includes(location.hash)),
  )
  useEffect(() => {
    if (!ref.current || ready) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          begin(true)
          observer.disconnect()
        }
      },
      { rootMargin: '320px 0px' },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ready])
  const place = desk.countries.find((c) => c.id === desk.id)
  return (
    <div ref={ref} className="soc-cities">
      {ready && place ? (
        <CityContent {...{ desk, place }} />
      ) : (
        <>
          <section id="cities">
            <h2>Cities</h2>
          </section>
          <section id="urban">
            <h2>Settlement types</h2>
          </section>
        </>
      )}
    </div>
  )
}
