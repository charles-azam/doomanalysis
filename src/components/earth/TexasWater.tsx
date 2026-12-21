import { useState, useMemo, useRef, useEffect, type KeyboardEvent } from 'react'
import { useRanking } from '../useRanking.tsx'
import { useJSON } from './useGrid.ts'
import { updateSearch } from '../../model/earth/field.ts'
import { quantity } from '../../model/earth/observations.ts'
import {
  texasFiles as files,
  cubicMetres,
  waterTypes,
  txDecades,
  txScale,
  categories,
  localVolumes,
  dependence,
  millionM3,
  portfolio,
  blockSteps,
  screenValue,
  priceAxis,
  selectedScreen,
  txLink,
  type Screen,
  type SupplyClass,
  type Buyer,
  type WaterPlan,
  type CountyVolumes,
  type Block,
} from '../../model/earth/texas.ts'
import '../../styles/texas.css'
type Settings = { view: Screen; change: (updates: Partial<Screen>) => void }
type Study = ReturnType<typeof portfolio>
const number = (n: number) => n.toLocaleString('en')
const amount = (n: number) => quantity(millionM3(n), 4)
const money = (n: number) => '$' + quantity(n, 4)
function CountyMap({
  plan,
  county,
  totals,
  select,
  cap,
}: {
  plan: WaterPlan
  county: string
  totals: CountyVolumes
  select: (name: string) => void
  cap: number
}) {
  const [hover, locate] = useState('')
  const caption = hover || county
  const active = totals[caption]
  const value = screenValue({ county: active })
  const list = useMemo(() => Object.keys(plan.geography).sort(), [plan])
  const title = (key: string) => {
    const c = totals[key]
    return c.total === 0 ? 'None assigned' : !c.priced ? 'No positive costs' : amount(c.atCap) + ' million m³/yr'
  }
  const scale = txScale
  return (
    <figure className="tx-area">
      <div className="tx-head">
        <h3>Receiving county</h3>
        <select value={county} aria-label="Texas county" onChange={(e) => select(e.target.value)}>
          {list.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>
      <svg
        role="img"
        aria-label="Planned water volume at or below the selected unit cost by county in Texas"
        viewBox="-4 -4 528 516"
        onPointerLeave={() => locate('')}
      >
        {list.map((k) => (
          <path
            key={k}
            d={plan.geography[k].shape}
            fill={scale.shade(screenValue({ county: totals[k] }))}
            stroke="white"
            strokeWidth=".95"
            fillRule="evenodd"
            onPointerEnter={() => locate(k)}
            onClick={() => {
              locate('')
              select(k)
            }}
          >
            <title>
              {k} · {title(k)}
            </title>
          </path>
        ))}
        {[county, ...(hover && hover !== county ? [hover] : [])].map((k) => (
          <path
            key={k}
            d={plan.geography[k].shape}
            fill="none"
            stroke={k === county ? '#121a19' : '#9e5524'}
            strokeWidth="2.3"
            pointerEvents="none"
          />
        ))}
      </svg>
      <figcaption className="tx-caption">
        <strong>{caption}</strong>
        <span>{title(caption)}</span>
      </figcaption>
      <div className="tx-scale">
        <div className="scale-strip" style={{ background: scale.gradient }}>
          {scale.ticks.map((t) => (
            <span key={t.value} style={{ left: t.at * 100 + '%' }}>
              {t.label}
            </span>
          ))}
          {value != null && <i style={{ left: scale.position(value) * 100 + '%' }} />}
        </div>
      </div>
      <p className="sub">
        ≤ {money(cap)}/m³ · All recipients in the county · <i className="tx-blank" /> No priced volume
      </p>
    </figure>
  )
}
function Steps({
  study,
  cap,
  pick,
  focus,
}: {
  study: Study
  cap: number
  pick: (row: number) => void
  focus?: number
}) {
  const { blocks, priced, selected } = study
  const steps = blockSteps({ blocks })
  if (!steps.length)
    return (
      <p className="sub tx-missing">
        {study.unpriced
          ? 'The plan assigns water here, with no positive unit cost.'
          : 'No allocation in this category for the selected decade.'}
      </p>
    )
  const maximum = millionM3(priced)
  const axis = priceAxis({ steps })
  const x = (value: number) => 69 + (value / maximum) * 453
  const y = (value: number) => 204 - 184 * axis.at(value)
  const focused = steps.findIndex((s) => s.line.row === (focus ?? selected?.line.row))
  const current = steps[focused]
  const move = (event: KeyboardEvent<SVGSVGElement>) => {
    const index = (
      {
        ArrowLeft: focused - 1,
        ArrowRight: focused + 1,
        ArrowDown: focused - 1,
        ArrowUp: focused + 1,
        Home: 0,
        End: steps.length - 1,
      } as Record<string, number>
    )[event.key]
    if (index === undefined) return
    event.preventDefault()
    pick(steps[Math.max(0, Math.min(index, steps.length - 1))].line.row)
  }
  return (
    <figure className="tx-chart">
      <div className="tx-caption">
        <strong>$/m³ {axis.useLog ? ' · log(1 + cost)' : ''}</strong>
        <span>Million m³/yr</span>
      </div>
      <svg
        role="slider"
        aria-label="Explore allocations by increasing unit cost"
        aria-valuemin={1}
        aria-valuemax={steps.length}
        aria-valuenow={Math.max(1, focused + 1)}
        aria-valuetext={current ? current.line.name + ', ' + money(current.price!) + ' per cubic metre' : undefined}
        viewBox="0 0 532 244"
        tabIndex={0}
        onKeyDown={move}
        onPointerMove={(event) => {
          if (event.pointerType === 'touch') return
          const r = event.currentTarget.getBoundingClientRect()
          const fraction = (((event.clientX - r.left) * 532) / r.width - 69) / 453
          if (fraction < 0 || fraction > 1) return
          const row = steps.find((s) => s.end >= fraction * maximum)?.line.row
          if (row != null && current?.line.row !== row) pick(row)
        }}
      >
        {axis.ticks.map((t) => (
          <g key={t}>
            <text x="61" y={y(t) + 5} textAnchor="end">
              {t >= 1000 ? t / 1000 + 'k' : quantity(t, 3)}
            </text>
            <path d={'M69 ' + y(t) + 'H522'} stroke="#aab5ae" strokeDasharray={t === 0 ? undefined : '2 4'} />
          </g>
        ))}
        {steps.map((s) => (
          <g key={s.line.row} onClick={() => pick(s.line.row)}>
            <rect
              x={x(s.x)}
              y={y(s.price!)}
              width={x(s.end) - x(s.x)}
              height={204 - y(s.price!)}
              fill={s.price! <= cap ? '#498575' : '#c6c1b6'}
              stroke="white"
              strokeWidth=".5"
            />
            <rect x={x(s.x)} y="16" width={x(s.end) - x(s.x)} height="188" fill="transparent">
              <title>
                {s.line.name} · {money(s.price!)}/m³ · {amount(s.af)} million m³/yr
              </title>
            </rect>
          </g>
        ))}
        {!!axis.above.length && <path d="M512 15l8 -13 8 13Z" fill="#844215" pointerEvents="none" />}
        {cap <= axis.max && (
          <path
            stroke="#98531c"
            strokeWidth="1.7"
            strokeDasharray="5 3"
            d={'M69 ' + y(cap) + 'H522'}
            pointerEvents="none"
          />
        )}
        {current && (
          <path
            d={'M' + x(current.x) + ' 204 V' + y(current.price!) + ' H' + x(current.end) + ' V204'}
            stroke="#202522"
            strokeWidth="1.7"
            fill="none"
            pointerEvents="none"
          />
        )}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <text key={f} x={x(maximum * f)} y="228" textAnchor={f === 1 ? 'end' : f === 0 ? 'start' : 'middle'}>
            {quantity(maximum * f, 3)}
          </text>
        ))}
      </svg>
      <figcaption>
        <span className="tx-marker" /> At or below {money(cap)}/m³ · <b>{amount(study.atCap)}</b> of {amount(priced)}{' '}
        million m³/yr with a price
      </figcaption>
      {axis.above.length > 0 && (
        <small className="tx-over">
          ▲ {axis.above.length === 1 ? 'One allocation' : axis.above.length + ' allocations'} above {money(axis.max)}/m³
          · Highest {money(axis.peak)}/m³
        </small>
      )}
      {study.unpriced > 0 && (
        <small>Another {amount(study.unpriced)} million m³/yr has a zero cost entry and stays off the curve.</small>
      )}
    </figure>
  )
}
function Exposure({
  study,
  cap,
  buyer,
  plan,
  group,
  year,
}: {
  study: Study
  cap: number
  buyer: Buyer
  plan: WaterPlan
  group: SupplyClass
  year: number
}) {
  const line = study.selected?.line
  const [choice, choose] = useState(0)
  if (!line) return null
  const project = line.links.includes(choice) ? choice : (line.links[0] ?? 0)
  const years = dependence({ buyer, group, cap, ...(project ? { project } : { strategy: line.strategy }) })
  const current = years.find((y) => y.year === year)!
  const linked = project ? plan.projects[project].name : line.name
  return (
    <details className="tx-study">
      <summary>
        Without this {project ? 'project' : 'strategy'} · <b>{amount(current.remaining)}</b> million m³/yr ≤{' '}
        {money(cap)}/m³
      </summary>
      {line.links.length > 1 ? (
        <select aria-label="Omit linked project" value={project} onChange={(e) => choose(Number(e.target.value))}>
          {line.links.map((p) => (
            <option key={p} value={p}>
              {plan.projects[p].name}
            </option>
          ))}
        </select>
      ) : (
        <p>
          <a href={files.book}>{linked}</a>
        </p>
      )}
      <table>
        <thead>
          <tr>
            <th>Plan</th>
            <th>≤ {money(cap)}/m³</th>
            <th>Linked</th>
            <th>Left</th>
          </tr>
        </thead>
        <tbody>
          {years.map((y) => (
            <tr key={y.year} className={y.year === year ? 'picked' : ''}>
              <td>{y.year}</td>
              <td>{amount(y.atCap)}</td>
              <td>{amount(y.removed)}</td>
              <td>{amount(y.remaining)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sub">
        Million m³/yr · {buyer.name} · {waterTypes[group]}. This example removes every allocation linked to{' '}
        {project ? 'project ' + project : 'strategy ' + line.strategy} at or below the selected price. No replacement
        supply or repricing. Removing another project could affect the same water.
      </p>
      {current.rows.length > 0 && (
        <p className="sub">
          <a href={files.book}>
            WMSSupply · {year} · {current.rows.length > 1 ? 'Rows' : 'Row'} {current.rows.map(number).join(', ')}
          </a>
        </p>
      )}
    </details>
  )
}
function Evidence({ block, plan, year }: { block: Block; plan: WaterPlan; year: number }) {
  const { line, price, af, cost } = block
  const projects = line.links.map((pid) => ({ pid, ...plan.projects[pid] }))
  return (
    <div className="tx-detail">
      <div className="tx-caption">
        <h3>
          <a href={files.book}>{line.name}</a>
        </h3>
        <b>{price ? money(price) + '/m³' : 'Cost recorded as zero'}</b>
      </div>
      <p className="sub">
        {[
          line.kind === 'Reuse' ? line.detail : line.method,
          line.kind === 'Reuse' ? '' : line.source || line.detail,
          line.salinity ? line.salinity + ' source' : '',
          line.basin,
        ]
          .filter((s, i, v) => s && v.findIndex((t) => t.toLowerCase() === s.toLowerCase()) === i)
          .join(' · ')}
      </p>
      <div className="tx-caption">
        <a href={files.book}>{number(af)} acre-ft/yr</a>
        <a href={files.units}>{amount(af)} million m³/yr</a>
        {price && <a href={files.book}>{money(af * cost)} / yr</a>}
      </div>
      {line.strategy === 3490 && (
        <p className="sub">
          <a href="https://services.austintexas.gov/edims/document.cfm?id=484950#page=12">Austin Water · Q3 2026</a> ·
          Consultants were still studying the project configuration.
        </p>
      )}
      {line.strategy === 5225 && (
        <p className="sub">
          <a href="https://corpuschristi.legistar.com/LegislationDetail.aspx?G=AE57B2E3-6490-43F9-A42F-FE60546ECF9E&amp;GUID=63C2D0EE-6B8A-4EAE-9144-C93B0DCDF65B&amp;ID=8038548&amp;Options=&amp;Search=">
            Corpus Christi · 1 Sep 2026
          </a>{' '}
          · The design and demonstration contract failed in council. The{' '}
          <a href="https://www.twdb.texas.gov/board/2026/11/Board/Brd13.pdf#page=2">state funding file</a> records a
          request to postpone financing. The curve keeps the plan as published.
        </p>
      )}
      <details>
        <summary>
          Source row {number(line.row)}
          {projects.length ? ' · Infrastructure (' + projects.length + ')' : ''}
        </summary>
        <p>
          <a href={files.book}>TWDB · WMSSupply ↓</a> · {year} · Strategy {line.strategy} · Sponsor {line.sponsor}
          {line.sourceId > 0 && ' · Source ' + line.sourceId}
          {line.origin && plan.geography[line.origin] && ' · ' + line.origin + ' County'}
        </p>
        {price && (
          <>
            <p>
              {money(cost)}/acre-ft ÷ <a href={files.units}>{quantity(cubicMetres, 10)} m³/acre-ft</a> ≈ {money(price)}
              /m³.
            </p>
            <p>
              {number(af)} acre-ft/yr × {money(cost)}/acre-ft = {money(af * cost)}/yr at the published unit rate.
            </p>
          </>
        )}
        {projects.map((p) => (
          <div key={p.pid} className="tx-project">
            <a href={files.book}>
              {p.name} · {p.online}
            </a>
            <p>
              {p.work.replaceAll(';', ' ·')} · <a href={files.book}>{money(p.investment)}</a> capital · {p.places}{' '}
              recipient areas
            </p>
            <small>
              WMSInfrastructureProjects · Row {number(p.row)} · Project {p.pid}
            </small>
          </div>
        ))}
        {!!projects.length && (
          <p>
            The year is the planned online decade. Capital covers the entire project. Some projects serve several
            strategies or recipients and debt service may enter the unit cost.
          </p>
        )}
      </details>
    </div>
  )
}
function Allocations({ study, select }: { study: Study; select: (row: number) => void }) {
  const rank = useRanking('volume')
  const sorted = rank.sort(study.raw, {
    name: (b) => b.line.name,
    method: (b) => b.line.method,
    cost: (b) => b.price,
    volume: (b) => b.af,
    annual: (b) => (b.price ? b.af * b.cost : null),
  })
  if (!sorted.length) return null
  return (
    <div className="earth-scroll tx-lines">
      <table aria-label="Planned allocations in million cubic metres per year, unit cost and annual cost">
        <thead>
          <tr>
            <th>{rank.heading('name', 'Allocation', true)}</th>
            <th>{rank.heading('method', 'Method', true)}</th>
            <th>{rank.heading('volume', '10⁶ m³/yr')}</th>
            <th>{rank.heading('cost', '$/m³')}</th>
            <th>{rank.heading('annual', '$M/yr')}</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map(({ line, af, price, cost }) => (
            <tr key={line.row} className={line.row === study.selected?.line.row ? 'picked' : ''}>
              <td>
                <button type="button" onClick={() => select(line.row)} title={line.name}>
                  {line.name}
                </button>
              </td>
              <td>{line.method}</td>
              <td>
                <a href={files.book}>{amount(af)}</a>
              </td>
              <td>{price ? <a href={files.book}>{quantity(price, 4)}</a> : '0¹'}</td>
              <td>{price ? <a href={files.book}>{quantity((cost * af) / 1e6, 4)}</a> : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {study.unpriced > 0 && <small>¹ The plan reports zero. The curve includes only positive unit costs.</small>}
    </div>
  )
}
function Balance({ buyer, study, view, change }: { buyer: Buyer; study: Study } & Settings) {
  const ix = txDecades.indexOf(view.year)
  const remaining = buyer.net[ix]
  return (
    <details className="earth-method">
      <summary>
        {buyer.name} · Full drought balance in {view.year}
      </summary>
      <p>
        <a href={files.book}>TWDB · WUGSurplus&amp;UnmetNeed · Row {number(buyer.row)} ↓</a> · {buyer.county} County ·{' '}
        {buyer.basin} basin · {buyer.use}
      </p>
      <div className="earth-pair">
        <div className="tx-rel">
          {(
            [
              ['Existing supply', buyer.existing[ix]],
              ['All recommended strategies', buyer.proposed[ix]],
              ['− Reductions or transfers', buyer.transfer[ix]],
              ['− Demand', buyer.demand[ix]],
              [remaining < 0 ? 'Unmet need' : 'Surplus', Math.abs(remaining)],
            ] as [string, number][]
          ).map(([k, v]) => (
            <div key={k} className="tx-caption">
              <span>{k}</span>
              <a href={files.book}>{amount(v)}</a>
            </div>
          ))}
        </div>
        <div className="tx-rel">
          {categories.map((k) => (
            <div className="tx-caption" key={k}>
              <button type="button" onClick={() => change({ group: k })}>
                {waterTypes[k]}
              </button>
              <a href={files.book}>{amount(study.groupTotals[k])}</a>
            </div>
          ))}
        </div>
      </div>
      <p>
        Million m³ per year. The full balance counts all recommendations, including volumes above the cost ceiling. The
        plan combines additional supply and avoided demand. The curve separates them.
      </p>
    </details>
  )
}
function TxStudy({ plan }: { plan: WaterPlan }) {
  const [view, set] = useState(() => selectedScreen({ plan, url: new URL(location.href) }))
  const { year, group, cap, buyer: key } = view
  const [input, edit] = useState(() => String(cap))
  const buyer = plan.destinations[key]
  const totals = useMemo(() => localVolumes({ plan, group, year, cap }), [plan, group, year, cap])
  const study = useMemo(() => portfolio({ ...view, buyer }), [view, buyer])
  function change(updates: Partial<Screen>) {
    const next = { ...view, focus: undefined, ...updates }
    const group = next.group
    set(next)
    updateSearch({ user: next.buyer, plan: next.year, stream: group, cap: next.cap, allocation: next.focus })
  }
  function pick(row: number) {
    change({ focus: row })
  }
  const active = study.selected
  const select = (county: string) => {
    change({ buyer: totals[county].buyers[0].key })
  }
  const help =
    group === 'supply'
      ? 'Source and conveyance costs to the receiving area. Includes reuse for potable purposes.'
      : group === 'conservation'
        ? 'Demand management and loss reductions. Each cubic metre represents water saved.'
        : group === 'storage'
          ? 'Storage and recharge shift water through time. A source must first fill the aquifer.'
          : group === 'nonpotable'
            ? 'These reuse projects serve non-potable water needs.'
            : 'Other strategies and recycling are shown separately.'
  return (
    <>
      <header>
        <h2>Texas · Cost of water</h2>
        <div className="earth-field-tools tx-units">
          <select
            aria-label="Water strategy"
            value={group}
            onChange={(e) => change({ group: e.target.value as SupplyClass })}
          >
            {categories.map((k) => (
              <option key={k} value={k}>
                {waterTypes[k]}
              </option>
            ))}
          </select>
          <select aria-label="Plan decade" value={year} onChange={(e) => change({ year: Number(e.target.value) })}>
            {txDecades.map((yr) => (
              <option key={yr}>{yr}</option>
            ))}
          </select>
          <label>
            ≤ $
            <input
              aria-label="Maximum unit cost in 2023 dollars per cubic metre"
              inputMode="decimal"
              type="number"
              step="any"
              min={0}
              value={input}
              onChange={(e) => {
                const v = e.target.value
                edit(v)
                if (v.trim() && Number.isFinite(Number(v)) && Number(v) >= 0) change({ cap: Number(v) })
              }}
              onBlur={() => edit(String(cap))}
            />
            /m³
          </label>
        </div>
      </header>
      <p className="sub">
        <a href={files.home}>Texas Water Development Board · 2027 plan</a> · Recommended allocations during drought ·
        2023 USD · Planned volumes
      </p>
      <div className="tx-pair">
        <CountyMap plan={plan} county={buyer.county} totals={totals} select={select} cap={cap} />
        <div>
          <div className="tx-head tx-entity">
            <h3>Recipient</h3>
            <select
              aria-label="Water recipient and basin"
              value={key}
              onChange={(e) => change({ buyer: e.target.value })}
            >
              {totals[buyer.county].buyers.map(({ key: id }) => {
                const r = plan.destinations[id]
                return (
                  <option key={id} value={id}>
                    {r.name} · {r.basin}
                  </option>
                )
              })}
            </select>
          </div>
          <p className="sub tx-use">
            {buyer.name} · {buyer.use} · {buyer.basin} basin
          </p>
          <Steps study={study} cap={cap} pick={pick} focus={active?.line.row} />
          {active && <Evidence block={active} plan={plan} year={year} />}
          {active && (
            <Exposure
              key={active.line.row}
              study={study}
              cap={cap}
              buyer={buyer}
              plan={plan}
              group={group}
              year={year}
            />
          )}
          <p className="sub tx-explain">
            {help} Width shows annual volume. A shared project may be needed for several blocks.
          </p>
        </div>
      </div>
      <div className="earth-ties tx-samples">
        <span>Examples</span>
        <a href={txLink({ buyer: '2986', year: 2050, cap: 1.5, group: 'supply', focus: 422 })}>Austin · reuse</a>
        <a href={txLink({ buyer: '3004', year: 2050, cap: 2, group: 'supply', focus: 1871 })}>
          Corpus Christi · desalination
        </a>
        <a href={txLink({ buyer: '3016', year: 2050, cap: 1, group: 'conservation', focus: 3639 })}>
          El Paso · conservation
        </a>
      </div>
      <Allocations study={study} select={pick} />
      <Balance buyer={buyer} study={study} view={view} change={change} />
      <details className="earth-method">
        <summary>Cost, volume and shared infrastructure</summary>
        <p>
          <a href={files.guide}>TWDB · Exhibit D, page 48</a>. Each unit cost divides annual costs by annual volume for
          the same decade. It can include purchases, energy, operations and debt service. Costs can change as debt
          expires. Customer tariffs and water quality can differ.
        </p>
        <p>
          The map groups <a href={files.book}>recommended volumes</a> by receiving county. Select a county to see its
          recipients. A recipient can have separate allocations in different counties or river basins. Each row
          represents one share. The map uses no project or well locations.
        </p>
        <p>
          Only assigned recommendations enter. The workbook’s infrastructure links can repeat an allocation. Volumes
          come solely from WMSSupply. The limit filters positive prices before rounding. A zero cost entry is shown
          separately. Pricing some allocations below a ceiling does not establish that they could be built
          independently. When the highest unit cost exceeds eight times the price at 99% of volume, the chart marks the
          upper tail with a triangle. The table retains each published value.
        </p>
        <p>
          Supply covers surface water, groundwater and potable reuse. Conservation includes loss control, efficiency and
          drought measures. Non-potable reuse, aquifer storage and recharge, recycling and miscellaneous methods are
          kept outside the supply curve. Decades are alternatives in time. No volumes are summed across years.
        </p>
        <div className="earth-credit">
          <a href={files.book}>TWDB 2027 · Version 1 ↓</a>
          <a href={files.portal}>State plan ↗</a>
          <a href={files.counties}>US Census · 2024 boundaries</a>
          <a href={files.data} download>
            Adapted records ↓
          </a>
        </div>
      </details>
    </>
  )
}
function LoadStudy() {
  const result = useJSON<WaterPlan>(files.data)
  if (!result?.value)
    return <p className="sub">{result?.failed ? 'Texas plan unavailable.' : 'Loading the Texas water plan…'}</p>
  return <TxStudy plan={result.value} />
}
export default function TexasWater() {
  const node = useRef<HTMLElement>(null)
  const [load, present] = useState(() => location.hash === '#texas')
  useEffect(() => {
    if (!node.current || load) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) present(true)
      },
      { rootMargin: '490px' },
    )
    observer.observe(node.current)
    return () => observer.disconnect()
  }, [load])
  return (
    <section className="earth-block tx-plan" id="texas" ref={node}>
      {load ? <LoadStudy /> : <h2>Texas · Cost of water</h2>}
    </section>
  )
}
