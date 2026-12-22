import { useMemo, useState } from 'react'
import { geoAzimuthalEqualArea, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-50m.json'
import { useRanking } from '../useRanking.tsx'
import {
  fieldBook,
  fieldLink,
  fieldNames,
  fieldPin,
  fuelSources as sources,
  petroleumUnits,
  recovery,
  type FieldAccount,
  type FieldFuel,
} from '../../model/resources/fuels.ts'
import { amount, param, share as saveSection, total, valid } from '../../model/resources/format.ts'
import file from '../../data/atlas/resources/norway.json'

const fields: FieldAccount[] = file
const snapshot = '/atlas/resources/fuels/norway.json'
const mapData = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const coast = feature(mapData, mapData.objects.countries).features.filter((f) =>
  [
    'Norway',
    'Sweden',
    'United Kingdom',
    'Finland',
    'Russia',
    'Denmark',
    'Iceland',
    'Germany',
    'Netherlands',
    'Ireland',
    'Estonia',
    'Latvia',
    'Poland',
    'Lithuania',
  ].includes(f.properties.name),
)
const seas = { all: 'All seas', north: 'North Sea', norwegian: 'Norwegian Sea', barents: 'Barents Sea' }
type Sea = keyof typeof seas
const inSea = (sea: Sea) => fields.filter((field) => sea === 'all' || field.sea === seas[sea])
const shelfLabels: [string, [number, number]][] = [
  ['Norway', [10, 61]],
  ['Sweden', [16, 61.5]],
  ['North Sea', [0, 58.6]],
  ['Norwegian Sea', [0.4, 66]],
  ['Barents Sea', [18, 72.1]],
  ['Finland', [26, 67]],
]
function sheet({ sea, rows }: { sea: Sea; rows: FieldAccount[] }) {
  const pins = rows.flatMap((field) => (field.pin ? [field.pin] : []))
  const width = 330,
    height = 362
  const center: [number, number] =
    sea === 'all' ? [8, 64] : sea === 'north' ? [3, 59] : sea === 'norwegian' ? [7, 65] : [21, 72]
  const projection = geoAzimuthalEqualArea()
    .rotate([-center[0], -center[1]])
    .fitExtent(
      [
        [32, 23],
        [width - 45, height - 24],
      ],
      { type: 'MultiPoint', coordinates: pins },
    )
    .clipExtent([
      [0, 0],
      [width, height],
    ])
  const path = geoPath(projection).digits(1)
  const shores = coast.map((f) => ({ name: f.properties.name, d: path(f) }))
  const labels = shelfLabels.flatMap(([label, xy]) => {
    const [x, y] = projection(xy)!
    return x > 30 && x < width - 25 && y > 16 && y < height - 10 ? [{ label, x, y }] : []
  })
  const dots = rows.flatMap((field) => {
    const point = fieldPin(field)
    if (!point) return []
    const [x, y] = projection(point)!
    return [{ field, x, y }]
  })
  return { width, height, shores, labels, dots }
}

function topField({ rows, fuel }: { rows: FieldAccount[]; fuel: FieldFuel }) {
  return [...rows].sort(
    (a, b) => (fieldBook({ field: b, fuel }).remaining ?? -1) - (fieldBook({ field: a, fuel }).remaining ?? -1),
  )[0]
}
function FieldChart({
  rows,
  field,
  sea,
  pick,
  fuel,
}: {
  rows: FieldAccount[]
  field: FieldAccount
  sea: Sea
  pick: (f: FieldAccount) => void
  fuel: FieldFuel
}) {
  const plot = useMemo(() => sheet({ sea, rows }), [sea, rows])
  const [hover, preview] = useState<FieldAccount>()
  const points = plot.dots
    .map((point) => ({ ...point, stock: fieldBook({ field: point.field, fuel }).remaining ?? 0 }))
    .sort((a, b) => b.stock - a.stock)
  const maximum = points[0].stock || 1
  const highlight = points.find((p) => p.field === field)
  const reading = hover ?? field
  const hovered = points.find((p) => p.field === hover)
  return (
    <div className="petroleum-map">
      <svg
        viewBox={'0 0 ' + plot.width + ' ' + plot.height}
        role="group"
        aria-label="Norwegian discovery wells. Choose a field on the map or in the adjacent selector."
      >
        <rect width={plot.width} height={plot.height} fill="#eef4f3" />
        <g fill="#e2e2d9" stroke="#acad9f" strokeWidth="0.62">
          {plot.shores.map(
            ({ name, d }) => d && <path key={name} d={d} fill={name === 'Norway' ? '#d7ddd1' : undefined} />,
          )}
        </g>
        {plot.labels.map(({ label, x, y }) => (
          <text key={label} x={x} y={y} textAnchor="middle" fill="#758078" fontSize="12" fontStyle="italic">
            {label}
          </text>
        ))}
        <g>
          {points.map(({ field: f, x, y, stock }) => (
            <g
              key={f.id}
              transform={'translate(' + x + ' ' + y + ')'}
              onMouseEnter={() => preview(f)}
              onMouseLeave={() => preview(undefined)}
              onClick={() => {
                pick(f)
                preview(undefined)
              }}
              style={{ cursor: 'pointer' }}
            >
              <title>{`${f.name} · ${total(stock)} ${petroleumUnits[fuel]} remaining`}</title>
              <circle
                r={stock ? Math.max(2.6, Math.sqrt(stock / maximum) * 12) : 2.2}
                fill={stock ? '#1a7167' : 'white'}
                stroke={stock ? '#f4fcfa' : '#658985'}
                strokeWidth={0.75}
                opacity={0.94}
              />
              <circle r="4" fill="transparent" />
            </g>
          ))}
        </g>
        {highlight && (
          <g transform={'translate(' + highlight.x + ' ' + highlight.y + ')'} pointerEvents="none">
            <circle r="8" fill="white" stroke="white" strokeWidth="2" />
            <circle r="7" stroke="#272420" fill="#f3c575" strokeWidth="2" />
            <circle r="2.3" fill="#201912" />
          </g>
        )}
        {hovered && (
          <circle
            cx={hovered.x}
            cy={hovered.y}
            r="6"
            fill="none"
            stroke="#111"
            strokeWidth="1.5"
            pointerEvents="none"
          />
        )}
      </svg>
      <div className="res-line">
        <b>{reading.name}</b>
        <a href={fieldLink(reading.id)}>
          {total(fieldBook({ field: reading, fuel }).remaining)} {petroleumUnits[fuel]}
        </a>
      </div>
      <p className="res-foot">
        End-2025 reserves · Larger circles indicate more remaining. Hollow circles mark zero. {points.length} of{' '}
        {rows.length} discovery wells located.
      </p>
    </div>
  )
}

type TrendKey = 'flow' | 'remaining'
function FieldTrend({
  field,
  fuel,
  metric,
  year,
  choose,
}: {
  field: FieldAccount
  fuel: FieldFuel
  metric: TrendKey
  year: number
  choose: (y: number) => void
}) {
  const year0 =
    metric === 'remaining'
      ? 2004
      : Math.min(2020, field.accounts.find((r) => r[1] != null || r[2] != null)?.[0] ?? 2004)
  const series = Array.from({ length: 2026 - year0 }, (_, i) => fieldBook({ field, fuel, year: year0 + i }))
  const width = 100
  const x = (t: number) => (width * (t - year0)) / (2025 - year0)
  const water = metric === 'flow' && fuel === 'oil'
  const values = series.flatMap((r) => [r[metric] ?? 0, water ? (r.water ?? 0) : 0])
  const hi = Math.max(...values),
    lo = Math.min(...values)
  const y = (n: number) => 96 - (90 * (n - lo)) / (hi - lo || 1)
  const steps = (key: TrendKey | 'water') =>
    series
      .map((r, i) => {
        const n = r[key]
        if (n == null) return ''
        return (series[i - 1]?.[key] != null ? 'L' : 'M') + x(r.year) + ' ' + y(n)
      })
      .join('')
  const selected = fieldBook({ field, fuel, year })
  const title = metric === 'flow' ? 'Net production' : 'Remaining reserves'
  const units = petroleumUnits[fuel]
  const ticks = [year0, Math.round((year0 + 2025) / 2), 2025]
  function move(el: HTMLElement, clientX: number) {
    const rect = el.getBoundingClientRect()
    choose(Math.max(year0, Math.min(2025, Math.round(year0 + ((2025 - year0) * (clientX - rect.left)) / rect.width))))
  }
  return (
    <div className="norway-trend">
      <div className="res-line">
        <h3>{title}</h3>
        <span>
          {year} · {units}
        </span>
      </div>
      <div className="norway-key">
        <a href={fieldLink(field.id)}>
          <i />
          {fieldNames[fuel]} {total(selected[metric])}
        </a>
        {water && (
          <a href={sources.fields + 'Production/Saleable/Yearly'}>
            <i className="norway-water" />
            Water {total(selected.water)}
          </a>
        )}
      </div>
      {hi === 0 && lo === 0 ? (
        <p className="res-foot">No nonzero {title.toLowerCase()} in these accounts.</p>
      ) : (
        <div className="norway-plot">
          <span>{amount(hi)}</span>
          <div
            role="slider"
            aria-label={field.name + ' · ' + title + ' year'}
            aria-valuemin={year0}
            aria-valuemax={2025}
            aria-valuenow={Math.max(year0, year)}
            aria-valuetext={year + ' · ' + total(selected[metric]) + ' ' + units}
            tabIndex={0}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              move(event.currentTarget, event.clientX)
            }}
            onPointerMove={(event) => {
              if (event.buttons === 1) move(event.currentTarget, event.clientX)
            }}
            onKeyDown={(event) => {
              const next = (
                {
                  ArrowLeft: year - 1,
                  ArrowRight: year + 1,
                  ArrowDown: year - 1,
                  ArrowUp: year + 1,
                  Home: year0,
                  End: 2025,
                  PageDown: year - 5,
                  PageUp: year + 5,
                } as Record<string, number>
              )[event.key]
              if (next == null) return
              event.preventDefault()
              choose(Math.max(year0, Math.min(2025, next)))
            }}
          >
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path
                d={'M0 6H100 M0 ' + y(0) + 'H100'}
                fill="none"
                stroke="#cfd5cd"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
              {water && (
                <path
                  d={steps('water')}
                  fill="none"
                  stroke="#68788f"
                  strokeWidth="1.75"
                  strokeDasharray="4 3"
                  vectorEffect="non-scaling-stroke"
                />
              )}
              <path
                d={steps(metric)}
                fill="none"
                stroke="#14685f"
                strokeWidth="2.1"
                vectorEffect="non-scaling-stroke"
              />
              {year >= year0 && (
                <path d={'M' + x(year) + ' 1V100'} fill="none" stroke="#232923" vectorEffect="non-scaling-stroke" />
              )}
            </svg>
            {series.map(
              (r, i) =>
                r[metric] != null &&
                (r.year === year || (series[i - 1]?.[metric] == null && series[i + 1]?.[metric] == null)) && (
                  <b key={r.year} style={{ left: x(r.year) + '%', top: y(r[metric]!) + '%' }} />
                ),
            )}
            {ticks.map((t) => (
              <span key={t} style={{ left: x(t) + '%' }}>
                {t}
              </span>
            ))}
          </div>
          <small style={{ top: y(0) + '%' }}>0</small>
        </div>
      )}
    </div>
  )
}

