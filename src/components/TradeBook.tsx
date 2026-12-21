import { useState, useEffect } from 'react'
import { amount } from '../model/atlas-present.ts'
import type { Economy } from '../data/atlas/metrics.ts'
import { ProductTrade } from './ProductTrade.tsx'
import type { Purchases } from '../model/trade-products.ts'
import { bilateralGoods, type ProductAccount } from '../model/economy.ts'
import { baci, productYear, classification, commonNames, industryFor } from '../model/trade-products.ts'
import names from '../data/atlas/product-names.json'
import { farmLabels } from '../data/atlas/farm-labels.ts'
import { crops, farmInputs } from '../model/agriculture.ts'
import { balance, sortProducts, type Account, type TradeOrder, type Partner } from '../model/economy.ts'

const usd = (v: number) => amount({ value: v, unit: 'USD' })
const pct = (v: number) => (v > 0 && v < 0.05 ? '<0.1' : v.toFixed(1)) + '%'
const short: Record<string, string> = {
  ...farmLabels,
  ...farmInputs,
  ...commonNames,
  '7113': 'Jewellery',
  '4202': 'Luggage, bags & cases',
  '3304': 'Cosmetics & skincare',
  '3303': 'Perfume & toilet water',
  '8544': 'Insulated wire & cable',
  '8901': 'Passenger & cargo ships',
  '3826': 'Biodiesel & blends',
  '9504': 'Consoles & table games',
  '9102': 'Watches, non-precious cases',
  '7219': 'Stainless steel sheet',
  '6907': 'Ceramic tiles',
  '9403': 'Furniture & parts',
  '8411': 'Jet engines & gas turbines',
}
const long = names as Record<string, string>
const name = (code: string) => short[code] ?? crops[code]?.[1] ?? long[code]
const modes: Record<TradeOrder, string> = {
  total: 'Total trade',
  exports: 'Largest exports',
  imports: 'Largest imports',
  surplus: 'Largest surpluses',
  deficit: 'Largest deficits',
  majority: 'Majority suppliers',
}
type Props = { home: Economy; peer?: Economy; data: Account; countries: Map<string, Economy>; product: string }
export function TradeBook({ data, countries, home, peer, product }: Props) {
  const [order, sort] = useState<TradeOrder>('total')
  const [limit, show] = useState(35)
  const [query, search] = useState(product)
  const [pair, setPair] = useState<{ rows: ProductAccount[]; imports: Purchases; foreign: Purchases } | null>()
  useEffect(() => {
    if (!peer) return
    const controller = new AbortController()
    Promise.all(
      [home.id, peer.id].map(async (id) => {
        const response = await fetch('/atlas/products/' + id + '.json', { signal: controller.signal })
        if (!response.ok) throw Error('Missing product data')
        return (await response.json()) as Purchases | null
      }),
    )
      .then(([imports, foreign]) => {
        if (controller.signal.aborted) return
        setPair(
          imports && foreign
            ? { imports, foreign, rows: bilateralGoods({ country: home.id, partner: peer.id, imports, foreign }) }
            : null,
        )
      })
      .catch(() => {
        if (!controller.signal.aborted) setPair(null)
      })
    return () => controller.abort()
  }, [home.id, peer])
  const goods = peer ? (pair === null ? null : pair?.rows) : data.goods
  if (!goods?.length)
    return (
      <section className="fr-book" id="products">
        <h3>Goods by product</h3>
        <p className="sub">
          {goods === undefined
            ? 'Loading product flows…'
            : goods === null
              ? 'Product data unavailable for this pair.'
              : 'No recorded product flows for this selection.'}
        </p>
      </section>
    )
  const inbound = order === 'imports' || order === 'deficit' || order === 'majority'
  const rows = sortProducts({ goods, order }).filter((r) =>
    (r.code + ' ' + name(r.code) + ' ' + long[r.code]).toLowerCase().includes(query.trim().toLowerCase()),
  )
  const sold = rows.reduce((n, r) => n + r.sold, 0)
  const bought = rows.reduce((n, r) => n + r.bought, 0)
  const country = (p: Partner) => countries.get(p.id)?.name ?? (p.id === 'S19' ? 'Other Asia, nes' : p.id)
  const route = (p: Partner, code: string) =>
    countries.has(p.id) ? '/economy/?country=' + home.id + '&partner=' + p.id + '&product=' + code + '#products' : baci
  return (
    <section id="products" className={'fr-book' + (peer ? ' bilateral' : '')}>
      <div className="fr-cap">
        <h3>
          {home.name} ↔ {peer?.name ?? 'World'} · Goods by product
        </h3>
        <a href={baci}>CEPII · BACI {productYear} ↗</a>
      </div>
      <div className="fr-cap fr-filters">
        <select
          aria-label="Rank products by"
          value={order}
          onChange={(e) => {
            sort(e.target.value as TradeOrder)
            show(35)
          }}
        >
          {Object.entries(modes)
            .filter(([k]) => !peer || k !== 'majority')
            .map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
        </select>
        <input
          type="search"
          aria-label="Search goods by product or HS code"
          placeholder={'Search ' + goods.length.toLocaleString('en-US') + ' products or HS codes'}
          value={query}
          onChange={(e) => {
            const term = e.target.value
            const url = new URL(location.href)
            if (/^\d{4}$/.test(term.trim())) url.searchParams.set('product', term.trim())
            else url.searchParams.delete('product')
            history.replaceState(null, '', url)
            search(term)
            show(35)
          }}
        />
        {peer ? (
          <span>
            <a href={'/atlas/products/' + peer.id + '.json'} download>
              Exports ↧
            </a>{' '}
            ·{' '}
            <a href={'/atlas/products/' + home.id + '.json'} download>
              Imports ↧
            </a>
          </span>
        ) : (
          <a href={'/atlas/economy/' + home.id + '.json'} download>
            Data ↧
          </a>
        )}
      </div>
      {!!rows.length && (
        <p className="sub">
          {rows.length.toLocaleString('en-US')} {rows.length === 1 ? 'product' : 'products'}
          {order === 'majority' ? ' with a supplier over 50%' : ''} · Exports {usd(sold)} · Imports {usd(bought)} · Balance{' '}
          {usd(sold - bought)}
        </p>
      )}
      <div className="fr-good fr-head">
        <span>Product</span>
        <span>Exports</span>
        <span>Imports</span>
        <span>Balance</span>
        {!peer && (
          <>
            <span>{order === 'total' ? '→ Buyer / ← Supplier' : inbound ? 'Top supplier' : 'Top buyer'}</span>
            <span>Share</span>
          </>
        )}
      </div>
      <div className="scroll fr-goods" key={order + query}>
        {rows.slice(0, limit).map((r) => {
          const incoming = order === 'total' ? r.bought > r.sold : inbound
          const partner = incoming ? r.supplier : r.client
          const share = partner ? (partner.value * 100) / (incoming ? r.bought : r.sold) : 0
          const slug = industryFor(r.code)
          return (
            <details key={r.code}>
              <summary className="fr-good">
                <span title={long[r.code]}>{name(r.code)}</span>
                <span>{r.sold ? usd(r.sold) : '—'}</span>
                <span>{r.bought ? usd(r.bought) : '—'}</span>
                <b className={balance(r) < 0 ? 'negative' : ''}>
                  {balance(r) > 0 ? '+' : ''}
                  {usd(balance(r))}
                </b>
                {partner && (
                  <>
                    <span>
                      {order === 'total' ? (incoming ? '← ' : '→ ') : ''}
                      {country(partner)}
                    </span>
                    <span style={{ backgroundSize: share + '% 100%' }}>{pct(share)}</span>
                  </>
                )}
              </summary>
              <div className="fr-detail">
                <p>
                  <a href={classification}>HS {r.code} ↗</a> · {long[r.code]}
                </p>
                {[r.client, r.supplier].map(
                  (p, i) =>
                    p && (
                      <a key={i} href={route(p, r.code)}>
                        {i ? country(p) + ' → ' + home.name : home.name + ' → ' + country(p)} · {usd(p.value)} ·{' '}
                        {pct((p.value * 100) / (i ? r.bought : r.sold))}
                      </a>
                    ),
                )}
                {slug && (
                  <a
                    href={
                      '/industries/' +
                      slug +
                      '/?country=' +
                      home.id +
                      (slug === 'agriculture'
                        ? '&product=' + r.code + '&view=' + (incoming ? 'imports' : 'exports') + '#product'
                        : '')
                    }
                  >
                    Industry →
                  </a>
                )}
              </div>
            </details>
          )
        })}
        {rows.length > limit && (
          <button type="button" className="more-goods" onClick={() => show((n) => n + 35)}>
            More products ↓
          </button>
        )}
        {!rows.length && <p>No products match this selection.</p>}
      </div>
      {peer && pair && (
        <details className="notes">
          <summary>Suppliers & import shares by direction</summary>
          <ProductTrade
            country={home}
            partner={peer}
            countries={countries}
            product={query}
            imports={pair.imports}
            foreign={pair.foreign}
          />
        </details>
      )}
    </section>
  )
}
