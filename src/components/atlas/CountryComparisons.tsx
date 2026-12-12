import { useState } from 'react'
import { short } from '../../atlas/format.ts'
import type { Reading, Series } from '../../atlas/country-society.ts'

const value = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })

function ReadingCell({ row, point }: { row: Series; point?: Reading }) {
  if (!point) return <span className="cs-number" aria-label={row.title + ' · No figure'}>—</span>
  const [year, v, n, low, high] = point
  const text = row.unit === '%' ? short(v) + '%' : value.format(v)
  const compact = row.unit === 'people' ? short(v) : text
  const href = row.id ? '?indicator=' + row.id + '&year=' + year : row.url
  return <a className="cs-number" href={href} title={row.title + ' · ' + year + ' · ' + text}>
    <strong>{text}</strong><strong className="cs-small">{compact}</strong>
    <small>{year}{n !== undefined && ' · n=' + n}</small>
    {low !== undefined && high !== undefined && <small>{value.format(low)} to {value.format(high)}</small>}
  </a>
}

function Trace({ row, years, markers }: { row: Series; years: number[]; markers: (Reading | undefined)[] }) {
  const { points, fixedMax } = row
  if (!points.length) return <small className="cs-trace">No figures</small>
  const min = Math.min(0, ...points.map(p => p[3] ?? p[1]), ...points.map(p => p[1]))
  const max = fixedMax ?? Math.max(0, ...points.map(p => p[4] ?? p[1]), ...points.map(p => p[1]))
  const x = (year: number) => +(4 + 352 * (year - years[0]) / (years.length - 1)).toFixed(2)
  const y = (v: number) => +(42 - 37 * (v - min) / (max - min || 1)).toFixed(2)
  const uncertainty = points.map(([year, , , low, high]) =>
    low === undefined || high === undefined ? '' : 'M' + x(year) + ',' + y(low) + 'V' + y(high)).join('')
  const line = points.map(([year, v], i) => {
    const move = points[i - 1]?.[0] !== year - 1 || row.unit === 'rating'
    return (move ? 'M' : 'L') + x(year) + ',' + y(v) + (move ? 'h0.1' : '')
  }).join('')
  return (
    <svg className="cs-trace" viewBox="0 0 360 47" preserveAspectRatio="none" aria-hidden="true">
      <path d={'M4 ' + y(0) + 'H356'} stroke="#b5c5c0" />
      {uncertainty && <path d={uncertainty} stroke="#b4d7cf" strokeWidth="4" />}
      <path d={line} fill="none" stroke="var(--sea)" strokeWidth={row.unit === 'rating' || row.id === 'migrants' ? 5 : 2}
        strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      {markers.map((point, i) => point &&
        <circle key={i} cx={x(point[0])} cy={y(point[1])} r="3" strokeWidth="1.8"
          stroke={i ? 'var(--sea)' : '#9d481e'} fill={i ? 'var(--sea)' : 'white'} />)}
    </svg>
  )
}

export function CountryComparisons({ rows, start, end, name }: {
  rows: Series[]; start: number; end: number; name: string
}) {
  const [from, setFrom] = useState(2000)
  const [to, setTo] = useState(0)
  const years = Array.from({ length: end - start + 1 }, (_, i) => start + i)
  const options = [...years].reverse().map(year => <option key={year}>{year}</option>)
  return <div className="cs-compare">
    <div className="cs-row cs-head">
      <span>Compare years</span>
      <span className="cs-axis">{[start, 2000, 2010, end].map(year => (
        <span key={year} style={{ left: (year - start) / (end - start) * 100 + '%' }}>{year}</span>
      ))}</span>
      <select aria-label={name + ' · first year'} value={from} onChange={e => setFrom(Number(e.target.value))}>{options}</select>
      <select aria-label={name + ' · second year'} value={to} onChange={e => setTo(Number(e.target.value))}>
        <option value="0">Latest</option>{options}
      </select>
    </div>
    {rows.map(row => {
      const first = row.points.find(p => p[0] === from)
      const second = to ? row.points.find(p => p[0] === to) : row.points.at(-1)
      return <div className="cs-row" key={row.title}>
        <a href={row.url}>{row.title} {row.id ? '↗' : '→'}<small>{row.note}</small></a>
        <Trace row={row} years={years} markers={[first, second]} />
        <ReadingCell row={row} point={first} />
        <ReadingCell row={row} point={second} />
      </div>
    })}
  </div>
}
