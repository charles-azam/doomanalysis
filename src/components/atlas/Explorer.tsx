import { useEffect, useMemo, useRef, useState } from 'react'
import { geoCentroid, geoEqualEarth, geoPath, geoGraticule } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-110m.json'
import { indicatorURL, groups, reported, type Location, type Point } from '../../atlas/format.ts'
import { accountSeries, physicalCSV, statusOf, type Physical } from '../../atlas/production.ts'
import { historyURL } from '../../atlas/country-history.ts'
import { csvForYear, rowsByYear, scaleFor, shortcuts, type Metric, type Series } from '../../atlas/explorer.ts'
import '../../styles/explorer.css'

const topology = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const surface = feature(topology, topology.objects.countries)
surface.features = surface.features.filter((s) => s.id !== '010')
const projection = geoEqualEarth().fitExtent(
  [
    [6, 7],
    [914, 403],
  ],
  surface,
)
const path = geoPath(projection).digits(1)
const land = surface.features.map((s) => ({ id: String(s.id ?? s.properties.name), name: s.properties.name, d: path(s) ?? '' }))
// Separate French Guiana from the France multipolygon for independent physical reporting.
const reportingAreas = surface.features.flatMap((s, i) => {
  if (s.id !== '250' || s.geometry.type !== 'MultiPolygon') return [land[i]]
  const pieces = s.geometry.coordinates.map((coordinates): GeoJSON.Polygon => ({ type: 'Polygon', coordinates }))
  const west = pieces.filter((p) => geoCentroid(p)[0] < -40)
  return [
    {
      ...land[i],
      d: pieces
        .filter((p) => !west.includes(p))
        .map((p) => path(p))
        .join(''),
    },
    { id: '254', name: 'French Guiana', d: west.map((p) => path(p)).join('') },
  ]
})
const grid = path(geoGraticule().step([30, 20])()) ?? ''
const number = (id: string, v: number) => reported({ id, value: v, compact: Math.abs(v) >= 10000 })
function Trace({ points, year, id }: { points: Point[]; year: number; id: string }) {
  if (points.length < 2) return null
  const first = points[0][0],
    last = points[points.length - 1][0],
    lo = Math.min(...points.map((p) => p[1])),
    hi = Math.max(...points.map((p) => p[1]))
  const xy = points.map(([y, val]) => [
    +(5 + (270 * (y - first)) / (last - first)).toFixed(2),
    hi === lo ? 32 : +(60 - (54 * (val - lo)) / (hi - lo)).toFixed(2),
  ])
  const line = xy.map((p, i) => (points[i - 1]?.[0] + 1 === points[i][0] ? 'L' : 'M') + p.join(',')).join('')
  const selected = xy[points.findIndex((p) => p[0] === year)]
  return (
    <div className="chronograph">
      <svg viewBox="0 0 280 66" aria-hidden="true">
        <path d="M5 6H275M5 33H275M5 60H275" stroke="#dbe1da" strokeDasharray="3 3" />
        <path d={line} fill="none" stroke="#0a726c" strokeWidth="2" />
        {xy.map(([x, y], i) => points[i - 1]?.[0] + 1 !== points[i][0] && <circle key={i} cx={x} cy={y} r={1.7} fill="#0a726c" />)}
        {selected && (
          <>
            <path d={'M' + selected[0] + ' 2V64'} stroke="#a04520" opacity=".45" />
            <circle cx={selected[0]} cy={selected[1]} r="4" fill="#a04520" />
          </>
        )}
      </svg>
      <div>
        <span>
          {first} · {reported({ id, value: points[0][1], compact: true })}
        </span>
        <span>
          {reported({ id, value: points.at(-1)![1], compact: true })} · {last}
        </span>
      </div>
    </div>
  )
}
type Props = { catalog: Metric[]; places: Location[]; initial: Series; physical?: Physical }
export default function Explorer({ catalog, places, initial, physical }: Props) {
  const start = physical ? catalog[0] : catalog.find((i) => i.id === 'life_expectancy')!
  const quick = physical ? catalog.slice(0, 4).map((m) => [m.id, m.name]) : shortcuts
  const [layer, setLayer] = useState({ metric: start, series: initial })
  const { metric, series } = layer
  const [requested, setRequested] = useState('')
  const [failed, setFailed] = useState(false)
  const [focus, setFocus] = useState('WLD')
  const [hover, setHover] = useState('')
  const [year, setYear] = useState(start.year)
  const [playing, setPlaying] = useState(false)
  const [low, setLow] = useState(false)
  const [zoom, setZoom] = useState(false)
  const request = useRef(0)
  const mapBox = useRef<HTMLDivElement>(null)
  const { id, unit } = metric
  const shapes = physical ? reportingAreas : land
  const mappedIDs = useMemo(() => new Set(shapes.map((s) => s.id)), [shapes])
  const lookup = useMemo(() => new Map(places.map((p) => [p.numeric, p])), [places])
  const markers = useMemo(() => {
    const points: { place: Location; x: number; y: number; cx: number; cy: number }[] = []
    for (const place of places) {
      if (!place.point || (place.numeric && mappedIDs.has(place.numeric))) continue
      const center = projection(place.point)
      if (!center) continue
      const [cx, cy] = center
      let x = cx,
        y = cy
      // Separate neighbours in screen space while retaining their geographic anchors.
      for (let step = 1; step < 150 && points.some((p) => Math.hypot(x - p.x, y - p.y) < 7.2); step++) {
        x = cx + Math.cos(step * 2.4) * 3 * Math.sqrt(step)
        y = cy + Math.sin(step * 2.4) * 3 * Math.sqrt(step)
      }
      points.push({ place, x, y, cx, cy })
    }
    return points
  }, [places, mappedIDs])
  const byYear = useMemo(() => rowsByYear({ series, places }), [series, places])
  const years = useMemo(() => [...byYear.keys()].sort((a, b) => a - b), [byYear])
  const reference = byYear.has(metric.year) ? metric.year : years.at(-1)!
  const { colors, shade, breaks, kind } = useMemo(
    () => scaleFor({ values: byYear.get(reference)!.map((r) => r.value) }),
    [byYear, reference],
  )
  const rows = byYear.get(year) ?? []
  const values = new Map(rows.map((r) => [r.iso, r.value]))
  const active = places.find((p) => p.iso === (hover || focus))
  const selected = active?.iso ?? 'WLD'
  const points = series[selected] ?? []
  const current = points.find((p) => p[0] === year)
  const annual = physical?.annual
  const inspected = places.find((p) => p.iso === focus)
  const reading = annual?.[focus]?.find((r) => r.year === year)
  const page = annual ? '#annual' : physical ? '#list' : indicatorURL(id)
  const record = physical?.entries[selected]
  const status = record && record.year === year && current ? statusOf({ row: record, id }) : ''
  function selectPlace(iso: string) {
    setFocus(iso)
    setHover('')
    setPlaying(false)
    const params = new URLSearchParams(location.search)
    if (iso === 'WLD') params.delete('place')
    else params.set('place', iso)
    params.set('year', String(year))
    params.set('metric', id)
    history.replaceState(null, '', '?' + params + location.hash)
  }
  const url = (p: Location) =>
    annual ? '#annual' : physical ? (physical.entries[p.iso] ? '#' + p.iso : p.url) : p.url + '?indicator=' + id + '&year=' + year
  function remember(next: string, y: number) {
    const params = new URLSearchParams(location.search)
    params.set('metric', next)
    params.set('year', String(y))
    history.replaceState(null, '', '?' + params.toString() + location.hash)
  }
  async function load(next: string, y?: number) {
    const m = catalog.find((item) => item.id === next)
    if (!m) return
    const token = ++request.current
    setRequested(next)
    setFailed(false)
    setPlaying(false)
    try {
      const data: Series =
        next === start.id
          ? initial
          : physical
            ? accountSeries({ entries: physical.entries, annual, id: next })
            : await fetch(historyURL({ id: next })).then((res) => {
                if (!res.ok) throw Error()
                return res.json()
              })
      if (token !== request.current) return
      const rows = rowsByYear({ series: data, places })
      if (!rows.size) throw Error()
      const at = y && rows.has(y) ? y : rows.has(m.year) ? m.year : Math.max(...rows.keys())
      setLayer({ metric: m, series: data })
      setYear(at)
      setHover('')
      setRequested('')
      remember(next, at)
    } catch {
      if (token === request.current) {
        setFailed(true)
        setRequested('')
      }
    }
  }
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const next = params.get('metric')
    const country = params.get('place')
    if (country && places.some((p) => p.iso === country)) queueMicrotask(() => setFocus(country))
    if (next)
      queueMicrotask(() => {
        void load(next, Number(params.get('year')))
      })
    // Hydrate a bookmarked map once. Subsequent choices update this entry in place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const index = years.indexOf(year)
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => {
      const to = years[index + 1]
      if (!to) {
        setPlaying(false)
        return
      }
      setYear(to)
      remember(id, to)
      if (to === years.at(-1)) setPlaying(false)
    }, 360)
    return () => clearTimeout(timer)
  }, [playing, years, index, id])
  function go(y: number) {
    setPlaying(false)
    setYear(y)
    remember(id, y)
  }
  function download() {
    const data = physical ? physicalCSV(physical) : csvForYear({ id, unit, year, places, series, source: metric.source })
    const a = document.createElement('a')
    a.download = physical ? physical.account.id + '-accounts.csv' : id + '-' + year + '.csv'
    a.href = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <div className="explorer">
      <div className="map-menu">
        <div>
          {quick.map(([key, label]) => (
            <button key={key} aria-pressed={key === id} onClick={() => load(key)}>
              {label}
            </button>
          ))}
        </div>
        <select
          aria-label={physical ? 'Measure in this account' : 'All map indicators'}
          value={requested || id}
          onChange={(ev) => load(ev.target.value)}
        >
          {Object.entries(groups).map(([group, label]) => (
            <optgroup key={group} label={label}>
              {catalog
                .filter((item) => item.group === group)
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>
      {failed && <p role="alert">Couldn’t load that indicator. Select it again to retry.</p>}
      <div className="world-panel">
        <section className="wall-map" aria-busy={!!requested}>
          <div className="map-title">
            <h2>
              <a href={page}>{metric.name} ↗</a>
            </h2>
            <button
              className="map-zoom"
              onClick={() => {
                setZoom(!zoom)
                requestAnimationFrame(() => {
                  const box = mapBox.current
                  if (box) {
                    box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2
                    box.scrollTop = (box.scrollHeight - box.clientHeight) / 2
                  }
                })
              }}
            >
              {zoom ? '− Fit world' : '+ Zoom'}
            </button>
          </div>
          <div className="map-readout" aria-live="polite">
            {requested
              ? 'Loading…'
              : hover || focus !== 'WLD'
                ? (active?.name ?? 'World') + ' · ' + (current ? number(id, current[1]) + ' ' + unit : 'No data') + ' · ' + year
                : unit + ' · ' + year + ' · Select a country'}
          </div>
          <div ref={mapBox} className="earth-window" data-zoom={zoom}>
            <svg
              viewBox="0 0 920 410"
              className="earth"
              role="group"
              aria-label={metric.name + ' in ' + year}
              onMouseLeave={() => setHover('')}
            >
              <defs>
                <pattern id="missing-land" width="5" height="5" patternUnits="userSpaceOnUse">
                  <rect width="5" height="5" fill="#e1e4dc" />
                  <path d="M0 5L5 0" stroke="#bfc6bb" />
                </pattern>
              </defs>
              <path d={grid} fill="none" stroke="#dfe4dc" strokeWidth=".6" />
              {shapes.map(({ id: code, d, name }, i) => {
                const p = lookup.get(code)
                const v = p && values.get(p.iso)
                const label = (p?.name ?? name) + ' · ' + (v === undefined ? 'No data' : number(id, v) + ' ' + unit)
                const country = (
                  <path
                    d={d}
                    fill={v === undefined ? 'url(#missing-land)' : shade(v)}
                    stroke="#fdfcf8"
                    strokeWidth=".65"
                    strokeLinejoin="round"
                  />
                )
                return p ? (
                  <a
                    key={i}
                    href={url(p)}
                    onClick={annual ? () => selectPlace(p.iso) : undefined}
                    tabIndex={-1}
                    aria-label={label}
                    onMouseEnter={() => setHover(p.iso)}
                  >
                    {country}
                  </a>
                ) : (
                  <g key={i} onMouseEnter={() => setHover('')}>
                    {country}
                  </g>
                )
              })}
              <g stroke="#75847c" strokeWidth=".7" pointerEvents="none">
                {markers.map(({ place, x, y, cx, cy }) => x !== cx && <line key={place.iso} x1={x} y1={y} x2={cx} y2={cy} />)}
              </g>
              {markers.map(({ place, x, y }) => {
                const v = values.get(place.iso)
                const picked = active?.iso === place.iso
                return (
                  <a
                    key={place.iso}
                    href={url(place)}
                    onClick={annual ? () => selectPlace(place.iso) : undefined}
                    tabIndex={-1}
                    aria-label={place.name + ' · ' + (v === undefined ? 'No data' : number(id, v) + ' ' + unit)}
                    onMouseEnter={() => setHover(place.iso)}
                  >
                    <circle
                      cx={x}
                      cy={y}
                      r={picked ? 4 : 3.1}
                      stroke={picked ? '#152f30' : '#fff'}
                      strokeWidth={picked ? 1.7 : 1}
                      fill={v === undefined ? 'url(#missing-land)' : shade(v)}
                    />
                  </a>
                )
              })}
              {active?.numeric && (
                <path
                  d={shapes.find((s) => s.id === active.numeric)?.d}
                  stroke="#152f30"
                  strokeWidth="1.7"
                  fill="none"
                  pointerEvents="none"
                />
              )}
            </svg>
          </div>
          <div className="map-key">
            <div className="map-swatches" title={kind + ' · ' + reference + ' reference year, fixed across time'}>
              {colors.map((c, i) => (
                <span key={i}>
                  <i style={{ background: c }} />
                  {colors.length === 1 ? 'All' : i ? '≥' + number(id, breaks[i - 1]) : '<' + number(id, breaks[0])}
                </span>
              ))}
            </div>
            <span className="map-missing">No data</span>
          </div>
          {physical && !annual ? (
            <div className="snapshot-years">
              Snapshot year{' '}
              {years.map((y) => (
                <button key={y} aria-pressed={year === y} onClick={() => go(y)}>
                  {y} · {byYear.get(y)!.length} {byYear.get(y)!.length === 1 ? 'place' : 'places'}
                </button>
              ))}
            </div>
          ) : (
            <div className="timeline">
              <button
                disabled={years.length < 2}
                onClick={() => {
                  if (index === years.length - 1) go(years[0])
                  setPlaying(!playing)
                }}
                aria-label={playing ? 'Pause timeline' : 'Play timeline'}
              >
                {playing ? 'Ⅱ' : '▶'}
              </button>
              <small>{years[0]}</small>
              <input
                type="range"
                min={0}
                step={1}
                max={years.length - 1}
                disabled={years.length < 2}
                aria-label="Map year"
                aria-valuetext={String(year)}
                value={index}
                onChange={(ev) => go(years[Number(ev.target.value)])}
              />
              <button className="year-end" onClick={() => go(years.at(-1)!)}>
                {years.at(-1)}
              </button>
              <strong>{year}</strong>
            </div>
          )}
        </section>
        <aside className="world-aside">
          <select
            value={focus}
            onChange={(e) => {
              selectPlace(e.target.value)
            }}
            aria-label="Country to inspect"
          >
            <option value="WLD">World</option>
            {places.map((p) => (
              <option key={p.iso} value={p.iso}>
                {p.name}
              </option>
            ))}
          </select>
          <div className="reading">
            <a href={active ? url(active) : page} onClick={annual ? () => setPlaying(false) : undefined}>
              {active?.name ?? 'World'} · {year} ↗
            </a>
            <div>
              {current ? (
                <>
                  <strong>{number(id, current[1])}</strong> <span>{unit}</span>
                </>
              ) : (
                'No data for this year'
              )}
            </div>
          </div>
          {status && <small>{status}</small>}
          <Trace points={points} year={year} id={id} />
          <div className="rankHead">
            <span>
              {rows.length} places · {rows.filter((p) => p.point || (p.numeric && mappedIDs.has(p.numeric))).length} mapped
            </span>
            <button onClick={() => setLow(!low)}>{low ? 'Lowest first ↑' : 'Highest first ↓'}</button>
          </div>
          <div className="map-ranking" key={id + low} tabIndex={0} aria-label="Countries with data, ordered by value">
            {(low ? rows.slice().reverse() : rows).map((p) => (
              <a
                key={p.iso}
                href={url(p)}
                onClick={annual ? () => selectPlace(p.iso) : undefined}
                onMouseEnter={() => setHover(p.iso)}
                onMouseLeave={() => setHover('')}
              >
                <i style={{ background: shade(p.value) }} />
                <span>{p.name}</span>
                <b>{number(id, p.value)}</b>
              </a>
            ))}
          </div>
        </aside>
      </div>
      <div className="map-credit">
        {id === 'net_migration' && year >= 2024 && <span>2024 onward · UN projection period</span>}
        <a href={physical ? physical.account.url : page}>{metric.source} · Source ↗</a>
        <a href={physical ? '/method/#physical' : page + '#comparison'}>
          {id === 'undernourishment' ? '≤2.5% floor · ' : ''}
          {kind} · {reference} scale
        </a>
        <a href={physical ? '#list' : '/coverage/?indicator=' + id}>{physical ? 'Place records' : 'All years & gaps'} →</a>
        <button onClick={download}>{physical ? 'All account values' : 'Download ' + year} CSV ↓</button>
      </div>
      {annual && physical && (
        <section id="annual" className="annual-account">
          <div className="between">
            <h3>
              {inspected?.name ?? 'World'} · {year}
            </h3>
            {inspected && (
              <a href={inspected.url} className="action">
                Country profile →
              </a>
            )}
          </div>
          {reading ? (
            <div className="annual-fields">
              {physical.account.terms.map((t) => {
                const value = reading.values[t.id]
                return (
                  <button key={t.id} aria-pressed={t.id === id} onClick={() => load(t.id, year)} disabled={value == null}>
                    <small>{t.name}</small>
                    {value == null ? '—' : reported({ id: t.id, value }) + ' ' + (t.unit ?? physical.account.unit)}
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="note">No complete generation and demand record here in {year}.</p>
          )}
        </section>
      )}
    </div>
  )
}
