import { localMaps } from '../../model/atlas-period.ts'
import { useMemo, useState, type ReactNode } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { AtlasMap } from '../AtlasMap.tsx'
import { useRanking } from '../useRanking.tsx'
import { changeDates, quantity } from '../../model/earth/observations.ts'
import { countryScale, labelFor } from '../../model/earth/national.ts'
import { compass, pointFor, populationLayer, updateSearch } from '../../model/earth/field.ts'
import { coverLayer } from '../../model/earth/cover.ts'
import {
  areaFormat,
  cpc,
  cpcGap,
  dataPeriod,
  droughtContents,
  exposed,
  exposureBase,
  exposureFromQuery,
  exposureLayer,
  exposureTile,
  fireParts,
  fireReading,
  fireStudy,
  floodReading,
  floodStudy,
  floodSupplement,
  frequency,
  gfed,
  hazards,
  heatAtPin,
  heatBands,
  heatDetailUrl,
  isDrought,
  isFire,
  localHistory,
  monthsAtPin,
  normalizeExposure,
  occurrencePair,
  plainSigned,
  pinTable,
  riskKeys,
  spei,
  threshold,
  viewFootprint,
  type Burns,
  type ExposureMeasure,
  type ExposureView,
  type Floods,
  type Footprint,
  type Hazard,
} from '../../model/earth/exposure.ts'
import { useBinary, useJSON } from './useGrid.ts'
import Series from './Series.tsx'
import FieldMap from './FieldMap.tsx'
import '../../styles/exposure.css'

const monthNames = 'January February March April May June July August September October November December'.split(' ')
const wet = '#187076',
  dry = '#a24a25'
