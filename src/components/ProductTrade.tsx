import { useRanking } from './useRanking.tsx'
import { useState, useMemo, memo } from 'react'
import { isFarm } from '../model/agriculture.ts'
import { amount } from '../model/atlas-present.ts'
import {
  baci,
  productYear,
  classification,
  commonNames,
  flows,
  industryFor,
  type Purchases,
} from '../model/trade-products.ts'
import titles from '../data/atlas/product-names.json'
import type { Economy } from '../data/atlas/metrics.ts'

const usd = (value: number) => amount({ value, unit: 'USD' })
const pct = (value: number) => amount({ value, unit: '%' })
const names = titles as Record<string, string>

function Direction({
  buyer,
  seller,
  query,
  purchases,
}: {
  purchases: Purchases
  buyer: Economy
  seller: Economy
  query: string
}) {
  const rank = useRanking()
  const [filter, onlyMajority] = useState('')
  const majority = filter === seller.id + buyer.id
  const [count, show] = useState(35)
  const file = '/atlas/products/' + buyer.id + '.json'
  const goods = useMemo(() => flows({ purchases, seller: seller.id }), [purchases, seller.id])
  const dependent = goods.filter((r) => r.share > 50)
  const matching = (majority ? dependent : goods).filter((r) =>
    (r.code + ' ' + names[r.code] + ' ' + (commonNames[r.code] ?? ''))
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  const filtered = rank.sort(matching, {
    name: (r) => commonNames[r.code] ?? names[r.code],
    value: (r) => r.value,
    share: (r) => r.share,
  })
  return (
    <section className="direction">
      <h3>
        {seller.name} → {buyer.name}
      </h3>
      {!goods.length ? (
        <p className="sub">No product flows available in this direction.</p>
      ) : (
        <>
          <button
            type="button"
            className="majority"
            disabled={!dependent.length}
            aria-pressed={majority}
            onClick={() => onlyMajority(majority ? '' : seller.id + buyer.id)}
          >
            {majority
              ? 'Show all products'
              : 'Over 50% share · ' +
                dependent.length +
                ' products · ' +
                usd(dependent.reduce((total, row) => total + row.value, 0))}
          </button>
          <div className="product-head">
            <span>
              {rank.heading('name', 'Product', true)}{' '}
              <a href={file} download title="All supplier data for the buyer">
                Data ↧
              </a>
            </span>
            {rank.heading('value', 'Value')}
            {rank.heading('share', 'Share')}
          </div>
          <div
            className="scroll product-rows"
            key={seller.id + query + rank.key + majority}
            onScroll={(e) => {
              const el = e.currentTarget
              if (count < filtered.length && el.scrollTop + el.clientHeight > el.scrollHeight - 220) show((c) => c + 35)
            }}
          >
            {filtered.slice(0, count).map(({ code, value, share: part, total, suppliers }) => {
              const industry = industryFor(code) ?? (isFarm(code) ? 'agriculture' : undefined)
              return (
                <details key={code}>
                  <summary>
                    <span title={names[code]}>{commonNames[code] ?? names[code]}</span>
                    <b>{usd(value)}</b>
                    <span style={{ backgroundSize: part + '% 100%' }}>{pct(part)}</span>
                  </summary>
                  <div className="product-note">
                    <a href={classification}>HS {code} ↗</a> · {names[code]}
                    <p>
                      <a href={baci}>
                        {buyer.name} imported {usd(total)}
                      </a>{' '}
                      from {suppliers.length} {suppliers.length === 1 ? 'supplier' : 'suppliers'}.
                    </p>
                    {industry && (
                      <a
                        href={
                          '/industries/' +
                          industry +
                          '/?country=' +
                          seller.id +
                          '&product=' +
                          code +
                          (industry === 'agriculture' ? '&view=exports#product' : '')
                        }
                      >
                        {industry === 'agriculture' ? 'World market →' : 'Industry profile →'}
                      </a>
                    )}
                  </div>
                </details>
              )
            })}
            {filtered.length > count && (
              <button type="button" className="more-goods" onClick={() => show((n) => n + 35)}>
                More products ↓
              </button>
            )}
            {!filtered.length && <p>No products match this search.</p>}
          </div>
        </>
      )}
    </section>
  )
}

export const ProductTrade = memo(function ProductTrade({
  country,
  partner,
  product: query,
  imports,
  foreign,
}: {
  imports: Purchases
  foreign: Purchases
  country: Economy
  partner: Economy
  product: string
}) {
  return (
    <section className="trade-directions">
      <div className="product-title">
        <h3>Products traded</h3>
        <a href={baci}>CEPII · BACI {productYear} ↗</a>
      </div>
      <p className="sub">Share of the buyer’s imports of each product · US$ · {productYear}</p>
      <div className="product-pair">
        <Direction key={'to' + country.id} buyer={country} seller={partner} purchases={imports} query={query} />
        <Direction key={'from' + partner.id} buyer={partner} seller={country} purchases={foreign} query={query} />
      </div>
    </section>
  )
})
