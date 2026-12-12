import { useState, useEffect, useSyncExternalStore } from 'react'
import { Partners } from './Map.tsx'
import { short, numberText, type Location } from '../../atlas/format.ts'
import { tradeLink, type Details } from '../../atlas/bilateral.ts'
import type { Side } from '../../atlas/data.ts'
type Direction = 'imports' | 'exports'
type Flow = Record<Direction, Side>
type Props = {
  home: Location
  places: Record<string, Location>
  goods: Record<string, string>
  flow: Flow
  essentials?: Flow
}
function subscribe(listener: () => void) {
  window.addEventListener('popstate', listener)
  return () => window.removeEventListener('popstate', listener)
}

export function Exchange(props: Props) {
  const search = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => '',
  )
  const params = new URLSearchParams(search)
  const direction = params.has('exports') ? 'exports' : 'imports'
  const code = params.get(direction) ?? ''
  // Keep a valid product on screen even when this area has no matching record.
  const selected = Object.hasOwn(props.goods, code) || Object.hasOwn(props.places, code) ? code : ''
  return <Table key={search} {...props} direction={direction} selected={selected} />
}

function Table({ home, places, goods, flow, essentials, direction, selected }: Props & { direction: Direction; selected: string }) {
  const [side, setSide] = useState<Direction>(direction)
  const [view, setView] = useState<'goods' | 'places' | 'essentials'>(
    places[selected] ? 'places' : selected.length === 4 ? 'essentials' : 'goods',
  )
  const [query, setQuery] = useState(selected)
  const [active, setActive] = useState(selected)
  const [data, setData] = useState<Details>()
  const [error, setError] = useState(false)
  const incoming = side === 'imports'
  const column = view === 'places'
  const choice = view === 'essentials' ? essentials?.[side] : flow[side]
  const entries = column ? choice?.partners : choice?.products
  const label = (id: string) => (column ? (places[id]?.name ?? id) : goods[id])
  const visible = (entries ?? []).filter(([id]) =>
    column && Object.hasOwn(places, query.toUpperCase())
      ? id === query.toUpperCase()
      : (id + ' ' + label(id)).toLowerCase().includes(query.trim().toLowerCase()),
  )
  useEffect(() => {
    if (!active || data) return
    const controller = new AbortController()
    fetch('/flows/' + home.iso + '.json', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw Error()
        return response.json() as Promise<Details>
      })
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setError(true)
      })
    return () => controller.abort()
  }, [active, data, home.iso])
  const filter = column ? '' : active
  const pairs = filter ? (data?.[side][filter] ?? []) : flow[side].partners
  const total = filter ? pairs.reduce((sum, [, value]) => sum + value, 0) : flow[side].total
  const partners = pairs.flatMap(([iso, n]) => (places[iso]?.point ? [{ ...places[iso], share: n / total }] : []))
  return (
    <div className={home.point ? 'trade-panel' : 'trade-panel single'}>
      {home.point && (
        <div className="partner-map">
          <Partners home={home} partners={partners} incoming={incoming} product={goods[filter]} />
        </div>
      )}
      <div className="exchange">
        <div className="between">
          <div className="tabs">
            {(['imports', 'exports'] as const).map((d) => (
              <button
                key={d}
                aria-pressed={side === d}
                onClick={() => {
                  setSide(d)
                  setActive('')
                }}
              >
                {d === 'imports' ? 'Imports' : 'Exports'} · ${short(flow[d].total)}
              </button>
            ))}
          </div>
          <input
            type="search"
            placeholder={column ? 'Find partner' : 'Find product or HS code'}
            value={query}
            aria-label="Filter merchandise"
            onChange={(e) => {
              setQuery(e.target.value)
              setActive('')
            }}
          />
        </div>
        <div className="tabs thin">
          {(['goods', 'places', 'essentials'] as const).map((t) =>
            t === 'essentials' && !essentials ? null : (
              <button
                key={t}
                aria-pressed={view === t}
                onClick={() => {
                  setView(t)
                  setQuery('')
                  setActive('')
                }}
              >
                {t === 'places' ? 'Partners' : t === 'goods' ? 'All chapters' : 'Selected products'}
              </button>
            ),
          )}
        </div>
        <p className="note">
          {visible.length === 1 ? '1 row' : visible.length + ' rows'} · Share of total {side} · Select a row for {column ? 'products' : 'partners'}
        </p>
        <div className="scroll">
          {visible.map(([id, value]) => {
            const breakdown = data?.[side]
            const parts = column
              ? Object.entries(breakdown ?? {})
                  .filter(([code]) => code.length === 2)
                  .flatMap(([code, list]): [string, number][] => {
                    const pair = list.find((p) => p[0] === id)
                    return pair ? [[code, pair[1]]] : []
                  })
                  .sort((a, b) => b[1] - a[1])
              : (breakdown?.[id] ?? [])
            const url = column ? places[id]?.url : '/goods/' + id + '/'
            return (
              <div key={id} className="trade-line">
                <button
                  aria-expanded={active === id}
                  onClick={() => {
                    setError(false)
                    setActive(active === id ? '' : id)
                  }}
                >
                  <span>
                    {column ? '' : id + ' · '}
                    {label(id)}
                  </span>
                  <b>${short(value)}</b>
                  <span>{short((value / flow[side].total) * 100)}%</span>
                  <span>{active === id ? '−' : '+'}</span>
                </button>
                {active === id && (
                  <div className="breakdown">
                    <strong>
                      ${value.toLocaleString('en-US')} · {column ? (incoming ? 'Purchases from' : 'Sales to') : 'HS'} {id}
                    </strong>{' '}
                    {url && (
                      <a className="action" href={url}>
                        {label(id)} ↗
                      </a>
                    )}
                    {column && (
                      <a className="action" href={tradeLink({ from: home.iso, to: id })}>
                        Both directions ↗
                      </a>
                    )}
                    {error ? (
                      <p>Could not load flows. Close and reopen to retry.</p>
                    ) : !data ? (
                      <p>Loading…</p>
                    ) : (
                      <table>
                        <thead>
                          <tr>
                            <th>{column ? 'Chapter' : incoming ? 'Supplier' : 'Destination'}</th>
                            <th>US$</th>
                            <th>Share</th>
                          </tr>
                        </thead>
                        <tbody>
                          {parts.map(([k, n]) => {
                            const href = column
                              ? '/goods/' + k + '/'
                              : places[k]?.url && places[k].url + '?' + (incoming ? 'exports' : 'imports') + '=' + id + '#exchange'
                            const name = column ? goods[k] : (places[k]?.name ?? k)
                            return (
                              <tr key={k}>
                                <td>
                                  {href ? <a href={href}>{name}</a> : name}{' '}
                                  <a className="action" href={tradeLink({ from: home.iso, to: column ? id : k, hs: column ? k : id })}
                                    aria-label={'Both directions for ' + name}>
                                    ⇄
                                  </a>
                                </td>
                                <td>{n.toLocaleString('en-US')}</td>
                                <td>{numberText((n / value) * 100)}%</td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            )
          })}
          {visible.length === 0 && (
            <p>
              {filter && goods[filter] ? 'No ' + side + ' recorded for ' + goods[filter] + '.' : 'No matching flows'}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