const notated = (v?: number) => (v == null ? '—' : v.toLocaleString('en', { maximumFractionDigits: 2 }))
const pct = (v?: number) => (v == null ? '—' : (v > 0 && v < 0.01 ? '<0.01' : notated(v)) + '%')
type Controls = { view: ExposureView; update: (values: Partial<ExposureView>) => void }
type RecordRow = { value?: number; share?: number; href?: string }
type Scope = DeskProps & { nation: string }
function Numbered({ value, href, title }: { value?: string; href?: string; title?: string }) {
  return href && value != null && value !== '—' ? (
    <a href={href} title={title} target="_blank" rel="noreferrer">
      {value}
    </a>
  ) : (
    <>—</>
  )
}
function Years({ view, update, prefix }: { prefix: string } & Controls) {
  const { start, end } = dataPeriod(view.risk)
  return (
    <select
      value={view.year}
      aria-label={prefix + ' year'}
      onChange={(e) => update({ year: Number(e.target.value), change: false })}
    >
      {changeDates({ from: start, to: end }).map((y) => (
        <option key={y} value={y}>
          {y}
          {cpcGap({ risk: view.risk, year: y }) ? ' · gap' : ''}
        </option>
      ))}
    </select>
  )
}
function Cut({ view, update, prefix }: { prefix: string } & Controls) {
  const { steps } = dataPeriod(view.risk)
  return (
    <select
      value={view.cut}
      aria-label={prefix + ' threshold'}
      onChange={(e) => update({ cut: Number(e.target.value) })}
    >
      {steps.map((cut) => (
        <option key={cut} value={cut}>
          {threshold({ ...view, cut })}
        </option>
      ))}
    </select>
  )
}
function countryName({ countries, id }: DeskProps) {
  return countries.find((p) => p.id === id)?.name ?? id
}
function displacement({ id, year, hazard }: { id: string; year: number; hazard: string }) {
  const y = Math.min(2024, Math.max(2008, year))
  return (
    <a href={'/societies/migration/?country=' + id + '&hazard=' + hazard + '&displacedYear=' + y + '#displacement'}>
      {hazard === 'extreme'
        ? 'Temperature'
        : hazard === 'wildfire'
          ? 'Wildfire'
          : hazard === 'drought'
            ? 'Drought'
            : 'Flood'}{' '}
      displacement · {y} →
    </a>
  )
}
function CountryComparison({
  scope,
  title,
  rows,
  ticks,
  absolute,
  shareName,
  relative,
  change,
  extra,
  info,
  anchor,
}: {
  scope: Scope
  title: string
  rows: Record<string, RecordRow | undefined>
  ticks: number[]
  absolute: string
  shareName: string
  relative: boolean
  change: (r: boolean) => void
  extra?: ReactNode
  info: ReactNode
  anchor: string
}) {
  const { id, nation, choose, countries } = scope
  const ranking = useRanking('primary')
  const [needle, search] = useState('')
  const stats = rows[id]
  const active = relative ? '%' : absolute
  const marks = countries.map((c) => {
    const point = rows[c.id],
      value = relative ? point?.share : point?.value
    const label = relative ? pct(value) : labelFor({ value, unit: absolute })
    return { ...c, value, label, share: point?.share, total: point?.value, href: point?.href }
  })
  const shown = marks.filter((m) => m.value != null)
  const clean = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const sorted = ranking
    .sort(shown, { name: (r) => r.name, primary: (r) => r.value, other: (r) => (relative ? r.total : r.share) })
    .filter((r) => clean(r.name + ' ' + r.id).includes(clean(needle.trim())))
  const scale = countryScale({ name: title, unit: active, ticks: relative ? [0, 1, 5, 20, 50, 100] : ticks })
  return (
    <section className="earth-block x-country" id={anchor}>
      <header>
        <h2>{title}</h2>
        <div className="earth-field-tools">
          {extra}
          <select
            aria-label={title + ' units'}
            value={relative ? 'share' : 'absolute'}
            onChange={(e) => change(e.target.value === 'share')}
          >
            <option value="absolute">{absolute}</option>
            <option value="share">{shareName}</option>
          </select>
        </div>
      </header>
      <p className="sub">
        {info} · {shown.length} of {countries.length} economies
      </p>
      <div className="earth-national">
        <AtlasMap
          marks={marks}
          chosen={id}
          onPick={choose}
          title={title + ' · ' + (relative ? shareName : absolute)}
          interactive
          scale={scale}
        />
        <div>
          <div className="earth-current">
            <strong>{nation}</strong>
            <Numbered
              value={relative ? pct(stats?.share) : labelFor({ value: stats?.value, unit: absolute })}
              href={stats?.href}
            />
          </div>
          <input
            type="search"
            aria-label={title + ' country search'}
            value={needle}
            placeholder="Find a country"
            onChange={(e) => search(e.target.value)}
          />
          <div className="earth-scroll">
            <table>
              <thead>
                <tr>
                  <th>{ranking.heading('name', 'Country', true)}</th>
                  <th>{ranking.heading(relative ? 'other' : 'primary', absolute)}</th>
                  <th>{ranking.heading(relative ? 'primary' : 'other', '%')}</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => (
                  <tr key={r.id} className={id === r.id ? 'picked' : ''}>
                    <td>
                      <button type="button" onClick={() => choose(r.id)} title={r.name}>
                        {r.name}
                      </button>
                    </td>
                    <td>
                      <Numbered value={quantity(r.total, 4)} title={notated(r.total) + ' ' + absolute} href={r.href} />
                    </td>
                    <td>
                      <Numbered value={pct(r.share)} href={r.href} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!sorted.length && <p>No comparable entry.</p>}
          </div>
        </div>
      </div>
    </section>
  )
}

function HeatCalendar({
  info,
  year,
  download,
  csv,
}: {
  info: NonNullable<ReturnType<typeof heatAtPin>>
  year: number
  download: string
  csv: string
}) {
  if (info.reason)
    return (
      <p className="sub x-qc">
        <a href={csv} download={download}>
          {year} excluded
        </a>{' '}
        · {info.reason}
      </p>
    )
  if (info.months) {
    return (
      <a
        className="x-months x-hot"
        href={csv}
        download={download}
        aria-label={year + ' · Days by month · ' + info.months.map((v, i) => monthNames[i] + ' ' + v).join(', ')}
      >
        {info.months.map((n, i) => (
          <span
            key={i}
            title={monthNames[i] + ' ' + year + ' · ' + n + (n === 1 ? ' day' : ' days')}
            style={{ background: 'linear-gradient(to top, #f3d9b8 ' + (100 * n) / 31 + '%,#f7f6f1 0)' }}
          >
            {monthNames[i][0]}
            <b>{n}</b>
          </span>
        ))}
      </a>
    )
  }
  const short = (date: string) => Number(date.slice(8)) + ' ' + monthNames[Number(date.slice(5, 7)) - 1].slice(0, 3)
  return (
    <div className="x-entry">
      <span>Longest run · {year}</span>
      <a href={csv} download={download}>
        {info.first && info.last
          ? short(info.first) + (info.last !== info.first ? ' – ' + short(info.last) : '')
          : 'None'}
      </a>
    </div>
  )
}

