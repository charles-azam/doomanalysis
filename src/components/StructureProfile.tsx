import { useEffect, useState } from 'react'
import { amount } from '../model/atlas-present.ts'
import { sourceFor } from '../data/atlas/metrics.ts'
import {
  structure,
  structureYear,
  structureHistory,
  labour,
  jobless,
  metrics,
  type Measure,
  type Structure,
} from '../model/structure.ts'
import { useRanking } from './useRanking.tsx'
import './structure-profile.css'

const pct = (v?: number) => (v == null ? '—' : (v > 0 && v < 0.05 ? '<0.1' : v.toFixed(1)) + '%')
const dollars = (value?: number) => amount({ value, unit: 'USD' })
type History = NonNullable<ReturnType<typeof structureHistory>>

function SectorChart({ series, iso2 }: { series: History; iso2: string }) {
  const { first, last, lines, measure } = series
  const [cursor, setCursor] = useState<number>()
  const i = cursor ?? last - first
  const real = measure === 'real'
  const all = lines.flatMap((l) => l.values).filter((v) => v != null)
  const step = real
    ? ([10, 20, 25, 50, 100, 200, 250, 500, 1000].find((k) => (Math.max(...all) - Math.min(...all)) / k <= 4) ?? 2000)
    : 20
  const bottom = real ? Math.floor(Math.min(...all) / step) * step : 0
  const top = Math.max(bottom + step, Math.ceil(Math.max(...all) / step) * step)
  const x = (j: number) => 43 + (383 * j) / (last - first)
  const y = (v: number) => 160 - (145 * (v - bottom)) / (top - bottom)
  const format = (v?: number) => (v == null ? '—' : real ? v.toFixed(1) : pct(v))
  const ticks = Array.from({ length: last - first + 1 }, (_, j) => j).filter(
    (j) => !j || j === last - first || ((first + j) % 5 === 0 && j > 2 && last - first - j > 2),
  )
  return (
    <>
      <div className="st-legend">
        <b>{first + i}</b>
        {lines.map((l) => (
          <a key={l.code} href={sourceFor({ code: l.source, iso2 })} style={{ color: l.color }}>
            {l.name} <b>{format(l.values[i])}</b>
          </a>
        ))}
      </div>
      <svg
        viewBox="0 0 450 188"
        role="slider"
        aria-label={metrics[measure] + ' by year'}
        aria-valuemin={first}
        aria-valuemax={last}
        aria-valuenow={first + i}
        aria-valuetext={first + i + ', ' + lines.map((l) => l.name + ' ' + format(l.values[i])).join(', ')}
        tabIndex={0}
        onKeyDown={(e) => {
          if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
          e.preventDefault()
          setCursor(
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? last - first
                : Math.max(0, Math.min(last - first, i + (['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 1))),
          )
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') setCursor(undefined)
        }}
        onPointerMove={inspect}
        onPointerDown={inspect}
      >
        {Array.from({ length: 1 + (top - bottom) / step }, (_, j) => bottom + j * step).map((v) => (
          <g key={v}>
            <text x="36" y={y(v) + 4} textAnchor="end">
              {v}
              {real ? '' : '%'}
            </text>
            <path d={'M43 ' + y(v) + 'H426'} stroke={real && v === 100 ? '#979e9a' : '#dfe2de'} />
          </g>
        ))}
        {ticks.map((j) => (
          <text key={j} x={x(j)} y="181" textAnchor="middle">
            {first + j}
          </text>
        ))}
        <path d={'M' + x(i) + ' 15V160'} stroke="#a1a59f" strokeDasharray="3 3" />
        {lines.map((l, n) => (
          <g key={l.code}>
            <path
              fill="none"
              stroke={l.color}
              strokeWidth="2"
              strokeDasharray={['none', '6 2', '2 2'][n]}
              d={l.values
                .map((v, j) => (v == null ? '' : (l.values[j - 1] == null ? 'M' : 'L') + x(j) + ' ' + y(v)))
                .join(' ')}
            />
            {l.values[i] != null && <circle cx={x(i)} cy={y(l.values[i])} r={3.5} fill={l.color} />}
          </g>
        ))}
      </svg>
    </>
  )
  function inspect(e: React.PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    setCursor(
      Math.max(
        0,
        Math.min(last - first, Math.round(((((e.clientX - box.left) * 450) / box.width - 43) * (last - first)) / 383)),
      ),
    )
  }
}

function StructureData({ entry, name }: { entry: Structure; name: string }) {
  const { iso2, years, id } = entry
  const year = structureYear(entry)
  const rank = useRanking()
  const histories = (Object.keys(metrics) as Measure[])
    .map((measure) => structureHistory({ years, measure }))
    .filter((h) => h != null)
  const [measure, setMeasure] = useState<Measure>('real')
  const history = histories.find((h) => h.measure === measure) ?? histories[0]
  const source = (code: string) => sourceFor({ code, iso2 })
  const data = '/atlas/structure/' + id + '.json'
  if (year == null)
    return (
      <>
        <div className="chapter">
          <h2>Economic structure</h2>
        </div>
        <p className="sub">No World Bank sector data for {name}.</p>
      </>
    )
  const rows = rank.sort(structure(years[year]), {
    sector: (r) => r.name,
    value: (r) => r.value,
    workers: (r) => r.workers ?? r.jobShare,
    ratio: (r) => r.relative,
  })
  return (
    <>
      <div className="chapter">
        <h2>Economic structure</h2>
        <a href={data} download>
          {name} · World Bank &amp; ILO ↧
        </a>
      </div>
      <div className="st-grid">
        <div>
          <h3>Output and employment · {year}</h3>
          <table aria-label={name + ' sector comparison ' + year}>
            <thead>
              <tr>
                <th>{rank.heading('sector', 'Sector', true)}</th>
                <th>{rank.heading('value', 'Value added')}</th>
                <th>{rank.heading('workers', 'Workers')}</th>
                <th>{rank.heading('ratio', 'Per worker')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.code}>
                  <th scope="row" style={{ color: s.color }}>
                    {s.name}
                  </th>
                  <td>
                    <a href={source(s.valueCode)}>
                      {dollars(s.value)}
                      <small>{pct(s.valueShare)}</small>
                    </a>
                  </td>
                  <td>
                    <a href={source(s.jobsCode)}>
                      {amount({ value: s.workers == null ? undefined : Math.round(s.workers) })}
                      <small>{pct(s.jobShare)}</small>
                    </a>
                  </td>
                  <td>
                    <a
                      href={data}
                      title={pct(s.valueShare) + ' of value added ÷ ' + pct(s.jobShare) + ' of employment'}
                    >
                      {s.relative == null ? '—' : s.relative.toFixed(2) + '×'}
                      <small>{dollars(s.perWorker == null ? undefined : Math.round(s.perWorker))}</small>
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="sub">Current US$ · Estimated workers · 1× = national value added per worker</p>
        </div>
        {history && (
          <figure>
            <div className="st-caption">
              {histories.length > 1 ? (
                <select
                  aria-label="Sector history"
                  value={history.measure}
                  onChange={(e) => setMeasure(e.target.value as Measure)}
                >
                  {histories.map((h) => (
                    <option key={h.measure} value={h.measure}>
                      {metrics[h.measure]}
                    </option>
                  ))}
                </select>
              ) : (
                <h3>{metrics[history.measure]}</h3>
              )}
              <small>
                {history.measure === 'real' ? history.first + ' = 100' : history.first + '–' + history.last}
              </small>
            </div>
            <SectorChart key={history.measure} series={history} iso2={iso2} />
          </figure>
        )}
      </div>
      <details>
        <summary>Sources and calculations</summary>
        <p>
          Latest common year where available. Agriculture includes forestry and fishing. Industry includes mining,
          manufacturing, utilities and construction.
        </p>
        <p>
          Sector shares divide current value added by the three sectors’ total, excluding net taxes on products.
          Relative productivity divides each sector’s value share by its employment share.
        </p>
        <p>
          Workers ≈ <a href={source(labour)}>labour force</a> × (1 − <a href={source(jobless)}>unemployment rate</a>) ×{' '}
          <a href={source('SL.IND.EMPL.ZS')}>ILO modelled employment share</a>. Value added per worker measures output
          per person regardless of hours worked.
        </p>
        {histories.some((h) => h.measure === 'real') && (
          <p>
            Each real series divides value added per worker in constant 2015 US$ by its first year and multiplies by
            100. The index tracks growth within a sector.
          </p>
        )}
        <p>
          <a href={data}>World Development Indicators · {entry.release}</a> ·{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        </p>
      </details>
    </>
  )
}

export function StructureProfile({ id, name }: { id: string; name: string }) {
  const [entry, setEntry] = useState<Structure>()
  const [error, setError] = useState<string>()
  const file = '/atlas/structure/' + id + '.json'
  useEffect(() => {
    const abort = new AbortController()
    fetch(file, { signal: abort.signal })
      .then((response) => {
        if (!response.ok) throw Error()
        return response.json() as Promise<Structure>
      })
      .then((data) => {
        if (!abort.signal.aborted) {
          setEntry(data)
          setError(undefined)
        }
      })
      .catch(() => {
        if (!abort.signal.aborted) setError(id)
      })
    return () => abort.abort()
  }, [file, id])
  return (
    <section id="structure" className="structure-profile">
      {entry?.id === id ? (
        <StructureData key={id} entry={entry} name={name} />
      ) : (
        <p className="sub">
          {error === id ? <a href={file}>Sector data unavailable for {name}.</a> : 'Loading sector data…'}
        </p>
      )}
    </section>
  )
}
