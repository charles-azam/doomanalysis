import { statisticLink } from '../model/atlas-connections.ts'
import { AtlasMenu } from './AtlasMenu.tsx'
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
import { amountOf, amountSaid, measurement, rateSaid, withTotals, pairedRate, type Supplement } from '../model/atlas-units.ts'
import { padded, reporting, type Coverage } from '../model/atlas-history.ts'
import { pageTitle } from '../model/page-title.ts'
import {
  displayEconomy,
  displaySeries,
  referenceYear,
  latest,
  amount,
  years,
} from '../model/atlas-present.ts'
import { IndicatorHistory } from './IndicatorHistory.tsx'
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
  const id = url.searchParams.get('country') ?? ''
  const compare = url.searchParams.get('compare') ?? ''
  const year = Number(url.searchParams.get('year'))
  return {
    metric,
    total,
    id: byId.has(id) ? id : '',
    compare: byId.has(compare) && compare !== id ? compare : '',
    year: available(code).includes(year) ? year : referenceYear({ rows, code }),
  }
}

/** The world map with the same statistic, where a reader without a country is sent. */
const mapPath = ({ metric, year, total }: { metric?: string; year?: number; total?: boolean }) =>
  '/today/' + (metric ? '?metric=' + metric + (total ? '&units=absolute' : '') + (year ? '&year=' + year : '') : '')

/** Every statistic of one country, with its history since 1960 and beside another country. The world map is the page of today. */
export function PresentAtlas({ simulated }: { simulated: string[] }) {
  const [view, setView] = useState({
    metric: defaultCode,
    total: false,
    id: '',
    compare: '',
    year: referenceYear({ rows, code: defaultCode }),
  })
  const address = useRef<ReturnType<typeof setTimeout>>(undefined)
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
      const next = readSelection()
      if (!next.id) {
        const asked = url.searchParams
        location.replace(mapPath({ metric: asked.get('metric') ?? undefined, year: Number(asked.get('year')) || undefined, total: asked.get('units') === 'absolute' }))
        return
      }
      setView(next)
      if (url.hash === '#profile') requestAnimationFrame(() => document.getElementById('profile')?.scrollIntoView())
    }
    read()

    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [])
  const { metric, total, id, compare, year } = view
  const { code, title, unit, source, rate, rateUnit, pair, active } = measurement({ metric, total })
  const country = byId.get(id)
  const early = coverage[code].places.length > 0
  const { file, failed, retry } = useSeries(early && country ? code : undefined)
  /** The other way to say the measure: the dollars behind a share of output, or the share behind the dollars. */
  const otherWay = active ? { code: rate, unit: rateUnit } : amountOf({ code: rate })
  const { file: otherFile } = useSeries(country && otherWay && coverage[otherWay.code]?.places.length ? otherWay.code : undefined)
  const beside = otherWay && {
    said: (value: number) => (active ? rateSaid({ value, ...otherWay }) : amountSaid({ value, unit: otherWay.unit })),
    lines: Object.fromEntries([id, compare].filter(Boolean).map((key) => [key, otherFile?.values[key] ?? padded(byId.get(key)?.series[otherWay.code])])),
  }
  // The selected measure on the axis of the whole record, 1960 to the latest year.
  const table = useMemo(
    () => rows.map((r) => ({ ...r, series: { [code]: file ? (file.values[r.id] ?? []) : (padded(r.series[code]) ?? []) } })),
    [code, file],
  )
  useEffect(() => {
    if (country) document.title = country.name + ' · Every statistic · Doom Analysis'
  }, [country])
  function toTop() {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }
  function change(update: Partial<typeof view>) {
    const next = { ...view, ...update }
    if (!next.id || next.id === next.compare) next.compare = ''
    setView(next)
    const url = new URL(location.href)
    url.hash = ''
    url.searchParams.set('country', next.id)
    url.searchParams.delete('view')
    url.searchParams.delete('partner')
    url.searchParams.set('metric', next.metric)
    if (next.total) url.searchParams.set('units', 'absolute')
    else url.searchParams.delete('units')
    url.searchParams.set('year', String(next.year))
    if (next.compare) url.searchParams.set('compare', next.compare)
    else url.searchParams.delete('compare')
    url.searchParams.delete('product')
    if (next.id !== view.id) {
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
    requestAnimationFrame(toTop)
  }
  const pick = (key: string) => change({ id: key })

  const additive =
    (!!active && !active.compute && !['BN.CAB.XOKA.CD', 'BX.KLT.DINV.CD.WD'].includes(code)) ||
    ['NY.GDP.MKTP.CD', 'SP.POP.TOTL', 'AG.PRD.CREL.MT', 'AG.LND.TOTL.K2', 'IS.AIR.PSGR', 'IS.SHP.GOOD.TU'].includes(
      code,
    )
  const worldSeries = additive ? (file?.world ?? padded(globalSeries[code])) : undefined
  function switchUnit(total: boolean) {
    const next = measurement({ metric: rate, total })
    const when = available(next.code).includes(year) ? year : referenceYear({ rows, code: next.code })
    change({ metric: rate, total, year: when })
  }
  const choice = pair && (
    <div role="group" aria-label="Display units" className="atlas-units">
      <button type="button" aria-pressed={!total} onClick={() => switchUnit(false)}>
        {rateUnit + (metrics.some(([key, name]) => key === rate && name.includes(' per person')) ? '/person' : '')}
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
      <AtlasMenu
        section="world"
        countries={rows}
        id={id}
        choose={pick}
        simulated={simulated}
        world={mapPath({ metric: metrics.some(([key]) => key === code) ? code : metric, year, total: !metrics.some(([key]) => key === code) })}
      />
      <h1 className="sr-only" id="country" ref={heading} tabIndex={-1}>
        {country ? country.name + ', every statistic' : 'Every statistic of a country'}
      </h1>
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
            beside={beside}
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
            <a href={'/economy/?country=' + id + (compare ? '&partner=' + compare : '')}>
              {pageTitle({ path: '/economy/' })} →
            </a>
            {[
              '/economy/profile/',
              '/economy/dependencies/',
              '/industries/energy/',
              '/industries/electricity/',
              '/industries/agriculture/',
              '/industries/steel/',
              '/industries/transport/',
              '/industries/water/',
            ].map((path) => (
              <a key={path} href={path + '?country=' + id}>
                {pageTitle({ path })} →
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
                  // The dollars behind a share of output, and the people behind a share of a population, of the same year.
                  const behind = total ? undefined : amountOf({ code: key })
                  const amountBehind = (place?: Economy, when?: number) => {
                    const v = behind && when !== undefined ? place?.series[behind.code]?.[when - firstYear] : undefined
                    return v == null ? null : <small className="behind">{amountSaid({ value: v, unit: behind!.unit })}</small>
                  }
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
                          {amountBehind(country, item?.year)}
                        </a>
                      ) : (
                        <Spark series={country.series[key]} unit={u} />
                      )}
                      <a href={sourceFor({ code: provider, iso2: other?.iso2 ?? country.iso2 })}>
                        {amount({ value: (other ? second : item)?.value, unit: u })}{' '}
                        <small>{(other ? second : item)?.year}</small>
                        {amountBehind(other ?? country, (other ? second : item)?.year)}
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
