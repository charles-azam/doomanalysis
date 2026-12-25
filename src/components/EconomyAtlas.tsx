import { AtlasMenu } from './AtlasMenu.tsx'
import { WorldStart } from './WorldStart.tsx'
import { useChosen } from './useChosen.ts'
import { useRanking } from './useRanking.tsx'
import { sortRows } from '../model/rank-order.ts'
import { useEffect, useState } from 'react'
import { AtlasMap } from './AtlasMap.tsx'
import { MapProduct } from './MapProduct.tsx'
import { sectorName, sectors } from '../model/sector.ts'
import { productYear, baci, classification, industryFor } from '../model/trade-products.ts'
import { headings, productName, long } from '../model/product-labels.ts'
import {
  tradeTotals,
  exchange,
  routeTrade,
  routeShare,
  routeFile,
  type ProductRoutes,
  type Direction,
} from '../model/product-routes.ts'
import { useBilateralGoods } from './useBilateralGoods.ts'
import { TradeBook } from './TradeBook.tsx'
import { TaiwanNote } from './TaiwanNote.tsx'
import { FranceProfile } from './FranceProfile.tsx'
import observations from '../data/atlas/observations.json'
import imfTrade from '../data/atlas/trade.json'
import { imf, lastYear, firstYear, indicators, sourceFor, type Economy, type Trade } from '../data/atlas/metrics.ts'
import { sortProducts, type Account } from '../model/economy.ts'
import { amount, matchName, partners, years } from '../model/atlas-present.ts'
import { mapScale } from '../model/map-scale.ts'
import { pageTitle } from '../model/page-title.ts'
import type { WorldMeasure } from '../model/world-start.ts'
import './partner-order.css'

const rows = observations.rows as unknown as Economy[]
const byId = new Map(rows.map((r) => [r.id, r]))
const trades = imfTrade as unknown as Record<string, Trade>
const percent = (share: number) => (share > 0 && share < 0.1 ? '<0.1%' : share.toFixed(1) + '%')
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

type Selection = { id: string; partner: string; product: string; sort: Direction }
const path = '/economy/'
const title = pageTitle({ path })
const partnerColumns = [
  ['name', 'Partner'],
  ['total', 'Total'],
  ['exports', 'Exports'],
  ['imports', 'Imports'],
  ['balance', 'Balance'],
  ['share', 'Share'],
] as const
type PartnerColumn = (typeof partnerColumns)[number][0]
type PartnerOrder = { field: PartnerColumn; ascending: boolean }
function read({ id }: { id: string }): Selection {
  const params = new URL(location.href).searchParams
  const partner = params.get('partner') ?? ''
  const product = params.get('product') ?? ''
  const sort = params.get('flow')
  return {
    id,
    partner: byId.has(partner) && partner !== id ? partner : '',
    product: headings.includes(product) ? product : '',
    sort: sort === 'imports' || sort === 'exports' ? sort : 'total',
  }
}
function address({ id, partner, product, sort }: Selection) {
  const url = new URL(path, location.href)
  url.searchParams.set('country', id)
  if (partner) url.searchParams.set('partner', partner)
  if (product) url.searchParams.set('product', product)
  if (sort !== 'total') url.searchParams.set('flow', sort)
  return url
}
type Props = { extra: Record<string, string>; simulated: string[] }