function FieldDetails({
  field,
  fuel,
  year,
  choose,
}: {
  field: FieldAccount
  fuel: FieldFuel
  year: number
  choose: (year: number) => void
}) {
  const { flow, previous, remaining, change, water } = fieldBook({ field, fuel, year })
  const report = fieldLink(field.id)
  const units = petroleumUnits[fuel]
  const ratio = recovery(field)
  const today = fieldBook({ field, fuel })
  const series = 2025 - 1971 + 1
  const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + total(Math.abs(n))
  return (
    <div className="norway-profile">
      <div className="res-line">
        <h3>
          <a href={report}>{field.name}</a> · {field.sea}
        </h3>
        <a href={report}>{field.operator}</a>
      </div>
      <p className="res-foot">
        {field.discovery ? 'Discovery well ' + field.well + ' · ' + field.discovery + ' · ' : ''}
        {field.depth != null && <>{total(field.depth)} m water depth · </>}
        {field.type.toLowerCase()}
        {!field.pin && ' · no linked well location'}
      </p>
      <div className="fuel-field-totals">
        {fuel === 'oil' && ratio != null && (
          <div>
            <small>In place</small>
            <a href={sources.fields + 'InPlaceVolumes'}>{total(field.oil)}</a>
          </div>
        )}
        <div>
          <small>Recoverable</small>
          <a href={report}>{total(today.recoverable)}</a>
        </div>
        <div>
          <small>Remaining</small>
          <a href={report}>{total(today.remaining)}</a>
        </div>
        {fuel === 'oil' && ratio != null && (
          <div>
            <small>Recovery</small>
            <a href={snapshot}>{amount(100 * ratio)}%</a>
          </div>
        )}
      </div>
      <p className="res-foot">2025 estimates · {units} · Recoverable includes past production.</p>
      {field.id === '26376286' && (
        <p className="res-foot">
          At Johan Sverdrup, <a href={report}>injected water supports reservoir pressure</a>. Gas lift helps oil reach
          the surface.
        </p>
      )}
      <div className="res-line res-rule">
        <h3>Reserve changes · {units}</h3>
        <select aria-label="Field account year" value={year} onChange={(event) => choose(Number(event.target.value))}>
          {Array.from({ length: series }, (_, i) => (
            <option key={i}>{2025 - i}</option>
          ))}
        </select>
      </div>
      <div className="fuel-ledger-row">
        <span>End of {year - 1}</span>
        <a href={snapshot}>{total(previous)}</a>
      </div>
      <div className="fuel-ledger-row">
        <span>Less net production</span>
        <a href={snapshot}>{flow == null ? '—' : signed(-flow)}</a>
      </div>
      <div className="fuel-ledger-row">
        <span>Other changes · implied</span>
        <a href={snapshot}>{change == null ? '—' : signed(Math.round(change * 1000) / 1000)}</a>
      </div>
      <div className="fuel-ledger-row">
        <b>End of {year}</b>
        <a href={snapshot}>
          <b>{total(remaining)}</b>
        </a>
      </div>
      <p className="res-foot">
        {change == null
          ? 'The bridge needs two consecutive reserve accounts and a production report.'
          : 'Other changes equal closing reserves plus net production less opening reserves. Revisions, new approvals and rounding can all contribute.'}
        {water != null && fuel === 'oil' && (
          <>
            {' '}
            Produced water · <a href={snapshot}>{total(water)} million Sm³</a>.
          </>
        )}
      </p>
    </div>
  )
}

