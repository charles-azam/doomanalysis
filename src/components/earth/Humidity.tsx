import { useMemo, type ReactNode } from 'react'
import {
  airLayer,
  airVariables,
  airBytes,
  months,
  firstYear,
  lastYear,
  qualitySource,
  airURL,
  airFormat,
  measures,
  humidPoint,
  humidCSV,
  isExtreme,
  qualityLabel,
  hadURL,
  paperExtreme,
  type AirView,
  type AirMeasure,
} from '../../model/earth/humidity.ts'
import { cellAt, compass, type Coordinate } from '../../model/earth/field.ts'
import { fieldProjection } from '../../model/earth/projection.ts'
import type { DeskProps } from '../AtlasDesk.tsx'
import FieldMap from './FieldMap.tsx'
import { useBinary } from './useGrid.ts'
import Series from './Series.tsx'
import '../../styles/earth-humidity.css'

function frame(point: Coordinate) {
  const [x, y] = cellAt({ point, width: 72 }).center
  const coords = [
    [x - 2.5, y - 2.5],
    [x + 2.5, y - 2.5],
    [x + 2.5, y + 2.5],
    [x - 2.5, y + 2.5],
  ] as Coordinate[]
  return 'M' + coords.map((a) => fieldProjection(a)!.join(',')).join('L') + 'Z'
}
type Control = { view: AirView; update: (v: Partial<AirView>) => void }
function AirTools({ view, update }: Control) {
  return (
    <>
      <select
        aria-label="Humidity measure"
        value={view.measure}
        onChange={(e) => update({ measure: e.target.value as AirMeasure })}
      >
        {measures.map((k) => (
          <option key={k} value={k}>
            {airVariables[k][0]}
          </option>
        ))}
      </select>
      <select aria-label="Observation month" value={view.month} onChange={(e) => update({ month: +e.target.value })}>
        {months.map((label, i) => (
          <option key={label} value={i + 1}>
            {label}
          </option>
        ))}
      </select>
      <select aria-label="Observation year" value={view.year} onChange={(e) => update({ year: +e.target.value })}>
        {Array.from({ length: lastYear - firstYear + 1 }, (_, i) => (
          <option key={i} value={lastYear - i}>
            {lastYear - i}
          </option>
        ))}
      </select>
    </>
  )
}
type State = NonNullable<ReturnType<typeof humidPoint>>
function Readout({ at, view, update }: Control & { at: State }) {
  const { measure, year, month } = view
  const [title, , unit] = airVariables[measure]
  const url = airURL(measure)
  const { current, seasonal } = at
  const show = (a?: number) => (a == null ? '—' : airFormat(a) + ' ' + unit)
  const points = seasonal.flatMap((p) => [p.value, p.reference]).filter((a): a is number => a != null)
  const lo = Math.min(0, ...points)
  const hi = Math.max(1, ...points)
  const pos = (n: number) => 6 + (82 * (hi - n)) / (hi - lo)
  const warning = current.score != null && current.score >= 7
  return (
    <div className="humidity-notes">
      <div>
        <h3>
          {months[month - 1]} {year}
        </h3>
        <span>{compass(at.cell.center, 1)}</span>
      </div>
      <div>
        <span>{title}</span>
        <a href={url}>{show(current.value)}</a>
      </div>
      <div>
        <span>1991–2020</span>
        <a href={url}>{show(current.reference)}</a>
      </div>
      <div>
        <span>Stations</span>
        <a href={url}>{current.stations ?? '—'}</a>
      </div>
      {isExtreme(measure) ? (
        <div>
          <span>Quality</span>
          <a href={qualitySource}>
            {current.score != null ? qualityLabel(current.score) + ' · ' + current.score : '—'}
          </a>
        </div>
      ) : (
        <div>
          <span>Uncertainty · 2σ</span>
          <a href={url}>
            {current.uncertainty != null
              ? '±' + airFormat(current.uncertainty) + ' ' + (unit === '%' ? 'pp' : unit)
              : '—'}
          </a>
        </div>
      )}
      {warning ? (
        <p className="sub">Withheld · Met Office quality score ≥7.</p>
      ) : current.value == null ? (
        <p className="sub">No station result in this cell for {months[month - 1]}.</p>
      ) : null}
      {points.length > 0 && (
        <>
          <div className="humidity-months" role="group" aria-label="Choose a month">
            {seasonal.map(({ value, reference }, i) => (
              <button
                type="button"
                className={month === i + 1 ? 'picked' : ''}
                key={i}
                aria-pressed={month === i + 1}
                aria-label={months[i] + ' ' + year + ' · ' + show(value) + ' · 1991–2020 ' + show(reference)}
                title={months[i] + ' · ' + show(value) + ' / ' + show(reference)}
                onClick={() => update({ month: i + 1 })}
              >
                <svg viewBox="0 0 20 94" preserveAspectRatio="none" aria-hidden="true">
                  {value != null ? (
                    <rect
                      x={3}
                      width={14}
                      y={pos(Math.max(0, value))}
                      height={Math.max(1, Math.abs(pos(value) - pos(0)))}
                    />
                  ) : (
                    <text x={10} y={pos(0) - 7} textAnchor="middle">
                      ×
                    </text>
                  )}
                  <line x2="20" y1={pos(0)} y2={pos(0)} stroke="#babbb2" />
                  {reference != null && (
                    <line x1="1" x2="19" y1={pos(reference)} y2={pos(reference)} stroke="#262620" strokeWidth="1.5" />
                  )}
                </svg>
                {months[i][0]}
              </button>
            ))}
          </div>
          <p className="sub">Bars · {year} · Lines · 1991–2020 · × Missing</p>
        </>
      )}
      <p className="sub">
        <a href="#humidity-history">Monthly record ↓</a> · {at.observed} cells mapped
      </p>
    </div>
  )
}
function RecordByMonth({ view, at, update, csv }: Control & { at: State; csv?: string }) {
  const { measure, month, year } = view
  const extreme = isExtreme(measure)
  const [title, , unit] = airVariables[measure]
  const url = airURL(measure)
  const centre = compass(at.cell.center, 1)
  return (
    <section id="humidity-history" className="earth-block humidity-history">
      <header>
        <h2>
          {title} · {months[month - 1]}
        </h2>
        <a href={csv} download={'HadISDH-' + measure + '-' + at.cell.center.join('_') + '.csv'}>
          All months ↓
        </a>
      </header>
      <p className="sub">
        {centre} · 5° land station grid · {at.series.filter((x) => x != null).length} of {lastYear - firstYear + 1}{' '}
        {months[month - 1]} observations · Stations can change or span borders
      </p>
      <div className="earth-pair">
        <div>
          <Series
            title={months[month - 1]}
            unit={unit}
            start={firstYear}
            active={year}
            pick={(y) => update({ year: y })}
            selectOnClick
            axisZero={unit !== '°C'}
            lines={[{ points: at.series, label: title, href: url, digits: 2, color: '#215d60' }]}
          />
          <p className="sub">
            {measure === 'rh' ? (
              'Relative humidity measures how close air is to saturation at its current temperature.'
            ) : measure === 'q' ? (
              'Specific humidity measures the mass of water vapour per kilogram of moist air.'
            ) : measure === 'temp' ? (
              'Air temperature is the dry-bulb reading.'
            ) : measure === 'hot' ? (
              'Each station reports the percentage of days reaching 35°C air temperature.'
            ) : (
              <>
                Wet-bulb temperature reflects how far evaporation can cool the air.{' '}
                {measure === 'peak'
                  ? 'Each station contributes its highest value for that month.'
                  : measure === 'tw'
                    ? 'The map shows the monthly mean.'
                    : 'Each station contributes its share of days reaching the threshold, even briefly.'}
              </>
            )}
          </p>
          <p className="sub">
            {extreme
              ? 'The map averages station indices. A share of days does not measure hours of exposure.'
              : 'The uncertainty column gives the published two-sigma estimate.'}
          </p>
        </div>
        <div>
          <table aria-label="Station observations by month">
            <thead>
              <tr>
                <th>Month</th>
                <th>{year}</th>
                <th>1991–20</th>
                <th>Stations</th>
                <th>{extreme ? 'Quality' : '±2σ'}</th>
              </tr>
            </thead>
            <tbody>
              {at.seasonal.map((r, i) => (
                <tr key={i} className={i + 1 === month ? 'picked' : ''}>
                  <th scope="row">
                    <button type="button" onClick={() => update({ month: i + 1 })}>
                      {months[i].slice(0, 3)}
                    </button>
                  </th>
                  {[r.value, r.reference].map((n, j) => (
                    <td key={j}>{n == null ? '—' : <a href={url}>{airFormat(n)}</a>}</td>
                  ))}
                  <td>{r.stations == null ? '—' : <a href={url}>{r.stations}</a>}</td>
                  <td>
                    {r.score != null ? (
                      <a href={qualitySource} title={'HQ ' + r.score}>
                        {qualityLabel(r.score)}
                      </a>
                    ) : r.uncertainty != null ? (
                      <a href={url}>{airFormat(r.uncertainty)}</a>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <details className="earth-method">
        <summary>Coverage and measurement</summary>
        <p>
          The <a href={hadURL}>Met Office</a> assigns 2 m land station observations to 5° cells. A coloured cell can
          include sea and several countries. The marker outlines the whole cell. The finer CRU grid below uses a
          different network and method.
        </p>
        <p>
          Each year uses the station reports available that month. The 1991–2020 column uses the published reference for
          that calendar month. Station sets vary, so subtracting the two columns can differ from the source’s separate
          station anomaly series.
        </p>
        <p>
          <a href={qualitySource}>Extreme indices</a> with a homogenisation quality score of 7 or more are withheld. A
          single station can drive a result. The peak and threshold series have different meanings. Published
          percentages may capture a short observation between longer cooler periods.
        </p>
        <p>
          The <a href={hadURL}>provisional 2025 edition</a> changes station networks and loses coverage. This view keeps
          the 1973–2024 series. <a href={paperExtreme}>Index construction</a> ·{' '}
          <a href="/atlas/earth/readme.txt">File definitions and licence</a>
        </p>
      </details>
    </section>
  )
}
export function HumidityMap({
  desk,
  heading,
  view,
  update,
  point,
  moved,
}: { desk: DeskProps; heading: ReactNode; point: Coordinate; moved: () => void } & Control) {
  const layer = useMemo(() => airLayer(view), [view])
  const file = useBinary(layer.url, airBytes)
  const buffer = file?.result
  const at = humidPoint({ view, point, buffer })
  const [lon, lat] = point
  const csv = useMemo(() => {
    if (!buffer) return
    const rows = humidCSV({ view, point: [lon, lat], buffer })
    return rows ? 'data:text/csv;charset=utf-8,' + encodeURIComponent(rows) : undefined
  }, [lon, lat, buffer, view])
  return (
    <>
      <FieldMap
        {...desk}
        layer={layer}
        heading={heading}
        onPin={moved}
        tools={<AirTools view={view} update={update} />}
        overlay={({ k }) => <path d={frame(point)} stroke="#282f34" fill="none" strokeWidth={1.3 / k} />}
      >
        {at ? (
          <Readout at={at} view={view} update={update} />
        ) : (
          <p className="sub">{file?.error ? 'Observations unavailable.' : 'Loading station data…'}</p>
        )}
      </FieldMap>
      {at && <RecordByMonth at={at} view={view} update={update} csv={csv} />}
    </>
  )
}
