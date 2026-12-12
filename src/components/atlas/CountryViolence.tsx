import { useState } from 'react'
import {
  count, issues, kinds, labels, legend, link, shade, violenceYears, years, type CountryViolence as Report, type Annual,
} from '../../atlas/country-violence.ts'

function Parties({ report, year, rows, deaths }: {
  report: Report; year: number; rows: Annual[]; deaths: number
}) {
  const { country, actors } = report
  const [all, setAll] = useState(false)
  const shown = all ? rows : rows.slice(0, 4)
  return <div className="cs-parties">
    <div className="between">
      <b aria-live="polite">{year} · {count(deaths)} estimated {deaths === 1 ? 'death' : 'deaths'}</b>
      <a className="action" href={link({ country, year })}>Map & records →</a>
    </div>
    {!rows.length && <p className="note">No qualifying event recorded here in {year}.</p>}
    {shown.map(([, pair, kind, best, low, high, events, issue]) => {
      const [a, b] = actors[pair]
      return <a className="cs-party" key={pair} href={link({ country, year, pair })}>
        <span>
          {a} <em>{kind === 'civilians' ? '→' : 'vs'}</em> {b}
          <small>{labels[kind]}{issue && ' · ' + issues[issue]} · {count(events)} {events === 1 ? 'event' : 'events'}</small>
        </span>
        <span>
          <b>{count(best)}</b>
          <small>{low === null || high === null ? 'No range' : count(low) + '–' + count(high)}</small>
        </span>
      </a>
    })}
    {rows.length > 4 && <button className="action" onClick={() => setAll(!all)} aria-expanded={all}>
      {all ? 'Show fewer ↑' : 'Show all ' + rows.length + ' records ↓'}
    </button>}
  </div>
}

export function CountryViolence({ report }: { report: Report }) {
  const { country, start, end, rows } = report
  const latest = Math.max(...rows.map(r => r[0]))
  const [year, setYear] = useState(latest)
  const panel = violenceYears(report)
  const current = panel.get(year)!
  const change = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const offset = Math.floor((event.clientX - rect.left) / rect.width * years.length)
    const target = years[0] + offset
    if (target >= start && target <= end) setYear(target)
  }
  return <div className="cs-violence">
    <div>
      <div className="between cs-year">
        <label>Deaths in <select aria-label="Conflict year" value={year} onChange={e => setYear(Number(e.target.value))}>
          {Array.from(panel.keys()).reverse().map(y => <option key={y}>{y}</option>)}
        </select></label>
        <button className="link" onClick={() => setYear(latest)}>Last event year · {latest}</button>
      </div>
      <div className="cs-heat cs-heat-axis">
        <span>Conflict type</span>
        <span className="cs-axis">{[1989, 2000, 2010, 2025].map(y =>
          <span key={y} style={{ left: (y - years[0]) / (years.length - 1) * 100 + '%' }}>{y}</span>)}</span>
        <span>{year}</span>
      </div>
      {kinds.map(kind => {
        const name = labels[kind]
        const cells = years.map(y => {
          const n = panel.get(y)?.totals[kind]
          return n === undefined ? undefined : shade(n)
        })
        const url = link({ country, year, kind })
        return <div className="cs-heat" key={kind}>
          <a href={url}>{name}</a>
          <div className="cs-stripe" aria-hidden="true" onClick={change}>
            <svg viewBox={`0 0 ${years.length} 1`} preserveAspectRatio="none">
              {legend.map(([, color]) => {
                const d = cells.map((c, i) => c === color ? 'M' + i + ' 0h.94v1h-.94z' : '').join('')
                return d && <path key={color} fill={color} d={d} />
              })}
            </svg>
            <i style={{ left: (year - years[0]) / years.length * 100 + '%', width: 100 / years.length + '%' }} />
          </div>
          <a href={url} aria-label={name + ' · ' + year + ' · ' + count(current.totals[kind]) + ' deaths'}>{count(current.totals[kind])}</a>
        </div>
      })}
      <div className="cs-key">
        {legend.map(([, color, label]) => <span key={color}><i style={{ background: color }} />{label}</span>)}
        {start > years[0] && <span><i className="cs-gap" />No coverage</span>}
      </div>
      <small>Select a year to see the parties. Open a row for sources and low–high estimates.</small>
    </div>
    <Parties key={year} report={report} year={year} rows={current.rows} deaths={current.deaths} />
  </div>
}