/** Trade in goods: the world until a country is chosen, then that country and its partners. */
export function EconomyAtlas({ start, ...props }: Props & { start: WorldMeasure }) {
  const [id, select] = useChosen({ countries: rows })
  useEffect(() => {
    if (!id) document.title = title + ' · Doom Analysis'
  }, [id])
  if (id) return <CountryTrade {...props} first={id} />
  function choose(next: string) {
    history.pushState(null, '', address(read({ id: next })))
    select(next)
    window.scrollTo(0, 0)
  }
  return (
    <div className="present economics">
      <AtlasMenu section="trade" id="" countries={rows} />
      <WorldStart title={title} measure={start} countries={rows} choose={choose} />
    </div>
  )
}
function CountryTrade({ extra, simulated, first }: Props & { first: string }) {
  const nameOf = (key: string) => byId.get(key)?.name ?? extra[key] ?? key
  const [view, setView] = useState(() => read({ id: first }))
  const [query, setQuery] = useState('')
  const directions = useRanking()
  const [partnerOrder, orderPartners] = useState<PartnerOrder>()
  const [preview, setPreview] = useState('')
  const [file, loaded] = useState<{ code: string; routes: ProductRoutes | null }>()
  const [record, save] = useState<{ id: string; data: Account | null }>()

  const { id, partner: target, product, sort } = view
  const order = partnerOrder ?? { field: sort, ascending: false }
  const country = byId.get(id)!
  const routes = file?.code === product ? file.routes : undefined
  const data = product ? (routes ? routeTrade({ routes, id }) : undefined) : trades[id]
  const source = product ? baci : imf
  const period = product ? productYear : lastYear
  useEffect(() => {
    if (!product) return
    const request = new AbortController()
    fetch(routeFile(product), { signal: request.signal })
      .then((response) => {
        if (!response.ok) throw Error('Missing product routes')
        return response.json()
      })
      .then((routes) => {
        if (!request.signal.aborted) loaded({ code: product, routes })
      })
      .catch(() => {
        if (!request.signal.aborted) loaded({ code: product, routes: null })
      })
    return () => request.abort()
  }, [product])
  const account = record?.id === id ? record.data : undefined
  const destination = byId.get(target)
  const pair = useBilateralGoods({ home: id, peer: target })
  const pairName = country.name + (destination ? ' ↔ ' + destination.name : '')
  useEffect(() => {
    function restore() {
      const requested = new URL(location.href).searchParams.get('country') ?? ''
      // Without a country the page above returns to the world.
      if (!byId.has(requested)) return
      setView(read({ id: requested }))
      orderPartners(undefined)
      setPreview('')
      setQuery('')
    }
    addEventListener('popstate', restore)
    return () => removeEventListener('popstate', restore)
  }, [])
  useEffect(() => {
    document.title = pairName + (product ? ' · ' + productName(product) : '') + ' · ' + title + ' · Doom Analysis'
  }, [pairName, product])
  useEffect(() => {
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
  }, [id])
  useEffect(() => {
    if (account !== undefined && location.hash === '#products') document.getElementById('products')?.scrollIntoView()
  }, [account, target, routes])
  function navigate(id: string, partner = '', code = product, direction = sort) {
    if (id === view.id && partner === view.partner && code === product && sort === direction) return
    const changeFlow = id === view.id && partner === target && code === product
    setView({ id, partner, product: code, sort: direction })
    if (!changeFlow) {
      setQuery('')
      orderPartners(undefined)
    }
    setPreview('')
    const url = address({ id, partner, product: code, sort: direction })
    if (changeFlow) history.replaceState(null, '', url)
    else history.pushState(null, '', url)
  }
  function showMap(country: string, partner = '', code = product, direction = sort) {
    navigate(country, partner, code, direction)
    window.scrollTo(0, 0)
  }
  function choosePartner(next: string) {
    showMap(id, next === id ? '' : next)
  }
  function sortPartners({ field, ascending }: PartnerOrder) {
    // Flow columns also choose what the map shows. Other columns only reorder the visible rows.
    if (field === 'total' || field === 'exports' || field === 'imports') navigate(id, target, product, field)
    orderPartners({ field, ascending })
  }
  const all = data ? partners({ trade: data, sort }) : []
  const matching = all
    .filter((p) =>
      byId.has(p.id)
        ? matchName({ row: byId.get(p.id)!, text: query })
        : nameOf(p.id).toLowerCase().includes(query.trim().toLowerCase()),
    )
    .map((p) => ({
      ...p,
      name: nameOf(p.id),
      balance: tradeTotals({ trade: data, partner: p.id, product }).balance,
      share: data && product ? routeShare({ trade: data, partner: p.id, sort }) : undefined,
    }))
  const filtered = sortRows({ rows: matching, value: (p) => p[order.field], ascending: order.ascending })
  const percentage = (partner: string) => {
    const share = data && routeShare({ trade: data, partner, sort })
    return share == null ? '—' : percent(share)
  }
  const lookup = new Map(all.map((p) => [p.id, p]))
  const marks = rows.map((r) => {
    const p = target && target !== r.id ? undefined : lookup.get(r.id)
    return {
      ...r,
      value: p?.[sort],
      label:
        target && target !== r.id
          ? ''
          : p
            ? money(p[sort]) + (product && p[sort] ? ' · ' + percentage(r.id) : '')
            : r.id === id
              ? 'Selected'
              : '—',
      detail:
        r.id === id
          ? target
            ? 'All partners'
            : ''
          : p
            ? 'Exports ' + money(p.exports) + ' · Imports ' + money(p.imports)
            : 'View trade with ' + country.name,
    }
  })
  const top = target ? [] : all.filter((p) => (p[sort] ?? 0) > 0).slice(0, 5)
  const leaders = country.point
    ? top.flatMap((p) => {
        const place = byId.get(p.id)
        return place?.point ? [{ ...place, label: place.name, value: p[sort] }] : []
      })
    : []
  const peak = Math.max(1, ...all.map((p) => Math.max(p.exports ?? 0, p.imports ?? 0)))
  const { sold: x, bought: m, balance, recorded } = tradeTotals({ trade: data, partner: target, product })
  const mirror = !product && trades[id]?.basis === 'mirror'
  const noFlows = !!data && ((!recorded && !!destination) || (!!product && !x && !m))
  const outside = all.filter((p) => !byId.has(p.id)).length
  const selected = lookup.get(target)
  const productPeak = pair?.rows.reduce((peak, row) => Math.max(peak, row.sold, row.bought), 1) ?? 1
  return (
    <div className="present economics">
      <h1 id="trade" className="sr-only">
        {title} · {pairName}
      </h1>
      <AtlasMenu
        section="trade"
        id={id}
        countries={rows}
        choose={(key) => showMap(key)}
        simulated={simulated}
        world={path}
        actions={
          <>
            {(!destination || !product) && <a href="#products">Products ↓</a>}
            {destination && (
              <>
                <button className="to-world reset-partner" type="button" onClick={() => showMap(id)}>
                  All partners
                </button>
                <a
                  href={
                    '/societies/relations/?country=' +
                    id +
                    '&partner=' +
                    target +
                    '&year=' +
                    period +
                    (product ? '&product=' + product : '') +
                    (sort !== 'total' ? '&flow=' + sort : '')
                  }
                >
                  {pageTitle({ path: '/societies/relations/' })} →
                </a>
                <button type="button" className="to-world" onClick={() => showMap(target)}>
                  Explore {destination.name} →
                </button>
              </>
            )}
          </>
        }
      >
        <label>
          <span>Partner</span>
          <select
            aria-label="Trading partner"
            value={target}
            onChange={(e) => showMap(id, e.target.value)}
          >
            <option value="">All partners</option>
            {rows
              .filter((r) => r.id !== id)
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
          </select>
        </label>
      </AtlasMenu>
      <div className="trade-heading">
        <h2>Trade in goods</h2>
        <MapProduct
          key={id + target}
          product={product}
          sort={sort}
          goods={destination ? pair?.rows : account?.goods}
          bilateral={!!destination}
          select={(code) => navigate(id, target, code)}
        />
        <span>
          <a href={source}>
            {product ? 'CEPII · BACI' : 'IMF'} · {period} ↗
          </a>
          {data && (
            <>
              {' '}
              &ensp;{' '}
              <a href={product ? routeFile(product) : '/atlas/' + id + '.json'} download>
                Data ↧
              </a>
            </>
          )}
        </span>
      </div>
      {product && (
        <div className="route-definition">
          <a href={classification} title={long[product]}>
            HS {product} ↗
          </a>
          <span title={long[product]}>{long[product]}</span>
          {Object.hasOwn(sectors, industryFor(product) ?? '') && (
            <a href={'/industries/' + industryFor(product) + '/?country=' + id + '&product=' + product}>
              {sectorName(industryFor(product)!)} →
            </a>
          )}
          {product === '8541' && (
            <a href={'/industries/solar/?country=' + id + '&product=854143#trade'}>PV modules →</a>
          )}
          {product === '8502' && <a href={'/industries/wind/?country=' + id + '&product=850231#trade'}>Wind sets →</a>}
          {['2709', '2710'].includes(product) && <a href={'/industries/oil/?country=' + id}>Oil balance →</a>}
        </div>
      )}
      {product && <TaiwanNote ids={[id, target]} />}
      <div className="duo trade-view">
        <div>
          {!data ? (
            <p className="sub">
              {product
                ? routes === null
                  ? 'Route data unavailable. Reload to retry.'
                  : 'Loading trade routes…'
                : 'No separate bilateral series in this IMF release.'}
            </p>
          ) : noFlows ? (
            <p className="sub">
              No recorded trade for {pairName}
              {product ? ' in this product' : ''}.
            </p>
          ) : mirror && !destination ? (
            <p>Partner reports only · no national total</p>
          ) : (
            <div className="totals">
              {(
                [
                  [destination ? 'Exports to ' + destination.name : 'Exports', x],
                  [destination ? 'Imports from ' + destination.name : 'Imports', m],
                  [destination ? 'Balance · ' + period : 'Balance', balance],
                ] as const
              ).map(([label, v]) => (
                <a href={source} key={label}>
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
            connections={leaders}
            direction={sort}
            title={pairName + ' · ' + (product ? productName(product) : 'All goods') + ' · ' + sort}
            onPick={choosePartner}
          />
          <p className="sub">
            {data && (
              <>
                {destination ? (
                  <span className="pair-direction">
                    {(['total', 'exports', 'imports'] as const).map((field) => (
                      <button
                        type="button"
                        key={field}
                        disabled={field !== 'total' && !selected?.[field]}
                        aria-pressed={field === sort}
                        onClick={() => navigate(id, target, product, field)}
                      >
                        {field === 'total' ? 'Both ways' : field === 'exports' ? 'Exports' : 'Imports'}
                      </button>
                    ))}
                  </span>
                ) : sort === 'total' ? (
                  'Exports + imports'
                ) : sort === 'exports' ? (
                  'Export destinations'
                ) : (
                  'Import origins'
                )}{' '}
                {destination && sort !== 'total' && !selected?.[sort] && selected?.total
                  ? ' · No recorded flow in this direction'
                  : ''}{' '}
                · {product ? 'FOB' : mirror ? 'Partner reports' : 'Exports FOB, imports CIF'}
                {top.length > 0 && (
                  <>
                    {' '}
                    ·{' '}
                    {leaders.length === top.length
                      ? 'Top ' + top.length + ' linked'
                      : leaders.length + ' of top ' + top.length + ' linked'}
                  </>
                )}
              </>
            )}
          </p>
        </div>
        {destination ? (
          product ? (
            <section className="pair-product" id="products">
              <div className="fr-cap">
                <h3>
                  {productName(product)} · HS {product}
                </h3>
                <a href={baci}>CEPII · BACI {productYear} ↗</a>
              </div>
              {selected && routes && (
                <div className="exchange">
                  <div>
                    <span>{directions.heading('seller', 'Seller → Buyer', true)}</span>
                    <span>{directions.heading('value', 'Value')}</span>
                    <span>{directions.heading('exports', 'Share of seller’s exports')}</span>
                    <span>{directions.heading('imports', 'Share of buyer’s imports')}</span>
                  </div>
                  {directions
                    .sort(exchange({ routes, home: id, peer: target }), {
                      seller: (r) => nameOf(r.seller),
                      value: (r) => r.value,
                      exports: (r) => r.exportShare,
                      imports: (r) => r.importShare,
                    })
                    .map(({ seller, buyer, value, exportShare, importShare, totalExports, totalImports }) => (
                      <div key={seller}>
                        <span>
                          {nameOf(seller)} → {nameOf(buyer)}
                        </span>
                        <a href={routeFile(product)} download>
                          {money(value)}
                        </a>
                        <button
                          type="button"
                          onClick={() => showMap(seller, buyer, product, 'exports')}
                          title={nameOf(seller) + ' · ' + money(value) + ' ÷ ' + money(totalExports)}
                        >
                          {percent(exportShare)} <small>of {money(totalExports)}</small>
                        </button>
                        <button
                          type="button"
                          onClick={() => showMap(buyer, seller, product, 'imports')}
                          title={nameOf(buyer) + ' · ' + money(value) + ' ÷ ' + money(totalImports)}
                        >
                          {percent(importShare)} <small>of {money(totalImports)}</small>
                        </button>
                      </div>
                    ))}
                </div>
              )}
              <div className="product-actions">
                <button type="button" onClick={() => showMap(id, target, '')}>
                  All goods · {country.name} ↔ {destination.name}
                </button>
              </div>
            </section>
          ) : (
            <div className="pair-leaders">
              <div className="fr-cap">
                <h3>Leading products</h3>
                <a href={baci}>CEPII · BACI {productYear} ↗</a>
              </div>
              <TaiwanNote ids={[id, target]} />
              {pair?.rows.length ? (
                (['exports', 'imports'] as const).map((direction) => {
                  const exporting = direction === 'exports'
                  const topGoods = sortProducts({ goods: pair.rows, order: direction }).slice(0, 4)
                  const field = exporting ? 'sold' : 'bought'
                  return (
                    <section key={direction}>
                      <h4>
                        {exporting ? country.name : destination.name} → {exporting ? destination.name : country.name}
                      </h4>
                      {topGoods.length ? (
                        topGoods.map((row) => (
                          <button
                            type="button"
                            key={row.code}
                            title={long[row.code]}
                            onClick={() => showMap(id, target, row.code, direction)}
                          >
                            <span style={{ backgroundSize: (100 * row[field]) / productPeak + '% 100%' }}>
                              {productName(row.code)}
                            </span>
                            <b>{money(row[field])}</b>
                          </button>
                        ))
                      ) : (
                        <small>No recorded flow</small>
                      )}
                    </section>
                  )
                })
              ) : (
                <p className="sub">
                  {pair === undefined
                    ? 'Loading products…'
                    : pair === null
                      ? 'Product data unavailable.'
                      : 'No recorded products.'}
                </p>
              )}
            </div>
          )
        ) : (
          <div className={product ? 'flow-ranking product-ranking' : 'flow-ranking'}>
            <input
              type="search"
              value={query}
              placeholder={'Find a partner · ' + all.length}
              aria-label="Search trading partners"
              onChange={(e) => {
                setQuery(e.target.value)
              }}
            />
            <div className="partner headings" role="group" aria-label="Sort trading partners">
              {partnerColumns
                .filter(([field]) => product || field !== 'share')
                .map(([field, label]) => {
                  const active = field === order.field
                  const status = active ? ', sorted ' + (order.ascending ? 'ascending' : 'descending') : ''
                  const ascending = active ? !order.ascending : field === 'name'
                  return (
                    <button
                      type="button"
                      key={field}
                      title={
                        field === 'share'
                          ? country.name + ' · Share of ' + (sort === 'total' ? 'total product trade' : sort)
                          : field === 'balance'
                            ? 'Exports minus imports'
                            : undefined
                      }
                      onClick={() => sortPartners({ field, ascending })}
                      aria-pressed={active}
                      aria-label={label + status + ', sort ' + (ascending ? 'ascending' : 'descending')}
                    >
                      {label}
                      {active && <i aria-hidden="true">{order.ascending ? '↑' : '↓'}</i>}
                    </button>
                  )
                })}
            </div>
            <div
              className="scroll partners"
              key={[country.id, query, sort, product, order.field, order.ascending].join('/')}
            >
              {filtered.map((p) => (
                <button
                  type="button"
                  className="partner"
                  key={p.id}
                  disabled={!byId.has(p.id)}
                  title={byId.has(p.id) ? 'View trade with ' + nameOf(p.id) : 'Outside the atlas · Included in totals'}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') setPreview(p.id)
                  }}
                  onPointerLeave={() => setPreview('')}
                  onClick={() => choosePartner(p.id)}
                >
                  <span>{p.name}</span>
                  <b>{money(p.total)}</b>
                  {[p.exports, p.imports].map((v, i) => (
                    <span key={i} style={{ backgroundSize: ((v ?? 0) / peak) * 100 + '% 100%' }}>
                      {money(v)}
                    </span>
                  ))}
                  <b className={p.balance != null && p.balance < 0 ? 'negative' : ''}>{money(p.balance)}</b>
                  {product && <small>{p.share == null ? '—' : percent(p.share)}</small>}
                </button>
              ))}
              {!filtered.length && (
                <p>
                  {product && !data
                    ? '—'
                    : data
                      ? query
                        ? 'No matching partners.'
                        : 'No flows recorded.'
                      : 'Select a country on the map.'}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {!destination && (
        <p className="route-hint sub">
          Select a partner on the map or in the list
          {product ? ' · Share of ' + (sort === 'total' ? 'two-way trade' : sort) + ' in this product' : ''}
          {outside ? ' · ' + outside + ' outside the map' : ''}
        </p>
      )}
      <div className="france goods-book">
        {!destination || !product ? (
          account ? (
            <TradeBook
              pair={pair}
              data={account}
              home={country}
              peer={destination}
              countries={byId}
              product={product}
              mapProduct={(code) => {
                navigate(id, target, code)
                if (code) window.scrollTo(0, 0)
              }}
              key={id + target + product}
            />
          ) : (
            <p id="products" className="sub">
              {account === null ? 'Product data unavailable. Reload to retry.' : 'Loading products…'}
            </p>
          )
        ) : null}
      </div>
      {!destination && <GoodsMix country={country} />}
      {!destination && id === 'FRA' && <FranceProfile state={account} />}
    </div>
  )
}
