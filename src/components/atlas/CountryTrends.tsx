import { useEffect, useState, useSyncExternalStore } from 'react'
import { countryPlot, defaultComparison, historyCSV, historyURL } from '../../atlas/country-history.ts'
import { groups, indicatorURL, isWaterShare, pathData, reported, short, type Indicator, type Point } from '../../atlas/format.ts'
import '../../styles/country-trends.css'

type Measure = Pick<Indicator, 'id' | 'name' | 'group' | 'unit' | 'url' | 'source' | 'code'> & { available: boolean; release: string }
type Place = { iso: string; name: string }
type Series = Record<string, Point[]>
type Props = {
  home: Place
  places: Place[]
  measures: Measure[]
  initial: Record<string, Series>
}

function subscribe(listener: () => void) {
  window.addEventListener('popstate', listener)
  return () => window.removeEventListener('popstate', listener)
}

export function CountryTrends({ home, places, measures, initial }: Props) {
  const search = useSyncExternalStore(subscribe, () => location.search, () => '')
  const params = new URLSearchParams(search)
  const requested = params.get('indicator')
  const measure = measures.find((m) => m.id === requested) ?? measures.find((m) => m.id === Object.keys(initial)[0])!
  const { id } = measure
  const date = params.get('year') ?? ''
  const year = /^\d{4}$/.test(date) ? Number(date) : 0
  const compare = params.get('compare') ?? defaultComparison(measure)
  const peer = places.find((p) => p.iso === compare)
  function change({ key, value }: { key: string; value: string }) {
    params.set(key, value)
    if (key === 'indicator') params.delete('year')
    history.replaceState(history.state, '', '?' + params)
    window.dispatchEvent(new Event('popstate'))
  }

  return (
    <section className="country-trends" aria-label="Country trends">
      <div className="ct-quick">
        {Object.entries(initial).map(([key, data]) => {
          const item = measures.find((m) => m.id === key)!
          const points = data[home.iso]
          const [year, value] = points.at(-1)!
          const { d, xy } = pathData({ points, width: 72, height: 28 })
          return (
            <button type="button" key={key} aria-pressed={key === id} onClick={() => change({ key: 'indicator', value: key })}>
              <span>{item.name}<small>{item.unit} · {year}</small></span>
              <svg viewBox="0 0 72 28" aria-hidden="true">
                <path d={d} stroke="currentColor" fill="none" strokeWidth="1.6" />
                {xy.map(([x, y], i) => points[i - 1]?.[0] !== points[i][0] - 1 &&
                  <circle key={i} cx={x} cy={y} r={1.6} fill="currentColor" />)}
              </svg>
              <b>{short(value)}</b>
            </button>
          )
        })}
      </div>
      <div className="ct-panel">
        <div className="ct-controls">
          <label>Indicator
            <select value={id} onChange={(e) => change({ key: 'indicator', value: e.target.value })}>
              {Object.entries(groups).map(([key, name]) => {
                const items = measures.filter((m) => m.group === key)
                return items.length > 0 && (
                  <optgroup key={key} label={name}>
                    {items.map((m) => <option key={m.id} value={m.id}>{m.name}{!m.available && ' · No data'}</option>)}
                  </optgroup>
                )
              })}
            </select>
          </label>
          <label>Compare with
            <select value={peer?.iso ?? ''} onChange={(e) => change({ key: 'compare', value: e.target.value })}>
              <option value="">No comparison</option>
              {places.map((p) => <option key={p.iso} value={p.iso}>{p.name}</option>)}
            </select>
          </label>
        </div>
        {requested && requested !== id && <p className="note">The requested indicator is unavailable for {home.name}.</p>}
        {measure.available ? (
          <Comparison key={id} home={home} peer={peer} measure={measure} seed={initial[id]} year={year} />
        ) : (
          <>
            <p className="ct-loading">No observations for {home.name} in this release.</p>
            <Links iso={home.iso} measure={measure} year={year} />
          </>
        )}
      </div>
    </section>
  )
}

function Links({ iso, measure, year, download }: { iso: string; measure: Measure; year: number; download?: () => void }) {
  return (
    <div className="between ct-links">
      {measure.available
        ? <a className="action" href={'#' + measure.id}>Data & definition ↓</a>
        : <a className="action" href={indicatorURL(measure.id)}>Global coverage →</a>}
      {download && <button className="link" onClick={download}>History CSV ↓</button>}
      <a className="link" href={measure.url}>World Bank ↗</a>
      <a className="action" href={'/atlas/?metric=' + measure.id + '&place=' + iso + (Number.isInteger(year) && year ? '&year=' + year : '')}>World map →</a>
    </div>
  )
}

type ChartProps = { home: Place; peer?: Place; measure: Measure; year: number }

