import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import { amount, fraction, mass, param, share as saveSection, total } from '../../model/resources/format.ts'
import { type SalmonSite, marineSources as sources, siteUrl } from '../../model/resources/aquaculture.ts'
import { type Coordinate } from '../../model/earth/field.ts'
import {
  type Step,
  type Auction,
  auctions,
  auctionLabels,
  auctionSource,
  areaName,
  costSource,
  permitCurve,
  permitSize,
  productionCurve,
} from '../../model/resources/auctions.ts'
import './farm-economics.css'

function unitCost(n: number) {
  return n.toFixed(2)
}
const surveyYears = ['2023', '2024', '2025']
const rate = (n: number) => total(Math.round(n))
const largest = (rows: Step[]) => rows.reduce((best, row, i) => (row.tonnes > rows[best].tonnes ? i : best), 0)

function useStep({ rows, parameter }: { rows: Step[]; parameter: string }) {
  const [pinned, pin] = useState(() => {
    const requested = Number(param(parameter))
    return requested >= 1 && requested <= rows.length && Number.isInteger(requested) ? requested - 1 : largest(rows)
  })
  const [hover, look] = useState<number>()
  const current = hover ?? pinned
  const choose = (i: number) => {
    look(undefined)
    pin(i)
    saveSection({ section: parameter === 'producer' ? 'farm-costs' : 'rights', values: { [parameter]: i + 1 } })
  }
  return { current, choose, look }
}
type Control = ReturnType<typeof useStep>
type StepView = {
  rows: Step[]
  range: [number, number]
  name: (v: number) => string
  label: string
  price: (n: number) => string
  active: Control
  unit: string
}
function Staircase({ rows, range: [lo, hi], label, name, price, active, unit }: StepView) {
  const { current, look, choose } = active
  const row = rows[current]
  const sum = rows.at(-1)!.end
  const width = (t: number) => (100 * t) / sum
  const y = (cost: number) => (100 * (hi - cost)) / (hi - lo)
  function position(el: HTMLElement, x: number) {
    const box = el.getBoundingClientRect()
    const t = ((x - box.left) / box.width) * sum
    const i = rows.findIndex((r) => r.end >= t)
    return i < 0 ? rows.length - 1 : i
  }
  return (
    <div className="farm-curve">
      <div className="farm-result">
        <strong>{name(row.id)}</strong>
        <a href={row.url}>
          {price(row.price)} {unit}
        </a>
      </div>
      <div className="res-plot">
        {[hi, (lo + hi) / 2, lo].map((v) => (
          <span className="farm-tick" key={v} style={{ top: y(v) + '%' }}>
            {amount(v)}
          </span>
        ))}
        <div
          className="res-plot-zone"
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={1}
          aria-valuemax={rows.length}
          aria-valuenow={current + 1}
          aria-valuetext={name(row.id) + ' · ' + mass(row.tonnes) + ' · ' + price(row.price) + ' ' + unit}
          onKeyDown={(e) => {
            const next = {
              ArrowLeft: current - 1,
              ArrowRight: current + 1,
              ArrowDown: current - 1,
              ArrowUp: current + 1,
              Home: 0,
              End: rows.length - 1,
            }[e.key]
            if (next == null) return
            e.preventDefault()
            choose(Math.min(rows.length - 1, Math.max(0, next)))
          }}
          onPointerDown={(e) => choose(position(e.currentTarget, e.clientX))}
          onPointerMove={(e) => {
            if (e.pointerType !== 'touch') look(position(e.currentTarget, e.clientX))
          }}
          onPointerLeave={() => look(undefined)}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M0 0H100M0 50H100"
              fill="none"
              stroke="#b7c8c3"
              strokeDasharray="2 3"
              vectorEffect="non-scaling-stroke"
            />
            {rows.map((r, i) => {
              const x = width(r.start)
              const right = width(r.end)
              const dy = y(r.price)
              const previous = y(rows[i - 1]?.price ?? r.price)
              return (
                <g key={i}>
                  <rect
                    x={x}
                    y={dy}
                    width={right - x}
                    height={100 - dy}
                    fill={current === i ? '#bad9d4' : i % 2 ? '#e7f1ef' : '#eef6f4'}
                  />
                  <path
                    d={'M' + x + ' ' + previous + 'V' + dy + 'H' + right}
                    fill="none"
                    stroke="#12675e"
                    vectorEffect="non-scaling-stroke"
                    strokeWidth={current === i ? 2.5 : 1.55}
                  />
                </g>
              )
            })}
          </svg>
          <i style={{ left: width((row.start + row.end) / 2) + '%', top: y(row.price) + '%' }} />
          <span className="res-plot-year" style={{ left: 0 }}>
            0
          </span>
          <span className="res-plot-year" style={{ left: '49%' }}>
            Cumulative tonnes
          </span>
          <span className="res-plot-year farm-end">{total(Math.round(sum))}</span>
        </div>
      </div>
    </div>
  )
}

