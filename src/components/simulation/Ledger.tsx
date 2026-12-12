import { harvestFactor, vintage } from '../../simulation/seasons.ts'
import { useState } from 'react'
import { amount, exact, precise, gap, pct, placeName, supplierLinks, labelOf } from '../../simulation/readings.ts'
import { regionFor, type Setup } from '../../simulation/editions.ts'
import { calendar, firstYear, isGrain, type Season, type World, type Product, type Ledger as Row } from '../../simulation/types.ts'
type Props = {
  world: World
  setup: Setup
  path: Season[]
  control: Season[]
  choose: (year: number) => void
  select: (iso: string) => void
}
export function Ledger({ world, setup, path, control, choose }: Props) {
  const { market, focus, year } = setup,
    here = regionFor({ market, focus })
  const frame = path[year - firstYear],
    row = frame.rows[here],
    node = world.books[market].nodes[here]
  const grain = isGrain(market)
  if (!row)
    return (
      <p className="sim-gap">
        No {labelOf(market).toLowerCase()} series for {placeName(world, here)}. Choose another market or place. Missing places have no
        assigned outcome.
      </p>
    )
  const p = gap(row)
  const lines = grain
    ? ([
        ['Opening stock', row.opening],
        ['Harvest', row.production],
        ['Imports received', row.imports],
        ['Exports shipped', row.exports],
        ['Domestic use', row.use],
        ['Unallocated surplus', row.unallocated],
        ['Closing stock', row.closing],
      ] as const)
    : ([
        ['2024 imports', node.imports],
        ['Cancelled', row.lost],
        ['Replaced', row.replaced],
        ['Imports received', row.imports],
        ['Export sales', row.exports],
      ] as const)
  const biggest = Math.max(...path.map((f) => gap(f.rows[here]) ?? 0), ...control.map((f) => gap(f.rows[here]) ?? 0), 0.01)
  const baseline = control[year - firstYear].rows[here]
  return (
    <>
      <div className="sim-result" aria-live="polite">
        <strong>{p === undefined ? '—' : pct(p)}</strong>
        <div>
          {grain ? 'of target use unmet' : 'of imports unfilled'}
          <small>
            {amount(market, row.shortfall)} of {amount(market, row.target)}
          </small>
        </div>
      </div>
      <div className="sim-mini">
        {lines.map(([k, v]) => (
          <div key={k}>
            <span>{k}</span>
            <b title={exact(market, v)}>{amount(market, v)}</b>
          </div>
        ))}
      </div>
      <div className="sim-compare">
        <span>{year} · With fixed contracts</span>
        <strong>{gap(baseline) !== undefined ? pct(gap(baseline)!) : '—'}</strong>
      </div>
      <div className="sim-twins" aria-label="Annual gaps as a share of the target">
        {path.map((f, i) => {
          const main = gap(f.rows[here]) ?? 0,
            base = gap(control[i].rows[here]) ?? 0
          return (
            <button
              key={i}
              onClick={() => choose(f.year)}
              aria-label={f.year + ' · ' + pct(main) + ' unmet · ' + pct(base) + ' with fixed contracts'}
              aria-pressed={f.year === year}
              title={f.year + ' · ' + pct(main) + ' / ' + pct(base)}
            >
              <i style={{ height: Math.max(1, (main / biggest) * 43) }} />
              <i style={{ height: Math.max(1, (base / biggest) * 43) }} />
            </button>
          )
        })}
      </div>
      <div className="sim-scale">
        <span>2027</span>
        <span>
          <i />
          Chosen response <i />
          Fixed contracts
        </span>
        <span>2050</span>
      </div>
      <a className="sim-link" href="#account">
        Trace the calculation ↓
      </a>
    </>
  )
}
function csv({ world, setup, path, control }: Props) {
  const { market, focus } = setup,
    here = regionFor({ market, focus }),
    book = world.books[market],
    grain = isGrain(market)
  const data = path.map((f, i) => {
    const r = f.rows[here]
    return [
      market,
      here,
      f.year,
      book.unit,
      r.target,
      r.imports,
      r.exports,
      r.lost,
      r.replaced,
      r.extraSales,
      r.shortfall,
      control[i].rows[here].shortfall,
      ...(grain ? [r.opening, r.production, r.use, r.closing, r.unallocated, r.sown, r.fertilizerLoss] : []),
    ].join(',')
  })
  return (
    'data:text/csv;charset=utf-8,' +
    encodeURIComponent(
      [
        'product,area,scenario_year,unit,target,imports,exports,cancelled,replaced,additional_exports,shortfall,contract_shortfall' +
          (grain ? ',opening,harvest,use,closing,unallocated,extra_sowing,urea_effect' : ''),
        ...data,
      ].join('\n'),
    )
  )
}
export function Account(props: Props) {
  const { world, setup, path, select, choose, control } = props
  const { market, focus, year } = setup,
    here = regionFor({ market, focus })
  const frame = path[year - firstYear],
    row = frame.rows[here],
    book = world.books[market],
    n = book.nodes[here]
  const [direction, route] = useState<'in' | 'out'>('in')
  const grain = isGrain(market)
  const links = supplierLinks({ world, key: market, frame, iso: here, direction })
  const base = direction === 'in' ? n?.imports : n?.exports
  const unresolved = n ? Math.max(0, base - (direction === 'in' ? n.knownIn : n.knownOut)) : 0
  const source = setup.plan.seed ? vintage({ seed: setup.plan.seed, year }) : undefined
  const factor = source && isGrain(market) ? harvestFactor({ world, key: market, iso: here, source }) : undefined
  const shock = setup.plan.shocks.find(
    (s) => s.key === market && s.kind === 'production' && (s.iso === 'ALL' || s.iso === here) && s.start <= year && s.end >= year,
  )
  const outside = unresolved * (direction === 'in' ? 1 - frame.boundaryCut : frame.delivered[here])
  return (
    <section id="account" className="sim-section">
      <div className="sim-line">
        <h2>
          {placeName(world, here)} · {labelOf(market)} in {year}
        </h2>
        {row && (
          <a className="sim-link" download={here + '-' + market + '-simulation.csv'} href={csv(props)}>
            24 years of calculations ↓
          </a>
        )}
      </div>
      {!row ? (
        <p>No matching series.</p>
      ) : (
        <>
          <p className="sim-caption">
            {grain
              ? 'Tonnes · Use includes feed, industry and losses. A gap does not measure hunger.'
              : '2024 US dollars · Fixed prices and product mix. Gaps measure trade exposure.'}
          </p>
          {grain && (
            <p className="sim-caption">
              <a className="sim-link" href={'/reserves/?country=' + here + '&grain=' + market}>
                2024/25 harvest · {exact(market, n.harvest)}
              </a>
              {' + ' + exact(market, row.addedHarvest) + ' extra planting, multiplied by '}
              {shock
                ? pct(1 + shock.pct / 100) + ' (your assumption)'
                : factor !== undefined
                  ? pct(factor) + ' (' + source + ' relative to the local median)'
                  : source
                    ? '100% (no comparable history)'
                    : '100% (fixed harvest)'}
              {' less ' + exact(market, row.fertilizerLoss) + ' for fertiliser = ' + exact(market, row.production) + '.'}
            </p>
          )}
          <div className="sim-ledger">
            <div>
              <h3>Imports</h3>
              <MathRows
                market={market}
                lines={[
                  ['Usual imports', n.imports],
                  ['− Export restrictions', row.direct],
                  ['− Other supply constraints', row.secondary],
                  ['+ Replacements', row.replaced],
                  ['Imports delivered', row.imports],
                ]}
              />
            </div>
            <div>
              <h3>{grain ? 'Material balance' : 'Foreign sales'}</h3>
              <MathRows
                market={market}
                lines={
                  grain
                    ? [
                        ['Opening stocks', row.opening],
                        ['+ Harvest', row.production],
                        ['+ Imports', row.imports],
                        ['− Exports', row.exports],
                        ['− Domestic use', row.use],
                        ['− Unallocated', row.unallocated],
                        ['Closing stocks', row.closing],
                      ]
                    : [
                        ['Usual exports', n.exports],
                        ['− Export restrictions', n.exports * (1 - frame.delivered[here])],
                        ['+ Replacements sold', row.extraSales],
                        ['Delivered', row.exports],
                      ]
                }
              />
            </div>
            <div>
              <h3>{grain ? 'Demand and recovery' : 'Orders'}</h3>
              <MathRows
                market={market}
                lines={
                  grain
                    ? [
                        ['Steady use', n.use],
                        ['Reported use in 2024/25', n.reportedUse],
                        ['Use target', row.target],
                        ['Target unmet', row.shortfall],
                        ['Stock ceiling', n.capacity],
                        ['Urea impact on harvest', row.fertilizerLoss],
                        ['Next planting · added output', row.sown],
                      ]
                    : [
                        ['Usual imports', n.imports],
                        ['− Imports delivered', row.imports],
                        ['Unfilled value', row.shortfall],
                      ]
                }
              />
            </div>
          </div>
          <div className="sim-line">
            <h3>Trading partners</h3>
            <div className="preset">
              {(['in', 'out'] as const).map((d) => (
                <button key={d} aria-pressed={direction === d} onClick={() => route(d)}>
                  {d === 'in' ? 'Suppliers' : 'Buyers'}
                </button>
              ))}
            </div>
          </div>
          <p className="sim-caption">
            {grain
              ? 'Estimated links, anchored to customs records and capped at both ends by national totals.'
              : 'Reported bilateral sales in 2024.'}{' '}
            {grain && 'Unmatched quantities stay separate.'} {market === 'processors' && 'Other Asia, nes is a customs area.'}
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Partner</th>
                  <th>Usual</th>
                  <th>Cut</th>
                  <th>Extra</th>
                  <th>Delivered</th>
                </tr>
              </thead>
              <tbody>
                {links.slice(0, 8).map((l) => (
                  <TradeRow key={l.iso} link={l} world={world} select={select} />
                ))}
                {unresolved > 0.001 && (
                  <tr>
                    <td>Unassigned</td>
                    <td>{precise(unresolved)}</td>
                    <td>{precise(unresolved - outside)}</td>
                    <td>0</td>
                    <td>{precise(outside)}</td>
                  </tr>
                )}
              </tbody>
            </table>
            {!base && <p>No positive flows in the source.</p>}
          </div>
          {links.length > 8 && (
            <details>
              <summary>All {links.length} linked partners</summary>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Partner</th>
                      <th>Usual</th>
                      <th>Cut</th>
                      <th>Extra</th>
                      <th>Delivered</th>
                    </tr>
                  </thead>
                  <tbody>
                    {links.map((l) => (
                      <TradeRow key={l.iso} link={l} world={world} select={select} />
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
          <details>
            <summary>The full path for {placeName(world, here)}</summary>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Imports</th>
                    {grain && (
                      <>
                        <th>Harvest</th>
                        <th>Closing stock</th>
                      </>
                    )}
                    <th>Gap</th>
                    <th>Fixed contract gap</th>
                  </tr>
                </thead>
                <tbody>
                  {calendar.map((y, i) => {
                    const a = path[i].rows[here]
                    return (
                      <tr key={y}>
                        <td>
                          <button className="sim-link" onClick={() => choose(y)}>
                            {y} ↑
                          </button>
                        </td>
                        <td>{precise(a.imports)}</td>
                        {grain && (
                          <>
                            <td>{precise(a.production)}</td>
                            <td>{precise(a.closing)}</td>
                          </>
                        )}
                        <td>{precise(a.shortfall)}</td>
                        <td>{precise(control[i].rows[here].shortfall)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  )
}
function MathRows({ lines, market }: { lines: [string, number][]; market: Product }) {
  return (
    <dl>
      {lines.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{exact(market, value)}</dd>
        </div>
      ))}
    </dl>
  )
}
function TradeRow({
  link,
  world,
  select,
}: {
  link: ReturnType<typeof supplierLinks>[number]
  world: World
  select: (iso: string) => void
}) {
  return (
    <tr>
      <td>
        <button className="sim-link" onClick={() => select(link.iso)}>
          {placeName(world, link.iso)} ↗
        </button>
      </td>
      {[link.base, link.loss, link.extra, link.actual].map((n, i) => (
        <td key={i}>{precise(n)}</td>
      ))}
    </tr>
  )
}
export function Countries({
  frame,
  market,
  world,
  select,
}: {
  frame: Season
  market: Product
  world: World
  select: (iso: string) => void
}) {
  const [order, sort] = useState<'share' | 'amount'>('share')
  const rows = Object.values(frame.rows).filter((r) => r.target > 0)
  const sorted = rows.sort((a, b) =>
    order === 'share' ? gap(b)! - gap(a)! || b.target - a.target : b.shortfall - a.shortfall || b.target - a.target,
  )
  const row = (r: Row) => (
    <tr key={r.iso}>
      <td>
        <button className="sim-link" onClick={() => select(r.iso)}>
          {placeName(world, r.iso)} ↗
        </button>
      </td>
      <td>{amount(market, r.lost)}</td>
      <td>{amount(market, r.replaced)}</td>
      {isGrain(market) && <td>{amount(market, r.closing)}</td>}
      <td>{amount(market, r.shortfall)}</td>
      <td>{pct(gap(r)!)}</td>
    </tr>
  )
  const table = (rs: Row[]) => (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Area</th>
            <th>Cancelled</th>
            <th>Replaced</th>
            {isGrain(market) && <th>Stocks left</th>}
            <th>Unmet</th>
            <th>Share</th>
          </tr>
        </thead>
        <tbody>{rs.map(row)}</tbody>
      </table>
    </div>
  )
  return (
    <section className="sim-section">
      <div className="sim-line">
        <h2>Across the world · {labelOf(market)}</h2>
        <div className="preset">
          <button aria-pressed={order === 'share'} onClick={() => sort('share')}>
            By share
          </button>
          <button aria-pressed={order === 'amount'} onClick={() => sort('amount')}>
            By amount
          </button>
        </div>
      </div>
      <p className="sim-caption">
        {frame.year} · {isGrain(market) ? 'Share of planned domestic use unmet' : 'Share of imports unfilled'} · {rows.length} reporting
        areas with positive targets
      </p>
      {table(sorted.slice(0, 6))}
      <details>
        <summary>See all {rows.length} reporting areas</summary>
        {table(sorted)}
      </details>
    </section>
  )
}
