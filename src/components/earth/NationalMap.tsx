import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { AtlasMap } from '../AtlasMap.tsx'
import { useRanking } from '../useRanking.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import {
  annual,
  comparisonCountry,
  countryScale,
  historyPoints,
  labelFor,
  reportingPlaces,
  ratioExpression,
  type ReportingAreas,
  type Indicators,
} from '../../model/earth/national.ts'
import { updateSearch } from '../../model/earth/field.ts'
import { datasetFile, type Snapshot, type SeriesBook, type Edition, quantity } from '../../model/earth/observations.ts'
import Series, { type Line } from './Series.tsx'
import { useJSON } from './useGrid.ts'
export type NationalProps = DeskProps & {
  book: string
  edition: Edition
  display: Indicators
  years: number[]
  year: number
  current: string
  href: (key: string, year: number) => string
  change: (key: string, year: number) => void
  series?: SeriesBook
  title: string
  anchor?: string
  interval?: (year: number) => string
  groups?: ReportingAreas
  groupTools?: ReactNode
  priorYear?: number
  showHistory?: boolean
  formula?: (args: { row: Snapshot[string]; key: string }) => string | undefined
}

function watchComparison(refresh: () => void) {
  window.addEventListener('atlas-position', refresh)
  window.addEventListener('popstate', refresh)
  return () => {
    window.removeEventListener('atlas-position', refresh)
    window.removeEventListener('popstate', refresh)
  }
}
const comparisonId = () => new URLSearchParams(location.search).get('compare')

type TrendProps = Pick<NationalProps, 'id' | 'countries' | 'edition' | 'current' | 'years' | 'year' | 'series'> & {
  metric: Indicators[string]
  source: string
  other: ReturnType<typeof comparisonCountry>
  pick: (year: number) => void
}

function NationalTrend(props: TrendProps) {
  const { id, countries, other, edition, current, years, year, series, metric, source, pick } = props
  const result = useJSON<SeriesBook>(other?.url)
  const name = countries.find((c) => c.id === id)?.name ?? id
  const home = historyPoints({ data: series, years, key: current, metric })
  const lines: Line[] = [{ label: name, points: home.points, color: '#11695f', href: source, digits: 3 }]
  const missing = (country: string) => country + ' · No observations for this measure.'
  const notices = []
  if (!home.observed && (series || !edition.original[id])) notices.push(missing(name))
  if (other) {
    const peer = historyPoints({ data: result?.value, years, key: current, metric })
    if (peer.observed) {
      lines.push({ label: other.name, points: peer.points, color: '#805331', dashed: true, href: source, digits: 3 })
    } else if (result?.failed) notices.push(other.name + ' · Series unavailable.')
    else if (other.url && !result) notices.push('Loading ' + other.name + '…')
    else notices.push(missing(other.name))
  }
  function compare(value: string) {
    updateSearch({ compare: value || undefined })
    window.dispatchEvent(new Event('atlas-position'))
  }
  return (
    <>
      <div className="earth-field-tools trend-choice">
        <label>
          Compare with
          <select
            aria-label="Compare with"
            className="earth-choose"
            value={other?.id ?? ''}
            onChange={(e) => compare(e.target.value)}
          >
            <option value="">None</option>
            {countries.map((c) =>
              c.id === id ? null : (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ),
            )}
          </select>
        </label>
        <span className="sub" role="status" style={{ margin: 0 }}>
          {notices.join(' ')}
        </span>
      </div>
      {(home.observed || lines.length > 1) && (
        <Series
          selectOnClick
          title={metric.name}
          unit={metric.unit}
          active={year}
          pick={pick}
          dates={years}
          lines={lines}
          start={home.start}
          compact
        />
      )}
    </>
  )
}

