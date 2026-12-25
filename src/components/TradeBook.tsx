import { useRanking } from './useRanking.tsx'
import { useState } from 'react'
import { amount } from '../model/atlas-present.ts'
import type { Economy } from '../data/atlas/metrics.ts'
import { ProductTrade } from './ProductTrade.tsx'
import { TaiwanNote } from './TaiwanNote.tsx'
import type { Pair } from './useBilateralGoods.ts'
import { baci, productYear, classification, industryFor } from '../model/trade-products.ts'
import { long, productName as name, productMatches } from '../model/product-labels.ts'
import { balance, sortProducts, type Account, type TradeOrder, type Partner } from '../model/economy.ts'

const usd = (v: number) => amount({ value: v, unit: 'USD' })
const pct = (v: number) => (v > 0 && v < 0.05 ? '<0.1' : v.toFixed(1)) + '%'
const modes: Record<TradeOrder, string> = {
  total: 'All products',
  exports: 'With exports',
  imports: 'With imports',
  surplus: 'Surpluses only',
  deficit: 'Deficits only',
  majority: 'Majority suppliers',
}
type Props = {
  pair?: Pair | null
  home: Economy
  peer?: Economy
  data: Account
  countries: Map<string, Economy>
  product: string
  mapProduct: (code: string) => void
}
export function TradeBook({ pair, data, countries, home, peer, product, mapProduct }: Props) {
  const rank = useRanking('total')
  const [order, sort] = useState<TradeOrder>('total')
  const [limit, show] = useState(35)
  const [query, search] = useState(product)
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
  const filtered = sortProducts({ goods, order }).filter((r) =>
    product ? r.code === product : productMatches({ code: r.code, query }),
  )
  const country = (p: Partner) => countries.get(p.id)?.name ?? p.id
  function info(r: (typeof filtered)[number]) {
    const incoming = order === 'total' ? r.bought > r.sold : inbound
    const partner = incoming ? r.supplier : r.client
    const share = partner ? (partner.value * 100) / (incoming ? r.bought : r.sold) : 0
    return { partner, incoming, share }
  }
  const rows = rank.sort(filtered, {
    name: (r) => name(r.code),
    exports: (r) => r.sold || undefined,
    imports: (r) => r.bought || undefined,
    balance,
    partner: (r) => {
      const { partner } = info(r)
      return partner && country(partner)
    },
    share: (r) => info(r).share || undefined,
  })
  const head = product ? (_field: string, label: string) => label : rank.heading
  const sold = rows.reduce((n, r) => n + r.sold, 0)
  const bought = rows.reduce((n, r) => n + r.bought, 0)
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
      {!peer && !product && <TaiwanNote ids={[home.id]} />}
      {product ? (
        <div className="product-actions">
          <a href="#trade">Back to map ↑</a>
          <button type="button" onClick={() => mapProduct('')}>
            All goods
          </button>
        </div>
      ) : (
        <div className="fr-cap fr-filters">
          <select
            aria-label="Filter products"
            value={order}
            onChange={(e) => {
              const next = e.target.value as TradeOrder
              sort(next)
              rank.set({
                field: next === 'surplus' || next === 'deficit' ? 'balance' : next === 'majority' ? 'imports' : next,
                ascending: next === 'deficit',
              })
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
      )}
      {!product && !!rows.length && (
        <p className="sub">
          {rows.length.toLocaleString('en-US')} {rows.length === 1 ? 'product' : 'products'}
          {order === 'majority' ? ' with a supplier over 50%' : ''} · Exports {usd(sold)} · Imports {usd(bought)} ·
          Balance {usd(sold - bought)}
        </p>
      )}
      <div className="fr-good fr-head">
        <span>{head('name', 'Product', true)}</span>
        <span>{head('exports', 'Exports')}</span>
        <span>{head('imports', 'Imports')}</span>
        <span>{head('balance', 'Balance')}</span>
        {!peer && (
          <>
            <span>
              {head('partner', order === 'total' ? 'Buyer / Supplier' : inbound ? 'Top supplier' : 'Top buyer', true)}
            </span>
            <span>{head('share', 'Share')}</span>
          </>
        )}
      </div>
      <div className="scroll fr-goods" key={order + query + rank.key}>
        {rows.slice(0, limit).map((r) => {
          const { incoming, partner, share } = info(r)
          const slug = industryFor(r.code)
          return (
            <details key={r.code} open={product === r.code || undefined}>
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
                {!product && (
                  <button className="show-routes" type="button" onClick={() => mapProduct(r.code)}>
                    Map trade routes ↑
                  </button>
                )}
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
                      '&product=' +
                      r.code +
                      (slug === 'agriculture' ? '&view=' + (incoming ? 'imports' : 'exports') + '#product' : '')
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
        {!rows.length && <p>{product ? 'No recorded flows for this product.' : 'No products match this selection.'}</p>}
      </div>
      {peer && pair && (
        <details className="notes">
          <summary>Import shares by direction</summary>
          <ProductTrade country={home} partner={peer} product={query} imports={pair.imports} foreign={pair.foreign} />
        </details>
      )}
    </section>
  )
}
