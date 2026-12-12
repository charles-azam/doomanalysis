import { useState, useSyncExternalStore } from 'react'
import { chainMenu } from '../../atlas/chains.ts'
import { numberText, short } from '../../atlas/format.ts'
import type { ChainData, Step } from '../../atlas/chains-data.ts'

function share({ value, total }: { value: number; total: number }) {
  const n = value * 100 / total
  return n > 0 && n < 0.05 ? '<0.05%' : n.toFixed(1) + '%'
}
function url({ slug, stage, country }: { slug: string; stage?: string; country?: string }) {
  const q = new URLSearchParams()
  if (stage) q.set('stage', stage)
  if (country) q.set('country', country)
  return '/chains/' + slug + '/' + (q.size ? '?' + q.toString() : '')
}
function subscribe(handler: () => void) {
  window.addEventListener('popstate', handler)
  return () => window.removeEventListener('popstate', handler)
}

// The same four columns become four rows on narrow screens.
function route({ a, b, portrait }: { a: Step; b: Step; portrait: boolean }) {
  const same = a.x === b.x
  const dx = same ? 0 : 104
  const dy = same ? (portrait ? 145 : 130) * Math.sign(b.y - a.y) : 0
  const x = (a.x + 0.5) * 250 + dx
  const y = (a.y + 0.5) * 1000 / 3 + dy
  const endX = (b.x + 0.5) * 250 - dx
  const endY = (b.y + 0.5) * 1000 / 3 - dy
  const mid = (x + endX) / 2
  const point = (u: number, v: number) => portrait ? v + ',' + u : u + ',' + v
  return 'M' + point(x, y) + ' C' + point(mid, y) + ' ' + point(mid, endY) + ' ' + point(endX, endY)
}

function Plate({ step, country, data }: { step: Step; country: string; data: ChainData }) {
  const { measure: m, context } = step
  if (context) return <>
    <strong>{context.fact}</strong>
    <span>{context.basis}</span>
    <small>{context.period}</small>
  </>
  if (!m) return null
  const entry = country ? m.rows.find((row) => row.iso === country) : m.rows[0]
  return <>
    <strong>{entry ? share({ ...entry, total: m.total }) : '—'}</strong>
    <span>{!entry ? 'No data' : country ? m.basis : data.locations[entry.iso].name}</span>
    <small>{!country && m.basis + ' · '}{m.year}</small>
    {entry && <i><i style={{ width: entry.value * 100 / m.total + '%' }} /></i>}
  </>
}

type Selection = { data: ChainData; step: Step; country: string; choose: (change: { stage?: string; place?: string }) => void }

function Network({ data, step, country, choose }: Selection) {
  const [hover, setHover] = useState('')
  const active = hover || step.id
  const nodes = Object.fromEntries(data.steps.map((s) => [s.id, s]))
  const linked = data.edges.filter((e) => e.from === active || e.to === active)
  return <div className="chain-network" id="diagram" role="group" aria-label="Select a stage" onMouseLeave={() => setHover('')}>
    {[false, true].map((portrait) => (
      <svg key={String(portrait)} className={portrait ? 'portrait' : 'landscape'} viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          {['main', 'line'].map((key) => (
            <marker key={key} id={key + portrait} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10Z" fill={key === 'main' ? 'var(--sea)' : '#849d97'} />
            </marker>
          ))}
        </defs>
        {data.edges.map((edge) => (
          <path key={edge.from + edge.to} d={route({ a: nodes[edge.from], b: nodes[edge.to], portrait })}
            vectorEffect="non-scaling-stroke" fill="none" stroke={linked.includes(edge) ? 'var(--sea)' : '#9aafa9'}
            strokeWidth={linked.includes(edge) ? 2.5 : 1.8}
            markerEnd={'url(#' + (linked.includes(edge) ? 'main' : 'line') + portrait + ')'} />
        ))}
      </svg>
    ))}
    {[...data.steps].sort((a, b) => a.x - b.x || a.y - b.y).map((s) => (
      <button key={s.id} type="button" aria-pressed={step.id === s.id} aria-controls="stage" data-global={country && s.context ? true : undefined}
        className={linked.some((e) => e.from === s.id || e.to === s.id) ? 'neighbour' : ''}
        style={{ '--col': (s.x + 0.5) * 25 + '%', '--row': (s.y + 0.5) * 100 / 3 + '%' } as React.CSSProperties}
        onMouseEnter={() => setHover(s.id)} onClick={() => choose({ stage: s.id })}>
        {country && s.context && <em>{s.context.site ? 'US site' : 'Global context'}</em>}
        <b>{s.name}</b>
        <Plate step={s} country={country} data={data} />
      </button>
    ))}
  </div>
}

