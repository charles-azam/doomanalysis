import type { ReactNode } from 'react'
import { useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { AtlasMap } from '../AtlasMap.tsx'
import { useRanking } from '../useRanking.tsx'
import { mapScale, type MagnitudeScale } from '../../model/map-scale.ts'
import { baci, productYear, release } from '../../model/trade-products.ts'
import type { Account, Partner } from '../../model/economy.ts'
import { useFile } from './useFile.ts'
import { amount, dollars, total } from '../../model/resources/format.ts'
import './resources.css'

type MapOptions = DeskProps & {
  title: string
  unit: string
  values: (id: string) => number | undefined
  source: string
  sourceFor?: (id: string) => string | undefined
  name?: (id: string) => string
  label?: (value: number, id: string) => string
  detail?: (id: string) => string | undefined
  scale?: MagnitudeScale
  column: string
  children?: ReactNode
}
export function ResourceMap({
  id,
  choose,
  countries,
  title,
  unit,
  values,
  source,
  sourceFor,
  name,
  label,
  detail,
  scale,
  column,
  children,
}: MapOptions) {
  const [hover, setHover] = useState<string>()
  const ranking = useRanking()
  const marks = countries.map((c) => {
    const value = values(c.id)
    return {
      ...c,
      name: name?.(c.id) ?? c.name,
      value,
      label: value == null ? 'No data' : (label?.(value, c.id) ?? amount(value)),
      detail: detail?.(c.id),
    }
  })
  const current = marks.find((m) => m.id === id)
  const data = marks
    .flatMap((m) => (m.value != null ? [{ ...m, value: m.value }] : []))
    .sort((a, b) => b.value - a.value)
  const ordered = ranking.sort(data, { name: (r) => r.name, value: (r) => r.value })
  const high = Math.max(...data.map((row) => Math.abs(row.value))) || 1
  return (
    <div className="resource-grid">
      <div>
        <AtlasMap
          marks={marks}
          title={title}
          chosen={id}
          onPick={choose}
          preview={hover}
          interactive
          scale={scale ?? mapScale({ values: data.map((r) => r.value), unit })}
        />
        {children}
      </div>
      <div className="resource-ranking">
        <div className="res-rank-main">
          <b>{current?.name}</b>
          {current?.value != null ? (
            <a href={sourceFor?.(id) ?? source} title={total(current.value) + ' ' + unit}>
              {current.label}
            </a>
          ) : (
            <span>No data</span>
          )}
        </div>
        <div className="res-rank-head">
          {ranking.heading('name', 'Country', true)}
          <small>
            {ordered.length} of {countries.length}
          </small>
          {ranking.heading('value', column)}
        </div>
        <div className="scroll res-rank-scroll" key={ranking.key + title} aria-label={title + ' ranking'} role="region">
          {ordered.map((row) => (
            <div
              key={row.id}
              className={'res-rank-line' + (row.id === id ? ' selected' : '')}
              onMouseEnter={() => setHover(row.id)}
              onMouseLeave={() => setHover(undefined)}
              onFocus={() => setHover(row.id)}
              onBlur={() => setHover(undefined)}
            >
              <button type="button" onClick={() => choose(row.id)} aria-pressed={row.id === id}>
                <span>{row.name}</span>
                <i aria-hidden>
                  <i style={{ width: (100 * Math.abs(row.value)) / high + '%' }} />
                </i>
              </button>
              <a href={sourceFor?.(row.id) ?? source} title={row.name + ' · ' + total(row.value) + ' ' + unit}>
                {row.label}
              </a>
            </div>
          ))}
          {!ordered.length && <p className="sub">No country figures for this measure.</p>}
        </div>
      </div>
    </div>
  )
}

type PlotProps = {
  values: (number | null)[]
  start: number
  year: number
  setYear: (year: number) => void
  label: string
  format?: (value: number) => string
  className?: string
}
export function HistoryPlot({ values, start, year, setYear, label, format = amount, className = '' }: PlotProps) {
  const high = Math.max(0, ...values.flatMap((v) => (v == null ? [] : [v])))
  if (!(high > 0)) return <p className="sub">No positive observations in this series.</p>
  const max = high * 1.03
  const n = values.length - 1
  const at = Math.min(n, Math.max(0, year - start))
  const current = values[at]
  const xs = (i: number) => (100 * i) / (n || 1)
  const ys = (v: number) => 100 - (100 * v) / max
  const path = values
    .map((v, i) => (v == null ? '' : (values[i - 1] == null ? 'M' : 'L') + xs(i) + ' ' + ys(v)))
    .join('')
  const ticks = [0, Math.round(n / 3), Math.round((2 * n) / 3), n]
  function move(el: HTMLElement, x: number) {
    const rect = el.getBoundingClientRect()
    const index = Math.max(0, Math.min(n, Math.round((n * (x - rect.left)) / rect.width)))
    if (index !== at) setYear(start + index)
  }
  return (
    <div className={'res-plot ' + className}>
      <span className="res-plot-peak">{format(high)}</span>
      <span className="res-plot-floor">0</span>
      <div
        className="res-plot-zone"
        role="slider"
        aria-label={label}
        aria-valuemax={start + n}
        aria-valuemin={start}
        aria-valuenow={year}
        aria-valuetext={year + ' · ' + (current == null ? 'No data' : format(current))}
        tabIndex={0}
        onKeyDown={(e) => {
          const next = {
            Home: 0,
            End: n,
            ArrowLeft: at - 1,
            ArrowRight: at + 1,
            ArrowDown: at - 1,
            ArrowUp: at + 1,
            PageUp: at + 10,
            PageDown: at - 10,
          }[e.key]
          if (next == null) return
          e.preventDefault()
          setYear(start + Math.min(n, Math.max(0, next)))
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          move(e.currentTarget, e.clientX)
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) move(e.currentTarget, e.clientX)
        }}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <path
            d="M0 3H100M0 51H100"
            stroke="#d7ddda"
            strokeDasharray="2 2"
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
          <path
            d={path}
            fill="none"
            stroke="#14685f"
            strokeWidth="1.85"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
        </svg>
        {values.map((v, i) =>
          v != null && values[i - 1] == null && values[i + 1] == null ? (
            <i key={i} style={{ left: xs(i) + '%', top: ys(v) + '%' }} />
          ) : null,
        )}
        <span className="res-plot-hair" style={{ left: xs(at) + '%' }} />
        {current != null && <i style={{ left: xs(at) + '%', top: ys(current) + '%' }} />}
        {ticks.map((t) => (
          <span key={t} className="res-plot-year" style={{ left: xs(t) + '%' }}>
            {start + t}
          </span>
        ))}
      </div>
    </div>
  )
}

