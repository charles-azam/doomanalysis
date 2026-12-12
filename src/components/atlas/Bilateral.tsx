import { useEffect, useState } from 'react'
import { short } from '../../atlas/format.ts'
import {
  bilateral, filterProducts, selection, tradeCSV, tradeLink,
  type Area, type Details, type Product, type Selection, type Sort, type Source,
} from '../../atlas/bilateral.ts'

type Props = { areas: Area[]; goods: Record<string, string>; source: Source }
type Pair = { from: Area; to: Area }
type Change = (next: Partial<Selection>, replace?: boolean) => void

function PlacePicker({ areas, value, other, label, onSelect }: {
  areas: Area[]; value: string; other: string; label: string; onSelect: (iso: string) => void
}) {
  const place = areas.find((area) => area.iso === value)
  return (
    <div>
      <select aria-label={label} value={value} onChange={(e) => onSelect(e.currentTarget.value)}>
        {!place && <option value={value}>Choose a place</option>}
        {areas.map((area) => (
          <option key={area.iso} value={area.iso} disabled={area.iso === other}>
            {area.name} · {area.iso}{area.totals ? '' : ' · No data'}
          </option>
        ))}
      </select>
      {place?.url
        ? <a className="action" href={place.url}>{place.name} profile ↗</a>
        : place && <small>{place.name} · Trade area only</small>}
    </div>
  )
}

export function Bilateral({ areas, goods, source }: Props) {
  const read = () => selection({ search: location.search, areas })
  const [view, setView] = useState(read)
  const { from, to } = view
  const first = areas.find((area) => area.iso === from)
  const second = areas.find((area) => area.iso === to)
  useEffect(() => {
    const restore = () => setView(selection({ search: location.search, areas }))
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [areas])
  const change: Change = (next, replace = false) => {
    const url = tradeLink({ ...view, ...next })
    if (replace) history.replaceState(null, '', url)
    else history.pushState(null, '', url)
    setView(read())
  }
  return (
    <div className="bilateral">
      <div className="bi-pickers">
        <PlacePicker areas={areas} value={from} other={to} label="First trade area" onSelect={(iso) => change({ from: iso })} />
        <button type="button" aria-label="Swap places" title="Swap places" onClick={() => change({ from: to, to: from })}>⇄</button>
        <PlacePicker areas={areas} value={to} other={from} label="Second trade area" onSelect={(iso) => change({ to: iso })} />
      </div>
      {(first && !first.totals) || (second && !second.totals) ? (
        <p role="status">No separate BACI record for {[first, second].flatMap((a) => a && !a.totals ? [a.name] : []).join(' or ')} in {source.year}.</p>
      ) : !first || !second || first === second ? (
        <p role="status">Choose two different places. <a className="link" href="/trade/">Show France and Algeria</a></p>
      ) : (
        <Flows key={from} from={first} to={second} view={view} change={change} goods={goods} source={source} />
      )}
    </div>
  )
}

type Controls = { view: Selection; change: Change }
function Flows({ from, to, goods, view, change, source }: Pair & Controls & Pick<Props, 'goods' | 'source'>) {
  const [data, setData] = useState<Details | 'error'>()
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/flows/' + from.iso + '.json', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw Error()
        const result = await response.json() as Details
        if (!result.exports || !result.imports) throw Error()
        if (!controller.signal.aborted) setData(result)
      })
      .catch(() => {
        if (!controller.signal.aborted) setData('error')
      })
    return () => controller.abort()
  }, [from.iso, attempt])
  if (!data) return <p role="status">Loading {from.name} trade…</p>
  if (data === 'error') return (
    <p role="alert">
      Could not load {from.name} trade.{' '}
      <button className="link" onClick={() => { setData(undefined); setAttempt(attempt + 1) }}>Retry</button>
    </p>
  )
  const { totals, rows } = bilateral({ detail: data, to: to.iso, goods })
  const top = Math.max(totals.exports ?? 0, totals.imports ?? 0)
  const visible = filterProducts({ rows, view })
  const peak = Math.max(0, ...visible.flatMap((row) => [row.exports ?? 0, row.imports ?? 0]))
  const alternate = view.level === 2 ? 4 : 2
  const matches = view.query.trim() && !view.hs ? filterProducts({ rows, view: { ...view, level: alternate } }).length : 0
  return (
    <>
      <div className="bi-totals" aria-live="polite">
        <Summary from={from} to={to} value={totals.exports} max={top} />
        <Summary from={to} to={from} value={totals.imports} max={top} reverse />
      </div>
      {!top && <p role="status">No merchandise record in either direction for {source.year}. Missing records cannot establish zero trade.</p>}
      <div className="between bi-tools">
        <div className="tabs">
          {([2, 4] as const).map((n) => (
            <button key={n} aria-pressed={view.level === n} onClick={() => change({ level: n, hs: '', query: '' })}>
              {n === 2 ? 'All chapters' : 'Selected products'}
            </button>
          ))}
        </div>
        <div className="bi-filter">
          <input type="search" aria-label="Find product or HS code" placeholder="Find product or HS code" value={view.query}
            onChange={(e) => {
              const query = e.currentTarget.value
              change({ query, hs: '', level: /^\d{3,4}$/.test(query) ? 4 : view.level }, true)
            }} />
          <select aria-label="Sort products by" value={view.sort} onChange={(e) => change({ sort: e.currentTarget.value as Sort })}>
            <option value="value">Two-way value</option>
            <option value="exports">{from.iso} → {to.iso}</option>
            <option value="imports">{to.iso} → {from.iso}</option>
            <option value="hs">HS code</option>
          </select>
        </div>
        <Actions key={tradeLink(view)} view={view} source={source} rows={visible} from={from} to={to} />
      </div>
      <div className="between bi-meta note">
        <span role="status">
          {visible.length} {visible.length === 1 ? 'row' : 'rows'} · {view.level === 2 ? 'HS 2' : 'HS 4 · Already counted in chapters'} · — No record
        </span>
        {view.query.trim() ? (
          <div className="bi-links">
            {matches > 0 && <button className="link" onClick={() => change({ level: alternate })}>
              {matches} in {alternate === 4 ? 'selected products' : 'chapters'}
            </button>}
            <button className="link" onClick={() => change({ hs: '', query: '' })}>Clear search</button>
          </div>
        ) : (
          <label><input type="checkbox" checked={view.gaps} onChange={(e) => change({ gaps: e.currentTarget.checked })} /> Include rows with no records</label>
        )}
      </div>
      {visible.length ? (
        <div className="bi-ledger">
          <div className="bi-row bi-labels">
            <span>HS · Product</span>
            <span>{from.iso} → {to.iso}</span>
            <span>{to.iso} → {from.iso}</span>
          </div>
          {visible.map((row) => (
            <Item key={to.iso + '-' + row.code + '-' + view.hs} row={row} max={peak} from={from} to={to} view={view} rows={rows} change={change} />
          ))}
        </div>
      ) : (
        <p>{view.query ? 'No matching code in this selection.' : 'No records for this selection.'}</p>
      )}
    </>
  )
}

