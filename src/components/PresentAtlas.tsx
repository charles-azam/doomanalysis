import { statisticLink } from '../model/atlas-connections.ts'
import { AtlasFinder } from './AtlasFinder.tsx'
import { AtlasMenu } from './AtlasMenu.tsx'
import { useRanking } from './useRanking.tsx'
import { useState, useEffect, useRef, useMemo } from 'react'
import observations from '../data/atlas/observations.json'
import {
  firstYear,
  lastYear,
  metrics,
  indicators,
  sourceFor,
  type Economy,
  type Series,
} from '../data/atlas/metrics.ts'
import supplement from '../data/atlas/totals.json'
import { measurement, withTotals, pairedRate, type Supplement } from '../model/atlas-units.ts'
import { mapScale } from '../model/map-scale.ts'
import {
  atlasDestination,
  atlasLink,
  displayEconomy,
  ranked,
  referenceYear,
  latest,
  amount,
  years,
  matchName,
} from '../model/atlas-present.ts'
import { IndicatorHistory } from './IndicatorHistory.tsx'
import { AtlasMap } from './AtlasMap.tsx'

const inputs = supplement.values as unknown as Supplement
const rows = (observations.rows as unknown as Economy[]).map((row) =>
  withTotals({ row: displayEconomy(row), extra: inputs[row.id] }),
)
const globalSeries: Record<string, Series> = { ...observations.world }
for (const [key, values] of Object.entries(inputs.WLD)) globalSeries[key] ??= values.slice(1)
const byId = new Map(rows.map((r) => [r.id, r]))
const defaultCode = 'NY.GDP.MKTP.CD'
const available = (code: string) => years.filter((_, i) => rows.some((r) => r.series[code]?.[i] != null))
const units = (unit: string) => (unit === 'USD' ? 'current US$' : unit)

