import { useState, type ReactNode } from 'react'
import { AtlasMap } from '../AtlasMap.tsx'
import { useRanking } from '../useRanking.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import {
  annual,
  countryScale,
  labelFor,
  longitudinal,
  reportingPlaces,
  type ReportingAreas,
  type Indicators,
} from '../../model/earth/national.ts'
import { datasetFile, type Snapshot, type SeriesBook, type Edition, quantity } from '../../model/earth/observations.ts'
import Series from './Series.tsx'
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
}: NationalProps) {
  const order = useRanking('value')
  const [query, filter] = useState('')
  const source = datasetFile(book, year)
  const comparison = useJSON<Snapshot>(source)
  const prior = useJSON<Snapshot>(priorYear ? datasetFile(book, priorYear) : undefined)
  const metric = display[current]
  const code = metric.code ?? current
  const areas = reportingPlaces({ countries, groups })
  const identity = areas.find((c) => c.id === id)
  const reporter = identity?.reporter ?? id
  const marks = areas.map((place) => {
    const data = comparison?.value
    const value = annual({ data, id: place.reporter, key: current, metric })
    const flag = data?.[place.reporter]?.[code]?.[1]
    return {
      ...place,
      value,
      flag,
      previous: annual({ data: prior?.value, id: place.reporter, key: current, metric }),
      label: labelFor({ value, unit: metric.unit }),
      detail: flag ? year + ' · ' + flag : undefined,
    }
  })
  const rows = marks.filter((m) => m.id === m.reporter)
  const count = rows.filter((m) => m.value != null).length
  const clean = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const sorted = order
    .sort(rows, { name: (r) => r.name, value: (r) => r.value, flag: (r) => r.flag, previous: (r) => r.previous })
    .filter((r) => clean(r.searchTerms).includes(clean(query.trim())))
  const scale = countryScale(metric)
  const selected = marks.find((m) => m.id === id)
  const first = Math.min(...years),
    end = Math.max(...years)
  const points = Array.from({ length: end - first + 1 }, (_, i) =>
    longitudinal({ data: series, key: current, year: first + i, metric }),
  )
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
      <div className="earth-national">
        <AtlasMap
          marks={marks}
          chosen={id}
          onPick={choose}
          title={metric.name + ' in ' + year}
          interactive
          scale={scale}
        />
        <div>
          <div className="earth-current">
            <strong>{identity?.name}</strong>
            <a href={href(current, year)}>{selected?.label}</a>
          </div>
          {metric.denominator &&
            comparison?.value?.[reporter]?.[code] &&
            comparison.value[reporter][metric.denominator]?.[0] > 0 && (
              <p className="sub">
                {quantity(comparison.value[reporter][code][0], 5)} {edition.variables[code]?.[1]} ÷{' '}
                {quantity(comparison.value[reporter][metric.denominator][0], 5)}{' '}
                {edition.variables[metric.denominator]?.[1]}
                {metric.factor === 100 ? ' × 100' : ''}
              </p>
            )}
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
          Each end colour includes values beyond the last mark. The key stays fixed across years.
        </p>
      </details>
      {showHistory && points.some((p) => p != null) && (
        <Series
          selectOnClick
          title={metric.name}
          unit={metric.unit}
          active={year}
          pick={selectYear}
          dates={years}
          lines={[{ points, color: '#11695f', label: identity?.name ?? id, href: href(current, year), digits: 3 }]}
          start={first}
          compact
        />
      )}
    </section>
  )
}
