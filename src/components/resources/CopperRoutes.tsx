import { useState } from 'react'
import { productYear } from '../../model/trade-products.ts'
import { useRanking } from '../useRanking.tsx'
import {
  companyIndex,
  producerCosts,
  copperSources as refs,
  cuYears,
  equivalents,
  mineReport,
  netReliance,
  oreReports,
  unitValue,
  type Mine,
  type OreReport,
  type Run,
} from '../../model/resources/copper.ts'
import { amount, dollars, fraction, param, share as saveSection, total } from '../../model/resources/format.ts'
import data from '../../data/atlas/resources/copper.json'

const { national, costs, acid, intensity } = data
const n1 = (v: number) => v.toLocaleString('en', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const pct = (v: number) => v.toFixed(2) + '%'
const currency = (v: number) => '$' + v.toFixed(2)
type YearProps = { year: number; setYear: (next: number) => void }
type Values = (number | null)[]
type Trace = {
  label: string
  values: Values
  unit?: string
  format?: (n: number) => string
  source?: (index: number) => string
}
const link = (page: number) => (index: number) => (index < 16 ? refs.series : refs.pdf + '#page=' + page)

function TraceLine({ values, at, inspect }: { values: Values; at: number; inspect: (index?: number) => void }) {
  const max = Math.max(...values.map((v) => v ?? 0), 0)
  const x = (i: number) => (100 * i) / (values.length - 1)
  const y = (n: number) => (max > 0 ? 24 - (21 * n) / max : 24)
  const path = values.map((v, i) => (v == null ? '' : (values[i - 1] == null ? 'M' : 'L') + x(i) + ' ' + y(v))).join('')
  const v = values[at]
  return (
    <div
      className="cu-trace"
      aria-hidden="true"
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse' && e.buttons === 0) return
        const box = e.currentTarget.getBoundingClientRect()
        inspect(
          Math.max(
            0,
            Math.min(values.length - 1, Math.round(((values.length - 1) * (e.clientX - box.left)) / box.width)),
          ),
        )
      }}
      onPointerLeave={() => inspect()}
    >
      <svg viewBox="0 0 100 26" preserveAspectRatio="none">
        <path d="M0 24H100" stroke="#deded9" vectorEffect="non-scaling-stroke" />
        <path
          d={path}
          fill="none"
          stroke="#09655a"
          strokeWidth="1.45"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {v != null && <i style={{ left: x(at) + '%', top: (y(v) / 26) * 100 + '%' }} />}
    </div>
  )
}
function Traces({
  rows,
  first,
  title,
  choice,
}: {
  rows: Trace[]
  first: number
  title: string
  choice: 'cuGrade' | 'cuOperator' | 'cuPower' | 'cuWater'
}) {
  const size = rows[0].values.length
  const [picked, select] = useState(() => {
    const index = Number(param(choice)) - first
    return Number.isInteger(index) && index >= 0 && index < size ? index : size - 1
  })
  function compare(index: number) {
    select(index)
    saveSection({
      section: choice === 'cuPower' || choice === 'cuWater' ? 'cu-inputs' : 'ore-grades',
      values: { [choice]: index + first },
    })
  }
  const [hot, inspect] = useState<number>()
  const at = hot ?? picked
  return (
    <div className="scroll res-table-wrap cu-series">
      <table className="res-table">
        <thead>
          <tr>
            <th>{title}</th>
            <th>First</th>
            <th>
              {first}–{first + size - 1}
            </th>
            <th>
              <select aria-label={title + ' comparison year'} value={at} onChange={(e) => compare(+e.target.value)}>
                {Array.from({ length: size }, (_, i) => size - i - 1).map((i) => (
                  <option key={i} value={i}>
                    {i + first}
                  </option>
                ))}
              </select>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const { values, format = amount, source = () => refs.series } = row
            const base = values.findIndex((v) => v != null)
            const cell = (i: number) =>
              values[i] == null ? (
                '—'
              ) : (
                <a href={source(i)} title={String(first + i) + ' · ' + row.label}>
                  {format(values[i])}
                </a>
              )
            return (
              <tr key={row.label}>
                <th scope="row">
                  {row.label} {row.unit && <small>{row.unit}</small>}
                </th>
                <td>
                  {cell(base)} {base > 0 && <small>’{String(first + base).slice(-2)}</small>}
                </td>
                <td>
                  <TraceLine values={values} at={at} inspect={inspect} />
                </td>
                <td>{cell(at)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
function CompanyCosts({ site }: { site: Mine }) {
  const [year, set] = useState(() => cuYears.find((y) => y >= 2005 && String(y) === param('cuCost')) ?? 2025)
  const ranking = useRanking('name', true)
  const [hover, inspect] = useState<number>()
  const current = hover ?? year - 2005
  const company = companyIndex({ costs, site })
  const ordered = ranking.sort(producerCosts({ costs, year }), { name: (r) => r.name, amount: (r) => r.amount })
  return (
    <details id="cu-costs">
      <summary>Real unit costs by producer · 2005 = 100</summary>
      <div className="res-split">
        <div>
          <div className="res-line">
            <h3>Change since 2005</h3>
            <select
              aria-label="Producer cost year"
              value={year}
              onChange={(e) => {
                set(+e.target.value)
                saveSection({ section: 'cu-costs', values: { cuCost: +e.target.value } })
              }}
            >
              {cuYears
                .filter((y) => y >= 2005)
                .map((y) => (
                  <option key={y}>{y}</option>
                ))}
            </select>
          </div>
          <div className="scroll res-table-wrap cu-costs">
            <table className="res-table">
              <thead>
                <tr>
                  <th>{ranking.heading('name', 'Producer', true)}</th>
                  <th>2005–25</th>
                  <th>{ranking.heading('amount', String(2005 + current))}</th>
                </tr>
              </thead>
              <tbody>
                {ordered.map(({ name, values }) => {
                  const v = values[current]
                  return (
                    <tr key={name} className={name === company ? 'selected' : ''}>
                      <th scope="row">{name}</th>
                      <td>
                        <TraceLine values={values} at={current} inspect={inspect} />
                      </td>
                      <td>{v != null ? <a href={link(22)(5 + current)}>{n1(v)}</a> : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <h3>Interpreting the index</h3>
          <p>
            Each producer starts at 100 in 2005. At 200 its real unit cost has doubled. Sorting the index ranks changes
            since 2005. It cannot identify the lowest-cost mine.
          </p>
          <p>
            <a href={refs.series}>COCHILCO table 2.5</a> divides operating, administrative, financial and other expenses
            by <a href={refs.pdf + '#page=22'}>tonnes of copper in the company’s output</a>. It deflates costs with the
            US all-commodities producer price index. Companies sell different mixes of products.
          </p>
          <p>
            GMP-10 covers ten private producers. In 2019–22, Mantos Copper has no data. The{' '}
            <a href={refs.pdf + '#page=22'}>printed yearbook</a> marks both group totals unavailable where the{' '}
            <a href={refs.series}>workbook</a> shows zero. We leave those years blank.
          </p>
        </div>
      </div>
    </details>
  )
}
const nationalRows: Trace[] = [
  { label: 'Mill grade', values: national.mill, format: pct, source: link(21) },
  { label: 'Heap leach', values: national.heap, format: pct, source: link(21) },
  { label: 'Dump & run-of-mine', values: national.dump, format: pct, source: link(21) },
  { label: 'All routes', values: national.grade, format: pct, source: link(21) },
  { label: 'Mill power', unit: 'TWh', values: national.millPower.map((v) => (v == null ? null : v / 3600)) },
  { label: 'Seawater power', unit: 'TWh', values: national.seaPower.map((v) => (v == null ? null : v / 3600)) },
  { label: 'Total power', unit: 'TWh', values: national.electricity.map((v) => (v == null ? null : v / 3600)) },
]
function Operators({ id }: { id: OreReport }) {
  const runs: Run[] = data.reports[id]
  const bhp = id === 'escondida'
  const first = runs[0].year
  const latest = runs.at(-1)!
  const series = (
    key: keyof Omit<Run, 'url'>,
    label: string,
    unit?: string,
    format?: (v: number) => string,
  ): Trace => ({ label, unit, values: runs.map((r) => r[key] ?? null), source: (index) => runs[index].url, format })
  const rows = [
    series('grade', 'Feed grade', undefined, pct),
    bhp ? series('ore', 'Ore milled', 'Mt', (v) => amount(v / 1000)) : series('ore', 'Ore feed', 'kt/day', n1),
    ...(!bhp ? [series('recovery', 'Recovery', undefined, (v) => n1(v) + '%')] : []),
    ...(latest.metal != null ? [series('metal', bhp ? 'Mill output' : 'Payable Cu', 'kt', n1)] : []),
    ...(latest.cost != null ? [series('cost', 'Cash cost', '/lb', currency)] : []),
    ...(latest.net != null ? [series('net', 'After credits', '/lb', currency)] : []),
  ]
  return (
    <>
      <p className="sub">
        {bhp ? 'Years to June · Concentrator only' : 'Calendar years'} ·{' '}
        <a href={latest.url}>{bhp ? 'BHP' : 'Antofagasta'} ↗</a>
      </p>
      <Traces choice="cuOperator" rows={rows} first={first} title={bhp ? 'Fiscal year' : 'Operations'} />
      {bhp && (
        <p className="res-foot">
          From FY{first} to FY{latest.year}, ore milled rose{' '}
          <a href={latest.url}>{fraction({ value: latest.ore - runs[0].ore, sum: runs[0].ore })}</a> and copper from the
          mill rose <a href={latest.url}>{fraction({ value: latest.metal! - runs[0].metal!, sum: runs[0].metal })}</a>.
          The mine also produces leached copper.
        </p>
      )}
      {id === 'pelambres' && (
        <p className="res-foot">
          Concentrate · Current US dollars per pound · <a href="#pelambres">Mill capacity and desalination ↓</a>
        </p>
      )}
      {(id === 'centinela' || id === 'cathodes') && (
        <p className="res-foot">
          Centinela reports separate grades and recovery for concentrate and cathode feed. Its mine total combines both
          products.
        </p>
      )}
      {id === 'antucoya' && (
        <p className="res-foot">
          Cathodes · Current US dollars per pound. The <a href={runs[0].url}>2016 cash cost</a> starts in April when
          commercial production began.
        </p>
      )}
      {id === 'zaldivar' && (
        <p className="res-foot">
          Heap leaching · Current US dollars per pound ·{' '}
          <a href={runs[0].url}>The recovery series starts after a change in measurement.</a>
        </p>
      )}
    </>
  )
}
export function MineReports({ site }: { site: Mine }) {
  const [report, set] = useState(() => mineReport(param('cuReport') ?? '') ?? mineReport(site.id) ?? 'pelambres')
  return (
    <section id="ore-grades" className="res-chapter">
      <div className="res-head">
        <h2>Copper grade and electricity</h2>
        <a href="#pelambres">Los Pelambres · operating limits ↓</a>
      </div>
      <div className="res-split cu-charts">
        <div>
          <div className="res-line">
            <h3>Chile · all producers</h3>
          </div>
          <p className="sub">
            Copper as a share of processed ore · <a href={refs.series}>COCHILCO 2.4 &amp; 6.5 ↗</a>
          </p>
          <Traces choice="cuGrade" first={2000} title="Process" rows={nationalRows} />
          <p className="res-foot">
            Between 2005 and 2024, electricity per tonne of ore milled rose{' '}
            <a href={refs.series}>
              {fraction({ value: national.oreEnergy[24]! - national.oreEnergy[5]!, sum: national.oreEnergy[5] })}
            </a>
            . Per tonne of copper in concentrate it rose{' '}
            <a href={refs.series}>
              {fraction({
                value: national.copperEnergy[24]! - national.copperEnergy[5]!,
                sum: national.copperEnergy[5],
              })}
            </a>
            .
          </p>
        </div>
        <div>
          <div className="res-line">
            <h3>Operator</h3>
            <select
              value={report}
              aria-label="Mine production report"
              onChange={(e) => {
                const next = e.target.value as OreReport
                set(next)
                saveSection({ section: 'ore-grades', values: { cuReport: next, cuOperator: null } })
              }}
            >
              {Object.entries(oreReports).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <Operators id={report} key={report} />
        </div>
      </div>
      <CompanyCosts site={site} />
      <details id="cu-inputs">
        <summary>Ore, water and power per tonne · calculation</summary>
        <div className="res-split">
          <div>
            <p>
              Each line starts at its first observation. Vertical scales start at zero and vary by row. Chile weights
              grades by ore tonnage. Its total electricity includes smelting, refining and services. Seawater use
              appears separately from 2015.
            </p>
            <p>
              In <a href={refs.series}>tables 6.8 and 6.9</a>, a tonne of ore and a tonne of contained metal have
              different denominators. Lower grades, changing recoveries, harder ore and changes in the mix of operations
              can all affect power intensity.
            </p>
            <p>
              Divide MJ by 3.6 for kWh, by 3,600 for MWh. Divide TJ by 3,600 for TWh. COCHILCO published energy
              intensities through 2024.
            </p>
          </div>
          <div>
            <Traces
              choice="cuPower"
              title="Mill electricity"
              first={2005}
              rows={[
                {
                  label: 'kWh/t ore',
                  values: national.oreEnergy.slice(5, -1).map((v) => (v == null ? null : v / 3.6)),
                },
                {
                  label: 'MWh/t Cu',
                  values: national.copperEnergy.slice(5, -1).map((v) => (v == null ? null : v / 3600)),
                },
              ]}
            />
            <Traces
              choice="cuWater"
              title="Water · L/t ore"
              first={2009}
              rows={[
                {
                  label: 'Mill · continental',
                  values: national.millWater.slice(9).map((v) => (v == null ? null : v * 1000)),
                },
                {
                  label: 'Mill · all',
                  values: national.allMillWater.slice(9).map((v) => (v == null ? null : v * 1000)),
                },
                {
                  label: 'Leach · continental',
                  values: national.hydroWater.slice(9).map((v) => (v == null ? null : v * 1000)),
                },
                {
                  label: 'Leach · all',
                  values: national.allHydroWater.slice(9).map((v) => (v == null ? null : v * 1000)),
                },
              ]}
            />
            <p>
              <a href={refs.series}>Table 6.3</a> · Water consumed per tonne of ore. From 2015, totals include seawater
              and COCHILCO estimates each process’s continental use from the operation’s intake mix.
              {' '}<a href={refs.pdf + '#page=66'}>Water sold or transferred</a> counts as discharge.
            </p>
          </div>
        </div>
      </details>
    </section>
  )
}

function AcidMarket({ year }: { year: number }) {
  const i = year - 2000
  const ordering = useRanking('tonnes')
  const rows = acid.origins
    .map((r) => ({
      name: r.name,
      id: r.id,
      tonnes: r.tonnes[i],
      value: r.value[i],
      unit: unitValue({ thousand: r.value[i], tonnes: r.tonnes[i] }),
    }))
    .filter((r) => r.tonnes > 0 || r.value > 0)
  const sorted = ordering.sort(rows, {
    name: (r) => r.name,
    tonnes: (r) => r.tonnes,
    value: (r) => r.value,
    unit: (r) => r.unit,
    share: (r) => r.tonnes,
  })
  return (
    <div>
      <div className="res-line">
        <h3>Sulfuric acid imports</h3>
        <a href={refs.series}>{amount(acid.tonnes[i] / 1e6)} Mt</a>
      </div>
      <p className="sub">
        Chile · {year} · Freight &amp; insurance included · <a href={refs.series}>6.14–15 ↗</a>
      </p>
      <div className="scroll res-table-wrap cu-acid">
        <table className="res-table">
          <thead>
            <tr>
              <th>{ordering.heading('name', 'Origin', true)}</th>
              <th>{ordering.heading('tonnes', 'kt')}</th>
              <th>{ordering.heading('share', 'Share')}</th>
              <th>{ordering.heading('value', 'US$')}</th>
              <th>{ordering.heading('unit', '$/t')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.id}>
                <th scope="row">
                  {row.id === 'XOT' ? (
                    row.name
                  ) : (
                    <a
                      href={'/economy/?country=CHL&partner=' + row.id + '&flow=imports'}
                      title={'All trade with ' + row.name}
                    >
                      {row.name}
                    </a>
                  )}
                </th>
                <td>
                  <a href={refs.series} title={total(row.tonnes) + ' tonnes'}>
                    {amount(row.tonnes / 1000)}
                  </a>
                </td>
                <td>
                  <a href={refs.series}>{fraction({ value: row.tonnes, sum: acid.tonnes[i] })}</a>
                </td>
                <td>
                  <a href={refs.series} title={'US$' + total(row.value * 1000)}>
                    {dollars(row.value * 1000)}
                  </a>
                </td>
                <td>
                  <a href={refs.series}>{row.unit == null ? '—' : amount(row.unit)}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="res-foot">
        US dollars per tonne = customs value ÷ shipment weight. Values include all uses of sulfuric acid. A zero in
        reported tonnes leaves the unit value blank.
      </p>
    </div>
  )
}
function Stages({ year }: { year: number }) {
  const i = year - 2000
  const comparison = year === 2000 ? 25 : 0
  const page = (no: number) => (year < 2016 ? refs.series : refs.pdf + '#page=' + no)
  const reliance = netReliance({ imports: acid.imports[i], exports: acid.exports[i], use: acid.use[i] })
  return (
    <div>
      <h3>Copper by stage</h3>
      <p className="sub">
        Chile · {year} · kt of contained copper · <a href={refs.series}>2.1–2.2 ↗</a>
      </p>
      <div className="scroll res-table-wrap cu-process">
        <table className="res-table">
          <thead>
            <tr>
              <th>Stage</th>
              <th>{2000 + comparison}</th>
              <th>{year}</th>
              <th>Exports ’{String(productYear).slice(-2)}</th>
            </tr>
          </thead>
          <tbody>
            {(
              [
                ['Mined', national.output, 16, ''],
                ['Concentrates & other', national.other, 17, '260300'],
                ['SX-EW cathodes', national.sx, 16, ''],
                ['Smelted', national.smelter, 16, '740200'],
                ['Refined', national.refined, 16, '740311'],
                ['Electrorefined', national.electro, 16, ''],
                ['SX-EW cathodes', national.sx, 16, ''],
                ['Fire-refined', national.fire, 16, ''],
              ] as const
            ).map(([name, values, no, code], n) => (
              <tr key={n} className={[0, 3, 4].includes(n) ? 'cu-main' : 'cu-step'}>
                <th scope="row">{name}</th>
                <td>
                  <a href={refs.series}>{amount(values[comparison])}</a>
                </td>
                <td>
                  <a href={page(no)}>{amount(values[i])}</a>
                </td>
                <td>
                  {code && (
                    <a
                      href={
                        '/planet/minerals/?country=CHL&mineral=copper&goods=' +
                        code +
                        '&direction=exports#mineral-trade'
                      }
                      title="Product exports at the latest available trade year"
                    >
                      HS {code.slice(0, 4)} ↑
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="res-foot">
        Each stage counts its own output. Solvent extraction and electrowinning (SX-EW) produce cathodes directly. Those
        tonnes appear in both mine and refinery totals.
      </p>
      <p className="res-foot">
        In {year}, net imports covered <a href={refs.series}>{(100 * reliance).toFixed(1)}%</a> of Chile’s apparent acid
        use.
      </p>
    </div>
  )
}
type Draw = { site: Mine; pick: (next: Mine) => void } & YearProps
function Equipment({ site, year, pick }: Draw) {
  const ranking = useRanking('kg')
  const fleet = useRanking('kg')
  const i = year - 2000
  const kt = site.output[i]
  function rows(power: boolean) {
    const source = power ? refs.power : refs.cars
    const order = power ? ranking : fleet
    const equipment = Object.entries(power ? intensity.power : intensity.auto).map(([name, kg]) => ({
      name,
      kg,
      units: equivalents({ kt, intensity: kg }),
      industry: name.includes('wind')
        ? 'wind'
        : name === 'Solar PV'
          ? 'solar'
          : name === 'Natural gas'
            ? 'natural-gas'
            : power
              ? name.toLowerCase()
              : 'automotive',
    }))
    return (
      <div>
        <h3>{power ? 'Power plants' : 'Passenger cars'}</h3>
        <div className="scroll res-table-wrap cu-equivalent">
          <table className="res-table">
            <thead>
              <tr>
                <th>{order.heading('name', 'Technology', true)}</th>
                <th>{order.heading('kg', power ? 'kg/MW' : 'kg/car')}</th>
                <th>{order.heading('units', power ? 'GW' : 'Vehicles')}</th>
              </tr>
            </thead>
            <tbody>
              {order.sort(equipment, { name: (r) => r.name, kg: (r) => r.kg, units: (r) => r.units }).map((r) => (
                <tr key={r.name}>
                  <th scope="row">
                    <a href={'/industries/' + r.industry + '/?country=CHL'}>{r.name} →</a>
                  </th>
                  <td>
                    <a href={source}>{amount(r.kg)}</a>
                  </td>
                  <td>
                    <a
                      href={source}
                      title={amount(kt) + ' kt × 1,000,000 ÷ ' + total(r.kg) + ' kg' + (power ? ' ÷ 1,000' : '')}
                    >
                      {power ? amount(r.units / 1000) : amount(Math.floor(r.units))}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {power ? (
          <p className="res-foot">
            Installed capacity · Offshore direct drive includes array cables. Onshore uses a doubly fed generator.
          </p>
        ) : (
          <p className="res-foot">
            Whole vehicle · The <a href="/industries/batteries/?country=CHL">75 kWh battery</a> uses an NMC 622 cathode
            and graphite anode.
          </p>
        )}
      </div>
    )
  }
  return (
    <div className="cu-equipment res-rule">
      <div className="res-line">
        <h3>One year of copper</h3>
        <select
          aria-label="Mine for equipment comparison"
          value={site.id}
          onChange={(e) => pick(data.mines.find((m) => m.id === e.target.value)!)}
        >
          {[...data.mines]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
        </select>
      </div>
      <p className="sub">
        Illustrative alternatives ·{' '}
        <a href={refs.series}>
          {site.name}, {year} · {amount(kt)} kt
        </a>{' '}
        ÷ copper per unit · Before processing losses
      </p>
      <div className="res-split">
        {rows(false)}
        {rows(true)}
      </div>
      <details>
        <summary>Conversion and technology assumptions</summary>
        <p>
          Each row assigns the full {amount(kt)} kt to a single use at the copper intensities in the IEA’s 2021{' '}
          <a href={refs.cars}>vehicle</a> and <a href={refs.power}>power plant</a> comparisons (
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>). For electric cars, {total(kt * 1e6)} kg
          ÷ {intensity.auto['Electric car']} kg/car ≈ {amount((kt * 1e6) / intensity.auto['Electric car'])} cars.
        </p>
        <p>
          These are copper equivalents. Actual refining losses, fabrication scrap, recycled inputs, other components and
          project design change what can be built. Coal uses ultra-supercritical plants and gas uses combined cycles.
          Grid connections and charging networks have separate requirements.
        </p>
      </details>
    </div>
  )
}
export function CopperRoutes(props: Draw) {
  const { year, setYear } = props
  const i = year - 2000
  return (
    <section className="res-chapter" id="copper-use">
      <div className="res-head">
        <div>
          <h2>Smelting and leaching · Chile</h2>
          <select
            aria-label="Copper and sulfuric acid balance year"
            value={year}
            onChange={(e) => setYear(+e.target.value)}
          >
            {cuYears.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </div>
        <a href="/industries/copper/?country=CHL">Copper industry →</a>
      </div>
      <p className="sub">
        Chile’s smelters <a href={refs.acid + '#page=3'}>recover sulfuric acid</a> from their gases. Other mines{' '}
        <a href={refs.acid + '#page=10'}>use acid to leach copper</a> from ore.
      </p>
      <div className="res-split">
        <Stages year={year} />
        <AcidMarket year={year} />
      </div>
      <details>
        <summary>National acid balance · {year}</summary>
        <p>
          <a href={refs.series}>COCHILCO 6.12</a> · {n1(acid.made[i])} kt produced + {n1(acid.imports[i])} kt imported −{' '}
          {n1(acid.exports[i])} kt exported = {n1(acid.use[i])} kt of apparent use. Net imports equal imports less
          exports. Customs totals retain more precision than the balance.
        </p>
        <p>
          Chile’s <a href={refs.acid + '#page=3'}>2026 acid report</a> documents the Ventanas closure in 2023, the
          Paipote suspension in 2024 and the Potrerillos acid plant failure in 2025. All reduced domestic supply.
        </p>
        <p>
          Concentrates and other mine products include calcines, copper cement and some refined material. Trade links
          show the latest available product year and physical product mass. Stock changes, trade and overlapping stages
          prevent reading the difference between adjacent rows as metal loss.
        </p>
      </details>
      <Equipment {...props} />
    </section>
  )
}