function Actions({ view, rows, from, to, source }: Pair & Pick<Controls, 'view'> & { rows: Product[]; source: Source }) {
  const [result, setResult] = useState('')
  const url = new URL(tradeLink(view), location.origin).href
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setResult('Copied')
    } catch {
      setResult('Select link')
    }
  }
  return (
    <div className="bi-links">
      {!!rows.length && (
        <a className="action" download={[from.iso, to.iso, source.year, 'HS' + view.level].join('-') + '.csv'}
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent(tradeCSV({ rows, from, to, source }))}>
          CSV ↓
        </a>
      )}
      <button className="action" aria-live="polite" onClick={copy}>{result || 'Copy link'}</button>
      {result === 'Select link' && <input readOnly aria-label="Share link" value={url} onFocus={(e) => e.currentTarget.select()} />}
    </div>
  )
}

function Summary({ from, to, value, max, reverse }: Pair & { value?: number; max: number; reverse?: boolean }) {
  const seller = from.url && from.url + '?exports=' + to.iso + '#exchange'
  const buyer = to.url && to.url + '?imports=' + from.iso + '#exchange'
  return (
    <section className={reverse ? 'bi-reverse' : ''}>
      <h2>{from.name} → {to.name}</h2>
      {value === undefined ? <p>No record</p> : (
        <>
          <div className="bi-money">
            <strong>${short(value)}</strong>
            <a className="note link" href={seller || buyer || '/flows/' + from.iso + '.json'}>US$ {value.toLocaleString('en-US')} ↗</a>
          </div>
          <div className="bi-track"><i style={{ width: (100 * value / max) + '%' }} /></div>
          <div className="note">
            <a href={seller || undefined}>{short(100 * value / from.totals!.exports)}% of {from.iso} exports</a>
            {' · '}
            <a href={buyer || undefined}>{short(100 * value / to.totals!.imports)}% of {to.iso} imports</a>
          </div>
        </>
      )}
    </section>
  )
}

function Cell({ value, max, label }: { value?: number; max: number; label: string }) {
  return (
    <span>
      <span className="bi-reader">{label} </span>
      {value === undefined ? <><span aria-hidden="true">—</span><span className="bi-reader">No record</span></> : (
        <><b>${short(value)}</b><span className="bi-track"><i style={{ width: (100 * value / max) + '%' }} /></span></>
      )}
    </span>
  )
}

function Route({ from, to, value, code }: Pair & { value?: number; code: string }) {
  return (
    <div>
      <strong>{from.iso} → {to.iso} · {value === undefined ? 'No record' : 'US$ ' + value.toLocaleString('en-US')}</strong>
      {from.url && <a className="link" href={from.url + '?exports=' + code + '#exchange'}>Buyers from {from.name}</a>}
      {to.url && <a className="link" href={to.url + '?imports=' + code + '#exchange'}>Suppliers to {to.name}</a>}
    </div>
  )
}

function Item({ row, rows, max, from, to, view, change }: Pair & Controls & { row: Product; rows: Product[]; max: number }) {
  const { code, name } = row
  const children = rows.filter((entry) => entry.code.length === 4 && entry.code !== code && entry.code.startsWith(code))
  return (
    <details open={view.hs === code}>
      <summary className="bi-row">
        <span><span className="bi-code">{code}</span> {name}</span>
        <Cell value={row.exports} max={max} label={from.iso + ' to ' + to.iso} />
        <Cell value={row.imports} max={max} label={to.iso + ' to ' + from.iso} />
        <span aria-hidden="true" className="plus">+</span>
      </summary>
      <div className="bi-detail">
        <div>
          <a className="action" href={'/goods/' + code + '/'}>Global trade in HS {code} ↗</a>
          <a className="link" href={tradeLink({ ...view, hs: code })}>Link to this row</a>
          {code.length === 4 && <button className="link" onClick={() => change({ hs: code.slice(0, 2) })}>Parent chapter {code.slice(0, 2)}</button>}
          {children.map((child) => (
            <button key={child.code} className="link" onClick={() => change({ hs: child.code })}>{child.code} · {child.name}</button>
          ))}
        </div>
        <Route from={from} to={to} value={row.exports} code={code} />
        <Route from={to} to={from} value={row.imports} code={code} />
      </div>
    </details>
  )
}