export function TradeCredit() {
  return (
    <p className="res-foot">
      <a href={release}>CEPII · BACI HS22</a> · Updated 30 January 2026 ·{' '}
      <a href="https://www.cepii.fr/PDF_PUB/wp/2010/wp2010-23.pdf">Gaulier &amp; Zignago (2010)</a> ·{' '}
      <a href="https://www.etalab.gouv.fr/wp-content/uploads/2018/11/open-licence.pdf">Etalab 2.0</a>
    </p>
  )
}

type TradeProps = Pick<DeskProps, 'countries' | 'id'> & {
  products: Record<string, string>
  title: string
  note?: ReactNode
}
export function ProductTrade({ id, countries, products, title, note }: TradeProps) {
  const account = useFile<Account>('/atlas/economy/' + id + '.json')
  const ranking = useRanking('sold')
  const book = new Map(account?.goods.map((r) => [r.code, r]))
  const rows = ranking.sort(
    Object.entries(products).flatMap(([code, name]) => {
      const row = book.get(code)
      return row ? [{ name, ...row }] : []
    }),
    {
      name: (r) => r.name,
      sold: (r) => r.sold || undefined,
      bought: (r) => r.bought || undefined,
      client: (r) => r.client?.value,
      supplier: (r) => r.supplier?.value,
    },
  )
  const place = (code: string) => countries.find((c) => c.id === code)?.name ?? code
  function url(code: string, side: 'imports' | 'exports', peer?: string) {
    const query = new URLSearchParams({ country: id, product: code, flow: side })
    if (peer && countries.some((p) => p.id === peer)) query.set('partner', peer)
    return '/economy/?' + query.toString()
  }
  function partner(code: string, side: 'imports' | 'exports', peer?: Partner) {
    if (!peer) return '—'
    return (
      <a href={url(code, side, peer.id)}>
        {place(peer.id)} <span>{dollars(peer.value)}</span>
      </a>
    )
  }
  return (
    <section className="res-trade">
      <h3>{title}</h3>
      <p className="sub">
        {productYear} · Current US$ · <a href={baci}>CEPII BACI</a> {note}
      </p>
      {!account ? (
        <p className="sub">{account === null ? 'Product data unavailable.' : 'Loading trade…'}</p>
      ) : rows.length ? (
        <div className="scroll res-table-wrap">
          <table className="res-table">
            <thead>
              <tr>
                <th>{ranking.heading('name', 'Product', true)}</th>
                <th>{ranking.heading('sold', 'Exports')}</th>
                <th>{ranking.heading('bought', 'Imports')}</th>
                <th>{ranking.heading('client', 'Top buyer')}</th>
                <th>{ranking.heading('supplier', 'Top supplier')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.code}>
                  <th scope="row">
                    <a href={url(row.code, row.sold >= row.bought ? 'exports' : 'imports')}>
                      <small>{row.code}</small> {row.name}
                    </a>
                  </th>
                  <td>{row.sold ? <a href={url(row.code, 'exports')}>{dollars(row.sold)}</a> : '—'}</td>
                  <td>{row.bought ? <a href={url(row.code, 'imports')}>{dollars(row.bought)}</a> : '—'}</td>
                  <td>{partner(row.code, 'exports', row.client)}</td>
                  <td>{partner(row.code, 'imports', row.supplier)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="sub">No recorded trade in these products for {place(id)}.</p>
      )}
      <TradeCredit />
    </section>
  )
}
