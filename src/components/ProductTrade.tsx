import { useEffect, useState, useMemo, memo } from 'react'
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
  countries,
}: {
  buyer: Economy
  seller: Economy
  query: string
  countries: Map<string, Economy>
}) {
  const [record, setRecord] = useState<{ id: string; data: Purchases | null; error?: boolean }>()
  const [share, setShare] = useState(false)
  const [filter, onlyMajority] = useState('')
  const majority = filter === seller.id + buyer.id
  const [count, show] = useState(35)
  const file = '/atlas/products/' + buyer.id + '.json'
  useEffect(() => {
    const request = new AbortController()
    fetch(file, { signal: request.signal })
      .then((response) => {
        if (!response.ok) throw Error()
        return response.json()
      })
      .then((data: Purchases | null) => setRecord({ id: buyer.id, data }))
      .catch(() => {
        if (!request.signal.aborted) setRecord({ id: buyer.id, data: null, error: true })
      })
    return () => request.abort()
  }, [file, buyer.id])
  const goods = useMemo(
    () => (record?.id === buyer.id && record.data ? flows({ purchases: record.data, seller: seller.id }) : []),
    [record, buyer.id, seller.id],
  )
  const dependent = goods.filter((r) => r.share > 50)
  const filtered = (majority ? dependent : goods).filter((r) =>
    (r.code + ' ' + names[r.code] + ' ' + (commonNames[r.code] ?? '')).toLowerCase().includes(query.trim().toLowerCase()),
  )
  if (share) filtered.sort((a, b) => b.share - a.share || b.value - a.value)
  return (
    <section className="direction">
      <h3>
        {seller.name} → {buyer.name}
      </h3>
      {!goods.length ? (
        <p className="sub">
          {record?.id !== buyer.id
            ? 'Loading products…'
            : record.error
              ? 'Could not load products. Reload to retry.'
              : 'No product flows available in this direction.'}
        </p>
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
            <a href={file} download title="All supplier data for the buyer">
              Data ↧
            </a>
            <button type="button" onClick={() => setShare(false)} aria-pressed={!share}>
              Value{!share ? ' ↓' : ''}
            </button>
            <button type="button" onClick={() => setShare(true)} aria-pressed={share}>
              Share{share ? ' ↓' : ''}
            </button>
          </div>
          <div
            className="scroll product-rows"
            key={seller.id + query + share + majority}
            onScroll={(e) => {
              const el = e.currentTarget
              if (count < filtered.length && el.scrollTop + el.clientHeight > el.scrollHeight - 220) show((c) => c + 35)
            }}
          >
            {filtered.slice(0, count).map(({ code, value, share: part, total, suppliers }) => {
              const industry = isFarm(code) ? 'agriculture' : industryFor(code)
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
                    {suppliers.slice(0, 5).map(([id, v]) => {
                      const name = countries.get(id)?.name ?? (id === 'S19' ? 'Other Asia, nes' : id)
                      return (
                        <div key={id}>
                          {countries.has(id) && id !== seller.id ? (
                            <a href={'/world/?country=' + buyer.id + '&partner=' + id + '&product=' + code + '#products'}>
                              {name}
                            </a>
                          ) : (
                            <span>{name}</span>
                          )}
                          <span>
                            {usd(v)} · {pct((100 * v) / total)}
                          </span>
                        </div>
                      )
                    })}
                    {industry && (
                      <a
                        href={
                          '/industries/' +
                          industry +
                          '/?country=' +
                          seller.id +
                          (industry === 'agriculture' ? '&product=' + code + '&view=exports#product' : '')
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
  countries,
  product,
}: {
  country: Economy
  partner: Economy
  countries: Map<string, Economy>
  product: string
}) {
  const [query, search] = useState(product)
  return (
    <section id="products">
      <div className="product-title">
        <h3>Products traded</h3>
        <a href={baci}>CEPII · BACI {productYear} ↗</a>
      </div>
      <div className="product-filter">
        <p className="sub">Share of the buyer’s imports of each product · US$ · {productYear}</p>
        <input
          type="search"
          aria-label="Find a product"
          placeholder="Product or HS code"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <div className="product-pair">
        <Direction key={'to' + country.id} buyer={country} seller={partner} query={query} countries={countries} />
        <Direction key={'from' + partner.id} buyer={partner} seller={country} query={query} countries={countries} />
      </div>
    </section>
  )
})
