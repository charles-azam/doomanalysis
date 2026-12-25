import { statisticLink } from '../model/atlas-connections.ts'
import { AtlasMenu } from './AtlasMenu.tsx'
import { useRanking } from './useRanking.tsx'
import { useState, useEffect, useRef, useMemo } from 'react'
import observations from '../data/atlas/observations.json'
import coverageData from '../data/atlas/coverage.json'
import {
  firstYear,
  historyStart,
  lastYear,
  metrics,
  indicators,
  sourceFor,
  type Economy,
  type Series,
} from '../data/atlas/metrics.ts'
import supplement from '../data/atlas/totals.json'
import { measurement, withTotals, pairedRate, type Supplement } from '../model/atlas-units.ts'
import { decades, padded, reporting, seriesPath, type Coverage } from '../model/atlas-history.ts'
import { mapScale } from '../model/map-scale.ts'
import {
  atlasDestination,
  atlasLink,
  displayEconomy,
  displaySeries,
  ranked,
  referenceYear,
  latest,
  amount,
  years,
  matchName,
} from '../model/atlas-present.ts'
import { IndicatorHistory } from './IndicatorHistory.tsx'
import { AtlasMap } from './AtlasMap.tsx'
import { AtlasYears } from './AtlasYears.tsx'
import { useSeries } from './useSeries.ts'

const inputs = supplement.values as unknown as Supplement
const rows = (observations.rows as unknown as Economy[]).map((row) =>
  withTotals({ row: displayEconomy(row), extra: displaySeries(inputs[row.id] ?? {}) }),
)
const coverage: Coverage = coverageData
const globalSeries: Record<string, Series> = { ...observations.world }
for (const [key, values] of Object.entries(inputs.WLD)) globalSeries[key] ??= values.slice(1)
const byId = new Map(rows.map((r) => [r.id, r]))
const defaultCode = 'NY.GDP.MKTP.CD'
const reports = new Map<string, Map<number, number>>()
function reportsOf(code: string) {
  const known = reports.get(code) ?? reporting({ rows, code, coverage })
  reports.set(code, known)
  return known
}
const available = (code: string) => [...reportsOf(code).keys()].sort((a, b) => a - b)
const units = (unit: string) => (unit === 'USD' ? 'current US$' : unit)

