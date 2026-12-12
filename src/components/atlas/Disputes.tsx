import { useState, useSyncExternalStore } from 'react'
import { cases, docket, members, parseDisputes, records, topics, years, type Dispute, type Filters } from '../../atlas/disputes.ts'

type Names = Record<string, { name: string; url?: string }>
const subscribe = (update: () => void) => {
  window.addEventListener('popstate', update)
  return () => window.removeEventListener('popstate', update)
}
const current = () => window.location.search
const initial = () => ''
const reset: Filters = { country: '', role: '', other: '', year: '', topic: '' }

function Filings({ rows, names, goods, choose }: {
  rows: Dispute[]
  names: Names
  goods: Record<string, string>
  choose: (iso: string) => void
}) {
  const [limit, setLimit] = useState(30)
  const party = (iso: string) => <button key={iso} onClick={() => choose(iso)}>{names[iso].name}</button>
  return (
    <div className="dp-list">
      <div className="dp-line dp-head"><span>Request</span><span>Filed by</span><span>Against</span><span>Issue and product chapters</span></div>
      {rows.slice(0, limit).map(c =>
        <div className="dp-line" key={c.id}>
          <a className="action" href={docket(c.id)}>DS{c.id} ↗<small>{c.date}</small></a>
          <div className="dp-parties">{c.complainants.map(party)}</div>
          <div className="dp-parties">{party(c.respondent)}</div>
          <div className="dp-issue">
            <a href={docket(c.id)}>{topics[c.topic]}</a>
            {c.chapters.length > 3 ?
              <details><summary>{c.chapters.length} chapters ↓</summary>
                {c.chapters.map(code => <small key={code}>{code} · {goods[code] ?? 'Special classification'}</small>)}
              </details> :
              <small>{c.chapters.map(code => code + ' · ' + (goods[code] ?? 'Special classification')).join(' / ') || 'No goods codes in this dataset'}</small>}
          </div>
        </div>
      )}
      {!rows.length && <p className="note">No requests match these filters in this historical sample.</p>}
      {rows.length > limit && <button className="action" onClick={() => setLimit(limit + 30)}>Show {Math.min(30, rows.length - limit)} more ↓</button>}
    </div>
  )
}

export function Disputes({ names, goods }: { names: Names; goods: Record<string, string> }) {
  const query = useSyncExternalStore(subscribe, current, initial)
  const filters = parseDisputes({ query })
  const { country, year, topic, role, other } = filters
  const change = (patch: Partial<Filters>) => {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries({ ...filters, ...patch })) if (v) params.set(k, v)
    window.history.replaceState(null, '', '/disputes/' + (params.size ? '?' + params : ''))
    window.dispatchEvent(new Event('popstate'))
  }
  const choose = (iso: string) => change({ ...reset, country: iso })
  const sorted = [...members].sort((a, b) => names[a].name.localeCompare(names[b].name, 'en'))
  const option = (iso: string) => <option value={iso} key={iso}>{names[iso].name}</option>
  const opposites = sorted.filter(iso => iso !== country && records({
    rows: cases, filters: { ...reset, country, other: iso },
  }).length)
  const period = records({ rows: cases, filters: { ...filters, year: '' } })
  const rows = records({ rows: period, filters })
  const counts = years.map(y => period.filter(c => c.date.startsWith(y)).length)
  const max = Math.max(1, ...counts)
  const selected = names[country]
  return (
    <section className="dp">
      <div className="dp-filters">
        <select aria-label="WTO member" value={country} onChange={e => change({ country: e.target.value, role: '', other: '' })}>
          <option value="">All members</option>{sorted.map(option)}
        </select>
        <select disabled={!country} aria-label="Member role" value={role} onChange={e => change({ role: e.target.value })}>
          <option value="">Either role</option><option value="filed">Filed by</option><option value="faced">Filed against</option>
        </select>
        <select disabled={!country} aria-label="Opposing member" value={other} onChange={e => change({ other: e.target.value })}>
          <option value="">All counterparts</option>{opposites.map(option)}
        </select>
        <select aria-label="Dispute topic" value={topic} onChange={e => change({ topic: e.target.value })}>
          <option value="">All issues</option>
          {Object.entries(topics).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </select>
        <button className="action" onClick={() => change(reset)}>Reset</button>
      </div>
      <div className="between">
        <h2>{selected?.name ?? 'All members'}{other && ' and ' + names[other].name}</h2>
        {selected?.url && <div className="dp-links">
          <a className="action" href={selected.url}>Country profile →</a>
          <a className="action" href={'/struggles/?country=' + country}>Organized violence →</a>
        </div>}
      </div>
      <p className="note">Requests for consultations by year · Each docket counts once, including joint filings · Select a bar to filter</p>
      <div className="dp-bars">
        {years.map((y, i) =>
          <button key={y} aria-pressed={y === year} aria-label={y + ' · ' + counts[i] + ' requests'}
            onClick={() => change({ year: y === year ? '' : y })}>
            <b>{counts[i]}</b>
            <i style={{ height: Math.max(1, 108 * counts[i] / max) }} />
            <small>{y}</small>
          </button>
        )}
      </div>
      <div className="between dp-count">
        <b aria-live="polite">{rows.length} {rows.length === 1 ? 'docket' : 'dockets'} · {year || '1995–2011'}</b>
        {year && <button className="action" onClick={() => change({ year: '' })}>All years ×</button>}
        <span className="note">Select a member to explore its cases. Each DS number opens the WTO record.</span>
      </div>
      <Filings key={query} rows={rows} names={names} goods={goods} choose={choose} />
    </section>
  )
}
