import { useState, useEffect, useRef } from 'react'
import observations from '../data/atlas/observations.json'
import {
  firstYear,
  lastYear,
  metrics,
  indicators,
  sourceFor,
  imf,
  type Economy,
  type Series,
  type Trade,
} from '../data/atlas/metrics.ts'
import { ranked, referenceYear, latest, amount, partners, years, matchName } from '../model/atlas-present.ts'
import { AtlasMap } from './AtlasMap.tsx'

const rows = observations.rows as unknown as Economy[]
const byId = new Map(rows.map((r) => [r.id, r]))
const defaultCode = 'NY.GDP.MKTP.CD'
const money = (value?: number) => amount({ value, unit: 'USD' })
const available = (code: string) => years.filter((_, i) => rows.some((r) => r.series[code]?.[i] != null))
const units = (unit: string) => (unit === 'USD' ? 'current US$' : unit)

function CountryPicker({
  id,
  label,
  pick,
  optional = false,
}: {
  id: string
  label: string
  pick: (id: string) => void
  optional?: boolean
}) {
  return (
    <label>
      {label}{' '}
      <select aria-label={label || 'Selected country'} value={id} onChange={(e) => pick(e.target.value)}>
        {optional && <option value="">None</option>}
        {rows.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
      </select>
    </label>
  )
}

function Spark({ series, unit }: { series?: Series; unit: string }) {
  const values = series?.filter((v): v is number => v != null) ?? []
  if (!series || values.length < 2) return <span />
  const low = Math.min(...values),
    range = Math.max(...values) - low
  const y = (n: number) => (range ? 19 - ((n - low) * 16) / range : 11)
  return (
    <svg viewBox="0 0 84 22" className="spark" role="img" aria-label="Annual trend">
      <title>{series.map((v, i) => years[i] + ' · ' + amount({ value: v, unit })).join('\n')}</title>
      {series.map((v, i) => {
        if (v == null) return null
        const prior = series[i - 1]
        return (
          <g key={i}>
            {prior != null && (
              <line x1={8 * i - 6} x2={8 * i + 2} y1={y(prior)} y2={y(v)} stroke="currentColor" strokeWidth="1.45" />
            )}
            <circle cx={8 * i + 2} cy={y(v)} r="1.35" fill="currentColor" />
          </g>
        )
      })}
    </svg>
  )
}

function GoodsMix({ country }: { country: Economy }) {
  const imports = indicators['Goods imports']
  const recent = [...years]
    .reverse()
    .find((year) =>
      imports.some(
        ([code]) =>
          country.series[code]?.[year - firstYear] != null ||
          country.series[code.replace('TM.', 'TX.')]?.[year - firstYear] != null,
      ),
    )
  if (!recent) return null
  return (
    <section className="mix">
      <h3>
        Goods by category <small>All partners · {recent} · World Bank</small>
      </h3>
      <div>
        {imports.map(([code, label]) => (
          <div key={code}>
            <b>{label}</b>
            {[code.replace('TM.', 'TX.'), code].map((k, i) => {
              const value = country.series[k]?.[recent - firstYear]
              return (
                <a key={k} href={sourceFor({ code: k, iso2: country.iso2 })}>
                  <small>{i ? 'Imports' : 'Exports'}</small>
                  <i>
                    <em style={{ width: Math.min(100, value ?? 0) + '%' }} />
                  </i>
                  {amount({ value, unit: '%' })}
                </a>
              )
            })}
          </div>
        ))}
      </div>
    </section>
  )
}

function TradeView({ country, pick }: { country: Economy; pick: (id: string) => void }) {
  const [record, setRecord] = useState<{ id: string; data: Trade | null; error?: boolean }>()
  const [sort, setSort] = useState<'exports' | 'imports' | 'total'>('total')
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState('')
  useEffect(() => {
    const request = new AbortController()
    fetch('/atlas/' + country.id + '.json', { signal: request.signal })
      .then((response) => {
        if (!response.ok) throw Error()
        return response.json()
      })
      .then((data: Trade | null) => setRecord({ id: country.id, data }))
      .catch(() => {
        if (!request.signal.aborted) setRecord({ id: country.id, data: null, error: true })
      })
    return () => request.abort()
  }, [country.id])
  useEffect(() => {
    if (record && location.hash === '#profile') document.getElementById('profile')?.scrollIntoView()
  }, [record])
  const data = record?.id === country.id ? record.data : undefined
  const title = 'Goods trade · ' + country.name
  if (!data)
    return (
      <section id="trade">
        <h2>{title}</h2>
        <p>
          {data === undefined
            ? 'Loading trade figures…'
            : record?.error
              ? 'Could not load trade figures. Reload the page to retry.'
              : 'No separate bilateral series in this IMF release.'}
        </p>
      </section>
    )
  const all = partners({ trade: data, sort })
  const filtered = all.filter((p) => matchName({ row: byId.get(p.id)!, text: query }))
  const marks = all.map((p) => ({ ...byId.get(p.id)!, value: p[sort], label: money(p[sort]) }))
  const x = data.exports.G001,
    m = data.imports.G001
  const peak = Math.max(...all.map((p) => Math.max(p.exports ?? 0, p.imports ?? 0)))
  const target = highlight || filtered[0]?.id
  const selected = all.find((p) => p.id === target)
  const mirror = data.basis === 'mirror'
  return (
    <section id="trade">
      <div className="chapter">
        <h2>{title}</h2>
        <span>
          <a href={imf}>IMF · {lastYear} ↗</a> &ensp;{' '}
          <a href={'/atlas/' + country.id + '.json'} download>
            JSON
          </a>
        </span>
      </div>
      <div className="duo trade-view">
        <div>
          {mirror ? (
            <p>Partner reports only · no national total</p>
          ) : (
            <div className="totals">
              {[
                ['Exports', x],
                ['Imports', m],
                ['Balance', x - m],
              ].map(([label, v]) => (
                <a href={imf} key={label}>
                  {label}
                  <b>{money(Number(v))}</b>
                </a>
              ))}
            </div>
          )}
          <AtlasMap
            marks={marks}
            chosen={target}
            title={country.name + ' goods trade by partner'}
            onPick={(id) => {
              setQuery(highlight === id ? '' : byId.get(id)!.name)
              setHighlight(highlight === id ? '' : id)
            }}
          />
          <p className="sub">
            {sort === 'total' ? 'Exports + imports' : sort === 'exports' ? 'Export destinations' : 'Import origins'} ·{' '}
            {mirror ? 'Partner imports and exports reversed' : 'Exports FOB, imports CIF'} · current US$
          </p>
        </div>
        <div>
          <input
            type="search"
            value={query}
            placeholder={'Find a partner · ' + all.length}
            aria-label="Search trading partners"
            onChange={(e) => {
              setHighlight('')
              setQuery(e.target.value)
            }}
          />
          <div className="partner headings">
            {(['total', 'exports', 'imports'] as const).map((field, i) => (
              <button type="button" key={field} onClick={() => setSort(field)} aria-pressed={field === sort}>
                {['Total trade', 'Exports', 'Imports'][i]}
                {field === sort ? ' ↓' : ''}
              </button>
            ))}
          </div>
          <div className="scroll partners" key={query + sort}>
            {filtered.map((p) => (
              <button
                type="button"
                className={'partner ' + (target === p.id ? 'selected' : '')}
                key={p.id}
                onClick={() => setHighlight(p.id)}
              >
                <span>{byId.get(p.id)!.name}</span>
                {[p.exports, p.imports].map((v, i) => (
                  <span key={i} style={{ backgroundSize: ((v ?? 0) / peak) * 100 + '% 100%' }}>
                    {money(v)}
                  </span>
                ))}
              </button>
            ))}
            {!filtered.length && <p>No matching partners.</p>}
          </div>
          {selected && (
            <div className="foot">
              <a href={imf}>
                {selected.exports != null && selected.imports != null
                  ? 'Balance ' + money(selected.exports - selected.imports)
                  : 'One direction missing'}
              </a>
              <button type="button" onClick={() => pick(selected.id)}>
                Explore {byId.get(selected.id)!.name} →
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function readSelection() {
  const url = new URL(location.href)
  const code = metrics.find(([id]) => id === url.searchParams.get('metric'))?.[0] ?? defaultCode
  const id = url.searchParams.get('country') ?? ''
  const compare = url.searchParams.get('compare') ?? ''
  const year = Number(url.searchParams.get('year'))
  return {
    code,
    id: byId.has(id) ? id : 'FRA',
    compare: byId.has(compare) && compare !== id ? compare : '',
    year: available(code).includes(year) ? year : referenceYear({ rows, code }),
  }
}

export function PresentAtlas() {
  const [view, setView] = useState({
    code: defaultCode,
    id: 'FRA',
    compare: '',
    year: referenceYear({ rows, code: defaultCode }),
  })
  const [query, setQuery] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const rail = strip.current,
      btn = rail?.querySelector<HTMLButtonElement>('.chosen')
    if (rail && btn) rail.scrollLeft = btn.offsetLeft + (btn.offsetWidth - rail.clientWidth) / 2
  }, [view])
  useEffect(() => {
    function read() {
      setView(readSelection())
      setQuery('')
    }
    read()
    if (location.hash === '#trade') requestAnimationFrame(() => document.getElementById('trade')?.scrollIntoView())
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [])
  const { code, id, year, compare } = view
  function change(update: Partial<typeof view>) {
    const next = { ...view, ...update }
    if (next.id === next.compare) next.compare = ''
    setView(next)
    setQuery('')
    const url = new URL(location.href)
    url.searchParams.set('country', next.id)
    url.searchParams.set('metric', next.code)
    url.searchParams.set('year', String(next.year))
    if (next.compare) url.searchParams.set('compare', next.compare)
    else url.searchParams.delete('compare')
    url.hash = ''
    history.replaceState(null, '', url)
  }
  const country = byId.get(id)!
  const other = byId.get(compare)
  const [, title, unit] = metrics.find(([k]) => code === k)!
  const ranks = ranked({ rows, code, year })
  const rank = ranks.findIndex((r) => r.id === id)
  const marks = rows.map((r) => {
    const value = r.series[code]?.[year - firstYear] ?? undefined
    return { ...r, value, label: amount({ value, unit }) }
  })
  const peak = Math.max(...ranks.map((r) => Math.abs(r.value)))
  const selectMetric = (metric: string, when?: number) => {
    change({ code: metric, year: when ?? referenceYear({ rows, code: metric }) })
    root.current?.scrollIntoView()
  }
  const pick = (key: string) => change({ id: key })
  const series = country.series[code]
  const world = [
    'NY.GDP.MKTP.CD',
    'SP.POP.TOTL',
    'AG.PRD.CREL.MT',
    'NV.IND.MANF.CD',
    'NV.AGR.TOTL.CD',
    'NV.SRV.TOTL.CD',
    'AG.LND.FRST.K2',
    'AG.LND.TOTL.K2',
    'IS.AIR.PSGR',
    'IS.SHP.GOOD.TU',
  ].includes(code)
    ? (observations.world as Record<string, Series>)[code]?.[year - firstYear]
    : null
  const atYear = series?.[year - firstYear]
  return (
    <div ref={root} className="present">
      <div className="toolbar">
        <select aria-label="Map indicator" value={code} onChange={(e) => selectMetric(e.target.value)}>
          {Object.entries(indicators).map(([group, list]) => (
            <optgroup key={group} label={group}>
              {list.map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                  {group === 'Goods exports' ? ' · exports' : group === 'Goods imports' ? ' · imports' : ''}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <select aria-label="Observation year" value={year} onChange={(e) => change({ year: Number(e.target.value) })}>
          {available(code)
            .reverse()
            .map((y) => (
              <option key={y}>{y}</option>
            ))}
        </select>
        {world && (
          <a className="world-total" href={sourceFor({ code, iso2: '1W' })}>
            World {amount({ value: world, unit })}
            {atYear != null ? ' · ' + country.name + ' ' + amount({ value: (100 * atYear) / world, unit: '%' }) : ''}
          </a>
        )}
        <a href={sourceFor({ code })}>
          {code === 'WHR' ? 'World Happiness Report · 3-year mean' : 'World Bank'} · {units(unit)} ↗
        </a>
      </div>
      <div className="duo">
        <div>
          <AtlasMap marks={marks} chosen={id} title={title + ' in ' + year} onPick={pick} />
          <div className="focus-row">
            <CountryPicker id={id} pick={pick} label="" />
            <span>
              <a href={sourceFor({ code, iso2: country.iso2 })}>{amount({ value: atYear, unit })}</a>{' '}
              <small>{rank < 0 ? 'No value for ' + year : '#' + (rank + 1) + ' of ' + ranks.length}</small>
            </span>
            <span className="jump">
              <a href="#trade">Trade ↓</a> &nbsp;<a href="#profile">Profile ↓</a>
            </span>
          </div>
          <div className="history-strip" ref={strip}>
            {years.map((y, i) => (
              <button
                type="button"
                key={y}
                disabled={series?.[i] == null}
                className={year === y ? 'chosen' : ''}
                onClick={() => change({ year: y })}
              >
                <small>{y}</small>
                <span>{amount({ value: series?.[i], unit })}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="ranking">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Find a country"
            placeholder="Find a country or territory"
          />
          <div className="scroll leaders" key={code + year + query}>
            {ranks
              .filter((r) => matchName({ row: r, text: query }))
              .map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={'rankline ' + (r.id === id ? 'selected' : '')}
                  onClick={() => pick(r.id)}
                >
                  <small>{ranks.indexOf(r) + 1}</small>
                  <span>{r.name}</span>
                  <i>
                    <em
                      style={{
                        width: (Math.abs(r.value) / peak) * 100 + '%',
                        background: r.value < 0 ? '#9c533e' : undefined,
                      }}
                    />
                  </i>
                  <b>{amount({ value: r.value, unit })}</b>
                </button>
              ))}
            {marks
              .filter((r) => r.value == null && matchName({ row: r, text: query }))
              .map((r) => (
                <button key={r.id} type="button" className="rankline" onClick={() => pick(r.id)}>
                  <small>—</small>
                  <span>{r.name}</span>
                  <i />
                  <b>—</b>
                </button>
              ))}
            {!rows.some((r) => matchName({ row: r, text: query })) && <p>No matching country.</p>}
          </div>
        </div>
      </div>
      <TradeView
        key={country.id}
        country={country}
        pick={(key) => {
          pick(key)
          root.current?.scrollIntoView()
        }}
      />
      <GoodsMix country={country} />
      <div className="chapter" id="profile">
        <h2>{country.name}</h2>
        <CountryPicker id={compare} pick={(compare) => change({ compare })} label="Compare with" optional />
      </div>
      <p className="sub">
        Latest available by indicator · {firstYear}–{lastYear} · Select a measure to map it. Figures link to sources.
      </p>
      <div className="industry-links">
        {[
          ['agriculture', 'Agriculture'],
          ['forestry', 'Forestry'],
          ['water', 'Water'],
          ['electricity', 'Electricity'],
          ['transport', 'Transport'],
        ].map(([slug, label]) => (
          <a key={slug} href={'/industries/' + slug + '/?country=' + id}>
            {label} →
          </a>
        ))}
      </div>
      <div className={other ? 'sheets comparing' : 'sheets'}>
        {Object.entries(indicators).map(([group, list]) => (
          <section key={group}>
            <h3>
              {group}
              {other && (
                <small>
                  {id} / {compare}
                </small>
              )}
            </h3>
            {list.map(([k, label, u]) => {
              const item = latest({ series: country.series[k] })
              const second = latest({ series: other?.series[k] })
              return (
                <div key={k} className={'stat ' + (k === code ? 'selected' : '')}>
                  <button type="button" onClick={() => selectMetric(k, item?.year)}>
                    {label} <small>{units(u)}</small>
                  </button>
                  {other ? (
                    <a href={sourceFor({ code: k, iso2: country.iso2 })}>
                      {amount({ value: item?.value, unit: u })} <small>{item?.year}</small>
                    </a>
                  ) : (
                    <Spark series={country.series[k]} unit={u} />
                  )}
                  <a href={sourceFor({ code: k, iso2: other?.iso2 ?? country.iso2 })}>
                    {amount({ value: (other ? second : item)?.value, unit: u })}{' '}
                    <small>{(other ? second : item)?.year}</small>
                  </a>
                </div>
              )
            })}
          </section>
        ))}
      </div>
    </div>
  )
}
