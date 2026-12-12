import { useState, useSyncExternalStore } from 'react'
import type { Span } from '../../atlas/availability.ts'
import { indicatorURL, type Location, type Indicator } from '../../atlas/format.ts'
import '../../styles/coverage.css'
type Props = { places: Location[]; metrics: Pick<Indicator, 'id' | 'name' | 'unit'>[]; inventory: Span[][] }
function subscribe(fn: () => void) {
  window.addEventListener('popstate', fn)
  return () => window.removeEventListener('popstate', fn)
}
export default function Coverage({ places, metrics, inventory }: Props) {
  const query = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => '',
  )
  const params = new URLSearchParams(query)
  const j = metrics.findIndex((m) => m.id === params.get('indicator'))
  const i = Math.max(
    0,
    places.findIndex((p) => p.iso === (params.get('country') ?? 'FRA')),
  )
  const [filter, setFilter] = useState('all')
  const [order, setOrder] = useState('name')
  const [text, setText] = useState('')
  function select(value: string) {
    history.pushState(null, '', '?' + value)
    window.dispatchEvent(new PopStateEvent('popstate'))
    setText('')
    setFilter('all')
  }
  const byMetric = j >= 0
  const rows = byMetric
    ? places.map((p, k) => ({
        name: p.name,
        span: inventory[k][j],
        href: p.url + '?indicator=' + metrics[j].id,
        pivot: 'country=' + p.iso,
        meta: p.iso,
      }))
    : metrics.map((m, k) => ({
        name: m.name,
        span: inventory[i][k],
        href: places[i].url + '?indicator=' + m.id,
        pivot: 'indicator=' + m.id,
        meta: m.unit,
      }))
  const available = rows.filter((r) => r.span).length
  const older = rows.filter((r) => r.span && r.span[1] < 2022).length
  const filtered = rows
    .filter(
      (r) =>
        (r.name + ' ' + r.meta).toLowerCase().includes(text.toLowerCase().trim()) &&
        (filter === 'all' ||
          (filter === 'missing' ? !r.span : r.span && (filter === 'old' ? r.span[1] < 2022 : r.span[1] - r.span[0] + 1 > r.span[2]))),
    )
    .sort((a, b) =>
      order === 'name'
        ? a.name.localeCompare(b.name, 'en')
        : order === 'count'
          ? (b.span?.[2] ?? 0) - (a.span?.[2] ?? 0)
          : (a.span?.[1] ?? Infinity) - (b.span?.[1] ?? Infinity),
    )
  const latest = Math.max(...rows.map((r) => r.span?.[1] ?? 0))
  const earliest = Math.min(...rows.map((r) => r.span?.[0] ?? Infinity))
  return (
    <section className="block inventory">
      <div className="inv-controls">
        <label>
          Inspect
          <select
            value={byMetric ? 'indicator' : 'country'}
            onChange={(e) => select(e.target.value === 'indicator' ? 'indicator=life_expectancy' : 'country=' + places[i].iso)}
          >
            <option value="country">One place</option>
            <option value="indicator">One indicator</option>
          </select>
        </label>
        <label>
          {byMetric ? 'Indicator' : 'Place'}
          <select
            value={byMetric ? metrics[j].id : places[i].iso}
            onChange={(e) => select((byMetric ? 'indicator=' : 'country=') + e.target.value)}
          >
            {byMetric
              ? metrics.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))
              : places.map((p) => (
                  <option key={p.iso} value={p.iso}>
                    {p.name}
                  </option>
                ))}
          </select>
        </label>
        <a className="link" href={byMetric ? indicatorURL(metrics[j].id) : places[i].url}>
          Open {byMetric ? 'indicator' : 'country'} →
        </a>
      </div>
      <div className="inv-filter">
        {[
          ['all', 'All', rows.length],
          ['missing', 'No data', rows.length - available],
          ['old', 'Ends before 2022', older],
          ['gaps', 'Gaps within span', rows.filter((r) => r.span && r.span[1] - r.span[0] + 1 > r.span[2]).length],
        ].map(([key, title, n]) => (
          <button key={key} aria-pressed={key === filter} onClick={() => setFilter(String(key))}>
            {title} <b>{n}</b>
          </button>
        ))}
      </div>
      <p className="note">
        First to last reported year · Bars span gaps · Counts include estimates and flagged values. Net migration from 2024 falls in the UN
        projection period. Excludes the World aggregate.
      </p>
      <div className="between">
        <input
          type="search"
          aria-label="Filter series"
          placeholder={byMetric ? 'Find a place' : 'Find an indicator'}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <select aria-label="Order series" value={order} onChange={(e) => setOrder(e.target.value)}>
          <option value="name">Name</option>
          <option value="latest">Earliest last year</option>
          <option value="count">Most years</option>
        </select>
      </div>
      <div className="inv-line inv-head">
        <span aria-live="polite">{filtered.length} rows</span>
        <span>{Number.isFinite(earliest) && earliest + ' – ' + latest}</span>
        <span>Years</span>
        <span>Inspect</span>
      </div>
      {filtered.map(({ name, span, href, pivot, meta }) => (
        <div key={pivot} className="inv-line">
          <a href={href}>
            {name} ↗<small>{meta}</small>
          </a>
          {span ? (
            <span>
              {span[0]}–{span[1]}
              <i>
                <b
                  style={{
                    marginLeft: (100 * (span[0] - earliest)) / (latest - earliest + 1) + '%',
                    width: (100 * (span[1] - span[0] + 1)) / (latest - earliest + 1) + '%',
                  }}
                />
              </i>
            </span>
          ) : (
            <span>No data</span>
          )}
          <span>{span?.[2] ?? '—'}</span>
          <a href={'?' + pivot} className="link" aria-label={'Inspect ' + name}>
            {byMetric ? 'Place' : 'All'} →
          </a>
        </div>
      ))}
      {!filtered.length && <p>No series match these filters.</p>}
    </section>
  )
}