function Details({ data, step, country, choose }: Selection) {
  const { measure: m, context } = step
  const rows = m?.rows.slice(0, 5) ?? []
  const selected = m?.rows.find((r) => r.iso === country)
  const sites = data.sites.filter((r) => r.stage === step.id || (step.id === 'gas' && r.gas))
  const site = sites.find((r) => r.iso === country) ?? sites[0]
  if (selected && !rows.includes(selected)) rows.push(selected)
  return <aside id="stage" className="chain-stage" tabIndex={-1} aria-live="polite">
    <div className="between">
      <small>{step.hs ? 'HS ' + step.hs : context?.site ? 'US site · Capacity' : context ? 'Global context · Published figure' : 'Physical balance'}</small>
      <a className="action chain-return" href="#diagram">Diagram ↑</a>
    </div>
    <h2>{step.name}</h2>
    {context && <>
      <strong>{context.fact}</strong>
      <small>{context.basis} · {context.period}</small>
      <p>{context.scope}</p>
      <a className="action" href={context.reference[1]}>{context.reference[0]} ↗</a>
      {step.fuel && <p><a className="link" href="/oil.json">World series · JSON</a> · <a className="link" href="/oil/">Compare all fuels →</a></p>}
    </>}
    {m && <>
      <a href="#figures" className="chain-total">
        World · {short(m.total)} {m.unit} <small>{m.basis} · {m.year}{step.hs && ' provisional'}</small>
      </a>
      {step.hs && <small>Top three exporters · {share({ value: rows.slice(0, 3).reduce((sum, r) => sum + r.value, 0), total: m.total })}</small>}
      <div className="chain-bars">
        {rows.map((r) => (
          <button key={r.iso} aria-pressed={country === r.iso} onClick={() => choose({ place: country === r.iso ? '' : r.iso })}>
            <span>{data.locations[r.iso].name}</span>
            <b>{share({ ...r, total: m.total })}</b>
            <i style={{ width: r.value * 100 / m.total + '%' }} />
          </button>
        ))}
      </div>
      {country && !selected && <small>{data.locations[country].name} · No matching row</small>}
      <a className="action" href="#figures">All {m.rows.length} places &amp; calculation ↓</a>
    </>}
    {site && <div className="chain-site">
      <small>Facility record · {data.locations[site.iso].name}</small>
      <a className="action" href={site.url}>{step.id === 'gas' ? 'GAIL · ' : ''}{site.company} →</a>
      <small>{site.facility} · {site.kind}</small>
      {sites.length>1&&<a className="action" href={'/companies/?chain='+data.slug+'&stage='+step.id}>All {sites.length} records for this step →</a>}
    </div>}
    <div className="chain-evidence">
      {data.edges.filter((e) => e.from === step.id || e.to === step.id).map((e) => (
        <a key={e.from + e.to} href={e.reference[1]}>
          {e.from === step.id ? 'To ' : 'From '}{data.steps.find((s) => s.id === (e.from === step.id ? e.to : e.from))!.name}
          <small>{e.reference[0]} ↗</small>
        </a>
      ))}
    </div>
    {step.links.length > 0 && <div className="chain-also">Also in {step.links.map((item) => (
      <a className="link" key={item.slug} href={url({ slug: item.slug, stage: step.id, country })}>{item.slug === 'energy' ? 'Power generation' : item.title} →</a>
    ))}</div>}
  </aside>
}

function Example({ data }: { data: ChainData }) {
  const { example, sites } = data
  if (!example) return null
  return <section className="block" id="example">
    <div className="between">
      <h2>{example.title}</h2>
      <a className="action" href={'/companies/?chain=' + data.slug}>Companies and facilities · {sites.length} records →</a>
    </div>
    <p className="note">{example.scope}</p>
    <div className="chain-example">
      {example.parts.map((part) => <div key={part.label}>
        <small>{part.label}</small>
        <a href={part.reference[1]}>{part.figure}</a>
        <span>{part.note}</span>
        <small><a className="link" href={part.reference[1]}>{part.reference[0]} ↗</a>
        {part.site && <> · <a className="link" href={'/companies/#' + part.site}>Site record →</a></>}</small>
      </div>)}
    </div>
  </section>
}

