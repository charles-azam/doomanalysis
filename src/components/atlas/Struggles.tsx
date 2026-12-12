import { useState, useSyncExternalStore } from 'react'
import type { Location } from '../../atlas/format.ts'
import {
  byPair, count, explore, filters, issues, labels, link, locations, pairs, placeName, selection, shade, sources, years,
  type Annual, type Filter, type Selection,
} from '../../atlas/struggles.ts'
import { StrugglesMap } from './StrugglesMap.tsx'

const subscribe = (update: () => void) => {
  window.addEventListener('popstate', update)
  return () => window.removeEventListener('popstate', update)
}
const current = () => window.location.search
const initial = () => ''
const codes = Object.keys(locations)
const earlier = codes.filter(c => locations[c].end < 2025)
const actor = (name: string, full?: string) =>
  full && full.length <= 56 ? full : name

function RecordDetail({ row, code, go, name }: {
  row: Annual
  code: string
  go: (change: Partial<Selection>) => void
  name: (code: string) => string
}) {
  const [year, pair, , best, low, high, n, issue] = row
  const p = pairs[pair]
  const local = locations[code]
  const history = local.rows.filter(r => r[1] === pair)
  const others = codes.filter(k => k !== code && locations[k].rows.some(r => r[0] === year && r[1] === pair))
  const source = p.type === '2' ? sources.groups : issue === null ? sources.violence : sources.dyads
  const visit = (target: string, y: number) => go({ country: target, year: y, kind: 'all', pair, q: '' })
  return (
    <div className="str-evidence">
      <button className="action" onClick={() => visit(code, year)}>{name(code)} · {year} →</button>
      <p>{p.a}{p.fullA && ' (' + p.fullA + ')'} {p.type === '3' ? '→' : 'vs'} {p.b}{p.fullB && ' (' + p.fullB + ')'}</p>
      {p.type === '1' && <p>Conflict issue · {issue ? issues[issue] : 'No dyadic record for this year'}</p>}
      <p><b>{count(best)} deaths</b> · {low === null || high === null ? 'Inconsistent range omitted' : 'Low ' + count(low) + ' · High ' + count(high)}
        <br />Sum of {count(n)} UCDP {n === 1 ? 'event' : 'events'} in this location</p>
      {history.length > 1 && <>
        <strong>Years recorded here</strong>
        <div className="str-record-years">
          {history.map(([y, , , v]) =>
            <button key={y} aria-pressed={y === year} onClick={() => visit(code, y)}>{y} · {count(v)}</button>
          )}
        </div>
      </>}
      {others.length > 0 && <p>Also recorded in {others.map(k =>
        <button key={k} className="link" onClick={() => visit(k, year)}>{name(k)}</button>
      )}</p>}
      <p>GED 26.1 · Country {local.gw} · Dyad {pair} · {year}<br />
        <a href={sources.events}>Event CSV (ZIP)</a> · <a href={source}>Classification</a> · <a href={link({ country: code, year, pair })}>Record link</a>
      </p>
    </div>
  )
}

function Records({ entries, go, view, name }: {
  entries: { code: string; row: Annual }[]
  go: (change: Partial<Selection>) => void
  view: Selection
  name: (code: string) => string
}) {
  const [limit, setLimit] = useState(20)
  const [open, setOpen] = useState(view.pair ? view.country + '/' + view.pair : '')
  const first = entries.find(e => e.code === view.country && e.row[1] === view.pair)
  const ranked = first ? [first, ...entries.filter(e => e !== first)] : entries
  return (
    <div className="str-rows">
      {ranked.slice(0, limit).map(({ code, row }) => {
        const [, id, kind, deaths] = row
        const pair = pairs[id]
        const key = code + '/' + id
        return (
          <div className="str-entry" key={key}>
            <button type="button" className="str-record" aria-expanded={key === open} onClick={() => setOpen(open === key ? '' : key)}>
              <span>
                <small>{!view.country && <b>{name(code)} · </b>}{labels[kind]}</small>
                {actor(pair.a, pair.fullA)} <em>{pair.type === '3' ? '→' : 'vs'}</em> {actor(pair.b, pair.fullB)}
              </span>
              <strong>{count(deaths)}</strong>
              <span className="plus">{open === key ? '−' : '+'}</span>
            </button>
            {key === open && <RecordDetail row={row} code={code} go={go} name={name} />}
          </div>
        )
      })}
      {ranked.length > limit && <button className="action" onClick={() => setLimit(limit + 20)}>Show {Math.min(ranked.length - limit, 20)} more ↓</button>}
    </div>
  )
}