function Pin({ scope, view, update }: { scope: Scope } & Controls) {
  const { risk, year } = view,
    { start, unit } = dataPeriod(risk)
  const tile = exposureTile({ point: pointFor({ ...scope, url: new URL(location.href) }), risk })
  const local = useBinary(tile.url, tile.bytes)
  const calendarUrl = tile.url.replace('/pin', '/months')
  const calendar = useBinary(isDrought(risk) ? calendarUrl : undefined, tile.bytes)
  const months = monthsAtPin({ tile, buffer: calendar?.result, index: year - start })
  const points = localHistory({ buffer: local?.result, tile, risk })
  const heat = useBinary(!isDrought(risk) && !isFire(risk) ? heatDetailUrl(tile) : undefined, tile.bytes * heatBands)
  const info = heatAtPin({ tile, buffer: heat?.result, index: year - start, risk, value: points?.[year - start] })
  if (!points) return <p className="sub">{local?.error ? 'Cell history unavailable.' : 'Loading local history…'}</p>
  const valid = points.flatMap((v, i) => (v == null ? [] : [{ year: start + i, v }]))
  if (!valid.length)
    return (
      <p className="sub">
        No series at {compass(tile.center, 3)}. {info?.reason ? year + ' · ' + info.reason + '. ' : ''}Choose another
        cell.
      </p>
    )
  const { first, years } = frequency(risk)
  const pair = occurrencePair({ risk, cut: view.cut, points })
  const worst = valid.reduce((a, b) => (a.v >= b.v ? a : b))
  const mean = valid.reduce((sum, r) => sum + r.v, 0) / valid.length
  const source = isFire(risk) ? gfed : isDrought(risk) ? spei : cpc
  const download = risk + '_' + tile.center.join('_') + '.csv'
  const csv =
    'data:text/csv;charset=utf-8,' +
    encodeURIComponent(pinTable({ points, risk, tile, calendar: calendar?.result, heat: heat?.result }))
  return (
    <div className="x-pin">
      <Series
        title="At the pin"
        unit={unit}
        start={start}
        active={year}
        pick={(v) => update({ year: v, change: false })}
        axisZero
        selectOnClick
        lines={[
          {
            points,
            label: compass(tile.center, isFire(risk) ? 3 : 2),
            color: dry,
            digits: isFire(risk) ? 2 : 0,
            href: source,
          },
        ]}
      />
      {info && <HeatCalendar {...{ info, year, download, csv }} />}
      {heat?.error && <p className="sub">Daily breakdown unavailable.</p>}
      {months && (
        <a
          href={csv}
          download={download}
          className="x-months"
          aria-label={
            year +
            ' · Months of severe drought · ' +
            (months.some(Boolean)
              ? months
                  .map((hit, i) => (hit ? monthNames[i] : ''))
                  .filter(Boolean)
                  .join(', ')
              : 'None')
          }
        >
          {months.map((hit, i) => (
            <span
              key={i}
              title={monthNames[i] + ' ' + year + (hit ? ' · Severe drought' : ' · Above cutoff')}
              className={hit ? 'hit' : ''}
            >
              {monthNames[i][0]}
            </span>
          ))}
        </a>
      )}
      {isFire(risk) ? (
        <>
          <div className="x-entry">
            <span>Mean · {valid.length} years</span>
            <a href={csv} download={download}>
              {areaFormat(mean)} km²
            </a>
          </div>
          <div className="x-entry">
            <button type="button" onClick={() => update({ year: worst.year })}>
              Peak · {worst.year}
            </button>
            <a href={csv} download={download}>
              {areaFormat(worst.v)} km²
            </a>
          </div>
        </>
      ) : pair ? (
        <>
          <div className="x-entry">
            <strong>Years with {threshold(view)}</strong>
            <a href={csv} download={download}>
              Δ {plainSigned(pair.delta)}
            </a>
          </div>
          {[pair.a, pair.b].map((n, i) => (
            <div className="x-entry" key={i}>
              <span>
                {first + years * i}–{first + years * (i + 1) - 1}
              </span>
              <div className="x-ruler">
                <i style={{ width: (100 * n) / years + '%' }} />
              </div>
              <a href={csv} download={download}>
                {n} / {years}
              </a>
            </div>
          ))}
        </>
      ) : (
        <p className="sub">Incomplete local record for the period comparison.</p>
      )}
      <small>
        Pick a year to map it.{' '}
        <a href={csv} download={download}>
          Cell CSV ↓
        </a>
      </small>
    </div>
  )
}

