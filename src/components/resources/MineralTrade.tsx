import { useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { useFile } from './useFile.ts'
import { TradeCredit } from './Shared.tsx'
import goods from '../../data/atlas/resources/mineral-goods.json'
import extraNames from '../../data/atlas/resources/mineral-partners.json'
import { baci, classification, productYear, release } from '../../model/trade-products.ts'
import {
  commodityNames,
  tradeFigures,
  type Mineral,
  type MineralMarkets,
  type TradeSide,
} from '../../model/resources/minerals.ts'
import { dollars, fraction, mass, param, share as saveSection, total } from '../../model/resources/format.ts'

type Props = Pick<DeskProps, 'countries' | 'id'> & { mineral: Mineral }
type Selection = { code: string; side: TradeSide }
const fallbacks: Record<string, string> = extraNames
const sides = { exports: 'Exports', imports: 'Imports' }
function title(value?: number) {
  return value == null ? undefined : 'US$' + total(value)
}
function FlowDetails({ countries, id, mineral, book }: { book: MineralMarkets } & Props) {
  const table = useRanking('trade')
  const ranking = useRanking()
  const place = (country: string) => countries.find((c) => c.id === country)?.name ?? fallbacks[country] ?? country
  const [requested, select] = useState<Selection | undefined>(() => {
    const code = param('goods')
    const side = param('direction')
    return code && (side === 'imports' || side === 'exports') ? { code, side } : undefined
  })
  const products = Object.entries(goods[mineral])
    .map(([code, name]) => {
      const exports = tradeFigures(book[code]?.exports)?.value
      const imports = tradeFigures(book[code]?.imports)?.value
      const balance = exports == null && imports == null ? undefined : (exports ?? 0) - (imports ?? 0)
      return { code, name, exports, imports, balance, trade: (exports ?? 0) + (imports ?? 0) }
    })
    .sort((a, b) => b.trade - a.trade)
  const ordered = table.sort(products, {
    trade: (r) => r.trade,
    name: (r) => r.name,
    exports: (r) => r.exports,
    imports: (r) => r.imports,
    balance: (r) => r.balance,
  })
  const current = products.find((r) => r.code === requested?.code && r.trade) ?? products[0]
  if (!current?.trade)
    return (
      <p className="sub">
        No trade recorded for {place(id)} in these {commodityNames[mineral].toLowerCase()} products.
      </p>
    )
  const { code } = current
  const dominant = (row: typeof current): TradeSide => ((row.imports ?? 0) > (row.exports ?? 0) ? 'imports' : 'exports')
  const side = requested?.code === code && current[requested.side] != null ? requested.side : dominant(current)
  const buyers = book[code][side]
  const entries = ranking.sort(
    buyers.map(([country, value, tonnes]) => ({ country, value, tonnes, name: place(country) })),
    { name: (r) => r.name, value: (r) => r.value, share: (r) => r.value, tonnes: (r) => r.tonnes },
  )
  const grand = tradeFigures(buyers)!
  function choose(next: Selection) {
    select(next)
    saveSection({ section: 'mineral-trade', values: { goods: next.code, direction: next.side } })
  }
  function url(partner?: string) {
    const search = new URLSearchParams({ country: id, flow: side, product: code.slice(0, 4) })
    if (partner && countries.some((p) => p.id === partner)) search.set('partner', partner)
    return '/economy/?' + search.toString()
  }
  return (
    <div className="res-split ore-trades">
      <div>
        <div className="scroll res-table-wrap">
          <table className="res-table ore-products">
            <thead>
              <tr>
                <th>{table.heading('name', 'Product', true)}</th>
                <th>{table.heading('exports', 'Exports')}</th>
                <th>{table.heading('imports', 'Imports')}</th>
                <th>{table.heading('balance', 'Balance')}</th>
              </tr>
            </thead>
            <tbody>
              {ordered.map((row) => (
                <tr key={row.code} className={row.code === code ? 'selected' : ''}>
                  <th scope="row">
                    <button
                      type="button"
                      disabled={!row.trade}
                      onClick={() => choose({ code: row.code, side: dominant(row) })}
                      aria-pressed={row.code === code}
                    >
                      <small>{row.code}</small> {row.name}
                    </button>
                  </th>
                  {(['exports', 'imports'] as const).map((key) => (
                    <td key={key}>
                      {row[key] == null ? (
                        '—'
                      ) : (
                        <button
                          type="button"
                          aria-label={row.name + ' · ' + sides[key] + ' · ' + title(row[key])}
                          aria-pressed={row.code === code && key === side}
                          title={title(row[key])}
                          onClick={() => choose({ code: row.code, side: key })}
                        >
                          {dollars(row[key])}
                        </button>
                      )}
                    </td>
                  ))}
                  <td title={title(row.balance)}>{dollars(row.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="res-foot">
          Choose a trade value to see the partners. Mass counts the entire product, including rock in ore.
        </p>
        <details>
          <summary>Trade coverage and weight</summary>
          <p>
            Selected <a href={classification}>HS 2022</a> six-digit products ·{' '}
            <a href={release}>BACI, January 2026 release</a>. Values are sums of reconciled bilateral flows. A dash
            means no recorded flow. Balance subtracts recorded imports from recorded exports.
          </p>
          <p>
            Reported tonnes count the traded product, including any gangue in ore. The total is blank if any partner
            lacks a weight. The bilateral map opens the broader four-digit heading. Customs data do not identify the
            mine or final refinery.
          </p>
          <TradeCredit />
          {code === '261590' && (
            <p>The heading combines niobium, tantalum and vanadium. BACI does not separate them.</p>
          )}
        </details>
      </div>
      <div aria-live="polite">
        <div className="res-line">
          <h3>{current.name}</h3>
          <select
            value={side}
            aria-label="Trade partners"
            onChange={(e) => choose({ code, side: e.target.value as TradeSide })}
          >
            <option value="exports" disabled={current.exports == null}>
              Buyers
            </option>
            <option value="imports" disabled={current.imports == null}>
              Suppliers
            </option>
          </select>
        </div>
        <div className="scroll res-table-wrap ore-partners" key={code + side + ranking.key}>
          <table className="res-table">
            <thead>
              <tr>
                <th>{ranking.heading('name', 'Partner', true)}</th>
                <th>{ranking.heading('value', sides[side])}</th>
                <th>{ranking.heading('share', 'Share')}</th>
                <th>{ranking.heading('tonnes', 'Mass')}</th>
              </tr>
            </thead>
            <tbody>
              <tr className="ore-grand">
                <th>All {entries.length}</th>
                <td>
                  <a href={baci} title={title(grand.value)}>
                    {dollars(grand.value)}
                  </a>
                </td>
                <td>100%</td>
                <td title={grand.missing ? grand.missing + ' flows without a weight' : total(grand.tonnes) + ' t'}>
                  {mass(grand.tonnes)}
                </td>
              </tr>
              {entries.map((row) => (
                <tr key={row.country}>
                  <th scope="row">
                    {countries.some((p) => p.id === row.country) ? (
                      <a href={url(row.country)} title={'Bilateral trade · HS ' + code.slice(0, 4)}>
                        {row.name}
                      </a>
                    ) : (
                      row.name
                    )}
                  </th>
                  <td>
                    <a href={baci} title={title(row.value)}>
                      {dollars(row.value)}
                    </a>
                  </td>
                  <td>{fraction({ value: row.value, sum: grand.value })}</td>
                  <td title={row.tonnes != null ? total(row.tonnes) + ' t' : undefined}>{mass(row.tonnes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="res-foot">
          {grand.missing > 0 && (
            <>
              {grand.missing} {grand.missing === 1 ? 'weight' : 'weights'} unavailable ·{' '}
            </>
          )}
          <a href={url()}>Bilateral map · HS {code.slice(0, 4)} →</a>
        </p>
      </div>
    </div>
  )
}

export function MineralTrade(props: Props) {
  const { id, countries, mineral } = props
  const data = useFile<MineralMarkets>('/atlas/resources/minerals/' + id + '.json')
  return (
    <section id="mineral-trade" className="res-chapter">
      <div className="res-head">
        <h2>
          {commodityNames[mineral]} trade · {countries.find((p) => p.id === id)?.name}
        </h2>
        <a href={baci}>CEPII BACI ↗</a>
      </div>
      <p className="sub">{productYear} · Selected products · Current US$ · Share by value</p>
      {data ? (
        <FlowDetails {...props} book={data} />
      ) : (
        <p className="sub">{data === null ? 'Product data unavailable.' : 'Loading trade…'}</p>
      )}
    </section>
  )
}
