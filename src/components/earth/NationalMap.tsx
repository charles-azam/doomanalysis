import { useState } from 'react'
import { AtlasMap } from '../AtlasMap.tsx'
import { useRanking } from '../useRanking.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import { annual, countryScale, labelFor, longitudinal, type Indicators } from '../../model/earth/national.ts'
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
}: NationalProps) {
  const order = useRanking('value')
  const [query, filter] = useState('')
  const source = datasetFile(book, year)
  const comparison = useJSON<Snapshot>(source)
  const metric = display[current]
  const code = metric.code ?? current
  const identity = countries.find((c) => c.id === id)
  const marks = countries.map((place) => {
    const data = comparison?.value
    const value = annual({ data, id: place.id, key: current, metric })
    const flag = data?.[place.id]?.[code]?.[1]
    return {
      ...place,
      value,
      flag,
      label: labelFor({ value, unit: metric.unit }),
      detail: flag ? year + ' · ' + flag : undefined,
    }
  })
  const count = marks.filter((m) => m.value != null).length
  const clean = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const sorted = order
    .sort(marks, { name: (r) => r.name, value: (r) => r.value, flag: (r) => r.flag })
    .filter((r) => clean(r.name + ' ' + r.id).includes(clean(query.trim())))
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
          ? count + ' of ' + countries.length + ' economies'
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
            comparison?.value?.[id]?.[code] &&
            comparison.value[id][metric.denominator]?.[0] > 0 && (
              <p className="sub">
                {quantity(comparison.value[id][code][0], 5)} ÷{' '}
                {quantity(comparison.value[id][metric.denominator][0], 5)} {edition.variables[code]?.[1]}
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
                  <th>{order.heading('name', 'Country', true)}</th>
                  <th>{order.heading('value', metric.unit)}</th>
                  <th>{order.heading('flag', 'Flag', true)}</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => (
                  <tr key={r.id} className={id === r.id ? 'picked' : ''}>
                    <td>
                      <button type="button" onClick={() => choose(r.id)}>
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
                    <td title={r.flag ? edition.flags[r.flag] : ''}>{r.flag ?? '—'}</td>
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
        {edition.original[id] && (
          <a href={datasetFile(book, id)} download>
            {identity?.name} series ↓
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
          {edition.variables[code]?.[3]} · {edition.variables[code]?.[4]} economies with at least one value.{' '}
          {metric.denominator
            ? 'The flag refers to the numerator. The denominator is ' + edition.variables[metric.denominator]?.[0] + '.'
            : ''}{' '}
          Each end colour includes values beyond the last mark. The key stays fixed across years.
        </p>
      </details>
      {points.some((p) => p != null) && (
        <Series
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