// The native menu stays keyboard and touch accessible. The selected measure
// can use a second line when the year or unit buttons leave little room.
function IndicatorPicker({
  label,
  value,
  title,
  select,
}: {
  label: string
  value: string
  title: string
  select: (next: string) => void
}) {
  const groups = Object.entries(indicators).map(([group, list]) => ({
    group,
    options: list.map(([code, name]) => ({
      code,
      text:
        (code === value && !pairedRate(code) ? title : name) +
        (group.startsWith('Goods') ? ' · ' + group.slice(6) : ''),
    })),
  }))
  const current = groups.flatMap(({ options }) => options).find((option) => option.code === value)
  return (
    <div className="indicator-field">
      <span aria-hidden="true">{current?.text ?? title}</span>
      <select aria-label={label} value={value} onChange={(event) => select(event.target.value)}>
        {groups.map(({ group, options }) => (
          <optgroup key={group} label={group}>
            {options.map(({ code, text }) => (
              <option key={code} value={code}>
                {text}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  )
}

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
  // A year under the pointer or being played. The URL waits for the one the reader stops at.
  const [draft, setDraft] = useState<number>()
  const [ahead, setAhead] = useState(false)
  const address = useRef<ReturnType<typeof setTimeout>>(undefined)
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
      clearTimeout(address.current)
      setView(readSelection())
      setDraft(undefined)
      if (url.hash === '#profile') requestAnimationFrame(() => document.getElementById('profile')?.scrollIntoView())
      setPeek('')
      setQuery('')
    }
    read()

    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [])
  const { metric, total, id, compare, map } = view
  const year = draft ?? view.year
  // A given value keeps its colour as the reader moves through time.
  const { code, title, unit, source, rate, rateUnit, pair, active, scale } = useMemo(() => {
    const measure = measurement({ metric, total })
    const { low, high } = coverage[measure.code]
    const scale = mapScale({ values: [low, high], unit: units(measure.unit) })
    return { ...measure, scale }
  }, [metric, total])
  const country = map ? undefined : byId.get(id)
  const early = coverage[code].places.length > 0
  const { file, failed, retry } = useSeries(early && (ahead || !map || year < firstYear) ? code : undefined)
  // The selected measure on the axis of the whole record, 1960 to the latest year.
  const table = useMemo(
    () => rows.map((r) => ({ ...r, series: { [code]: file ? (file.values[r.id] ?? []) : (padded(r.series[code]) ?? []) } })),
    [code, file],
  )
  const loading = year < firstYear && !file
  const seen = loading ? referenceYear({ rows, code }) : year
  useEffect(() => {
    document.title = (country?.name ?? 'World atlas') + ' · Doom Analysis'
  }, [country])
  function toTop() {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }
  function change(update: Partial<typeof view>) {
    const next = { ...view, ...update }
    if (!next.id || next.id === next.compare) next.compare = ''
    setView(next)
    setDraft(undefined)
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
      clearTimeout(address.current)
      history.pushState(null, '', url)
      requestAnimationFrame(toTop)
    } else {
      // Browsers limit how often the address can change, and a held arrow key goes faster.
      clearTimeout(address.current)
      address.current = setTimeout(() => history.replaceState(null, '', url), 'year' in update ? 200 : 0)
    }
  }
  const other = byId.get(compare)
  const related = country && statisticLink({ id, rate, code, year, other })

  const rank = useRanking()
  const ranks = ranked({ rows: table, code, year: seen, start: historyStart })

  const marks = table.map((r) => {
    const value = r.series[code][seen - historyStart] ?? undefined
    const index = ranks.findIndex((row) => row.id === r.id)
    return {
      ...r,
      value,
      label: amount({ value, unit }),
      detail: index < 0 ? 'No data · ' + seen : '#' + (index + 1) + ' of ' + ranks.length + ' · ' + seen,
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
    // A reader who has gone back in time stays there, where the next measure has that year.
    const same = view.year < firstYear && available(next.code).includes(view.year) ? view.year : undefined
    change({ metric, total: absolute, year: when ?? same ?? referenceYear({ rows, code: next.code }) })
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
  const worldSeries = additive ? (file?.world ?? padded(globalSeries[code])) : undefined
  const world = worldSeries?.[seen - historyStart]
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
      <h1 className="sr-only" id={country ? 'country' : undefined} ref={heading} tabIndex={-1}>
        {country ? country.name + ' · Statistics' : 'World atlas'}
      </h1>
      <AtlasMenu
        active="world"
        section="world"
        countries={rows}
        id={id}
        year={year}
        compare={compare}
        choose={country ? pick : undefined}
      >
        {country ? (
          <button type="button" className="to-world" onClick={() => change({ map: true, id: '' })}>
            ← World map
          </button>
        ) : (
          <>
            {pinned && !query.trim() && (
              <button className="pinned-country" type="button" onClick={() => pick(id)}>
                {pinned.name} →
              </button>
            )}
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
          </>
        )}
      </AtlasMenu>
      <div hidden={!map} className={'atlas-overview' + (query.trim() ? ' searching' : '')}>
        <div className="toolbar">
          <IndicatorPicker label="Map indicator" value={selectedOption} title={title} select={selectMetric} />
          <select aria-label="Observation year" value={year} onChange={(e) => change({ year: Number(e.target.value) })}>
            {decades(available(code).reverse()).map(([decade, list]) => (
              <optgroup key={decade} label={decade + 's'}>
                {list.map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </optgroup>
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
          <div className={'map-years' + (loading ? ' waiting' : '')} aria-busy={loading}>
            <AtlasMap
              scale={scale}
              interactive
              marks={marks}
              chosen={id}
              preview={peek || (matches.length === 1 ? matches[0].id : '')}
              title={title + ' in ' + seen}
              onPick={pick}
            />
            {map && (
              <AtlasYears
                key={code}
                counts={reportsOf(code)}
                places={rows.length}
                year={year}
                title={title}
                ready={!early || !!file}
                loading={loading}
                failed={failed}
                retry={retry}
                approach={() => setAhead(true)}
                preview={setDraft}
                select={(y) => change({ year: y })}
              />
            )}
          </div>
          <div className="ranking">
            {query.trim() && (
              <div className="search-measure">
                {title} · {seen} · {units(unit)}
              </div>
            )}
            <div className="rank-controls">
              {rank.heading('name', 'Country or territory', true)}
              {rank.heading('value', units(unit) || 'Value')}
            </div>
            <div id="world-ranking" ref={results} className="scroll leaders" key={code + query + rank.key}>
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
        <div className="atlas-meta sub">
          <span>
            {rows.length} countries & territories · {metrics.length} indicators · {historyStart}–{lastYear}
          </span>
          <span>
            <a href={seriesPath({ code })} download>
              {title} · JSON ↓
            </a>
            <a href="/country-futures/">Country futures →</a>
          </span>
        </div>
      </div>
      {country && (
        <>
          <div className="country-stat">
            <IndicatorPicker label="Country indicator" value={selectedOption} title={title} select={selectMetric} />
            {choice}
            <CountryPicker
              id={compare}
              pick={(compare) => change({ compare })}
              label="Compare with"
              omit={country.id}
              optional
            />
            <a href="#profile">All statistics ↓</a>
          </div>
          {method}
          <IndicatorHistory
            key={id + code}
            country={country}
            other={other}
            code={code}
            from={Math.min(available(code)[0], firstYear)}
            file={file}
            early={early}
            failed={failed}
            retry={retry}
            sourceCode={source}
            title={title}
            unit={unit}
            year={year}
            select={(y) => change({ year: y })}
            rows={table}
            world={worldSeries}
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
            for its history since {historyStart}.
          </p>
          <div className="industry-links">
            <a href={'/economy/profile/?country=' + id}>Economic profile →</a>
            <a href={'/economy/?country=' + id + (compare ? '&partner=' + compare : '')}>Trade →</a>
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
