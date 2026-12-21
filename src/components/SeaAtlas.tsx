import { useRanking } from './useRanking.tsx'
import { useState, useEffect } from 'react'
import { AtlasMap, type Mark } from './AtlasMap.tsx'
import { mapScale } from '../model/map-scale.ts'
import { dependency, routeStudy, countSource, portSource, type Shipping } from '../model/shipping.ts'
import { formatEnergy as fmt } from '../model/energy.ts'
import { amount } from '../model/atlas-present.ts'
import { sources } from '../model/sector.ts'
import './sea-atlas.css'

type Place = { id: string; name: string; numeric: string; point?: [number, number]; current: Record<string, number> }
const usd = (value?: number) => amount({ unit: 'USD', value })
const count = (n: number) => n.toLocaleString('en-US')
const monitor = (page: string) => 'https://portwatch.imf.org/pages/' + page

export function SeaAtlas({
  ocean,
  id,
  places,
  choose,
}: {
  ocean: Shipping
  id: string
  places: Place[]
  choose: (id: string) => void
}) {
  const [gate, select] = useState('chokepoint1')
  const [out, setOut] = useState(false)
  const [portMode, setPorts] = useState(false)
  const [portKey, dock] = useState('')
  const [peer, focus] = useState('')
  const rank = useRanking('share')
  const connections = useRanking('')
  const global = id === 'WLD'
  const names = new Map(places.map((p) => [p.id, p.name]))
  const name = names.get(id) ?? 'World'
  const flow = out ? 'exports' : 'imports'
  const book = ocean[flow],
    home = book[id]
  const links = Object.entries(ocean.passages)
  const passage = ocean.passages[gate]
  const countryPorts = global
    ? Object.values(ocean.countries)
        .flat()
        .sort((a, b) => ocean.ports[b].calls - ocean.ports[a].calls)
    : (ocean.countries[id] ?? [])
  const selected = countryPorts.includes(portKey) ? portKey : countryPorts[0]
  const port = ocean.ports[selected]
  const peers = port?.[out ? 'next' : 'previous'] ?? []
  const point = (k: string): Mark => {
    const p = ocean.ports[k]
    return {
      name: p.name + ', ' + (names.get(p.id) ?? p.id),
      numeric: k,
      id: k,
      point: p.point,
      label: count(p.calls) + ' calls/yr',
    }
  }
  useEffect(() => {
    function read() {
      const q = new URLSearchParams(location.search)
      const key = q.get('passage') ?? ''
      select(Object.hasOwn(ocean.passages, key) ? key : 'chokepoint1')
      setOut(q.get('direction') === 'exports')
      dock(q.get('port') ?? '')
      setPorts(q.get('view') === 'ports' || location.hash === '#ports')
      focus('')
    }
    read()
    addEventListener('popstate', read)
    return () => removeEventListener('popstate', read)
  }, [ocean])
  function show({
    portView = portMode,
    nextGate = gate,
    nextOut = out,
    nextPort = portKey,
  }: {
    portView?: boolean
    nextGate?: string
    nextOut?: boolean
    nextPort?: string
  }) {
    const u = new URL(location.href)
    u.searchParams.set('view', portView ? 'ports' : 'passages')
    u.searchParams.set('direction', nextOut ? 'exports' : 'imports')
    u.searchParams.set('passage', nextGate)
    if (nextPort) u.searchParams.set('port', nextPort)
    else u.searchParams.delete('port')
    u.hash = ''
    history.replaceState(null, '', u)
    select(nextGate)
    setOut(nextOut)
    setPorts(portView)
    dock(nextPort)
    focus('')
  }
  const marks = places.map((p) => {
    const dep = dependency({ exposure: book[p.id], passage: gate })
    const value = portMode ? p.current.containers : dep?.share
    return {
      ...p,
      value,
      label: fmt(value, portMode ? 'M TEU' : '%'),
      detail: !portMode && dep ? usd(dep.value) + ' via ' + passage.name : undefined,
    }
  })
  const scale = mapScale({
    values: marks.flatMap((p) => (p.value == null ? [] : [p.value])),
    unit: portMode ? 'M TEU' : '%',
  })
  const ranked = (
    global
      ? places.map((p) => ({ key: p.id, name: p.name, dep: dependency({ exposure: book[p.id], passage: gate }) }))
      : links.map(([k, g]) => ({ key: k, name: g.name, dep: dependency({ exposure: home, passage: k }) }))
  )
    .flatMap((r) => (r.dep ? [{ ...r, ...r.dep }] : []))
    .sort((a, b) => b.share - a.share)
  const pins = links
    .map(([key, g]) => ({
      id: key,
      numeric: key,
      name: g.name,
      point: g.point,
      label: count(g.annual[6]) + ' transits · 2025',
    }))
    .sort((a, b) => Number(a.id === gate) - Number(b.id === gate))
  const active = dependency({ exposure: home, passage: gate })
  const ranking = portMode ? countryPorts : ranked
  return (
    <section className="sea" id="ports">
      <div className="en-line sea-controls">
        <div>
          {['Chokepoints', 'Port connections'].map((m, i) => (
            <button type="button" key={m} aria-pressed={portMode === !!i} onClick={() => show({ portView: !!i })}>
              {m}
            </button>
          ))}
        </div>
        <div>
          {(portMode ? ['Previous port', 'Next port'] : ['Imports', 'Exports']).map((m, i) => (
            <button key={m} type="button" aria-pressed={out === !!i} onClick={() => show({ nextOut: !!i })}>
              {m}
            </button>
          ))}
        </div>
      </div>
      <div className="sea-title en-line">
        {portMode ? (
          port ? (
            <select aria-label="Port" value={selected} onChange={(e) => show({ nextPort: e.target.value })}>
              {countryPorts.map((k) => (
                <option key={k} value={k}>
                  {ocean.ports[k].name} · {ocean.ports[k].id}
                </option>
              ))}
            </select>
          ) : (
            <b>{name} · No port in this sample</b>
          )
        ) : (
          <select aria-label="Chokepoint" value={gate} onChange={(e) => show({ nextGate: e.target.value })}>
            {links.map(([k, g]) => (
              <option key={k} value={k}>
                {g.name}
              </option>
            ))}
          </select>
        )}
        {portMode ? (
          <a href={sources.UNCTAD}>Port traffic · 2024 ↗</a>
        ) : (
          <a href={routeStudy}>Estimated share of seaborne {flow} · 2022 ↗</a>
        )}
      </div>
      <div className="duo sea-main">
        <div>
          <AtlasMap
            key={portMode ? 'ports' : 'straits'}
            marks={marks}
            chosen={portMode ? '' : id}
            interactive
            scale={scale}
            title={portMode ? 'Port connections by vessel capacity' : passage.name + ' · Share of maritime ' + flow}
            onPick={(k) => {
              focus('')
              choose(k)
            }}
            endpointsOnly={portMode}
            pins={portMode ? undefined : { items: pins, active: gate, pick: (k) => show({ nextGate: k }) }}
            origin={portMode && port ? point(selected) : undefined}
            connections={
              portMode && port
                ? peers.filter((k) => !peer || !peers.includes(peer) || k === peer).map(point)
                : undefined
            }
          />
          {portMode ? (
            <p className="sub">
              Lines join consecutive calls recorded by AIS, 2019–25. They show endpoints only.{' '}
              <a href={portSource}>IMF PortWatch ↗</a>
            </p>
          ) : (
            <div className="sea-counts">
              <a href={countSource}>{passage.name} · Vessel transits ↗</a>
              <div>
                {passage.annual.map((n, i) => (
                  <a key={i} href={countSource}>
                    <small>{2019 + i}</small>
                    <i style={{ height: Math.max(1, (32 * n) / Math.max(...passage.annual)) + 'px' }} />
                    <b>{count(n)}</b>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
        <section>
          {portMode ? (
            port && (
              <>
                <div className="en-line">
                  <h3>{port.name}</h3>
                  <a href={monitor(port.page)}>{count(port.calls)} calls/yr ↗</a>
                </div>
                <p className="sub">{port.goods.join(' · ')}</p>
                <div className="sea-peers">
                  <small>{out ? 'Next' : 'Previous'} ports by total vessel capacity</small>
                  {!!peers.length && (
                    <div className="rank-controls">
                      {connections.heading('rank', 'Rank')}
                      {connections.heading('port', 'Port', true)}
                      {connections.heading('country', 'Country', true)}
                    </div>
                  )}
                  {!peers.length && <p className="sub">No connections reported.</p>}
                  {connections
                    .sort(peers, {
                      rank: (k) => peers.indexOf(k),
                      port: (k) => ocean.ports[k].name,
                      country: (k) => names.get(ocean.ports[k].id) ?? ocean.ports[k].id,
                    })
                    .map((k) => (
                      <button
                        key={k}
                        type="button"
                        aria-pressed={peer === k}
                        onClick={() => focus(k === peer ? '' : k)}
                      >
                        <small>{peers.indexOf(k) + 1}</small>
                        <span>{ocean.ports[k].name}</span>
                        <span>{names.get(ocean.ports[k].id) ?? ocean.ports[k].id}</span>
                      </button>
                    ))}
                </div>
                <a href={monitor(port.page)}>Port monitor ↗</a>
              </>
            )
          ) : (
            <>
              {global ? (
                <h3>Seaborne {flow}</h3>
              ) : (
                <>
                  <div className="en-line">
                    <h3>
                      {name} · {flow}
                    </h3>
                    <a href={routeStudy}>{usd(home?.sea)} by sea ↗</a>
                  </div>
                  <p className="sub">
                    {active ? (
                      <>
                        {passage.name} · <b>{usd(active.value)}</b> · {fmt(active.all, '%')} of all {flow}
                      </>
                    ) : (
                      'No estimate for this passage.'
                    )}
                  </p>
                </>
              )}
              <div className="rank-controls">
                {rank.heading('name', global ? 'Country' : 'Passage', true)}
                {rank.heading('value', 'US$')}
                {rank.heading('share', 'Share')}
              </div>
              <div className="scroll sea-ranks" key={id + flow + rank.key}>
                {rank.sort(ranked, { value: (r) => r.value, share: (r) => r.share, name: (r) => r.name }).map((r) => (
                  <button
                    type="button"
                    key={r.key}
                    aria-pressed={!global && gate === r.key}
                    onClick={() => (global ? choose(r.key) : show({ nextGate: r.key }))}
                  >
                    <span>{r.name}</span>
                    <i>
                      <em style={{ width: r.share + '%' }} />
                    </i>
                    <span>{usd(r.value)}</span>
                    <b>{fmt(r.share, '%')}</b>
                  </button>
                ))}
              </div>
              <small>Shares overlap when one shipment crosses several passages.</small>
            </>
          )}
          {!ranking.length && <p className="sub">No observations in this sample.</p>}
        </section>
      </div>
      {!global && (
        <div className="sea-foot">
          {countryPorts.length > 0 && (
            <div>
              <a href={portSource}>Leading ports · Calls/year ↗</a>
              {countryPorts.map((k) => {
                const p = ocean.ports[k]
                return (
                  <button key={k} type="button" onClick={() => show({ portView: true, nextPort: k })}>
                    {p.name} <b>{count(p.calls)}</b> →
                  </button>
                )
              })}
            </div>
          )}
          {places.find((p) => p.id === id)?.numeric && (
            <a href={'/economy/?country=' + id}>{name} · All trade partners and products →</a>
          )}
        </div>
      )}
    </section>
  )
}
