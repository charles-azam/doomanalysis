import { Sensitivity } from './Sensitivity.tsx'
import { useMemo, useState } from 'react'
import { firstYear, calendar, keys, isGrain, type World, type Plan, type Run } from '../../simulation/types.ts'
import { expand, regionFor, type Setup } from '../../simulation/editions.ts'
import { gap, amount, pct, labelOf, placeName, dates, changeName, precise } from '../../simulation/readings.ts'
import { simulate } from '../../simulation/solve.ts'
import { vintage, harvestFactor } from '../../simulation/seasons.ts'
import { powerDefaults, powerPath, powerLink, type PowerBase } from '../../simulation/power.ts'

export function Grid({ base, focus, name, year }: { base?: PowerBase; focus: string; name: string; year: number }) {
  if (!base) return null
  const row = powerPath({ base })[year - firstYear]
  return (
    <section className="sim-section">
      <div className="sim-line">
        <h2>
          Power for {name} · {year}
        </h2>
        <a className="sim-link" href={powerLink({ iso: focus, settings: powerDefaults })}>
          Change the construction plan ↗
        </a>
      </div>
      <div className="sim-ledger">
        {(
          [
            [
              'Plant fleet',
              'GW',
              [
                ['Opening capacity', row.opening],
                ['Retired', row.retired],
                ['Commissioned', row.commissioned],
                ['Closing capacity', row.capacity],
              ],
            ],
            [
              'Annual supply',
              'TWh',
              [
                ['Generation potential', row.generation],
                ['Net imports', row.netImports],
                ['Available', row.available],
              ],
            ],
            [
              'Annual demand',
              'TWh',
              [
                ['Other demand', row.existing],
                ['New data centres', row.compute],
                ['Total', row.demand],
                [row.gap ? 'Gap' : 'Surplus', row.gap || row.surplus],
              ],
            ],
          ] as [string, string, [string, number][]][]
        ).map(([title, unit, values]) => (
          <div key={title}>
            <h3>
              {title} · {unit}
            </h3>
            <dl>
              {values.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{precise(v)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <p className="sim-caption">
        Separate scenario · Annual starts equal 5% of 2025 capacity with a three-year delay. Annual retirements take 2% of opening capacity.
        Demand grows 1% a year plus new data centres reaching 10% of baseline demand in 2031. No trade feedback.
      </p>
    </section>
  )
}

type PathProps = { run: Run; world: World; setup: Setup; jump: (p: Partial<Setup>) => void }
export function Chronicle({ run, world, setup, jump }: PathProps) {
  const { year, focus, plan } = setup
  const headings = ['Rice', 'Wheat', 'Maize', 'Oil', 'LNG', 'Urea', 'Cu', 'PV', 'Tools', 'CPU', 'RAM', 'Rx']
  const grain = keys.filter(isGrain)
  const source = plan.seed ? vintage({ seed: plan.seed, year }) : undefined
  const areas = grain.flatMap((key) =>
    Object.values(world.books[key].nodes)
      .filter((n) => n.harvest > 0)
      .map((n) => ({ iso: n.iso, key })),
  )
  const factors = source
    ? areas.flatMap(({ key, iso }) => {
        const factor = harvestFactor({ world, key, iso, source })
        const override = plan.shocks.some(
          (s) => s.key === key && (s.iso === 'ALL' || s.iso === iso) && s.kind === 'production' && s.start <= year && s.end >= year,
        )
        return factor === undefined || override ? [] : [{ key, iso, factor }]
      })
    : []
  return (
    <section className="sim-section" id="years">
      <h2>{placeName(world, focus)} through 2050</h2>
      <p className="sim-caption">
        Select a cell to inspect the year. Grain shows unmet target use. Other goods show unfilled imports at 2024 prices. A dash means no
        positive target. EU members share a grain balance.
      </p>
      <div className="sim-record-wrap">
        <div className={'sim-record' + (source ? ' with-source' : '')}>
          <span>Year</span>
          {source && <span>Replay</span>}
          {keys.map((k, i) => (
            <b key={k} title={labelOf(k)}>
              {headings[i]}
            </b>
          ))}
          {calendar.map((y, i) => (
            <div className={year === y ? 'chosen-year' : ''} key={y}>
              <button onClick={() => jump({ year: y })}>{y}</button>
              {source && <span>{vintage({ year: y, seed: plan.seed! })}</span>}
              {keys.map((market) => {
                const f = run[market][i],
                  r = f.rows[regionFor({ market, focus })],
                  v = gap(r)
                const title = y + ' · ' + labelOf(market) + ' · ' + (v === undefined ? 'No target' : pct(v) + ' unmet')
                return (
                  <button
                    key={market}
                    aria-label={title}
                    title={title}
                    onClick={() => jump({ year: y, market })}
                    style={{
                      background:
                        v === undefined
                          ? 'transparent'
                          : v === 0
                            ? '#e4e9e1'
                            : v < 0.05
                              ? '#f7d99d'
                              : v < 0.15
                                ? '#e9a365'
                                : v < 0.3
                                  ? '#b84d2a'
                                  : '#752b23',
                      color: v !== undefined && v >= 0.15 ? 'white' : undefined,
                    }}
                  >
                    {v === undefined ? '—' : v === 0 ? '·' : v < 0.01 ? '<1' : Math.round(100 * v) + '%'}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="sim-caption">
        · Target met &nbsp; Cu · copper &nbsp; PV · solar modules &nbsp; Tools · chipmaking equipment &nbsp; CPU · processors and
        controllers &nbsp; RAM · memory chips &nbsp; Rx · insulin in doses
      </p>
      {source && (
        <details className="sim-archive">
          <summary>
            {year} uses the {source} harvest pattern · {factors.length} of {areas.length} producing areas × grain pairs
          </summary>
          <p className="sim-caption">
            Output relative to each local five-year median. Missing and overridden values excluded. Sorted by largest percentage departures.
          </p>
          <div className="sim-factors">
            {factors
              .sort((a, b) => Math.abs(b.factor - 1) - Math.abs(a.factor - 1))
              .map(({ iso, key, factor }) => (
                <button key={key + iso} onClick={() => jump({ year, market: key, focus: iso })}>
                  <span>
                    {placeName(world, iso)} · {labelOf(key)}
                  </span>
                  <b>{pct(factor)}</b>
                </button>
              ))}
          </div>
        </details>
      )}
    </section>
  )
}

export function Choice({ world, run, setup, jump, apply }: PathProps & { apply: (plan: Plan) => void }) {
  const { plan, market, focus, year } = setup
  const grain = isGrain(market)
  const [selection, set] = useState('')
  const choices = [
    ...(grain
      ? [
          ['priority', plan.rules.priority === 'home' ? 'Honour export contracts first' : 'Serve domestic users first'],
          ['brake', plan.rules.brake ? 'Lift automatic export limits' : 'Suspend exports below half stocks'],
          ['sow', plan.rules.sow ? 'Stop extra planting' : 'Plant up to 10% extra'],
          ['draw', plan.rules.draw ? 'Seal the reserves' : 'Open the reserves'],
        ]
      : []),
    ['reroute', plan.rules.reroute ? 'Decline replacement orders' : 'Allow 10% extra exports'],
    ...plan.shocks.flatMap((s, i) =>
      s.key === market
        ? [[String(i), 'Remove ' + placeName(world, s.iso) + ' ' + changeName[s.kind].toLowerCase() + ' change · ' + dates(s)]]
        : [],
    ),
  ]
  const selected = choices.find((c) => c[0] === selection) ?? choices[0]
  const action = selected[0]
  const encoded = JSON.stringify(plan)
  const next = useMemo(() => {
    const plan = JSON.parse(encoded) as Plan
    const r = plan.rules
    const options: Record<string, Partial<typeof r>> = {
      priority: { priority: r.priority === 'home' ? 'contracts' : 'home' },
      brake: { brake: r.brake ? 0 : 1 },
      sow: { sow: r.sow ? 0 : 0.1 },
      draw: { draw: r.draw ? 0 : 1 },
      reroute: { reroute: r.reroute ? 0 : 0.1 },
    }
    const alternative = options[action]
      ? { ...plan, rules: { ...r, ...options[action] } }
      : { ...plan, shocks: plan.shocks.filter((_, i) => String(i) !== action) }
    const other = simulate({ plan: expand({ plan: alternative, world }), world })
    return { alternative, other }
  }, [action, encoded, world])
  const here = regionFor({ market, focus })
  const rows = Object.keys(world.books[market].nodes).map((iso) => {
    const values = run[market].map((s, i) => next.other[market][i].rows[iso].shortfall - s.rows[iso].shortfall)
    const sum = values.reduce((a, b) => a + b, 0)
    const peak = values.reduce((best, n, j) => (Math.abs(n) > Math.abs(values[best]) ? j : best), 0)
    return { iso, sum, peak, values }
  })
  const fewer = rows.filter((r) => r.sum < -0.01).sort((a, b) => a.sum - b.sum)
  const more = rows.filter((r) => r.sum > 0.01).sort((a, b) => b.sum - a.sum)
  const local = rows.find((r) => r.iso === here)
  const delta = (x: number) => (Math.abs(x) < 0.01 ? 'No change' : amount(market, Math.abs(x)) + (x < 0 ? ' less' : ' more'))
  return (
    <section id="decision" className="sim-section sim-decision">
      <div className="sim-line">
        <h2>Who gains, who loses?</h2>
        <span className="sim-fine">{labelOf(market)} · One change, same starting conditions</span>
      </div>
      <div className="choice-picker">
        <select value={action} aria-label="Compare one decision" onChange={(e) => set(e.target.value)}>
          {choices.map(([id, text]) => (
            <option key={id} value={id}>
              {text}
            </option>
          ))}
        </select>
        <button className="sim-ink" onClick={() => apply(next.alternative)}>
          Take this path →
        </button>
      </div>
      <p className="sim-caption">
        Change in total unmet {grain ? 'use' : 'imports'} over 2027–2050 if you make this decision. Rules apply worldwide. Select a place to
        visit the year of its largest difference. Use Back to undo a decision.
      </p>
      <div className="sim-press">
        <div>
          <h3>{placeName(world, here)}</h3>
          {local ? (
            <>
              <div className="sim-mini">
                <div>
                  <span>Gap in {year} now</span>
                  <b>{amount(market, run[market][year - firstYear].rows[here].shortfall)}</b>
                </div>
                <div>
                  <span>With this decision</span>
                  <b>{amount(market, next.other[market][year - firstYear].rows[here].shortfall)}</b>
                </div>
                <div>
                  <span>Over 24 years</span>
                  <b>{delta(local.sum)}</b>
                </div>
              </div>
              {Math.abs(local.values[local.peak]) > 0.01 && (
                <button onClick={() => jump({ year: firstYear + local.peak })}>Largest change · {firstYear + local.peak} ↗</button>
              )}
            </>
          ) : (
            <p>Outside coverage.</p>
          )}
        </div>
        {[fewer, more].map((list, i) => (
          <div key={i}>
            <h3>
              {i ? 'Larger gap' : 'Smaller gap'} · {list.length}
            </h3>
            {list.slice(0, 4).map((r) => (
              <button key={r.iso} onClick={() => jump({ year: r.peak + firstYear, focus: r.iso })}>
                <span>{placeName(world, r.iso)}</span>
                <strong>{amount(market, Math.abs(r.sum))}</strong>
              </button>
            ))}
            {!list.length && <p>No areas.</p>}
          </div>
        ))}
      </div>
      {isGrain(market) && local && (
        <Sensitivity
          key={JSON.stringify([market, action, plan.shocks, plan.rules])}
          here={here}
          trial={{ world, market, plan, alternative: next.alternative }}
          jump={jump}
        />
      )}
    </section>
  )
}