function ClimateExposure({ scope, view, update }: { scope: Scope } & Controls) {
  const { risk, metric, year, relative } = view,
    { id, nation, countries } = scope
  const { start, end } = dataPeriod(risk)
  const file = exposureBase + risk + '/counts.json'
  const data = useJSON<Footprint>(file)
  const book = data?.value
  const name = metric === 'people' ? 'Population' : 'Cropland'
  const units = metric === 'people' ? 'People' : 'Hectares'
  const world = exposed({ book, id: 'WLD', view })
  const selected = exposed({ book, id, view })
  const count = (r?: ReturnType<typeof exposed>) => (relative ? r?.share : r?.value)
  const plotted = (key: string) =>
    Array.from({ length: end - start + 1 }, (_, i) =>
      count(viewFootprint(exposed({ book, id: key, view: { ...view, year: start + i } }))),
    )
  const drought = isDrought(risk)
  const pinSource = drought ? spei : cpc
  const legend = metric === 'people' ? 'residents' : 'ha'
  const rows = Object.fromEntries(
    countries.map((p) => {
      const entry = viewFootprint(exposed({ book, id: p.id, view }))
      return [p.id, entry ? { ...entry, href: file } : undefined]
    }),
  )
  return (
    <>
      <section id="footprint" className="earth-block">
        <header>
          <h2>
            {name} exposed in {year}
          </h2>
          <div className="earth-field-tools">
            <select
              value={metric}
              aria-label="Exposure footprint"
              onChange={(e) => update({ metric: e.target.value as ExposureMeasure })}
            >
              <option value="people">Population</option>
              <option value="land">Cropland</option>
            </select>
            <Cut prefix="Exposure" view={view} update={update} />
            <Years view={view} update={update} prefix="Annual exposure" />
          </div>
        </header>
        <p className="sub">
          {hazards[risk]} · {threshold(view)} in the year · Fixed 2020 {name.toLowerCase()} distribution ·{' '}
          {cpcGap(view) ? 'No complete annual record' : 'Cells with complete records'}
        </p>
        {!book ? (
          <p>{data?.failed ? 'Comparison unavailable.' : 'Loading country totals…'}</p>
        ) : (
          <>
            <div className="earth-pair">
              {[
                { title: nation, row: selected, key: id },
                { title: 'World', row: world, key: 'WLD' },
              ].map(({ title, row, key }) => {
                return (
                  <div key={title}>
                    <div className="x-entry">
                      <strong>{title}</strong>
                      {row ? (
                        <a href={file}>
                          {notated(row.value)} {legend} · {pct(row.share)}
                        </a>
                      ) : (
                        <span>Insufficient coverage</span>
                      )}
                    </div>
                    <div className="x-meter">
                      {row && (
                        <>
                          <i style={{ width: row.coverage + '%' }} />
                          <b style={{ width: (row.value * 100) / row.base + '%' }} />
                        </>
                      )}
                    </div>
                    <div className="x-coverage">
                      {row ? (
                        <>
                          <a href={file}>
                            {notated(row.matched)} of {notated(row.base)}
                          </a>{' '}
                          {legend} matched · {pct(row.coverage)}
                          {row.ranked ? '' : ' · Below 90%, excluded from ranking'}
                        </>
                      ) : (
                        'No matched area.'
                      )}
                    </div>
                    <Series
                      title={title}
                      percentScale={relative}
                      unit={relative ? '% of matched' : legend}
                      active={year}
                      start={start}
                      pick={(v) => update({ year: v, change: false })}
                      selectOnClick
                      axisZero
                      lines={[
                        {
                          points: plotted(key),
                          color: title === 'World' ? wet : dry,
                          href: file,
                          label: threshold(view),
                          digits: relative ? 2 : 0,
                        },
                      ]}
                    />
                  </div>
                )
              })}
            </div>
            <div className="earth-credit">
              <a href={file} download>
                Exposure totals ↓
              </a>
              <a href={pinSource}>{drought ? 'SPEIbase' : 'NOAA CPC'} ↗</a>
              <a href={populationLayer.credit[0].href}>GHS-POP R2023A · © EU</a>
              <a href={coverLayer('LC02').credit[0].href}>FAO & IIASA · GAEZ v5</a>
            </div>
          </>
        )}
        <details className="earth-method">
          <summary>Exposure and coverage</summary>
          <p>
            For each year we place the same 2020 population or cropland under that year’s weather. The coloured portion
            of the bar is exposed. Grey cells lack a full year. Percentages divide by the matched portion. The totals
            describe exposure on a fixed footprint. They cannot establish historical headcounts, losses or displacement.
          </p>
          <p>
            Cell centres assign 30″ population estimates and 5′ cropland to present-day boundaries. Coastlines and small
            islands can be poorly resolved. Assignments outside the atlas stay in the global denominator. Country shares
            in the rankings and trends require at least 90% of the local footprint matched to weather.
          </p>
          {drought ? (
            <p>
              The <a href={spei}>Standardized Precipitation Evapotranspiration Index</a> compares precipitation minus
              potential evaporation with local climate. An index of −1.5 or lower marks our cutoff. The rolling windows
              overlap. Months can be separate. A 12-month observation includes the previous 11 months. Weather and
              counts derived from SPEIbase are available under ODbL 1.0 and <a href={droughtContents}>DbCL 1.0</a>.
            </p>
          ) : (
            <>
              <p>
                <a href={cpc}>CPC Global Unified Temperature, NOAA PSL, Boulder, Colorado</a> estimates highs and lows
                for the same 06–06 UTC day. The low can occur during daylight. Gridded temperatures omit humidity and
                indoor conditions.{' '}
                {risk === 'tmrun35'
                  ? 'Runs stop at the calendar year boundary. Ties show the first run.'
                  : risk === 'tm35low25'
                    ? 'Both thresholds must be met in the same 24 hours.'
                    : 'The highlighted months show the number of qualifying days.'}
              </p>
              <p>
                Each required series must be complete and within the{' '}
                <a href="/atlas/earth/readme.txt">file’s range of −90 to 50 °C</a>. This excludes whole years in some
                very hot places, even where an extreme reading could be genuine. We also exclude a cell-year when a
                daily low exceeds the high. Missing days leave gaps across the map in 1981, 1983–86 and 1992.
              </p>
            </>
          )}
        </details>
      </section>
      {book && (
        <CountryComparison
          scope={scope}
          title={name + ' by country'}
          anchor="exposure-comparison"
          rows={rows}
          relative={relative}
          change={(relative) => update({ relative })}
          absolute={units}
          shareName="Share of matched"
          ticks={
            metric === 'people'
              ? [0, 100000, 1000000, 10000000, 100000000, 1000000000]
              : [0, 10000, 100000, 1000000, 10000000, 100000000]
          }
          extra={<Years view={view} update={update} prefix="Country map" />}
          info={
            <>
              {hazards[risk]} · {threshold(view)} · {year} · ≥90% coverage
            </>
          }
        />
      )}
    </>
  )
}
function Fire({ scope, view, update }: { scope: Scope } & Controls) {
  const { id, nation, countries } = scope,
    { year, risk, relative } = view
  const file = exposureBase + 'burn.json'
  const data = useJSON<Burns>(file),
    book = data?.value
  const { start, end } = dataPeriod(risk)
  if (!book)
    return <p className="sub">{data?.failed ? 'Burned area comparison unavailable.' : 'Loading annual fire areas…'}</p>
  const rows = Object.fromEntries(
    countries.map((p) => {
      const entry = fireReading({ book, id: p.id, view })
      return [p.id, entry ? { ...entry, href: file } : undefined]
    }),
  )
  const plot = (id: string) =>
    Array.from(
      { length: end - start + 1 },
      (_, i) => fireReading({ book, id, view: { ...view, year: start + i } })?.value,
    )
  const world = fireReading({ book, id: 'WLD', view })!
  const here = fireReading({ book, id, view })
  return (
    <>
      <section className="earth-block" id="footprint">
        <header>
          <h2>
            {hazards[risk]} · {year}
          </h2>
          <Years view={view} update={update} prefix="Annual burned area" />
        </header>
        <p className="sub">
          Annual area in km² · Fire classes from GFED5 · Monthly surfaces can include the same land more than once
        </p>
        <div className="earth-pair">
          {[
            { id, label: nation },
            { id: 'WLD', label: 'World' },
          ].map(({ id, label }) => (
            <Series
              key={id}
              title={label}
              unit="km²"
              active={year}
              start={start}
              pick={(year) => update({ year })}
              axisZero
              selectOnClick
              lines={[
                { points: plot(id), label: hazards[risk], digits: 1, color: id === 'WLD' ? wet : dry, href: file },
              ]}
            />
          ))}
        </div>
        <div className="earth-pair x-fire">
          <div>
            <div className="x-entry">
              <strong>Class</strong>
              <strong>{nation}</strong>
              <strong>World</strong>
            </div>
            {fireParts.map((label, i) => (
              <div className="x-entry" key={label}>
                <span>{label}</span>
                <Numbered
                  value={here && areaFormat(here.entry[i])}
                  href={file}
                  title={here && notated(here.entry[i]) + ' km²'}
                />
                <Numbered value={areaFormat(world.entry[i])} href={file} title={notated(world.entry[i]) + ' km²'} />
              </div>
            ))}
          </div>
          <div>
            <p>
              ¹ Forest classes include sparse boreal forest. GFED5 lists deforestation and peat fires separately. The
              total includes agricultural burning.
            </p>
            <p>
              National estimates assign whole 0.25° cells by their centres. Small islands and border areas are less
              reliable. The world total includes cells outside national outlines.
            </p>
            <p>
              Mean annual area ·{' '}
              <a href={file}>
                {notated(book.series.WLD.reduce((sum, row) => sum + row[0], 0) / book.series.WLD.length / 1e4)} million
                ha
              </a>{' '}
              in the monthly grids used here. The <a href={fireStudy}>paper reports 774 million ha</a>. The difference
              remains unexplained.
            </p>
            <a href={gfed}>GFED5 · 2001–2020 ↗</a>
            {' · '}
            <a href={file} download>
              Annual totals ↓
            </a>
          </div>
        </div>
      </section>
      <CountryComparison
        scope={scope}
        title="Burned surface by country"
        anchor="exposure-comparison"
        rows={rows}
        relative={relative}
        change={(relative) => update({ relative })}
        absolute="km²"
        shareName="Share of world"
        ticks={[0, 10, 100, 1000, 10000, 100000, 1000000]}
        extra={<Years view={view} update={update} prefix="Fire comparison" />}
        info={
          <>
            {hazards[risk]} · {year} · {areaFormat(world.value)} km² worldwide
          </>
        }
      />
    </>
  )
}
function Flood({ scope }: { scope: Scope }) {
  const file = exposureBase + 'flood.json'
  const data = useJSON<Floods>(file)
  const [relative, set] = useState(() => new URL(location.href).searchParams.get('flood') !== 'absolute')
  const { countries, nation, id } = scope
  if (!data?.value)
    return (
      <div id="flood" className="earth-block">
        {data?.failed ? 'Flood comparison unavailable.' : 'Loading flood exposure…'}
      </div>
    )
  const rows = Object.fromEntries(
    countries.map((p) => {
      const x = floodReading(data.value?.[p.id])
      return [p.id, x && { ...x, href: x.link }]
    }),
  )
  const entry = rows[id]
  const valid = Object.values(data.value)
  const total = valid.reduce((sum, r) => sum + r[3], 0) * 1000
  const exposed = valid.reduce((sum, r) => sum + r[4], 0) * 1000
  return (
    <>
      <CountryComparison
        scope={scope}
        title="Flood exposure"
        anchor="flood"
        rows={rows}
        relative={relative}
        change={(r) => {
          set(r)
          updateSearch({ flood: r ? undefined : 'absolute' })
        }}
        absolute="People"
        shareName="Population share"
        ticks={[0, 100000, 1000000, 10000000, 100000000, 400000000]}
        info="2020 population · Water deeper than 15 cm in a 1-in-100-year flood · Existing defences excluded"
      />
      <div className="earth-pair x-flood">
        {[
          { label: nation, row: entry },
          {
            label: 'Study total',
            row: { total, value: exposed, share: (exposed * 100) / total, link: floodSupplement },
          },
        ].map(({ label, row }) => (
          <div key={label}>
            <div className="x-entry">
              <strong>{label}</strong>
              <Numbered value={pct(row?.share)} href={row?.link} />
            </div>
            <div className="x-meter">
              {row && (
                <>
                  <i style={{ width: '100%' }} />
                  <b style={{ width: row.share + '%' }} />
                </>
              )}
            </div>
            <p>
              {row ? (
                <a href={row.link}>
                  {notated(row.value)} of {notated(row.total)} people
                </a>
              ) : (
                'No comparable population estimate.'
              )}
            </p>
          </div>
        ))}
      </div>
      <div className="earth-credit">
        <a href={floodStudy}>Rentschler, Salhab & Jafino (2022)</a>
        <a href={entry?.link ?? floodSupplement}>Supplementary table 1{entry ? ' · Row ' + entry.number : ''} ↗</a>
        <a href={file} download>
          188 entries ↓
        </a>
        {displacement({ id, year: 2024, hazard: 'flood' })}
      </div>
      <details className="earth-method">
        <summary>Flood depth and protection</summary>
        <p>
          River, rain and coastal flooding are combined at each location. A 100-year event has a 1% annual probability
          under the study assumptions. The calculation overlays those flood depths on the 2020 WorldPop distribution.
          Levees and other local protection can change actual risk substantially, as in the{' '}
          <a href="/planet/exposure/?country=NLD#flood">Netherlands</a>.
        </p>
        <p>
          The authors rounded people to thousands and percentages separately. The total adds table entries. Monaco’s
          zero denominator cannot support a comparison. CC BY 4.0.
        </p>
      </details>
    </>
  )
}

