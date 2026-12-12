import { compareMortality, mortalitySource } from '../../chronicle/sources.ts'
import type { female, paired } from '../../chronicle/female.ts'
import type { History } from '../../chronicle/threshold.ts'
import { bands, shade } from '../../chronicle/bands.ts'
import { useMemo, useState, useEffect } from 'react'
import { grid, land, markersFor } from '../../atlas/surface.ts'
import { numberText } from '../../atlas/format.ts'
import type { Nation, record } from '../../chronicle/national.ts'
import '../../styles/nations.css'

type Measures = typeof record.packet.measures
const mappedIDs = new Set(land.map((s) => s.id))
const display = (n: number | null) => (n === null ? 'No estimate' : n + '%')
const years = (n: number) => n.toFixed(2)
const facts = (p: Nation, field: keyof Measures, measures: Measures) => {
  if (field === 'life_expectancy') return years(p.mean) + ' years · 2020–24 mean'
  const v = p[field]
  return v ? numberText(v[1]) + ' ' + measures[field].unit + ' · ' + v[0] : 'No recent value'
}

function Trace({ place: p, women }: { place: Nation; women: History }) {
  const sources = compareMortality(p)
  const observations: Nation['points'] = Object.entries(women).map(([y, v]) => [Number(y), v])
  const [active, setActive] = useState(2024)
  const [from, to] = [1960, 2024]
  const all = [p.threshold, ...p.points.map(([, v]) => v), ...Object.values(women)]
  const lo = Math.floor((Math.min(...all) - 1) / 5) * 5,
    hi = Math.ceil((Math.max(...all) + 1) / 5) * 5
  const x = (t: number) => 36 + (458 * (t - from)) / (to - from)
  const y = (v: number) => 16 + (152 * (hi - v)) / (hi - lo)
  const selected = p.points.find(([t]) => t === active)?.[1]
  const path = (points: Nation['points']) =>
    points.map(([t, v], i) => (points[i - 1]?.[0] + 1 === t ? 'L' : 'M') + x(t).toFixed(1) + ',' + y(v).toFixed(1)).join('')
  return (
    <div className="national-history">
      <div>
        <h3>Life expectancy at birth</h3>
        <strong>{active} · Years</strong>
      </div>
      <div className="sex-legend">
        <span>Both sexes · {selected === undefined ? '—' : years(selected)}</span>
        <span>Female · {women[active] === undefined ? '—' : years(women[active])}</span>
      </div>
      <svg
        viewBox="0 0 510 196"
        role="img"
        aria-label={p.name + ' life expectancy in years, 1960–2024. The dashed line marks ' + years(p.threshold) + ' years.'}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          setActive(
            Math.min(to, Math.max(from, Math.round(from + ((((e.clientX - box.left) * 510) / box.width - 36) / 458) * (to - from)))),
          )
        }}
        onPointerLeave={() => setActive(to)}
      >
        <rect x={x(2020) - 4} y="14" width={x(2024) - x(2020) + 8} height="154" fill="#d9eae5" />
        {[lo, lo + (hi - lo) / 2, hi].map((v) => (
          <g key={v}>
            <path d={'M36 ' + y(v) + 'H494'} stroke="#bbcfc9" strokeWidth="0.8" />
            <text x="0" y={y(v) + 4}>
              {v}
            </text>
          </g>
        ))}
        {[1960, 1980, 2000, 2024].map((t) => (
          <text key={t} x={x(t)} y="189" textAnchor="middle">
            {t}
          </text>
        ))}
        <path d={'M36 ' + y(p.threshold) + 'H494'} stroke="#b74724" strokeDasharray="6 4" strokeWidth="1.8" />
        <path d={path(observations)} stroke="#75519b" fill="none" strokeWidth="2" strokeLinejoin="round" />
        <path d={path(p.points)} stroke="#096866" fill="none" strokeWidth="2.6" strokeLinejoin="round" />
        <path d={'M' + x(active) + ' 14V168'} stroke="#113638" strokeWidth="1" opacity=".6" />
        {women[active] !== undefined && <circle cx={x(active)} cy={y(women[active])} r="3.5" fill="#75519b" stroke="white" />}
        {selected !== undefined && <circle cx={x(active)} cy={y(selected)} r="4.3" fill="#0c3535" stroke="white" />}
      </svg>
      <div className="history-legend">
        <span>2020–24 mean · {years(p.mean)}</span>
        <span>Cutoff · {years(p.threshold)}</span>
      </div>
      <details>
        <summary>Check the five baseline years</summary>
        <div className="annual-values">
          {p.life.map((v, i) => (
            <a className="link" key={i} href={p.url + '?indicator=life_expectancy&year=' + (2020 + i)}>
              {2020 + i}
              <br />
              {years(v)}
            </a>
          ))}
        </div>
        <p>Mean of the five annual estimates minus 10 years. Values shown here are rounded. The test uses the full precision.</p>
      </details>
      <details>
        <summary>Compare the World Bank and UN estimates</summary>
        {sources.length ? (
          <table>
            <thead>
              <tr>
                <th>Year</th>
                <th>World Bank</th>
                <th>UN WPP</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((r) => (
                <tr key={r.year}>
                  <td>{r.year}</td>
                  <td>{r.wdi.toFixed(3)}</td>
                  <td>{r.wpp.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No matching UN place.</p>
        )}
        <p>
          Both sexes · Years. The World Bank lists{' '}
          <a className="link" href={mortalitySource.url}>
            UN World Population Prospects
          </a>{' '}
          among its sources. Agreement cannot independently verify an estimate. In the UN’s 2024 revision, projections begin in 2024.
        </p>
        <a className="link" href="/evaluation.json">
          Underlying records ↓
        </a>
      </details>
      <a className="link" href={p.url + '?indicator=life_expectancy&year=2024'}>
        Inspect the historical series ↗
      </a>
    </div>
  )
}

export function Nations({
  places,
  measures,
  female: femaleHistory,
  paired: pairedResults,
}: {
  places: Nation[]
  measures: Measures
  female: typeof female
  paired: typeof paired.byPlace
}) {
  const lookup = useMemo(() => new Map(places.map((p) => [p.iso, p])), [places])
  const byID = useMemo(() => new Map(places.filter((p) => p.numeric).map((p) => [p.numeric, p])), [places])
  const markers = useMemo(() => markersFor({ places, mappedIDs }), [places])
  const [iso, setISO] = useState('')
  const [hover, setHover] = useState<Nation>()
  const [view, setView] = useState(-1)
  const [invalid, setInvalid] = useState(false)
  useEffect(() => {
    const restore = () => {
      const code = new URLSearchParams(location.search).get('country')?.toUpperCase()
      setInvalid(!!code && !lookup.has(code))
      setISO(code && lookup.has(code) ? code : 'FRA')
    }
    queueMicrotask(restore)
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [lookup])
  function choose(code: string) {
    setInvalid(false)
    setISO(code)
    setHover(undefined)
    if (code !== iso) window.history.pushState(null, '', '?country=' + code)
  }
  const p = lookup.get(iso) || lookup.get('FRA')!
  const match = pairedResults[p.iso]
  const value = (n: Nation) => (view < 0 ? n.median : n.answers[view].percent)
  const label = (n: Nation) => n.name + ' · ' + display(value(n))
  const controls = (area?: Nation) =>
    area
      ? {
          fill: shade(value(area)),
          onPointerEnter: () => setHover(area),
          onPointerLeave: () => setHover(undefined),
          onClick: () => choose(area.iso),
          'data-selected': area.iso === iso,
          'data-place': area.iso,
        }
      : { fill: '#e1e2db' }
  return (
    <div className="nations" aria-busy={!iso}>
      {invalid && <p role="status">Unknown country code. Showing France.</p>}
      <div className="national-main">
        <section className="national-selection">
          <select value={p.iso} aria-label="Country or territory" onChange={(e) => choose(e.target.value)}>
            {places.map((n) => (
              <option key={n.iso} value={n.iso}>
                {n.name}
              </option>
            ))}
          </select>
          <div aria-live="polite">
            <a className="national-value" href="#judgments" aria-label={label(p) + ' · See three answers'}>
              {display(value(p))} <small>↘</small>
            </a>
            <div>
              {view < 0 ? 'Median of three Astra judgments' : 'Astra · Run ' + p.answers[view].id + ' · Median ' + display(p.median)}
            </div>
            <div className="national-runs">
              {p.answers.map((a, i) => (
                <button key={a.id} onClick={() => setView(view === i ? -1 : i)} aria-pressed={i === view}>
                  Run {a.id} <strong>{display(a.percent)}</strong>
                </button>
              ))}
            </div>
            <p>
              Life expectancy at birth at or below <a href="#baseline">{years(p.threshold)} years</a> for five consecutive years in
              2027–2050.
            </p>
            {p.iso === 'CAF' && (
              <p className="national-warning">
                The 2022 value of 18.818 years lowers the cutoff. The <a href={mortalitySource.releaseNote}>UN cites crisis mortality</a>{' '}
                for a broader revision. The size of this dip remains unexplained.{' '}
                <a href="https://databank.worldbank.org/reports.aspx?country=SSA%2CCAF&series=SP.DYN.LE00.IN&source=2">
                  Check the World Bank table ↗
                </a>
              </p>
            )}
          </div>
          <nav>
            <a href={'/women/?country=' + p.iso}>Women’s lives ↗</a>
            <a href={p.url}>Country data ↗</a>
            <a href={'/?country=' + p.iso}>Fictional future ↗</a>
          </nav>
        </section>
        <div className="national-map">
          <div>
            <b>{label(hover || p)}</b>
            <select aria-label="Map estimate" value={view} onChange={(e) => setView(Number(e.target.value))}>
              <option value={-1}>Median</option>
              {p.answers.map((a, i) => (
                <option key={a.id} value={i}>
                  Run {a.id}
                </option>
              ))}
            </select>
          </div>
          <svg
            viewBox="0 0 920 410"
            role="img"
            aria-label="Subjective national estimates. The country menu provides access to every place."
            onPointerLeave={() => setHover(undefined)}
          >
            <path d={grid} fill="none" stroke="#dce3dd" strokeWidth=".8" />
            {land.map((s) => {
              const area = byID.get(s.id)
              return <path d={s.d} key={s.id} stroke="#fafaf5" strokeWidth=".9" {...controls(area)} />
            })}
            {markers.map(({ place, x, y, cx, cy }) => (
              <g key={place.iso}>
                <line x1={x} y1={y} x2={cx} y2={cy} stroke="#707d79" strokeWidth=".65" />
                <circle cx={x} cy={y} r={place.iso === iso ? 5 : 3.3} stroke="#33463e" strokeWidth=".75" {...controls(place)} />
              </g>
            ))}
          </svg>
          <div className="national-key">
            {[...bands, { label: 'No estimate', color: '#e1e2db' }].map((b) => (
              <span key={b.label}>
                <i style={{ background: b.color }} />
                {b.label}
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className="run-note">
        Switch runs to see how much the map changes. These are three answers from one model.{' '}
        <a className="link" href="#benchmark">
          Compare with history ↓
        </a>
      </p>
      <div className="national-audit" id="judgments">
        <section>
          <h2>{p.name} · Three judgments</h2>
          <p className="note">Each session highlighted one input and stated an assumption. The middle answer is {display(p.median)}.</p>
          {p.answers.map((r) => (
            <div key={r.id} className="judgment">
              <div>
                <small>Run {r.id}</small>
                <strong>{display(r.percent)}</strong>
              </div>
              <div>
                <a className="link" href={measures[r.field].url}>
                  {measures[r.field].name} · {facts(p, r.field, measures)} ↗
                </a>
                <p>{r.assumption}</p>
              </div>
            </div>
          ))}
          <details>
            <summary>All inputs for {p.name}</summary>
            {(Object.keys(measures) as (keyof Measures)[]).map((k) => (
              <div className="national-input" key={k}>
                <a href={measures[k].url} className="link">
                  {measures[k].name} ↗
                </a>
                <span>{facts(p, k, measures)}</span>
              </div>
            ))}
            <small>
              Latest available in 2020–25 except the five-year baseline. Missing values carry no weight.{' '}
              <a className="link" href="/national.json">
                Raw packet ↓
              </a>
            </small>
          </details>
        </section>
        <section id="baseline">
          <Trace key={p.iso} place={p} women={femaleHistory[p.iso]} />
          <p className="note">
            <a className="link" href={measures.life_expectancy.url}>
              World Bank · WDI ↗
            </a>{' '}
            ·{' '}
            <a href="https://data.worldbank.org/indicator/SP.DYN.LE00.FE.IN" className="link">
              Female series ↗
            </a>{' '}
            · 1960–2024. The dashed cutoff applies to both sexes combined.
          </p>
          <p>
            Using each period’s own baseline, {p.prior.count} of {p.prior.total} overlapping historical windows for {p.name} met the rule.{' '}
            {p.prior.example?.firstYear && (
              <>
                One example began in {p.prior.example.firstYear} against a {p.prior.example.end - 4}–{p.prior.example.end} mean of{' '}
                {years(p.prior.example.mean)} years.
              </>
            )}
          </p>
          <p>
            For women across all income groups, {match.both + match.femaleOnly} of {match.total} paired windows met the rule against their
            own baseline.{' '}
            <a className="link" href="#female">
              Compare the two tests ↓
            </a>
          </p>
        </section>
      </div>
    </div>
  )
}
