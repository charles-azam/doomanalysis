import { useState } from 'react'
import { EuropeMap } from '../EuropeMap.tsx'
import { useRanking } from '../useRanking.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import type { Area } from '../../model/europe-shapes.ts'
import { quantity } from '../../model/earth/observations.ts'
import { updateSearch } from '../../model/earth/field.ts'
import {
  timberFile,
  timberMetadata,
  timberYears,
  handbook,
  compareTimber,
  discrepancies,
  flags,
  forestClass,
  formula,
  isArea,
  movements,
  readTimber,
  timberChanges,
  timberLink,
  timberScale,
  type TimberData,
  type TimberMetric,
  type TimberSettings,
  type Scope,
  type Ledger,
  type Inventory,
  type Term,
} from '../../model/earth/timber.ts'
import { useNearbySection } from './useNearbySection.ts'
import { useJSON } from './useGrid.ts'
import Series from './Series.tsx'
import '../../styles/earth-timber.css'

type Select = (patch: Partial<TimberSettings>) => void
type Selection = { book: TimberData; view: TimberSettings; update: Select }
type Inputs = { inventory?: Inventory; country: string; year: number; scope: Scope }
const scopes = Object.keys(forestClass) as Scope[]
const metrics = Object.keys(compareTimber) as TimberMetric[]
const glyph = (n: number, digits = 4) => quantity(n, digits).replace('-', '−')
const signed = (n: number) => (n > 0 ? '+' : '') + glyph(n / 1000, 5)
function source({ country, scope, year, key }: { country: string; scope: Scope; year: number; key: TimberMetric }) {
  return timberLink({
    table: isArea(key) ? 'area' : 'vol',
    country,
    scope: key === 'share' ? undefined : scope,
    year,
    term: key === 'ratio' || key === 'change' || key === 'share' || key === 'AREA' ? undefined : key,
  })
}
function rowText({ inventory, scope, key }: { inventory?: Inventory; scope: Scope; key: TimberMetric }) {
  const reading = formula({ inventory, scope, key })
  if (!reading) return { text: '—', label: 'No data', value: undefined }
  const { unit } = compareTimber[key]
  const text = glyph(reading.value, unit === '%' ? 3 : 4) + (unit === '%' ? '%' : '')
  return { text, label: text + (unit === '%' ? '' : ' ' + unit), ...reading }
}
const cue = (f?: string[]) => f?.join(' · ')
function Metric({ input, metric }: { input: Inputs; metric: TimberMetric }) {
  const r = rowText({ ...input, key: metric })
  if (r.value == null) return <>—</>
  return (
    <a
      href={source({ ...input, key: metric })}
      title={[r.detail, cue(r.flags.map((k) => flags[k]))].filter(Boolean).join(' · ')}
    >
      {r.text}
      {r.flags.length > 0 && <sup>{r.flags.join(' ')}</sup>}
    </a>
  )
}
function Account({ row, country, year, scope }: { row: Ledger; country: string; year: number; scope: Scope }) {
  const { bars, delta, sum } = timberChanges(row)
  const full = sum != null && delta != null
  const values = bars.flatMap((b) => (full ? [b.begin!, b.end!] : b.change == null ? [] : [b.change]))
  const low = Math.min(0, ...values, delta ?? 0),
    high = Math.max(0, ...values, delta ?? 0)
  const pos = (n: number) => (100 * (n - low)) / (high - low || 1) + '%'
  const value = (n?: number, key?: Term, signedValue = true) => {
    if (n == null) return <span>—</span>
    const f = key && row[key]?.[1]
    return (
      <a
        href={timberLink({ country, scope, term: key, year, table: 'vol' })}
        title={quantity(key ? row[key]?.[0] : n, 10) + ' thousand m³' + (f ? ' · ' + flags[f] : '')}
      >
        {signedValue ? signed(n) : glyph(n / 1000, 6)}
        {f && <sup>{f}</sup>}
      </a>
    )
  }
  const lines = [
    ...bars.map(({ k, begin, change, end }) => ({
      k,
      name: movements[k],
      change,
      begin: full ? begin : 0,
      end: full ? end : change,
    })),
    { k: undefined, name: 'Stock change', begin: 0, end: delta, change: delta },
  ]
  return (
    <div className="timber-account">
      <div className="t-row t-heading">
        <h3>Timber stock · {year}</h3>
        <span>million m³</span>
      </div>
      <div className="t-row">
        <span>Opening</span>
        {value(row.STK_OP?.[0], 'STK_OP', false)}
        <span>Closing</span>
        {value(row.STK_CL?.[0], 'STK_CL', false)}
      </div>
      {lines.map(({ k, name, change, begin, end }) => (
        <div className={'t-flow' + (!k ? ' t-delta' : '')} key={name}>
          <span>{name}</span>
          <div aria-hidden="true">
            <i style={{ left: pos(0) }} />
            {begin != null && end != null && change !== 0 && (
              <b
                className={end > begin ? 't-grow' : 't-loss'}
                style={{
                  left: pos(Math.min(begin, end)),
                  width: (100 * Math.abs(end - begin)) / (high - low || 1) + '%',
                }}
              />
            )}
          </div>
          {value(change, k)}
        </div>
      ))}
      <p className="sub">
        {full
          ? 'Each bar starts where the previous one ends.'
          : 'Incomplete account. Bars show individual contributions from zero.'}
      </p>
    </div>
  )
}
function Classes({ input, update }: { input: Inputs; update: Select }) {
  const { inventory, year, country } = input
  const diff = discrepancies(inventory)
  return (
    <>
      <table className="t-classes">
        <thead>
          <tr>
            <th>Forest · {year}</th>
            <th>Mha</th>
            <th>Share</th>
            <th title="Stock change in million cubic metres">Δ Mm³</th>
          </tr>
        </thead>
        <tbody>
          {scopes.map((scope) => {
            const item = { ...input, scope }
            return (
              <tr key={scope} className={scope === input.scope ? 'selected' : ''}>
                <th scope="row">
                  <button type="button" aria-pressed={scope === input.scope} onClick={() => update({ scope })}>
                    {forestClass[scope]}
                  </button>
                </th>
                {(['AREA', 'share', 'change'] as const).map((metric) => (
                  <td key={metric}>
                    <Metric {...{ metric, input: item }} />
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
      {diff != null && (
        <p className="sub">
          <a href={timberLink({ country, table: 'area', year })}>
            Reported total minus categories · {glyph(diff * 1_000)} ha
          </a>
          {(inventory?.FNAWS?.AREA?.[0] ?? 0) > (inventory?.FOR?.AREA?.[0] ?? Infinity) &&
            ' · Share above 100% withheld.'}
        </p>
      )}
    </>
  )
}
function History({ view, book, update, id, name }: Selection & { id: string; name: string }) {
  const { year, scope } = view,
    years = book.rows[id],
    country = book.codes[id]
  if (!years)
    return (
      <p className="sub">
        {name} is outside Eurostat’s forest accounts.{' '}
        <a href={'/planet/forests/?country=DEU&timberYear=2024#timber'}>Germany · 2024 →</a>
      </p>
    )
  const inventory = years[year]
  const input = { inventory, year, scope, country }
  const dates = timberYears.filter((d) => years[d]?.[scope])
  const start = Math.min(year, ...dates, 2024),
    end = Math.max(year, ...dates, start + 1)
  const row = inventory?.[scope]
  const other = dates.filter((d) => d !== year).slice(0, 1)[0]
  return (
    <>
      <header className="t-break">
        <h3>
          {name} · {forestClass[scope]}
        </h3>
        <a href={timberLink({ table: 'vol', country, scope, year })}>Eurostat · {year} ↗</a>
      </header>
      <div className="earth-pair">
        <div>
          {row && Object.keys(row).some((k) => k !== 'AREA') ? (
            <Account {...{ country, row, year, scope }} />
          ) : (
            <p className="sub">
              No volume account for {year}.{' '}
              {other && (
                <button type="button" onClick={() => update({ year: other })}>
                  Open {other}
                </button>
              )}
            </p>
          )}
          <Classes {...{ input, update }} />
        </div>
        <div>
          <Series
            title="Annual flows"
            unit="million m³/yr"
            start={start}
            active={year}
            pick={(y) => update({ year: y })}
            axisZero
            selectOnClick
            lines={(['NAI', 'RMOV', 'LOSS'] as const).map((key, i) => ({
              label: movements[key],
              color: ['#1b7060', '#7e5330', '#676974'][i],
              dashed: i === 2,
              digits: 3,
              href: timberLink({ table: 'vol', country, scope, year, term: key }),
              points: Array.from(
                { length: end - start + 1 },
                (_, j) => formula({ inventory: years[start + j], scope, key })?.value,
              ),
            }))}
          />
          <p className="sub">
            Wood volume over bark. Net growth already deducts ordinary mortality. Removed wood can include timber
            recovered from earlier fellings or storms.
          </p>
          <p className="sub">
            Losses include wood destroyed or left behind. A ratio below 100% can coincide with a fall in stock.
          </p>
        </div>
      </div>
    </>
  )
}
function Comparison({ selection, desk, shapes }: { selection: Selection; desk: DeskProps; shapes?: Area[] }) {
  const [preview, highlight] = useState<string>()
  const { id, choose, countries } = desk,
    { view, book } = selection,
    { scope, year, key } = view
  const rank = useRanking(),
    metric = compareTimber[key]
  const items = countries.flatMap((p) => {
    const series = book.rows[p.id]
    if (!series) return []
    const inventory = series[year]
    const input = { inventory, year, country: book.codes[p.id], scope }
    const r = rowText({ inventory, scope, key })
    return [{ ...p, ...r, input }]
  })
  const selected = items.find((r) => r.id === id)
  const nation = countries.find((p) => p.id === id)!.name
  const order = rank.sort(items, {
    name: (r) => r.name,
    value: (r) => r.value,
    area: (r) => formula({ ...r.input, key: 'AREA' })?.value,
    change: (r) => formula({ ...r.input, key: 'change' })?.value,
  })
  const secondary: TimberMetric = key === 'change' ? 'AREA' : 'change'
  const count = items.filter((r) => r.value != null).length
  const use = (id: string) => {
    highlight(undefined)
    choose(id)
  }
  return (
    <>
      <div className="earth-pair t-maps">
        <div>
          {shapes ? (
            <EuropeMap
              {...{ id, preview, choose: use, marks: items, shapes }}
              scale={timberScale(key)}
              title={forestClass[scope] + ' · ' + metric.name + ' · ' + year}
            />
          ) : (
            <p className="sub">European outlines unavailable.</p>
          )}
        </div>
        <div>
          <div className="t-row t-heading">
            <h3>{metric.name}</h3>
            <span>
              {count} of {items.length} · {year}
            </span>
          </div>
          <div className="t-row">
            <b>{nation}</b>
            {selected?.value != null ? (
              <a href={source({ ...selected.input, key })}>{selected.label}</a>
            ) : (
              <span>—</span>
            )}
          </div>
          {selected?.value != null && (
            <p className="sub">
              {selected.detail} · inputs in {isArea(key) ? 'thousand ha' : 'thousand m³'}
              {selected.flags.map((k) => ' · ' + flags[k])}
            </p>
          )}
          <div key={rank.key + '-' + year + '-' + key} className="t-rank" onMouseLeave={() => highlight(undefined)}>
            <table>
              <thead>
                <tr>
                  <th>{rank.heading('name', 'Country', true)}</th>
                  <th>{rank.heading('value', metric.unit)}</th>
                  <th>
                    {rank.heading(secondary === 'AREA' ? 'area' : 'change', secondary === 'AREA' ? 'Mha' : 'Δ Mm³')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {order.map((r) => (
                  <tr key={r.id} className={r.id === id ? 'selected' : ''} onMouseEnter={() => highlight(r.id)}>
                    <th scope="row">
                      <button
                        type="button"
                        onFocus={() => highlight(r.id)}
                        onBlur={() => highlight(undefined)}
                        onClick={() => use(r.id)}
                      >
                        {r.name}
                      </button>
                    </th>
                    <td>
                      <Metric input={r.input} metric={key} />
                    </td>
                    <td>
                      <Metric input={r.input} metric={secondary} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="sub">
            Δ Mm³ · Closing stock less opening stock in million m³. A dash marks a missing figure or undefined ratio.
          </p>
        </div>
      </div>
      <History {...selection} id={id} name={nation} />
    </>
  )
}
export default function Timber(desk: DeskProps) {
  const [view, set] = useState(() => readTimber(new URL(location.href).searchParams))
  const { ref, active } = useNearbySection({ ids: ['timber'] })
  const data = useJSON<TimberData>(active ? timberFile : undefined),
    outlines = useJSON<Area[]>(active ? '/atlas/europe.json' : undefined)
  const update: Select = (patch) => {
    const next = { ...view, ...patch }
    set(next)
    updateSearch({ stand: next.scope, timber: next.key, timberYear: next.year })
  }
  return (
    <section className="earth-block timber" id="timber" ref={ref}>
      <header>
        <h2>Timber growth & removals</h2>
        <div className="earth-field-tools">
          <select
            aria-label="Forest supply class"
            value={view.scope}
            onChange={(e) => update({ scope: e.target.value as Scope })}
          >
            {scopes.map((s) => (
              <option key={s} value={s}>
                {forestClass[s]}
              </option>
            ))}
          </select>
          <select
            aria-label="European forest measure"
            value={view.key}
            onChange={(e) => update({ key: e.target.value as TimberMetric })}
          >
            {metrics.map((k) => (
              <option key={k} value={k}>
                {compareTimber[k].name}
              </option>
            ))}
          </select>
          <select
            aria-label="European accounts year"
            value={view.year}
            onChange={(e) => update({ year: Number(e.target.value) })}
          >
            {timberYears.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </div>
      </header>
      <p className="sub">
        European forest accounts · {forestClass[view.scope]} · {compareTimber[view.key].name} ·{' '}
        {compareTimber[view.key].unit} · {view.year}
      </p>
      {data?.value ? (
        <Comparison selection={{ book: data.value, view, update }} desk={desk} shapes={outlines?.value} />
      ) : (
        <p className="sub">{data?.failed ? 'Forest account unavailable.' : 'Loading forest account…'}</p>
      )}
      <div className="earth-credit">
        <a href={timberLink({ table: 'vol' })}>Eurostat · Timber volume ↗</a>
        <a href={timberLink({ table: 'area' })}>Area ↗</a>
        <a href={timberMetadata}>Definitions ↗</a>
        <a href={timberFile} download>
          Accounts ↓
        </a>
      </div>
      <details className="earth-method">
        <summary>Availability, accounting and flags</summary>
        <p>
          <a href={handbook + '#page=38'}>Available for wood supply</a> covers forests where environmental, economic or
          social restrictions have no significant effect on supply. The restricted class can include protected or
          inaccessible forest. Classification alone gives no harvest quota or cost.
        </p>
        <p>
          <a href={handbook + '#page=75'}>Over-bark volume</a> includes bark. Compare annual wood removals with net
          annual increment in the same forest class. A year’s harvest can exceed growth. A zero or missing increment
          leaves that ratio blank. The separate FAO wood series below uses its own product definitions.
        </p>
        <p>
          Opening stock + net growth − removals − losses + reclassification + balancing item = closing stock, subject to
          rounding. Changes in land use or supply class can move stock between accounts. The balancing item reconciles
          estimates. Each figure opens Eurostat’s current record, which may be revised after the{' '}
          <a href={timberFile}>17 December 2026 extract</a>.
        </p>
        <p>
          {Object.entries(flags).map(([k, v]) => (
            <span key={k}>
              <sup>{k}</sup> {v}{' '}
            </span>
          ))}
        </p>
      </details>
    </section>
  )
}