function PairHistory({ view, go, name }: {
  view: Selection
  go: (change: Partial<Selection>) => void
  name: string
}) {
  const [limit, setLimit] = useState(10)
  const series = byPair(view)
  if (!series.length) return null
  const site = locations[view.country]
  const covered = years.filter(y => site.start <= y && y <= site.end)
  const show = (pair: number, year: number) => {
    go({ pair, year })
    document.getElementById('str-records')?.scrollIntoView({ block: 'nearest' })
  }
  return (
    <section className="str-history">
      <h2>{name} · {site.start === site.end ? site.end : site.start + '–' + site.end}</h2>
      <p className="note">{series.length} {series.length === 1 ? 'pair' : 'pairs'} · Deaths by year on the map scale · Open a colored cell for the record. Blank years have no matching record.</p>
      <div className="str-matrix str-head">
        <b>Parties</b>
        <div>{covered.map(y => <span key={y}>{y % 5 === 0 && y > site.start && y < site.end ? y : ''}</span>)}</div>
        <b>Total</b>
      </div>
      {series.slice(0, limit).map(({ pair, values, total }) => {
        const p = pairs[pair]
        const label = actor(p.a, p.fullA) + (p.type === '3' ? ' → ' : ' vs ') + actor(p.b, p.fullB)
        const peak = [...values].sort((a, b) => b[1] - a[1])[0][0]
        return <div key={pair} className="str-matrix">
          <button onClick={() => show(pair, peak)} title={'Open highest annual estimate · ' + peak}>{label}</button>
          <div>{covered.map(y => {
            const n = values.get(y)
            const title = y + ' · ' + count(n ?? 0) + ' deaths'
            return n === undefined ? <span key={y} /> :
              <button key={y} style={{ backgroundColor: shade(n) }} onClick={() => show(pair, y)}
                title={title} aria-label={label + ' · ' + title} />
          })}</div>
          <b>{count(total)}</b>
        </div>
      })}
      {limit < series.length && <button className="action" onClick={() => setLimit(series.length)}>Show all {series.length} pairs ↓</button>}
    </section>
  )
}