function Figures({ step, country, choose, data }: Selection) {
  const [filter, setFilter] = useState('')
  const m = step.measure
  if (!m) return null
  const rows = m.rows.filter((row) => (data.locations[row.iso].name + ' ' + row.iso).toLowerCase().includes(filter.toLowerCase()))
  const row = country ? m.rows.find((r) => r.iso === country) : m.rows[0]
  const exact = (x: number) => step.hs ? x.toLocaleString('en-US') : numberText(x)
  return <section className="block" id="figures">
    <div className="between">
      <h2>{step.name} · {m.basis.toLowerCase()}</h2>
      <input type="search" value={filter} placeholder="Filter places" aria-label="Filter places" onChange={(e) => setFilter(e.target.value)} />
    </div>
    <p className="note">{step.hs && 'HS ' + step.hs + ' · '}{m.title}</p>
    <div className="chain-formula">
      {row ? <>
      <span>{data.locations[row.iso].name} · {m.year}</span>
      <b>{exact(row.value)} {m.unit} ÷ {exact(m.total)} {m.unit} ≈ {share({ ...row, total: m.total })}</b>
      </> : <span>{data.locations[country].name} · No matching row in {m.year}</span>}
    </div>
    <p className="note">
      {step.hs ? 'Export value · Current US$ · 2024 provisional' : 'Share of world total · Includes estimates'}{m.history.length > 0 && ' · 2024 exporters shown'} · <a className="link" href={m.url}>{m.source} ↗</a>
      {' · '}<a href={step.balance && country && row ? m.path + '&place=' + row.iso : m.path ?? '/chains.json'} className="link">{m.path ? 'Full record' : 'All routes · JSON'}</a>
      {step.related && <> · <a className="link" href={'/goods/' + step.related + '/'}>Related trade · HS {step.related}</a></>}
    </p>
    <div className="table-wrap chain-table">
      <table>
        <thead><tr>
          <th>Place</th>
          {m.history.map((h) => <th key={h.year}>{h.year} share</th>)}
          <th>{m.year} share</th><th>{m.year} · {m.unit}</th>
          {step.hs && <><th>Top buyer</th><th>Buyer’s share of exports</th></>}
        </tr></thead>
        <tbody>
          {rows.map((r) => {
            const place = data.locations[r.iso]
            const href = step.hs ? m.path && m.path + '#exports-' + r.iso : m.path + '&place=' + r.iso + (step.balance?.[0] === 'electricity' ? '#annual' : '#' + r.iso)
            return <tr key={r.iso} className={r.iso === country ? 'highlight' : ''}>
              <td>{place.url ? <a href={place.url}>{place.name}</a> : place.name}</td>
              {m.history.map((h) => <td key={h.year}>{h.values[r.iso] == null ? '—' : share({ value: h.values[r.iso], total: h.total })}</td>)}
              <td><button className="link" onClick={() => choose({ place: r.iso })}>{share({ ...r, total: m.total })}</button></td>
              <td>{href ? <a href={href}>{exact(r.value)}</a> : exact(r.value)}</td>
              {r.buyer && r.amount && <>
                <td>{data.locations[r.buyer].url ? <a href={data.locations[r.buyer].url}>{data.locations[r.buyer].name}</a> : data.locations[r.buyer].name}</td>
                <td title={exact(r.amount) + ' US$'}>{share({ value: r.amount, total: r.value })} <small>{exact(r.amount)} US$</small></td>
              </>}
            </tr>
          })}
        </tbody>
      </table>
      {!rows.length && <p>No matching places</p>}
    </div>
  </section>
}

export function Chains({ data }: { data: ChainData }) {
  const search = useSyncExternalStore(subscribe, () => location.search, () => '')
  const params = new URLSearchParams(search)
  const step = data.steps.find((s) => s.id === params.get('stage')) ?? data.steps[0]
  const iso = params.get('country') ?? ''
  const country = Object.hasOwn(data.locations, iso) ? iso : ''
  const choose: Selection['choose'] = ({ stage, place }) => {
    const next = url({ slug: data.slug, stage: stage ?? step.id, country: place ?? country })
    history.pushState(null, '', next)
    window.dispatchEvent(new PopStateEvent('popstate'))
    if (stage && window.matchMedia('(max-width: 1000px)').matches) {
      document.getElementById('stage')?.focus({ preventScroll: true })
      document.getElementById('stage')?.scrollIntoView()
    }
    if (place !== undefined && document.getElementById('diagram')!.getBoundingClientRect().bottom < 100)
      document.getElementById('figures')?.scrollIntoView()
  }
  const selection = { data, step, country, choose }
  const shared = data.steps.filter((s) => s.links.length)
  return <>
    <nav className="chain-menu" aria-label="Supply chains">
      {chainMenu.map((c) => (
        <a key={c.slug} aria-current={c.slug === data.slug ? 'page' : undefined} href={url({ slug: c.slug, country })}>{c.title}</a>
      ))}
      <a className="chain-directory" href="/companies/">Companies →</a>
    </nav>
    <div className="between chain-caption">
      <div>
        <b>{country ? data.locations[country].name + ' · Shares of world totals' : 'Leading places · Share of world total'}</b>
        <small>{data.note} Select a stage for sources.</small>
        {data.example && <a className="action" href="#example">{data.example.title} ↓</a>}
        {country && data.steps.some((s) => s.context) && <small>Highlighted context cards stay the same for every place.</small>}
      </div>
      <select aria-label="View a place across all stages" value={country} onChange={(e) => choose({ place: e.target.value })}>
        <option value="">Leading places</option>
        {Object.keys(data.locations).sort((a, b) => data.locations[a].name.localeCompare(data.locations[b].name, 'en')).map((id) => (
          <option value={id} key={id}>{data.locations[id].name}</option>
        ))}
      </select>
    </div>
    <div className="chain-view">
      <div>
        <Network {...selection} />
        {shared.length > 0 && <nav className="chain-bridges" aria-label="Shared stages">
          {shared.map((s) => (
            <div key={s.id}>
              <b>{s.name} →</b>
              {s.links.map((link) => (
                <a key={link.slug} href={url({ slug: link.slug, stage: s.id, country })}>{link.slug === 'energy' ? 'Power generation' : link.title}</a>
              ))}
            </div>
          ))}
        </nav>}
      </div>
      <Details {...selection} />
    </div>
    <Example data={data} />
    <Figures key={step.id} {...selection} />
  </>
}
