import { useState, type ReactNode } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { ResourceMap } from './Shared.tsx'
import { mapScale } from '../../model/map-scale.ts'
import { fraction, mass, share, total } from '../../model/resources/format.ts'
import {
  annualAccounts,
  costs,
  eight,
  estimatedOutput,
  evidence,
  expenseNotes,
  isAnnual,
  isStock,
  productionYears,
  proximity,
  readUranium,
  redBook,
  redPage,
  sectorLink,
  stockProfile,
  uraniumMeasures,
  uraniumQuery,
  uraniumValue,
  worldAccount,
  type UraniumMeasure,
  type UraniumView,
} from '../../model/resources/uranium.ts'
import './uranium.css'

type Select = (next: Partial<UraniumView>, section?: string) => void
type Table = { id: string; names: Record<string, string>; choose: DeskProps['choose'] }
const source = evidence({ measure: 'mine' })
const reactors = evidence({ measure: 'need' })
const centres = evidence({ measure: 'near' })

function CostBars({ id, name, cost, change }: { id: string; name: string; cost: number; change: Select }) {
  const rows = stockProfile(id)
  const max = rows.at(-1)?.ground
  const notes = expenseNotes({ id })
  const selected = rows.find((r) => r.cost === cost)
  const ground = evidence({ measure: 'ground', id })
  const recovered = evidence({ measure: 'recovered', id })
  return (
    <div className="ur-ladder">
      <div className="res-line">
        <h3>{name}</h3>
        {max && (
          <a href={id === 'WLD' ? redPage(28) : recovered}>
            {selected?.ground
              ? fraction({ value: selected.recovered, sum: selected.ground }) + ' recoverable'
              : 'No figure at this cost'}
          </a>
        )}
      </div>
      {max ? (
        <>
          <div className="ur-bar ur-key">
            <span>Below</span>
            <span />
            <span>In ground</span>
            <span>Recoverable</span>
          </div>
          {rows.map((r) => (
            <div key={r.cost} className={'ur-bar' + (cost === r.cost ? ' in-view' : '')}>
              <button
                type="button"
                aria-label={'Map uranium below $' + r.cost + ' per kg'}
                aria-pressed={cost === r.cost}
                onClick={() => change({ cost: r.cost }, 'uranium')}
              >
                ${r.cost}
              </button>
              <span className="ur-track" aria-hidden>
                {r.ground != null && <i style={{ width: (100 * r.ground) / max + '%' }} />}
                {r.recovered != null && <b style={{ width: (100 * r.recovered) / max + '%' }} />}
              </span>
              <a href={ground}>{total(r.ground)}</a>
              <a href={recovered}>{total(r.recovered)}</a>
            </div>
          ))}
          {selected?.recovered != null && (
            <p className="res-foot">
              Under ${cost}/kg · <a href={evidence({ measure: 'assured', id })}>{total(selected.assured)} assured</a> ·{' '}
              <a href={evidence({ measure: 'inferred', id })}>{total(selected.inferred)} inferred</a>
            </p>
          )}
          {notes.length > 0 && (
            <p className="res-foot">
              <a href={redPage(id === 'AUS' ? 41 : 25)}>Notes</a> · {notes.join(' ')}
            </p>
          )}
        </>
      ) : (
        <p className="res-foot">
          No separate resource estimate for {name}. <a href="#uranium-flow">Mine output & reactor needs ↓</a>
        </p>
      )}
    </div>
  )
}