function Timeline({ year, name, annual, choose }: {
  year: number
  name: string
  annual: Map<number, number>
  choose: (year: number) => void
}) {
  const [hover, setHover] = useState<number>()
  const max = Math.max(1, ...annual.values())
  const caption = (y: number) => y + (annual.has(y) ? ' · ' + count(annual.get(y)!) + ' deaths' : ' · No figure')
  return (
    <div className="str-time">
      <div className="between">
        <b>{name} · {caption(hover ?? year)}</b>
        <div>
          <button aria-label="Previous year" disabled={year === 1989} onClick={() => choose(year - 1)}>‹</button>
          <select aria-label="Year" value={year} onChange={e => choose(Number(e.target.value))}>
            {years.map(y => <option key={y}>{y}</option>)}
          </select>
          <button aria-label="Next year" disabled={year === 2025} onClick={() => choose(year + 1)}>›</button>
        </div>
      </div>
      <div className="str-bars" onMouseLeave={() => setHover(undefined)}>
        {years.map(y => {
          const n = annual.get(y)
          return (
            <button key={y} aria-label={caption(y)} aria-pressed={y === year} onMouseEnter={() => setHover(y)} onClick={() => choose(y)}>
              <i className={n === undefined ? 'str-gap' : ''} style={{ height: n === undefined ? '100%' : n ? 'max(3px, ' + (n / max * 100) + '%)' : '1px' }} />
              {[1989, 2000, 2010, 2020, 2025].includes(y) && <small>{y}</small>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Struggles({ places, members }: { places: Location[]; members: string[] }) {
  const search = useSyncExternalStore(subscribe, current, initial)
  const view = selection({ search })
  const { year, country, kind, q } = view
  const { entries, totals, annual } = explore(view)
  const atlas = new Map(places.map(p => [p.iso, p]))
  const name = (code: string) => code ? atlas.get(code)?.name ?? placeName(code) : 'All locations'
  const sorted = codes.filter(c => !earlier.includes(c)).sort((a, b) => name(a).localeCompare(name(b), 'en'))
  const go = (change: Partial<Selection>) => {
    window.history.replaceState(null, '', link({ ...view, pair: 0, ...change }))
    window.dispatchEvent(new Event('popstate'))
  }
  const choose = (code: string) => {
    const site = locations[code]
    go({ country: code, year: site ? Math.max(site.start, Math.min(site.end, year)) : year })
  }
  const countryPage = atlas.get(country)
  const empty = !annual.has(year) ? 'No separate figure for this year.' : 'No matching records this year.'
  const neighbors = years.filter(y => annual.get(y)).sort((a, b) => Math.abs(a - year) - Math.abs(b - year))
  const previous = earlier.find(c => locations[c].gw === locations[country]?.gw && c !== country && locations[c].rows.length)
  return (
    <section className="str" aria-label="Explore organized violence">
      <div className="str-tools">
        <select aria-label="Country or territory" value={country} onChange={e => choose(e.target.value)}>
          <option value="">All locations</option>
          {sorted.map(c => <option key={c} value={c}>{name(c)}</option>)}
          <optgroup label="Earlier reporting units">
            {earlier.map(c => <option key={c} value={c}>{name(c)}</option>)}
          </optgroup>
        </select>
        <select aria-label="Type of violence" value={kind} onChange={e => go({ kind: e.target.value as Filter })}>
          {Object.entries(filters).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
        <input type="search" aria-label="Find a group or government" placeholder="Find a group or government" value={q} onChange={e => go({ q: e.target.value })} />
        <button className="action" onClick={() => go({ country: '', year: 2025, q: '', kind: 'all' })}>Reset</button>
      </div>
      <div className="str-grid">
        <div>
          <StrugglesMap places={places} country={country} totals={totals} choose={choose} year={year} />
          <Timeline name={name(country)} year={year} annual={annual} choose={y => go({ year: y })} />
        </div>
        <div className="str-panel" id="str-records">
          <div className="between">
            <h2>{name(country)} · {year}</h2>
            {country && <button className="action" onClick={() => choose('')}>World ×</button>}
          </div>
          {countryPage && <div className="str-jump">
            <a className="action" href={countryPage.url}>Country profile →</a>
            <a className="action" href={'/conflict/#' + country}>Political history →</a>
            {members.includes(country) && <a className="action" href={'/disputes/?country=' + country}>Trade disputes →</a>}
            {previous && <button className="action" onClick={() => choose(previous)}>{name(previous)} →</button>}
          </div>}
          {country === 'GW666' && <p className="note">UCDP reports one combined location. <a className="link" href={atlas.get('ISR')?.url}>Israel</a> · <a className="link" href={atlas.get('PSE')?.url}>West Bank and Gaza</a></p>}
          <small className="between" aria-live="polite">
            <span>{entries.length} {entries.length === 1 ? 'record' : 'records'} · Open for years and sources</span><b>Deaths</b>
          </small>
          {entries.length ? <Records key={search} entries={entries} go={go} view={view} name={name} /> :
            <p className="note">{empty} {neighbors.length > 0 && <button className="link" onClick={() => go({ year: neighbors[0] })}>See {neighbors[0]}</button>}</p>}
        </div>
      </div>
      {country && <PairHistory key={country + kind + q} view={view} name={name(country)} go={go} />}
    </section>
  )
}