function Survey({ year }: { year: number }) {
  const { sample, groups, rows } = productionCurve({ year })!
  const active = useStep({ rows, parameter: 'producer' })
  const selected = rows[active.current]
  const group = groups.find((g) => g.group === selected.id)!
  const name = (i: number) => permitSize[i] + ' permits'
  const rank = useRanking('tonnes')
  const sorted = rank.sort(groups, {
    group: (r) => r.group,
    firms: (r) => r.firms,
    tonnes: (r) => r.firms * r.kg,
    cost: (r) => r.unit,
    margin: (r) => r.margin,
  })
  return (
    <>
      <Staircase
        rows={rows}
        range={[50, 70]}
        label="Cost per kg of whole fish by producer size"
        active={active}
        price={unitCost}
        name={name}
        unit="NOK/kg"
      />
      <p className="res-foot">
        <a href={costSource(group.page)}>{group.firms} firms</a> ×{' '}
        <a href={selected.url}>{total(group.kg)} kg each on average</a> ≈ <b>{mass(selected.tonnes)}</b> ·{' '}
        {fraction({ value: selected.tonnes, sum: rows.at(-1)!.end })} of surveyed output
      </p>
      <table className="res-table aqua-national farm-rows">
        <thead>
          <tr>
            <th>{rank.heading('group', 'Permits', true)}</th>
            <th>{rank.heading('firms', 'Firms')}</th>
            <th>{rank.heading('tonnes', 'Output')}</th>
            <th>{rank.heading('cost', 'NOK/kg')}</th>
            <th>{rank.heading('margin', 'Margin')}</th>
          </tr>
        </thead>
        <tbody>
          {[...sorted, sample].map((r) => (
            <tr
              key={r.group}
              className={r.group === 0 ? 'total' : r.group === group.group ? 'aqua-current' : undefined}
            >
              <th scope="row">
                {r.group ? (
                  <button
                    type="button"
                    className="res-link"
                    onClick={() => active.choose(rows.findIndex((b) => b.id === r.group))}
                  >
                    {permitSize[r.group]}
                  </button>
                ) : (
                  permitSize[0]
                )}
              </th>
              <td>
                <a href={costSource(r.page)}>{r.firms}</a>
              </td>
              <td>
                <a href={costSource(r.page + 2)}>{mass((r.kg * r.firms) / 1000)}</a>
              </td>
              <td>
                <a href={costSource(r.page + 2)}>{unitCost(r.unit)}</a>
              </td>
              <td>
                <a href={costSource(r.page + 1)}>{r.margin.toFixed(1)}%</a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="res-foot">
        <a href={costSource(29)}>Permits per ownership group</a> · Operating margin · Average costs include slaughter,
        freight and net finance. They do not price expansion.
      </p>
    </>
  )
}

export function ProducerCosts() {
  const [year, change] = useState(() => (surveyYears.includes(param('survey') ?? '') ? Number(param('survey')) : 2025))
  return (
    <>
      <div className="res-line">
        <h4>Production by average cost</h4>
        <select
          aria-label="Grower survey year"
          value={year}
          onChange={(event) => {
            change(Number(event.currentTarget.value))
            saveSection({ section: 'farm-costs', values: { survey: event.currentTarget.value, producer: null } })
          }}
        >
          {[...surveyYears].reverse().map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      <Survey key={year} year={year} />
    </>
  )
}

const latest = auctions.find((a) => a.key === '2026')!
const complete = auctions.find((a) => a.key === '2024')!
type Sites = { sites?: SalmonSite[] | null; locate: (point: Coordinate) => void }
function AuctionPanel({ auction, sites, locate }: { auction: Auction } & Sites) {
  const { rows, sold, offered, basis } = permitCurve({ auction })
  const active = useStep({ rows, parameter: 'lot' })
  const selected = rows[active.current]
  const zone = auction.areas.find((r) => r.area === selected.id)!
  const example = sites
    ?.filter((s) => s.area === zone.area)
    .sort((a, b) => b.cap - a.cap || Number(a.id) - Number(b.id))[0]
  const ranks = useRanking('sold')
  const ordered = ranks.sort(auction.areas, {
    name: (r) => r.area,
    offered: (r) => r.offered,
    sold: (r) => r.sold,
    price: (r) => (basis === 'floor' ? r.floor : r.paid != null && r.sold ? r.paid / r.sold : undefined),
  })
  const heading =
    basis === 'floor'
      ? 'Minimum price by area'
      : basis === 'mean'
        ? 'Average price paid by area'
        : 'Winning prices by area'
  return (
    <div className="res-split">
      <div>
        <div className="res-line">
          <h4>{heading}</h4>
          <a href={basis === 'bid' && auction === complete ? auctionSource.book : auction.url}>
            {basis === 'floor' ? 'Offered' : 'Awarded'} · {total(basis === 'floor' ? offered : sold)} t
          </a>
        </div>
        <Staircase
          rows={rows}
          range={[0, 400000]}
          label={heading + ' for Norwegian marine permits'}
          active={active}
          name={areaName}
          price={rate}
          unit="NOK/t"
        />
        <p className="res-foot">
          Area {zone.area} · <a href={selected.url}>{total(selected.tonnes)} t</a>
          {basis === 'floor' ? ' offered' : basis === 'mean' ? ' awarded' : ' at this price'} ·{' '}
          <a href={auction.url}>
            {total(zone.sold)} of {total(zone.offered)} t sold in the area
          </a>
        </p>
        {example && (
          <p className="res-foot">
            Largest registered salmon site by limit in area {zone.area} ·{' '}
            <button className="res-link" type="button" onClick={() => locate(example.point)}>
              {example.name} ↑
            </button>{' '}
            · <a href={siteUrl}>{total(example.cap)} t</a>. Awards cover areas. Sites serve as examples.
          </p>
        )}
      </div>
      <div>
        <div className="res-line">
          <h4>Permitted biomass · tonnes</h4>
          <a href={auction.paid == null ? auctionSource.results : auction.url}>
            {auction.paid == null ? '≈ NOK 421m' : 'NOK ' + amount(auction.paid)} raised
          </a>
        </div>
        <table className="res-table aqua-national farm-rows">
          <thead>
            <tr>
              <th>{ranks.heading('name', 'Area', true)}</th>
              <th>{ranks.heading('offered', 'Offered')}</th>
              <th>{ranks.heading('sold', 'Sold')}</th>
              <th>{ranks.heading('price', basis === 'floor' ? 'Floor/t' : 'Paid/t')}</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((r) => {
              const at = rows.findIndex((b) => b.id === r.area)
              const unit = basis === 'floor' ? r.floor : r.paid != null && r.sold ? r.paid / r.sold : undefined
              return (
                <tr key={r.area} className={r.area === zone.area ? 'aqua-current' : undefined}>
                  <th scope="row">
                    {at < 0 ? (
                      <span>
                        {r.area} · {areaName(r.area)}
                      </span>
                    ) : (
                      <button type="button" className="res-link" onClick={() => active.choose(at)}>
                        {r.area} · {areaName(r.area)}
                      </button>
                    )}
                  </th>
                  <td>
                    <a href={auction.url}>{total(r.offered)}</a>
                  </td>
                  <td>
                    <a href={auction.url}>{total(r.sold)}</a>
                  </td>
                  <td>{unit == null ? '—' : <a href={auction.url}>{rate(unit)}</a>}</td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="total">
              <th scope="row">All areas</th>
              <td>
                <a href={auction.url}>{total(offered)}</a>
              </td>
              <td>
                <a href={auction.url}>{total(sold)}</a>
              </td>
              <td>{basis !== 'floor' && auction.paid ? <a href={auction.url}>{rate(auction.paid / sold)}</a> : '—'}</td>
            </tr>
          </tfoot>
        </table>
        <p className="res-foot">
          {auction === latest ? (
            <>
              The ministry reports <a href={auctionSource.results}>two awards to Mowi</a>. The directorate gives each
              area’s minimum price only.
            </>
          ) : auction.key === '2020' ? (
            <>
              The regional payments sum to <a href={auction.url}>NOK 5,675m</a> against NOK 5,975m from buyers. We show
              opening prices and buyer totals.
            </>
          ) : (
            <>
              Area prices average the <a href={auction.url}>amount paid per tonne sold</a> in current NOK.{' '}
              {auction === complete && <a href={auctionSource.book}>Clock and exit bids ↓</a>}
            </>
          )}
        </p>
      </div>
    </div>
  )
}

export function FarmRights(props: Sites) {
  const [auction, change] = useState(() => auctions.find((r) => r.key === param('auction')) ?? complete)
  const rank = useRanking('date')
  const rounds = rank.sort(
    auctions.map((r) => ({ ...r, ...permitCurve({ auction: r }) })),
    {
      date: (r) => r.key,
      offered: (r) => r.offered,
      sold: (r) => r.sold,
      soldShare: (r) => r.sold / r.offered,
      paid: (r) => (r.paid == null ? undefined : r.paid / r.sold),
    },
  )
  function show(a: Auction) {
    if (a.key === auction.key) return
    change(a)
    saveSection({ section: 'rights', values: { auction: a.key, lot: null } })
  }
  return (
    <div id="rights" className="res-rule farm-economics">
      <div className="res-line">
        <h3>Norway · new farming rights</h3>
        <select
          aria-label="Aquaculture capacity auction"
          value={auction.key}
          onChange={(e) => show(auctions.find((r) => r.key === e.currentTarget.value)!)}
        >
          {[...auctions].reverse().map((a) => (
            <option key={a.key} value={a.key}>
              {auctionLabels[a.key]}
            </option>
          ))}
        </select>
      </div>
      <p className="sub">
        One tonne of <a href={auctionSource.biomass}>fish allowed in the water at once</a> · Salmon and trout ·{' '}
        <a href={auction.url}>Kilde: Fiskeridirektoratet</a>
      </p>
      <AuctionPanel key={auction.key} auction={auction} {...props} />
      <div className="farm-sale-summary">
        <button className="res-link" type="button" onClick={() => show(complete)}>
          2024 · all 17,330 t sold
        </button>{' '}
        ·{' '}
        <button className="res-link" type="button" onClick={() => show(latest)}>
          2026 · 1,560 of 7,755 t sold
        </button>{' '}
        · Minimum bids rose from <a href={complete.url}>170,000</a> to <a href={latest.url}>270,000 NOK/t</a>. The areas
        on offer changed.
      </div>
      <details>
        <summary>All seven auctions · area restrictions and unsold rights</summary>
        <table className="res-table farm-rows">
          <thead>
            <tr>
              <th>{rank.heading('date', 'Sale', true)}</th>
              <th>{rank.heading('offered', 'Offered')}</th>
              <th>{rank.heading('sold', 'Sold')}</th>
              <th>{rank.heading('soldShare', 'Sold %')}</th>
              <th>{rank.heading('paid', 'NOK/t')}</th>
            </tr>
          </thead>
          <tbody>
            {rounds.map((r) => (
              <tr key={r.key} className={r.key === auction.key ? 'aqua-current' : undefined}>
                <th scope="row">
                  <button
                    type="button"
                    className="res-link"
                    onClick={() => {
                      show(auctions.find((a) => a.key === r.key)!)
                      document.getElementById('rights')?.scrollIntoView()
                    }}
                  >
                    {auctionLabels[r.key]} ↑
                  </button>
                </th>
                <td>
                  <a href={r.url}>{total(r.offered)}</a>
                </td>
                <td>
                  <a href={r.url}>{total(r.sold)}</a>
                </td>
                <td>
                  <a href={r.url}>{fraction({ value: r.sold, sum: r.offered })}</a>
                </td>
                <td>{r.paid == null ? '—' : <a href={r.url}>{rate(r.paid / r.sold)}</a>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Sales cover auctioned rights only. Each resale offers the prior round’s unsold capacity again. The{' '}
          <a href={auctionSource.results}>2026 total payment</a> is rounded to a million. We omit a unit price.
        </p>
        <p>
          In <a href={auctionSource.limits}>2026</a>, estimated effects of sea lice on wild salmon in 2024–25 allowed up
          to 6% growth in areas 1, 12 and 13. Area 3 faced a 6% cut. Limits elsewhere held.{' '}
          <a href={auctionSource.rules}>Exceptions</a> apply for low lice emissions. Part of the growth allocation went
          to fixed-price offers.
        </p>
        <p>
          A permit caps <a href={auctionSource.biomass}>standing biomass</a>. Annual output also depends on fish growth,
          losses, harvests and stocking cycles. The <a href="#farm-costs">cost per kg produced</a> below uses a separate
          survey.
        </p>
        <a href={sources.license}>Kilde: Fiskeridirektoratet · reuse terms</a>
      </details>
    </div>
  )
}