function Proximity({ id, names, choose }: Table) {
  const rank = useRanking('value')
  const rows = rank.sort(proximity, {
    name: (r) => names[r.id],
    recovered: (r) => r.recovered,
    value: (r) => r.value,
    share: (r) => r.share,
  })
  return (
    <div>
      <div className="res-line">
        <h3>Near production centres</h3>
        <a href={centres}>8 countries</a>
      </div>
      <p className="sub">Resources below $130/kg near existing or committed facilities</p>
      <div className="scroll">
        <table className="res-table ur-near">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Country', true)}</th>
              <th>{rank.heading('recovered', 'Total t')}</th>
              <th>{rank.heading('value', 'Near t')}</th>
              <th>{rank.heading('share', 'Share')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={id === r.id ? 'selected' : ''}>
                <th scope="row">
                  <button type="button" aria-pressed={id === r.id} onClick={() => choose(r.id)}>
                    {names[r.id]}
                  </button>
                </th>
                <td>
                  <a href={evidence({ measure: 'recovered', id: r.id })}>{total(r.recovered)}</a>
                </td>
                <td>
                  <a href={centres}>{total(r.value)}</a>
                </td>
                <td>
                  <a href={centres}>{fraction({ value: r.value, sum: r.recovered })}</a>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th>Eight</th>
              <td>
                <a href={centres}>{total(eight.recovered)}</a>
              </td>
              <td>
                <a href={centres}>{total(eight.value)}</a>
              </td>
              <td>
                <a href={centres}>{fraction({ value: eight.value, sum: eight.recovered })}</a>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="res-foot">
        Only these eight reported proximity. Niger counts Dasa as committed. The source gives no common distance or
        spare processing capacity.
      </p>
    </div>
  )
}

function CostMethod() {
  const higher = stockProfile('WLD').at(-1)!
  const base = stockProfile('WLD').find((r) => r.cost === 130)!
  const increase = higher.recovered! - base.recovered!
  return (
    <div className="ur-study">
      <div className="res-line">
        <h3>Expanding the cost range</h3>
        <a href={redPage(25)}>World</a>
      </div>
      <p className="sub">Under $130 to under $260 per kg of uranium</p>
      <p>
        <a className="res-stat" href={redPage(25)}>
          +{total(increase)} t
        </a>{' '}
        · {fraction({ value: increase, sum: base.recovered })} more identified recoverable material.
      </p>
      <p className="res-foot">
        A wider cost range includes more deposits. Producing more each year still requires operating mines and
        processing capacity.
      </p>
      <details>
        <summary>Costs, recovery and confidence</summary>
        <p>
          <a href={redPage(583)}>Production cost</a> covers mining, ore transport, processing, waste, remaining
          investment and financing through the processing plant. Downstream fuel services and the market price are
          separate.
        </p>
        <p>
          <a href={redPage(21)}>Identified resources</a> combine reasonably assured and lower-confidence inferred
          quantities. The recoverable figure allows for mining and processing losses. It can include estimated recovery
          factors. The in-ground column refers to the same assessed material before losses.
        </p>
        <p>
          <a href={redPage(41)}>Low-cost coverage</a> is incomplete. Australia does not disclose either low band. India
          and Bulgaria lack cost data, so all their tonnage appears under $260. Only four countries report positive
          amounts under $40.
        </p>
        <p>
          <a href={centres}>Proximity</a> uses the $130 column. Kazakhstan’s reported quantity near production centres
          is smaller there than in the $80 column. We leave the $80 comparison out.
        </p>
      </details>
    </div>
  )
}

function Production({ id, names, choose }: Table) {
  const rank = useRanking('2022')
  const rows = rank.sort(annualAccounts, {
    name: (r) => names[r.id],
    need: (r) => r.need,
    '2020': (r) => r.production?.[0],
    '2021': (r) => r.production?.[1],
    '2022': (r) => r.production?.[2],
    '2023': (r) => r.production?.[3],
  })
  const world = worldAccount.production[2]
  const group = annualAccounts.find((r) => r.id === id)
  return (
    <section id="uranium-flow" className="res-chapter">
      <div className="res-head">
        <h2>Mine supply and reactor needs</h2>
        <a href={sectorLink({ id, trade: true })}>Natural uranium trade →</a>
      </div>
      <p className="sub">
        2022 · Tonnes of uranium · <a href={source}>World output {total(world)}</a> ·{' '}
        <a href={reactors}>World needs {total(worldAccount.need)}</a> ·{' '}
        <a href={redPage(132)}>{fraction({ value: world, sum: worldAccount.need })} covered by mines</a>
      </p>
      <p className="ur-focus">
        <b>{names[id]}</b> ·{' '}
        {group?.production ? (
          <a href={source}>
            {total(group.production[2])} t mined{estimatedOutput({ id, year: 2022 }) ? '*' : ''}
          </a>
        ) : (
          'No output entry'
        )}{' '}
        · {group?.need != null ? <a href={reactors}>{total(group.need)} t required</a> : 'No requirements entry'}
      </p>
      <div
        className="scroll res-table-wrap ur-flow"
        role="region"
        aria-label="Uranium supply and requirements by country"
        tabIndex={0}
        key={rank.key}
      >
        <table className="res-table">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Country', true)}</th>
              {productionYears.map((year) => (
                <th key={year}>{rank.heading(String(year), String(year))}</th>
              ))}
              <th>{rank.heading('need', '2022 needs')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className={row.id === id ? 'selected' : ''}>
                <th scope="row">
                  <button type="button" aria-pressed={id === row.id} onClick={() => choose(row.id)}>
                    {names[row.id]}
                  </button>
                </th>
                {productionYears.map((year, i) => (
                  <td key={year}>
                    {row.production ? (
                      <a href={source}>
                        {total(row.production[i])}
                        {estimatedOutput({ id: row.id, year }) ? '*' : ''}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                ))}
                <td>{row.need != null ? <a href={reactors}>{total(row.need)}</a> : '—'}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th>World</th>
              {worldAccount.production.map((n, i) => (
                <td key={i}>
                  <a href={source}>{total(n)}</a>
                </td>
              ))}
              <td>
                <a href={reactors}>{total(worldAccount.need)}</a>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="res-foot">
        * Secretariat production estimate · Dashes indicate no separate entry. <a href={reactors}>Requirements</a>{' '}
        include estimates and exclude mixed oxide fuel.{' '}
        <a href={redPage(132)}>Inventories and other secondary supplies</a> help meet demand.
      </p>
      <details>
        <summary>Coverage and industry data</summary>
        <p>
          Production includes recovery during mine rehabilitation in Czechia, Hungary and Germany where reported.
          Taiwan’s 304 t of reactor requirements are in the world total and outside China’s row.
        </p>
        <p>
          The <a href={sectorLink({ id })}>nuclear industry series</a> uses the USGS Minerals Yearbook and excludes US
          mine output. This comparison uses NEA and IAEA data throughout. A difference between national output and fuel
          needs cannot establish who supplied whom.
        </p>
      </details>
    </section>
  )
}

export function Uranium({ selector, ...props }: DeskProps & { selector: ReactNode }) {
  const [view, set] = useState(() =>
    readUranium(new URLSearchParams(typeof location === 'undefined' ? '' : location.search)),
  )
  const { measure, cost, year } = view
  const { id, countries, choose } = props
  const names = Object.fromEntries(countries.map((r) => [r.id, r.name]))
  function change(next: Partial<UraniumView>, section = 'mineral-map') {
    const merged = { ...view, ...next }
    if (next.cost != null && !isStock(merged.measure)) merged.measure = 'recovered'
    if (merged.measure === 'near') merged.cost = 130
    if (merged.measure !== 'mine') merged.year = 2022
    set(merged)
    share({ section, values: uraniumQuery(merged) })
  }
  const mapped = (code: string) => uraniumValue({ ...view, id: code })
  const world = measure === 'near' ? eight.value : mapped('WLD')
  const annual = isAnnual(measure)
  const unit = annual ? 't/year' : 't'
  const band = measure === 'near' ? 130 : cost
  const subtitle = annual ? String(measure === 'need' ? 2022 : year) : '1 Jan 2023 · Below $' + band + '/kg'
  const label = uraniumMeasures[measure]
  const origin = (code: string) => evidence({ measure, id: code })
  const at = mapped(id)
  const scale = mapScale({
    values: countries.flatMap(({ id: code }) => {
      const values = isStock(measure)
        ? costs.map((z) => uraniumValue({ ...view, id: code, cost: z }))
        : measure === 'mine'
          ? productionYears.map((y) => uraniumValue({ ...view, id: code, year: y }))
          : [mapped(code)]
      return values.flatMap((n) => (n == null ? [] : [n]))
    }),
    unit,
  })
  const shareOf = (code: string) => {
    const n = mapped(code)
    if (n == null) return
    return fraction({ value: n, sum: world }) + (measure === 'near' ? ' of eight countries' : ' of reported total')
  }
  return (
    <>
      <section id="mineral-map">
        <div className="res-head">
          <div>
            <h2>Minerals</h2>
            {selector}
          </div>
          <div>
            <select
              aria-label="Uranium measure"
              value={measure}
              onChange={(e) => change({ measure: e.target.value as UraniumMeasure })}
            >
              {Object.entries(uraniumMeasures).map(([k, name]) => (
                <option key={k} value={k}>
                  {name}
                </option>
              ))}
            </select>
            {isStock(measure) && (
              <select
                aria-label="Recovery cost ceiling"
                value={cost}
                onChange={(e) => change({ cost: +e.target.value })}
              >
                {costs.map((limit) => (
                  <option key={limit} value={limit}>
                    Below ${limit}/kg
                  </option>
                ))}
              </select>
            )}
            {measure === 'mine' && (
              <select aria-label="Output year" value={year} onChange={(e) => change({ year: +e.target.value })}>
                {productionYears.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            )}
          </div>
        </div>
        <p className="sub">
          Uranium · {subtitle} ·{' '}
          <a href={origin('WLD')}>
            {measure === 'near' ? 'Eight countries' : 'World'} {total(world)} t
          </a>{' '}
          · <a href={evidence({ measure })}>NEA & IAEA</a>
        </p>
        <ResourceMap
          {...props}
          title={'Uranium · ' + label + ' · ' + subtitle}
          unit={unit}
          column={unit === 't' ? 'Tonnes' : unit}
          values={mapped}
          scale={scale}
          label={(v) => mass(v)}
          source={evidence({ measure })}
          sourceFor={origin}
          detail={shareOf}
        >
          <p className="res-foot">
            {names[id]} ·{' '}
            <a href={origin(id)}>
              {at != null
                ? total(at) + ' t'
                : id === 'AUS' && cost < 130 && isStock(measure)
                  ? 'Lower costs undisclosed'
                  : isStock(measure)
                    ? 'No positive amount reported'
                    : 'No separate amount'}
            </a>
            {at != null ? ' · ' + shareOf(id) : ''}
          </p>
          {isStock(measure) && cost < 130 && (
            <p className="res-foot">
              <a href={redPage(41)}>Partial reporting</a> · Australia omits these costs. Low-cost shares cover reported
              tonnes only.
            </p>
          )}
          {isStock(measure) && cost === 260 && (
            <p className="res-foot">
              <a href={redPage(25)}>Reporting convention</a> · India and Bulgaria have no cost data. This column
              includes their full estimates.
            </p>
          )}
          <nav aria-label="Uranium sections" className="mineral-nav">
            <a href="#uranium">Recovery costs ↓</a>
            <a href="#uranium-flow">Mines & reactors ↓</a>
            <a href="#australia">Australia · access ↓</a>
            <a href={sectorLink({ id })}>Nuclear industry →</a>
          </nav>
        </ResourceMap>
      </section>
      <section className="res-chapter" id="uranium">
        <div className="res-head">
          <h2>Uranium by recovery cost</h2>
          <a href={redPage(583)}>US$ per kg at the plant ↗</a>
        </div>
        <p className="sub">
          1 Jan 2023 · Tonnes of uranium · Each row includes the lower costs. Bars use each panel’s largest in-ground
          estimate.
        </p>
        <div className="res-split">
          <CostBars id={id} name={names[id]} cost={band} change={change} />
          <CostBars id="WLD" name="World" cost={band} change={change} />
        </div>
        <p className="res-foot">
          Pale bars show material before mining and processing losses. Dark bars show estimated recovery. Dashes include
          undisclosed costs and bands with no positive amount. Totals can differ slightly through rounding.
        </p>
        <div className="res-split res-rule">
          <Proximity id={id} names={names} choose={choose} />
          <CostMethod />
        </div>
      </section>
      <Production id={id} names={names} choose={choose} />
      <p className="res-foot">
        Data from{' '}
        <a href={redBook}>
          NEA & IAEA, <i>Uranium 2024</i>
        </a>
        , revised April 2025 · © OECD 2025 · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
        Selected figures, groupings and ratios by Doom Analysis.
      </p>
    </>
  )
}