function Comparison({ home, peer, measure, seed, year }: ChartProps & { seed?: Series }) {
  const { id } = measure
  const [loaded, setLoaded] = useState<Series>()
  const [failed, setFailed] = useState(false)
  const pending = !loaded && (!seed || (peer && !seed[peer.iso]))
  useEffect(() => {
    if (!pending || failed) return
    const controller = new AbortController()
    fetch(historyURL({ id }), { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error()
        return r.json() as Promise<Series>
      })
      .then(setLoaded)
      .catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [id, pending, failed])
  if (pending) return (
    <>
      <div role="status" className="ct-loading">
        {failed ? <button className="link" onClick={() => setFailed(false)}>Could not load history. Retry</button> : 'Loading history…'}
      </div>
      <Links iso={home.iso} measure={measure} year={year} />
    </>
  )
  const series = loaded ?? seed!
  return <Plot key={(peer?.iso ?? '') + year} home={home} peer={peer} measure={measure} series={series} year={year} />
}

function Plot({ home, peer, measure, series, year: requestedYear }: ChartProps & { series: Series }) {
  const { id, unit } = measure
  const plot = countryPlot({ home: series[home.iso] ?? [], peer: peer ? series[peer.iso] ?? [] : [] })
  const [selected, setSelected] = useState<number>()
  if (!plot || !series[home.iso]) return (
    <>
      <p className="ct-loading">No usable values for {home.name}. See the source table below.</p>
      <Links iso={home.iso} measure={measure} year={requestedYear} />
    </>
  )
  const inRange = Number.isInteger(requestedYear) && requestedYear >= plot.from && requestedYear <= plot.to
  const year = selected ?? (inRange ? requestedYear : plot.latest)
  const traces = (peer ? [home, peer] : [home]).map(({ iso, name }) => {
    const points = series[iso] ?? []
    const value = points.find(([y]) => y === year)?.[1]
    return { iso, name, points, value, reading: value === undefined ? '—' : reported({ id, value }) }
  })
  function download() {
    const data = historyCSV({ measure, traces })
    const anchor = document.createElement('a')
    anchor.download = traces.map((trace) => trace.iso).join('-') + '-' + id + '.csv'
    anchor.href = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }))
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(anchor.href), 1000)
  }
  const readout = traces.map((t) => t.name + ' ' + (t.value === undefined ? 'no data' : t.reading + ' ' + unit)).join(', ')
  const inspect = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const fraction = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    setSelected(Math.round(plot.from + fraction * (plot.to - plot.from)))
  }
  return (
    <>
      <div className="ct-full-name">{measure.name}</div>
      <div className="ct-legend">
        <b>{year}</b>
        {traces.map((t) => (
          <span key={t.iso} className={t.iso === home.iso ? 'ct-home' : 'ct-peer'}>{t.name} <strong>{t.reading}</strong></span>
        ))}
        <span>{unit}</span>
      </div>
      <div className="ct-chart" role="slider" tabIndex={0} aria-label={measure.name + ', year'}
        aria-valuemin={plot.from} aria-valuemax={plot.to} aria-valuenow={year} aria-valuetext={year + ', ' + readout}
        onPointerMove={inspect} onPointerDown={inspect}
        onKeyDown={(e) => {
          const keys: Record<string, number> = {
            ArrowLeft: year - 1, ArrowDown: year - 1, ArrowRight: year + 1, ArrowUp: year + 1, Home: plot.from, End: plot.to,
          }
          if (keys[e.key] === undefined) return
          e.preventDefault()
          setSelected(Math.min(plot.to, Math.max(plot.from, keys[e.key])))
        }}>
        {plot.ticks.map((value) => (
          <div className="ct-grid" data-zero={value === 0} key={value} style={{ top: plot.y(value) + '%' }}>
            <span>{value.toLocaleString('en-US', { notation: 'compact', maximumSignificantDigits: 5 })}</span>
          </div>
        ))}
        {plot.labels.map((y) => <span className="ct-year" key={y} style={{ left: plot.x(y) + '%' }}>{y}</span>)}
        <div className="ct-cursor" style={{ left: plot.x(year) + '%' }} />
        {traces.map(({ iso, points, value }) => (
          <div key={iso} className={iso === home.iso ? 'ct-home' : 'ct-peer'}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d={plot.line({ points })} fill="none" stroke="currentColor" strokeWidth={iso === home.iso ? 2.8 : 2}
                strokeDasharray={iso === home.iso ? undefined : '6 4'} vectorEffect="non-scaling-stroke" />
            </svg>
            {points.map(([y, v], i) => points[i - 1]?.[0] !== y - 1 && points[i + 1]?.[0] !== y + 1 &&
              <i key={y} className="ct-dot" style={{ left: plot.x(y) + '%', top: plot.y(v) + '%' }} />)}
            {value !== undefined && <i className="ct-dot ct-active" style={{ left: plot.x(year) + '%', top: plot.y(value) + '%' }} />}
          </div>
        ))}
      </div>
      <div className="note">
        {Boolean(requestedYear) && !inRange && 'No data for ' + requestedYear + ' · '}
        {peer && (!series[peer.iso] ? 'No data for ' + peer.name : plot.common + (plot.common === 1 ? ' shared year' : ' shared years'))}
        {peer && ' · '}Gaps show missing years · Point, tap or use ← →
        {id === 'net_migration' && ' · 2024 onward falls in the UN projection period'}
        {id === 'undernourishment' && ' · Values ≤2.5% plotted at 2.5%'}
        {isWaterShare(id) && ' · Shares outside 0–100% omitted'}
      </div>
      <Links iso={home.iso} measure={measure} year={year} download={download} />
    </>
  )
}
