import { useEffect, useState } from 'react'
import { AtlasMap } from './AtlasMap.tsx'
import { TradeBook } from './TradeBook.tsx'
import { FranceProfile } from './FranceProfile.tsx'
import observations from '../data/atlas/observations.json'
import imfTrade from '../data/atlas/trade.json'
import { imf, lastYear, firstYear, indicators, sourceFor, type Economy, type Trade } from '../data/atlas/metrics.ts'
import type { Account } from '../model/economy.ts'
import { amount, matchName, partners, years } from '../model/atlas-present.ts'
import { mapScale } from '../model/map-scale.ts'

const rows = observations.rows as unknown as Economy[]
const byId = new Map(rows.map((r) => [r.id, r]))
const trades = imfTrade as unknown as Record<string, Trade>
const money = (value?: number) => amount({ value, unit: 'USD' })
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

const initial = { id: 'FRA', partner: '', product: '' }
function read() {
  const params = new URL(location.href).searchParams
  const requested = params.get('country') ?? ''
  const id = byId.has(requested) ? requested : initial.id
  const partner = params.get('partner') ?? ''
  const product = params.get('product') ?? ''
  return { id, partner: byId.has(partner) && partner !== id ? partner : '', product: /^\d{4}$/.test(product) ? product : '' }
}
export function EconomyAtlas() {
  const [view, setView] = useState<typeof initial>()
  const [query, setQuery] = useState('')
  const [preview, setPreview] = useState('')
  const [sort, setSort] = useState<'total' | 'imports' | 'exports'>('total')
  const [record, save] = useState<{ id: string; data: Account | null }>()

  const { id, partner: target, product } = view ?? initial
  const ready = !!view
  const country = byId.get(id)!
  const data = trades[id]
  const account = record?.id === id ? record.data : undefined
  const destination = byId.get(target)
  useEffect(() => {
    function restore() {
      setView(read())
      setPreview('')
      setQuery('')
    }
    restore()
    addEventListener('popstate', restore)
    return () => removeEventListener('popstate', restore)
  }, [])
  useEffect(() => {
    if (!ready) return
    document.title = country.name + ' · Economy & trade · Doom Analysis'
    const ctrl = new AbortController()
    fetch('/atlas/economy/' + id + '.json', { signal: ctrl.signal })
      .then((response) => {
        if (!response.ok) throw Error('Missing product data')
        return response.json()
      })
      .then((data) => {
        if (!ctrl.signal.aborted) save({ id, data })
      })
      .catch(() => {
        if (!ctrl.signal.aborted) save({ id, data: null })
      })
    return () => ctrl.abort()
  }, [id, ready, country.name])
  useEffect(() => {
    if (account !== undefined && location.hash === '#products') document.getElementById('products')?.scrollIntoView()
  }, [account, target])
  function navigate(id: string, partner = '') {
    if (id === view?.id && partner === view.partner) return
    setView({ id, partner, product: '' })
    setQuery('')
    setPreview('')
    const url = new URL('/economy/', location.href)
    url.searchParams.set('country', id)
    if (partner) url.searchParams.set('partner', partner)
    history.pushState(null, '', url)
  }
  function pick(next: string) {
    if (next !== id) navigate(next)
    else if (target) navigate(id)
  }
  function choosePartner(partner: string) {
    navigate(id, partner)
    if (partner && matchMedia('(max-width:760px)').matches)
      requestAnimationFrame(() => document.getElementById('pair')?.scrollIntoView())
  }
  const all = data ? partners({ trade: data, sort }) : []
  const filtered = all.filter((p) => matchName({ row: byId.get(p.id)!, text: query }))
  const lookup = new Map(all.map((p) => [p.id, p]))
  const marks = rows.map((r) => {
    const p = lookup.get(r.id)
    return {
      ...r,
      value: p?.[sort],
      label: p ? money(p[sort]) : r.id === id ? 'Selected' : '—',
      detail:
        r.id === id
          ? ''
          : (p ? 'Exports ' + money(p.exports) + ' · Imports ' + money(p.imports) + ' · ' : '') +
            'View ' +
            r.name +
            '’s partners',
    }
  })
  const leaders = all
    .filter((p) => (p[sort] ?? 0) > 0)
    .slice(0, 5)
    .map((p) => byId.get(p.id)!)
  const peak = Math.max(1, ...all.map((p) => Math.max(p.exports ?? 0, p.imports ?? 0)))
  const x = data?.exports.G001,
    m = data?.imports.G001
  const mirror = data?.basis === 'mirror'
  const selected = lookup.get(target)
  return (
    <div className="present economics">
      <div className="country-title" id="trade">
        <h1>
          <label>
            <span>{country.name}</span>
            <select
              aria-label="Trading country"
              value={country.id}
              onChange={(e) => {
                pick(e.target.value)
                window.scrollTo(0, 0)
              }}
            >
              {rows.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
        </h1>
        <div>
          <a href="#products">Products ↓</a>
          {id === 'FRA' && <a href="#economy">National accounts ↓</a>}
          <a href={'/world/?country=' + country.id}>Statistics →</a>
        </div>
      </div>
      <div className="trade-heading">
        <h2>Trade in goods</h2>
        <small>Map selects country · Partner list filters products</small>
        <span>
          <a href={imf}>IMF · {lastYear} ↗</a>
          {data && (
            <>
              {' '}
              &ensp;{' '}
              <a href={'/atlas/' + id + '.json'} download>
                Data ↧
              </a>
            </>
          )}
        </span>
      </div>
      <div className="duo trade-view">
        <div>
          {!data ? (
            <p className="sub">No separate bilateral series in this IMF release.</p>
          ) : mirror ? (
            <p>Partner reports only · no national total</p>
          ) : (
            <div className="totals">
              {(
                [
                  ['Exports', x],
                  ['Imports', m],
                  ['Balance', x != null && m != null ? x - m : undefined],
                ] as const
              ).map(([label, v]) => (
                <a href={imf} key={label}>
                  {label}
                  <b>{money(v)}</b>
                </a>
              ))}
            </div>
          )}
          <AtlasMap
            scale={mapScale({ values: marks.flatMap((m) => (m.value == null ? [] : [m.value])), unit: 'US$' })}
            interactive
            marks={marks}
            chosen={target}
            preview={preview}
            origin={{ ...country, label: country.name }}
            connections={leaders.map((p) => ({ ...p, label: p.name }))}
            title={country.name + ' goods trade by partner'}
            onPick={pick}
          />
          <p className="sub">
            {data && (
              <>
                {sort === 'total' ? 'Exports + imports' : sort === 'exports' ? 'Export destinations' : 'Import origins'} ·{' '}
                {mirror ? 'Partner reports' : 'Exports FOB, imports CIF'} · {leaders.length} leading partners linked
              </>
            )}
          </p>
        </div>
        <div>
          <input
            type="search"
            value={query}
            placeholder={'Find a partner · ' + all.length}
            aria-label="Search trading partners"
            onChange={(e) => {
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
          <div className="scroll partners" key={country.id + query + sort}>
            {filtered.map((p) => (
              <button
                type="button"
                className={'partner ' + (target === p.id ? 'selected' : '')}
                key={p.id}
                aria-pressed={target === p.id}
                title={'View products traded with ' + byId.get(p.id)!.name}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') setPreview(p.id)
                }}
                onPointerLeave={() => setPreview('')}
                onClick={() => choosePartner(p.id === target ? '' : p.id)}
              >
                <span>{byId.get(p.id)!.name}</span>
                {[p.exports, p.imports].map((v, i) => (
                  <span key={i} style={{ backgroundSize: ((v ?? 0) / peak) * 100 + '% 100%' }}>
                    {money(v)}
                  </span>
                ))}
              </button>
            ))}
            {!filtered.length && <p>{data ? 'No matching partners.' : 'Select a country on the map.'}</p>}
          </div>
        </div>
      </div>

      {destination && (
        <div className="route" id="pair">
          <>
            <b>
              {country.name} ↔ {destination.name}
            </b>
            {selected && (
              <a href={imf}>
                {selected.exports != null && selected.imports != null
                  ? 'Balance ' + money(selected.exports - selected.imports) + ' · ' + lastYear
                  : 'One direction missing'}
              </a>
            )}
            <button type="button" onClick={() => choosePartner('')}>
              All partners
            </button>
            <button
              type="button"
              onClick={() => {
                pick(destination.id)
                window.scrollTo(0, 0)
              }}
            >
              Explore {destination.name} →
            </button>
          </>
        </div>
      )}
      <div className="france goods-book">
        {account ? (
          <TradeBook
            data={account}
            home={country}
            peer={destination}
            countries={byId}
            product={product}
            key={id + target + product}
          />
        ) : (
          <p id="products" className="sub">
            {account === null ? 'Product data unavailable. Reload to retry.' : 'Loading products…'}
          </p>
        )}
      </div>
      <GoodsMix country={country} />
      {id === 'FRA' && <FranceProfile state={account} />}
    </div>
  )
}