export function NationalMap({
  book,
  edition,
  display,
  years,
  year,
  current,
  href,
  change,
  series,
  id,
  choose,
  countries,
  title,
  anchor,
  interval,
  groups,
  groupTools,
  priorYear,
  showHistory = true,
  formula,
}: NationalProps) {
  const order = useRanking('value')
  const [query, filter] = useState('')
  const source = datasetFile(book, year)
  const comparison = useJSON<Snapshot>(source)
  const prior = useJSON<Snapshot>(priorYear ? datasetFile(book, priorYear) : undefined)
  const metric = display[current]
  const code = metric.code ?? current
  // The hectares, tonnes or cubic metres behind a share, where the source gives them.
  const counted = metric.denominator ? Object.entries(display).find(([key, entry]) => (entry.code ?? key) === code && !entry.denominator)?.[1] : undefined
  const areas = reportingPlaces({ countries, groups })
  const identity = areas.find((c) => c.id === id)
  const reporter = identity?.reporter ?? id
  const marks = areas.map((place) => {
    const data = comparison?.value
    const value = annual({ data, id: place.reporter, key: current, metric })
    const flag = data?.[place.reporter]?.[code]?.[1]
    const whole = counted && annual({ data, id: place.reporter, key: code, metric: counted })
    return {
      ...place,
      value,
      flag,
      previous: annual({ data: prior?.value, id: place.reporter, key: current, metric }),
      label: labelFor({ value, unit: metric.unit }),
      detail: [whole == null ? undefined : labelFor({ value: whole, unit: counted!.unit }), flag ? year + ' · ' + flag : undefined].filter(Boolean).join(' · ') || undefined,
    }
  })
  const rows = marks.filter((m) => m.id === m.reporter)
  const requested = useSyncExternalStore(watchComparison, comparisonId, () => null)
  const comparisonRow = showHistory
    ? comparisonCountry({ requested, id: reporter, countries: rows, book, edition })
    : undefined
  const count = rows.filter((m) => m.value != null).length
  const clean = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const sorted = order
    .sort(rows, { name: (r) => r.name, value: (r) => r.value, flag: (r) => r.flag, previous: (r) => r.previous })
    .filter((r) => clean(r.searchTerms).includes(clean(query.trim())))
  const scale = countryScale(metric)
  const selected = marks
    .filter((m) => m.id === id || m.id === comparisonRow?.id)
    .sort((a, b) => Number(b.id === id) - Number(a.id === id))
  function selectYear(v: number) {
    const next = years.reduce((a, b) => (Math.abs(a - v) <= Math.abs(b - v) ? a : b))
    change(current, next)
  }
  return (
    <section className="earth-block" id={anchor ?? book + '-comparison'}>
      <header>
        <h2>{title}</h2>
        <div className="earth-field-tools">
          {groupTools}
          <select value={current} aria-label={title + ' measure'} onChange={(e) => change(e.target.value, year)}>
            {Object.entries(display).map(([k, metric]) => (
              <option key={k} value={k}>
                {metric.name}
              </option>
            ))}
          </select>
          <select value={year} aria-label={title + ' year'} onChange={(e) => selectYear(Number(e.target.value))}>
            {years.map((yr) => (
              <option key={yr} value={yr}>
                {interval?.(yr) ?? yr}
              </option>
            ))}
          </select>
        </div>
      </header>
      <p className="sub">
        {metric.note ? metric.note + ' · ' : ''}
        {metric.unit} · {interval?.(year) ?? year} ·{' '}
        {comparison?.value
          ? groups
            ? count + ' reporting areas'
            : count + ' of ' + countries.length + ' economies'
          : comparison?.failed
            ? 'Year unavailable'
            : 'Loading…'}{' '}
        ·{' '}
        <a href={href(current, year)} target="_blank" rel="noreferrer">
          Source ↗
        </a>
      </p>
      <div className={showHistory ? 'earth-national earth-trends' : 'earth-national'}>
        <div>
          {' '}
          <AtlasMap
            marks={marks}
            chosen={id}
            onPick={choose}
            title={metric.name + ' in ' + year}
            interactive
            scale={scale}
          />
          {showHistory && (
            <NationalTrend
              other={comparisonRow}
              id={reporter}
              countries={rows}
              edition={edition}
              current={current}
              metric={metric}
              year={year}
              years={years}
              series={series}
              source={href(current, year)}
              pick={selectYear}
            />
          )}
        </div>
        <div>
          {selected.map((place) => {
            const row = comparison?.value?.[place.reporter]
            const expression =
              row && (formula?.({ row, key: current }) ?? ratioExpression({ row, metric, code, edition }))
            return (
              <div key={place.id}>
                <div className="earth-current">
                  <strong>{place.name}</strong>
                  {place.value == null ? (
                    <span>—</span>
                  ) : (
                    <a href={href(current, year)} title={String(place.value)}>
                      {place.label}
                    </a>
                  )}
                </div>
                {expression && (
                  <p className="sub">
                    <a href={datasetFile(book, place.reporter)} title={place.name + ' · ' + year + ' · Source values'}>
                      {expression}
                    </a>
                  </p>
                )}
              </div>
            )
          })}
          <input
            aria-label={title + ' country search'}
            placeholder="Find a country"
            type="search"
            value={query}
            onChange={(e) => filter(e.target.value)}
          />
          <div className="earth-scroll">
            <table>
              <thead>
                <tr>
                  <th>{order.heading('name', groups ? 'Area' : 'Country', true)}</th>
                  <th>{order.heading('value', priorYear ? String(year) : metric.unit)}</th>
                  <th>
                    {priorYear ? order.heading('previous', String(priorYear)) : order.heading('flag', 'Flag', true)}
                  </th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => (
                  <tr key={r.id} className={reporter === r.id ? 'picked' : ''}>
                    <td>
                      <button
                        type="button"
                        data-reporting-group={groups?.[r.id] ? 'combined' : undefined}
                        onClick={() => choose(r.id === reporter ? id : r.id)}
                      >
                        {r.name}
                      </button>
                    </td>
                    <td>
                      {r.value == null ? (
                        '—'
                      ) : (
                        <a href={href(current, year)} target="_blank" rel="noreferrer" title={String(r.value)}>
                          {quantity(r.value, 4)}
                        </a>
                      )}
                    </td>
                    {priorYear ? (
                      <td>
                        {r.previous == null ? (
                          '—'
                        ) : (
                          <a
                            href={href(current, priorYear)}
                            target="_blank"
                            rel="noreferrer"
                            title={String(r.previous)}
                          >
                            {quantity(r.previous, 4)}
                          </a>
                        )}
                      </td>
                    ) : (
                      <td title={r.flag ? edition.flags[r.flag] : ''}>{r.flag ?? '—'}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {!sorted.length && <p>No matching country.</p>}
          </div>
        </div>
      </div>
      <div className="earth-credit">
        <a href={source} download>
          {year} data ↓
        </a>
        {priorYear && (
          <a href={datasetFile(book, priorYear)} download>
            {priorYear} data ↓
          </a>
        )}
        {edition.original[reporter] && (
          <a href={datasetFile(book, reporter)} download>
            {groups?.[id] ? reporter + ' source' : identity?.name} series ↓
          </a>
        )}
        {comparisonRow?.url && (
          <a href={comparisonRow.url} download>
            {comparisonRow.name} series ↓
          </a>
        )}
      </div>
      <details className="earth-method">
        <summary>Source flags and coverage</summary>
        <p>
          {Object.entries(edition.flags).map(([code, note]) => (
            <span key={code}>
              <b>{code}</b> {note} ·{' '}
            </span>
          ))}
          — Missing.
        </p>
        <p>
          {edition.variables[code]?.[0]} · {edition.variables[code]?.[1]} · {edition.variables[code]?.[2]}–
          {edition.variables[code]?.[3]} · {edition.variables[code]?.[4]} {groups ? 'reporting areas' : 'economies'}{' '}
          with at least one value.{' '}
          {metric.denominator
            ? 'The flag refers to the numerator. The denominator is ' + edition.variables[metric.denominator]?.[0] + '.'
            : ''}{' '}
          Each end colour includes values beyond the last mark. The key stays fixed across years.{' '}
          <a href="/atlas/earth/coverage.json" download>
            All series, units and annual coverage ↓
          </a>
        </p>
      </details>
    </section>
  )
}