function CountryPicker({
  id,
  label,
  pick,
  optional = false,
  omit,
}: {
  id: string
  label: string
  pick: (id: string) => void
  optional?: boolean
  omit?: string
}) {
  return (
    <label>
      {label}{' '}
      <select aria-label={label || 'Selected country'} value={id} onChange={(e) => pick(e.target.value)}>
        {optional && <option value="">None</option>}
        {rows
          .filter((r) => r.id !== omit)
          .map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
      </select>
    </label>
  )
}

function Spark({ series, unit }: { series?: Series; unit: string }) {
  const values = series?.filter((v): v is number => v != null) ?? []
  if (!series || values.length < 2) return <span />
  const low = Math.min(...values),
    range = Math.max(...values) - low
  const y = (n: number) => (range ? 19 - ((n - low) * 16) / range : 11)
  return (
    <svg viewBox="0 0 84 22" className="spark" role="img" aria-label="Annual trend">
      <title>{series.map((v, i) => years[i] + ' · ' + amount({ value: v, unit })).join('\n')}</title>
      {series.map((v, i) => {
        if (v == null) return null
        const prior = series[i - 1]
        return (
          <g key={i}>
            {prior != null && (
              <line x1={8 * i - 6} x2={8 * i + 2} y1={y(prior)} y2={y(v)} stroke="currentColor" strokeWidth="1.45" />
            )}
            <circle cx={8 * i + 2} cy={y(v)} r="1.35" fill="currentColor" />
          </g>
        )
      })}
    </svg>
  )
}

function readSelection() {
  const url = new URL(location.href)
  const metric = metrics.find(([id]) => id === url.searchParams.get('metric'))?.[0] ?? defaultCode
  const total = url.searchParams.get('units') === 'absolute' || !!pairedRate(metric)
  const { code } = measurement({ metric, total })
  const { id, map } = atlasDestination({ url, places: byId })
  const compare = url.searchParams.get('compare') ?? ''
  const year = Number(url.searchParams.get('year'))
  return {
    metric,
    total,
    id,
    map,
    compare: byId.has(compare) && compare !== id ? compare : '',
    year: available(code).includes(year) ? year : referenceYear({ rows, code }),
  }
}

export function PresentAtlas() {
  const [view, setView] = useState({
    metric: defaultCode,
    total: false,
    map: true,
    id: '',
    compare: '',
    year: referenceYear({ rows, code: defaultCode }),
  })
  const [query, setQuery] = useState('')
  const [peek, setPeek] = useState('')
  const results = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    function read() {
      const url = new URL(location.href)
      if (
        ['#trade', '#economy', '#products'].includes(url.hash) ||
        (url.searchParams.has('partner') && !url.searchParams.has('view'))
      ) {
        url.pathname = '/economy/'
        location.replace(url)
        return
      }
      setView(readSelection())
      if (url.hash === '#profile') requestAnimationFrame(() => document.getElementById('profile')?.scrollIntoView())
      setPeek('')
      setQuery('')
    }
    read()

    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [])
  const { metric, total, id, year, compare, map } = view
  // A given value keeps its colour as the reader moves through time.
  const { code, title, unit, source, rate, rateUnit, pair, active, scale } = useMemo(() => {
    const measure = measurement({ metric, total })
    const scale = mapScale({
      values: rows.flatMap((row) => row.series[measure.code] ?? []).filter((v): v is number => v != null),
      unit: units(measure.unit),
    })
    return { ...measure, scale }
  }, [metric, total])
  const country = map ? undefined : byId.get(id)
  useEffect(() => {
    document.title = (country?.name ?? 'World atlas') + ' · Doom Analysis'
    // The global Economy link should continue from the same country as the profile link.
    for (const link of document.querySelectorAll<HTMLAnchorElement>('header nav a[href^="/economy/"]'))
      link.href = '/economy/' + (id ? '?country=' + id : '')
  }, [country, id])
  function toTop() {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }
  function change(update: Partial<typeof view>) {
    const next = { ...view, ...update }
    if (!next.id || next.id === next.compare) next.compare = ''
    setView(next)
    setQuery('')
    const url = atlasLink({ url: new URL(location.href), id: next.id, map: next.map })
    url.searchParams.delete('partner')
    url.searchParams.set('metric', next.metric)
    if (next.total) url.searchParams.set('units', 'absolute')
    else url.searchParams.delete('units')
    url.searchParams.set('year', String(next.year))
    if (next.compare) url.searchParams.set('compare', next.compare)
    else url.searchParams.delete('compare')
    url.searchParams.delete('product')
    if (next.id !== view.id || next.map !== view.map) {
      setPeek('')
      history.pushState(null, '', url)
      requestAnimationFrame(toTop)
    } else history.replaceState(null, '', url)
  }
  const other = byId.get(compare)
  const related = country && statisticLink({ id, rate, code, year, other })

  const rank = useRanking()
  const ranks = ranked({ rows, code, year })

  const marks = rows.map((r) => {
    const value = r.series[code]?.[year - firstYear] ?? undefined
    const index = ranks.findIndex((row) => row.id === r.id)
    return {
      ...r,
      value,
      label: amount({ value, unit }),
      detail: index < 0 ? 'No data · ' + year : '#' + (index + 1) + ' of ' + ranks.length + ' · ' + year,
    }
  })
  const peak = Math.max(...ranks.map((r) => Math.abs(r.value)))
  // Some totals already have their own entry in the original indicator list.
  const selectedOption = metrics.some(([key]) => key === code) ? code : metric
  const selectMetric = (metric: string, when?: number) => {
    const directCode = measurement({ metric, total: true }).active?.code
    const hasSeparateTotal = metrics.some(([key]) => key === directCode)
    const absolute = !!pairedRate(metric) || (total && !hasSeparateTotal)
    const next = measurement({ metric, total: absolute })
    change({ metric, total: absolute, year: when ?? referenceYear({ rows, code: next.code }) })
    if (!map) requestAnimationFrame(toTop)
  }
  const pick = (key: string) => change({ id: key, map: false })
  const matches = rows.filter((row) => matchName({ row, text: query }))
  const show = new Set(matches.map((r) => r.id))
  const pinned = byId.get(id)

  const additive =
    (!!active && !active.compute && !['BN.CAB.XOKA.CD', 'BX.KLT.DINV.CD.WD'].includes(code)) ||
    ['NY.GDP.MKTP.CD', 'SP.POP.TOTL', 'AG.PRD.CREL.MT', 'AG.LND.TOTL.K2', 'IS.AIR.PSGR', 'IS.SHP.GOOD.TU'].includes(
      code,
    )
  const world = additive ? globalSeries[code]?.[year - firstYear] : null
  function switchUnit(total: boolean) {
    const next = measurement({ metric: rate, total })
    const when = available(next.code).includes(year) ? year : referenceYear({ rows, code: next.code })
    change({ metric: rate, total, year: when })
  }
  const choice = pair && (
    <div role="group" aria-label="Display units" className="atlas-units">
      <button type="button" aria-pressed={!total} onClick={() => switchUnit(false)}>
        {rateUnit}
      </button>
      <button type="button" aria-pressed={total} onClick={() => switchUnit(true)}>
        {pair.unit === 'USD' ? 'US$' : pair.unit}
      </button>
    </div>
  )
  const method = active?.formula && (
    <div className="unit-method">
      <span>Calculated · {active.formula}</span>
      {[...new Set(active.inputs?.map((k) => k.replace(/^prior:/, '')))].map((k, i) => {
        const label = metrics.find(([key]) => key === k)?.[1] ?? (supplement.names as Record<string, string>)[k]
        return (
          <a key={k} href={sourceFor({ code: k, iso2: country?.iso2 })} title={label}>
            {label || 'Input ' + (i + 1)} ↗
          </a>
        )
      })}
    </div>
  )
  return (
    <div id="atlas" className="present">
      <div hidden={!map} className={'atlas-overview' + (query.trim() ? ' searching' : '')}>
        <div className="atlas-heading">
          <div className="atlas-place">
            <h1 ref={map ? heading : null} tabIndex={-1}>
              World atlas
            </h1>
            <AtlasMenu active="world" id={id} year={year} short />
            {map && <AtlasFinder section="world" id={id} countries={rows} />}
            {pinned && !query.trim() && (
              <button className="pinned-country" type="button" onClick={() => pick(id)}>
                {pinned.name} →
              </button>
            )}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPeek('')
            }}
            aria-label="Find a country"
            aria-controls="world-ranking"
            placeholder="Find a country or territory"
            enterKeyHint="go"
            onKeyDown={(e) => {
              const first = results.current?.querySelector('button')
              if (e.key === 'ArrowDown' && first) {
                e.preventDefault()
                first.focus()
              }
              if (e.key === 'Enter' && query.trim() && !e.nativeEvent.isComposing) {
                const exact = matches.find((r) =>
                  [r.name, r.id, r.iso2].some((v) => v.toLowerCase() === query.trim().toLowerCase()),
                )
                if (exact) pick(exact.id)
                else first?.click()
              }
            }}
          />
        </div>
        <div className="atlas-meta sub">
          <span>
            {rows.length} countries & territories · {metrics.length} indicators · {firstYear}–{lastYear}
          </span>
          <span>
            <a href={'/economy/' + (id ? '?country=' + id : '')}>Economy & trade →</a> &emsp;{' '}
            <a href="/country-futures/">Country futures →</a>
          </span>
        </div>
        <div className="toolbar">
          <select aria-label="Map indicator" value={selectedOption} onChange={(e) => selectMetric(e.target.value)}>
            {Object.entries(indicators).map(([group, list]) => (
              <optgroup key={group} label={group}>
                {list.map(([k, label]) => (
                  <option key={k} value={k}>
                    {k === selectedOption && !pairedRate(k) ? title : label}
                    {group === 'Goods exports' ? ' · exports' : group === 'Goods imports' ? ' · imports' : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <select aria-label="Observation year" value={year} onChange={(e) => change({ year: Number(e.target.value) })}>
            {available(code)
              .reverse()
              .map((y) => (
                <option key={y}>{y}</option>
              ))}
          </select>
          {choice}
          {world != null && (
            <a className="world-total" href={sourceFor({ code, iso2: '1W' })}>
              World {amount({ value: world, unit })}
            </a>
          )}
          <a href={sourceFor({ code: source })}>
            {code === 'WHR' ? 'World Happiness Report · 3-year mean' : 'World Bank'} · {units(unit)} ↗
          </a>
        </div>
        {method}
        <div className="duo global-grid">
          <AtlasMap
            scale={scale}
            interactive
            marks={marks}
            chosen={id}
            preview={peek || (matches.length === 1 ? matches[0].id : '')}
            title={title + ' in ' + year}
            onPick={pick}
          />
          <div className="ranking">
            {query.trim() && (
              <div className="search-measure">
                {title} · {year} · {units(unit)}
              </div>
            )}
            <div className="rank-controls">
              {rank.heading('name', 'Country or territory', true)}
              {rank.heading('value', units(unit) || 'Value')}
            </div>
            <div id="world-ranking" ref={results} className="scroll leaders" key={code + year + query + rank.key}>
              {rank
                .sort(ranks, { name: (r) => r.name, value: (r) => r.value })
                .filter((r) => show.has(r.id))
                .map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={'rankline ' + (r.id === id ? 'selected' : '')}
                    aria-label={
                      r.name +
                      ' · Rank ' +
                      (ranks.indexOf(r) + 1) +
                      ' · ' +
                      amount({ value: r.value, unit }) +
                      ' · Open country'
                    }
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') setPeek(r.id)
                    }}
                    onPointerLeave={() => setPeek('')}
                    onClick={() => pick(r.id)}
                  >
                    <small>{ranks.indexOf(r) + 1}</small>
                    <span>{r.name}</span>
                    <i>
                      <em
                        style={{
                          width: (Math.abs(r.value) / (peak || 1)) * 100 + '%',
                          background: scale.shade(r.value),
                        }}
                      />
                    </i>
                    <b>{amount({ value: r.value, unit })}</b>
                  </button>
                ))}
              {rank
                .sort(marks, { name: (r) => r.name })
                .filter((r) => r.value == null && show.has(r.id))
                .map((r) => (
                  <button key={r.id} type="button" className="rankline" onClick={() => pick(r.id)}>
                    <small>—</small>
                    <span>{r.name}</span>
                    <i />
                    <b>—</b>
                  </button>
                ))}
              {!matches.length && <p>No matching country.</p>}
            </div>
          </div>
        </div>
      </div>
      {country && (
        <>
          <div className="country-title" id="country">
            <button type="button" className="to-world" onClick={() => change({ map: true })}>
              ← World atlas
            </button>
            <h1 ref={heading} aria-label={country.name} tabIndex={-1}>
              <label>
                <span>{country.name}</span>
                <select aria-label="Selected country" value={id} onChange={(e) => pick(e.target.value)}>
                  {rows.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
            </h1>
            {!map && <AtlasFinder section="world" id={id} countries={rows} />}
            <div className="country-alternatives">
              <a href="#profile">Statistics ↓</a>
              <AtlasMenu active="world" id={id} year={year} compare={compare} short />
              <a href={'/economy/profile/?country=' + id}>Economy →</a>
              <a href={'/economy/?country=' + id + (compare ? '&partner=' + compare : '')}>Trade →</a>
            </div>
          </div>
          <div className="country-stat">
            <select
              aria-label="Country indicator"
              value={selectedOption}
              onChange={(e) => selectMetric(e.target.value)}
            >
              {Object.entries(indicators).map(([group, list]) => (
                <optgroup key={group} label={group}>
                  {list.map(([k, label]) => (
                    <option key={k} value={k}>
                      {k === selectedOption && !pairedRate(k) ? title : label}
                      {group.startsWith('Goods') ? ' · ' + group.slice(6) : ''}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {choice}
            <CountryPicker
              id={compare}
              pick={(compare) => change({ compare })}
              label="Compare with"
              omit={country.id}
              optional
            />
          </div>
          {method}
          <IndicatorHistory
            key={id + code}
            country={country}
            other={other}
            code={code}
            sourceCode={source}
            title={title}
            unit={unit}
            year={year}
            select={(y) => change({ year: y })}
            rows={rows}
            world={additive ? globalSeries[code] : undefined}
          />
          {related && (
            <div className="industry-links">
              <a href={related.href}>{related.label} →</a>
            </div>
          )}
          <div className="chapter" id="profile">
            <h2>Country statistics</h2>
            <div role="group" aria-label="Country statistics units" className="atlas-units">
              <button type="button" aria-pressed={!total} onClick={() => switchUnit(false)}>
                Rates
              </button>
              <button type="button" aria-pressed={total} onClick={() => switchUnit(true)}>
                Totals
              </button>
            </div>
          </div>
          <p className="sub">
            Latest available · {firstYear}–{lastYear} · {total ? 'Totals' : 'Rates'} where available. Select a measure
            for its history.
          </p>
          <div className="industry-links">
            <a href={'/industries/?country=' + id + '#connections'}>Supply chains →</a>
            <a href={'/industries/energy/?country=' + id + '#balance'}>Energy →</a>
            {[
              ['agriculture', 'Agriculture'],
              ['fertilizers', 'Fertilizers'],
              ['steel', 'Steel'],
              ['forestry', 'Forestry'],
              ['water', 'Water'],
              ['electricity', 'Electricity'],
              ['transport', 'Transport'],
            ].map(([slug, label]) => (
              <a key={slug} href={'/industries/' + slug + '/?country=' + id}>
                {label} →
              </a>
            ))}
          </div>
          <div className={other ? 'sheets comparing' : 'sheets'}>
            {Object.entries(indicators).map(([group, list]) => (
              <section key={group}>
                <h3>
                  {group}
                  {other && (
                    <small>
                      {id} / {compare}
                    </small>
                  )}
                </h3>
                {list.map(([k]) => {
                  const value = measurement({ metric: k, total: total || !!pairedRate(k) })
                  const { code: key, unit: u, title: label, source: provider } = value
                  if (total && k !== key && metrics.some(([other]) => other === key)) return null
                  const item = latest({ series: country.series[key] })
                  const second = latest({ series: other?.series[key] })
                  return (
                    <div key={k} className={'stat ' + (key === code ? 'selected' : '')}>
                      <button type="button" onClick={() => selectMetric(k, item?.year)}>
                        {label}{' '}
                        <small>
                          {units(u)}
                          {value.active?.formula ? ' · calc.' : ''}
                        </small>
                      </button>
                      {other ? (
                        <a href={sourceFor({ code: provider, iso2: country.iso2 })}>
                          {amount({ value: item?.value, unit: u })} <small>{item?.year}</small>
                        </a>
                      ) : (
                        <Spark series={country.series[key]} unit={u} />
                      )}
                      <a href={sourceFor({ code: provider, iso2: other?.iso2 ?? country.iso2 })}>
                        {amount({ value: (other ? second : item)?.value, unit: u })}{' '}
                        <small>{(other ? second : item)?.year}</small>
                      </a>
                    </div>
                  )
                })}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