export default function Exposure(props: DeskProps) {
  const { id } = props
  const scope = { ...props, nation: countryName(props) }
  const [view, set] = useState(() => exposureFromQuery(new URL(location.href).searchParams))
  const [, moved] = useState(0)
  const { risk, year, change } = view
  const fire = isFire(risk)
  const drought = isDrought(risk)
  const layer = useMemo(() => exposureLayer(view), [view])
  function update(patch: Partial<ExposureView>) {
    const next = normalizeExposure({ ...view, ...patch })
    set(next)
    updateSearch({
      risk: next.risk,
      year: next.year,
      cut: isFire(next.risk) ? undefined : next.cut,
      weight: next.metric,
      unit: next.relative ? undefined : 'absolute',
      compare: next.change ? 'periods' : undefined,
    })
  }
  function switchLayer(risk: Hazard) {
    const previous = dataPeriod(view.risk)
    update({
      risk,
      year: year === previous.end ? dataPeriod(risk).end : year,
      cut: previous.unit === dataPeriod(risk).unit ? view.cut : 0,
    })
  }
  const point = pointFor({ ...scope, url: new URL(location.href) })
  const pin = new URLSearchParams(location.search)
  pin.set('lon', String(point[0]))
  pin.set('lat', String(point[1]))
  const related = localMaps({ id, year, query: pin })
  const nav = { view, update }
  return (
    <div className="x-exposure">
      <FieldMap
        {...props}
        layer={layer}
        onPin={() => moved((v) => v + 1)}
        heading={
          <select
            className="earth-choose"
            aria-label="Hazard layer"
            value={risk}
            onChange={(e) => switchLayer(e.target.value as Hazard)}
          >
            {riskKeys.map((k) => (
              <option key={k} value={k}>
                {hazards[k]}
              </option>
            ))}
          </select>
        }
        tools={
          <>
            {!fire && (
              <select
                value={change ? 'periods' : 'year'}
                aria-label="Weather comparison"
                onChange={(e) => update({ change: e.target.value === 'periods' })}
              >
                <option value="year">Single year</option>
                <option value="periods">Change in frequency</option>
              </select>
            )}
            {change ? <Cut {...nav} prefix="Frequency" /> : <Years {...nav} prefix="Map" />}
          </>
        }
      >
        <Pin {...nav} scope={scope} />
      </FieldMap>
      <div className="earth-ties">
        <a href="#footprint">{fire ? 'Burned surface' : 'Population & crops'} ↓</a>
        <a href="#exposure-comparison">Country comparison ↓</a>
        <a href="#flood">Flood exposure ↓</a>
        <a href={related('climate') + (drought ? '&layer=pre' : '&layer=tmp')}>Local climate →</a>
        <a href={related('climate', 0) + '&layer=humidity&air=wet29&airYear=' + Math.max(1973, Math.min(year, 2024))}>
          Humid heat →
        </a>
        <a href={related(fire ? 'forests' : 'land')}>{fire ? 'Forest inventory' : 'Crop yields'} →</a>
        {displacement({ id, year, hazard: fire ? 'wildfire' : drought ? 'drought' : 'extreme' })}
      </div>
      {fire ? <Fire {...nav} scope={scope} /> : <ClimateExposure {...nav} scope={scope} />}
      <Flood scope={scope} />
    </div>
  )
}