function FieldList({
  rows,
  field,
  pick,
  fuel,
}: {
  rows: FieldAccount[]
  field: FieldAccount
  pick: (f: FieldAccount) => void
  fuel: FieldFuel
}) {
  const ranking = useRanking('remaining')
  const sorted = ranking.sort(
    rows.map((f) => ({ f, ...fieldBook({ field: f, fuel }) })),
    {
      name: (r) => r.f.name,
      sea: (r) => r.f.sea,
      production: (r) => r.flow,
      recoverable: (r) => r.recoverable,
      remaining: (r) => r.remaining,
      capital: (r) => r.f.capital,
    },
  )
  return (
    <div className="res-rule">
      <div className="res-line">
        <h3>Field accounts · 2025</h3>
        <small>{petroleumUnits[fuel]} · Investment through 2024 in nominal NOK</small>
      </div>
      <div
        className="scroll res-table-wrap norway-list"
        key={ranking.key + fuel}
        role="region"
        aria-label="Norway field accounts"
      >
        <table className="res-table">
          <thead>
            <tr>
              <th>{ranking.heading('name', 'Field', true)}</th>
              <th>{ranking.heading('sea', 'Sea', true)}</th>
              <th>{ranking.heading('remaining', 'Remaining')}</th>
              <th>{ranking.heading('recoverable', 'Recoverable')}</th>
              <th>{ranking.heading('production', 'Output')}</th>
              <th>{ranking.heading('capital', 'Invested · bn')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(({ f, remaining, recoverable, flow }) => (
              <tr key={f.id} className={f === field ? 'fuel-selected' : ''}>
                <th scope="row">
                  <button
                    className="res-link"
                    type="button"
                    onClick={() => {
                      pick(f)
                      document.getElementById('norway')?.scrollIntoView()
                    }}
                  >
                    {f.name}
                  </button>
                </th>
                <td>{f.sea.replace(' Sea', '')}</td>
                {[remaining, recoverable, flow, f.capital == null ? undefined : f.capital / 1000].map((n, i) => (
                  <td key={i}>{n != null ? <a href={fieldLink(f.id)}>{total(n)}</a> : '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
export function OffshoreFields() {
  const [sea, setSea] = useState<Sea>(() => valid({ key: 'sea', labels: seas, fallback: 'all' }))
  const [fuel, setFuel] = useState<FieldFuel>(() => valid({ key: 'offshore', labels: fieldNames, fallback: 'oil' }))
  const [year, setYear] = useState(() => {
    const n = Number(param('fieldYear'))
    return n >= 1971 && n <= 2025 && Number.isInteger(n) ? n : 2025
  })
  const rows = useMemo(() => inSea(sea), [sea])
  const [field, setField] = useState(() => rows.find((f) => f.id === param('field')) ?? topField({ rows, fuel }))
  function pick(next: FieldAccount) {
    setField(next)
    setYear(2025)
    saveSection({ section: 'norway', values: { field: next.id, fieldYear: null } })
  }
  function choose(y: number) {
    setYear(y)
    saveSection({ section: 'norway', values: { fieldYear: y } })
  }
  function region(next: Sea) {
    const area = inSea(next)
    setSea(next)
    pick(area.includes(field) ? field : topField({ rows: area, fuel }))
    saveSection({ section: 'norway', values: { sea: next } })
  }
  function change(kind: FieldFuel) {
    setFuel(kind)
    if (!(fieldBook({ field, fuel: kind }).remaining ?? 0)) pick(topField({ rows, fuel: kind }))
    saveSection({ section: 'norway', values: { offshore: kind } })
  }
  return (
    <section className="res-chapter" id="norway">
      <div className="res-head">
        <h2>Norway · offshore fields</h2>
        <div>
          <select aria-label="Norwegian sea" value={sea} onChange={(event) => region(event.target.value as Sea)}>
            {(Object.keys(seas) as Sea[]).map((key) => (
              <option key={key} value={key}>
                {seas[key]}
              </option>
            ))}
          </select>
          <select
            aria-label="Norwegian field resource"
            value={fuel}
            onChange={(event) => change(event.target.value as FieldFuel)}
          >
            <option value="oil">Oil</option>
            <option value="gas">Gas</option>
          </select>
          <select
            aria-label="Norwegian field"
            value={field.id}
            onChange={(event) => pick(fields.find((f) => f.id === event.target.value)!)}
          >
            {[...rows]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
          </select>
        </div>
      </div>
      <p className="sub">
        Norwegian share · Fields with end-2025 reserve accounts · Sm³ means cubic metres at standard conditions
      </p>
      <div className="norway-grid">
        <FieldChart key={sea} rows={rows} field={field} sea={sea} fuel={fuel} pick={pick} />
        <FieldDetails field={field} fuel={fuel} year={year} choose={choose} />
      </div>
      <div className="res-split res-rule">
        <FieldTrend field={field} fuel={fuel} year={year} choose={choose} metric="flow" />
        <FieldTrend field={field} fuel={fuel} year={year} choose={choose} metric="remaining" />
      </div>
      <div className="res-line res-rule">
        <h3>{field.name} · investment</h3>
        {field.capital != null && (
          <a href={fieldLink(field.id)}>{total(field.capital / 1000)} bn NOK through 2024 · nominal</a>
        )}
        {field.plan != null && (
          <a href={fieldLink(field.id)}>{total(field.plan / 1000)} bn NOK expected from 2025 · 2025 prices</a>
        )}
        {field.capital == null && field.plan == null && <small>Not reported</small>}
      </div>
      <FieldList rows={rows} field={field} pick={pick} fuel={fuel} />
      <p className="res-foot">
        <a href={sources.fields + 'Overview'}>Norwegian Offshore Directorate · FactPages</a> ·{' '}
        <a href={sources.norway}>Resource accounts</a> · <a href={snapshot}>Adapted tables</a> under{' '}
        <a href={sources.nlod}>NLOD</a> · <a href="https://www.naturalearthdata.com/">Natural Earth</a>
      </p>
      <details className="fuel-note">
        <summary>Field boundaries and the recovery fraction</summary>
        <p className="res-foot">
          A point locates the discovery well, which can lie far from later production wells. Five entries lack linked
          coordinates. Sindre and Troldhaugen reported sales without matching 2025 field reserve entries.
        </p>
        <p className="res-foot">
          The recovery fraction divides original recoverable oil by oil in place. It appears only for oil fields with no
          separately reported associated liquids and a positive in-place volume. A field’s reserve estimates cover
          approved production. The remainder includes oil that may stay underground.
        </p>
        <p className="res-foot">
          Reserve history starts in 2004. Small negative entries in net production reflect the reported accounts.
          Produced water leaves the reservoir with petroleum and differs from water injected for pressure support.
          Investment figures cover the entire field across all products.
        </p>
      </details>
    </section>
  )
}
