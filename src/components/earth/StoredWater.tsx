import { localMaps } from '../../model/atlas-period.ts'
import { useMemo, useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import {
  param,
  pointFor,
  cellAt,
  positionInUrl,
  updateSearch,
  type Coordinate,
  globalView,
  magnify,
} from '../../model/earth/field.ts'
import { mapToPixel, fieldPath } from '../../model/earth/projection.ts'
import { quantity } from '../../model/earth/observations.ts'
import { basinSource, type Basins } from '../../model/earth/water.ts'
import {
  massScale,
  volumeScale,
  calendarPeers,
  comparisonModes,
  displayMonth,
  massHistory,
  monthMean,
  signed,
  storageCredit,
  csvLink,
  storageLayer,
  storageRoot,
  units,
  type WaterReference,
  type WaterMode,
  type WaterUnit,
  type WaterMass,
  type Datum,
} from '../../model/earth/storage.ts'
import { useBinary, useJSON } from './useGrid.ts'
import WaterCalendar from './WaterCalendar.tsx'
import FieldMap from './FieldMap.tsx'

const mapUrl = storageRoot + 'basins.bin'
const massUrl = storageRoot + 'mass.json'
function BasinList({
  areas,
  readings,
  selected,
  unit,
  period,
  select,
  mass,
}: {
  areas: Basins
  readings: Record<number, number>
  selected?: number
  unit: string
  period: string
  select: (code: number) => void
  mass: WaterMass
}) {
  const rank = useRanking()
  const data = rank.sort(
    Object.entries(readings).map(([k, value]) => ({
      code: Number(k),
      name: areas[Number(k)].name,
      value,
      area: mass.basins[Number(k)].land,
    })),
    { name: (r) => r.name, value: (r) => r.value, area: (r) => r.area },
  )
  return (
    <details className="store-more">
      <summary>
        {data.length} large basins · {period}
      </summary>
      <div className="store-list">
        <table>
          <thead>
            <tr>
              <th>{rank.heading('name', 'Basin', true)}</th>
              <th>{rank.heading('area', 'Matched km²')}</th>
              <th>{rank.heading('value', 'Δ ' + unit)}</th>
            </tr>
          </thead>
          <tbody key={rank.key}>
            {data.map((row) => (
              <tr key={row.code} className={row.code === selected ? 'store-chosen' : ''}>
                <th>
                  <button type="button" onClick={() => select(row.code)}>
                    {row.name} ↑
                  </button>
                </th>
                <td>
                  <a href={basinSource}>{Math.round(row.area).toLocaleString('en')}</a>
                </td>
                <td>
                  <a href={storageCredit.csr}>{signed(row.value)}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
type BasinChartProps = {
  record: number
  mass: WaterMass
  history: Datum[]
  reference: WaterReference
  index: number
  pick: (i: number) => void
  name: string
}
function BasinHistory({ record, mass, history, reference, index, pick, name }: BasinChartProps) {
  const { mode, unit } = reference
  const source = mass.basins[record]
  const [stamp, start, last] = mass.periods[index]
  const item = history[index]
  const base = monthMean({ periods: mass.periods, mm: source.mm })[Number(stamp.slice(5, 7)) - 1]
  const { peers } = calendarPeers({ data: history, index })
  const rank = peers.indexOf(item) + 1
  const suffix = unit === 'mm' ? ' mm' : ' km³'
  const table = csvLink([
    [
      'Basin',
      'Midpoint date',
      'Start',
      'End',
      'Included area km²',
      'Water equivalent mm vs 2004–09',
      'Reference',
      'Difference' + suffix,
    ],
    ...mass.periods.map((t, i) => [
      name,
      ...t,
      source.land,
      source.mm[i],
      comparisonModes[mode],
      Number(history[i].value?.toFixed(4)),
    ]),
  ])
  return (
    <>
      <WaterCalendar
        title={name + ' water storage'}
        source={storageCredit.csr}
        data={history}
        index={index}
        pick={pick}
        label={(v) => signed(v) + suffix}
        stops={unit === 'mm' ? massScale : volumeScale}
      />
      <div className="store-pair">
        <span>
          {start.slice(0, 7) === last.slice(0, 7)
            ? Number(start.slice(8)) + '–' + displayMonth(last, true)
            : displayMonth(start, true) + ' – ' + displayMonth(last, true)}
        </span>
        <a download={'storage-' + record + '.csv'} href={table}>
          Basin CSV ↓
        </a>
      </div>
      <div className="store-pair">
        <span>Low to high · {displayMonth(stamp).slice(0, 3)}</span>
        <b>
          № {rank} of {peers.length}
        </b>
      </div>
      <div className="store-pair">
        <span>Matched basin area</span>
        <a href={basinSource}>{Math.round(source.land).toLocaleString('en')} km²</a>
      </div>
      <details className="store-more">
        <summary>Reading the difference</summary>
        <p>
          {signed(source.mm[index], 3)} mm from the 2004–09 mean
          {mode === 'season' ? (
            <>
              {' '}
              minus {signed(base ?? 0, 3)} mm for the average {displayMonth(stamp).slice(0, 3)} in those six years
            </>
          ) : null}
          .
        </p>
        <p>
          {signed(source.mm[index] - (mode === 'season' ? (base ?? 0) : 0), 2)} mm × {quantity(source.land, 9)} km² ÷
          1,000,000 ≈ {signed(((source.mm[index] - (mode === 'season' ? (base ?? 0) : 0)) * source.land) / 1e6, 2)} km³.
        </p>
        <p>
          {((100 * source.land) / source.area).toFixed(2)}% of this mapped basin passes the satellite land mask. A
          thinner water layer can mean less snow or drier soils even when a reservoir is full.
        </p>
      </details>
    </>
  )
}
export default function StoredWater(props: DeskProps) {
  const { id, choose } = props
  const data = useJSON<WaterMass>(massUrl)
  const basins = useJSON<Basins>('/atlas/earth/basins.json')
  const outlines = useJSON<Record<number, Coordinate[][]>>('/atlas/earth/basin-lines.json')
  const grid = useBinary(mapUrl, 4320 * 4320)
  const ids = useMemo(() => (grid?.result ? new Uint16Array(grid.result) : undefined), [grid])
  const [stamp, selectDate] = useState(() => new URL(location.href).searchParams.get('observed') ?? '')
  const [mode, selectMode] = useState(() =>
    param<WaterMode>({ key: 'baseline', values: ['season', 'mean'], fallback: 'season' }),
  )
  const [unit, selectUnit] = useState(() =>
    param<WaterUnit>({ key: 'waterUnit', values: ['mm', 'volume'], fallback: 'mm' }),
  )
  const [, recheck] = useState(0)
  const [turn, reset] = useState(0)
  const mass = data?.value
  const regions = basins?.value
  const requested = mass?.periods.findIndex((row) => row[0] === stamp) ?? -1
  const index = requested < 0 ? (mass?.periods.length ?? 1) - 1 : requested
  const selected = mass?.periods[index][0] ?? ''
  const results = useMemo(() => {
    const values: Record<number, Datum[]> = {}
    if (mass)
      for (const [k, v] of Object.entries(mass.basins))
        values[+k] = massHistory({ record: v, periods: mass.periods, reference: { mode, unit } })
    return values
  }, [mass, unit, mode])
  const values = useMemo(
    () => Object.fromEntries(Object.entries(results).map(([k, row]) => [k, row[index].value!])),
    [results, index],
  )
  const layer = useMemo(() => storageLayer({ mode, unit, values, stamp: selected }), [values, selected, mode, unit])
  const codes = useMemo(
    () =>
      regions
        ? Object.keys(results)
            .map(Number)
            .sort((a, b) => regions[a].name.localeCompare(regions[b].name))
        : [],
    [regions, results],
  )
  if (data?.failed || grid?.error || basins?.failed)
    return (
      <p className="sub">
        Basin records unavailable. <a href={storageCredit.csr}>See the satellite archive ↗</a>
      </p>
    )
  if (!mass || !regions || !ids)
    return (
      <p id="basin-storage" className="sub store-loading">
        Loading water storage…
      </p>
    )
  const codeAt = (point: Coordinate) => ids[cellAt({ point, width: 4320 }).index]
  const url = new URL(location.href)
  const target = pointFor({ ...props, url })
  const local = codes.filter((k) => regions[k].anchors[id]).sort((a, b) => regions[b].land[id] - regions[a].land[id])
  // A pin is authoritative even when it falls in a gap. Only an unpinned
  // country may default to its largest basin with a satellite series.
  const start: Coordinate =
    positionInUrl(url) ?? (regions[codeAt(target)] ? target : (regions[local[0]]?.anchors[id] ?? target))
  const code = codeAt(start)
  const area = regions[code]
  const paths = outlines?.value?.[code]
  const path = paths ? fieldPath({ type: 'MultiLineString', coordinates: paths }) : undefined
  function chooseRegion(k: number) {
    const area = regions?.[k]
    if (!area) return
    const place = area.anchors[id] ? id : Object.keys(area.land).sort((a, b) => area.land[b] - area.land[a])[0]
    const point = area.anchors[place]
    const angle = magnify({
      view: globalView,
      ratio: Math.min(7, Math.max(2.2, 5700 / Math.sqrt(mass!.basins[k].area))),
      pivot: mapToPixel({ view: globalView, point: area.center }),
      center: true,
    })
    choose(place)
    updateSearch({ lon: point[0], lat: point[1], view: [angle.k, angle.x, angle.y].map((n) => n.toFixed(3)).join(',') })
    window.dispatchEvent(new Event('atlas-position'))
    reset((n) => n + 1)
  }
  function pick(i: number) {
    const next = mass?.periods[i]?.[0]
    if (next) {
      selectDate(next)
      updateSearch({ observed: next })
    }
  }
  const pinnedQuery = new URLSearchParams(url.search)
  pinnedQuery.set('lat', String(start[1]))
  pinnedQuery.set('lon', String(start[0]))
  const related = localMaps({ id, query: pinnedQuery, year: Number(selected.slice(0, 4)) })
  return (
    <div id="basin-storage">
      <FieldMap
        {...props}
        key={turn}
        layer={layer}
        startPoint={start}
        onSample={(p) => regions[codeAt(p)]?.name}
        onPin={() => recheck((n) => n + 1)}
        overlay={(view) =>
          path ? (
            <>
              <path d={path} fill="none" stroke="#fff9ee" strokeWidth={3 / view.k} />
              <path d={path} fill="none" stroke="#2d302a" strokeWidth={1.5 / view.k} />
            </>
          ) : null
        }
        tools={
          <>
            <select
              aria-label="Storage comparison"
              value={mode}
              onChange={(e) => {
                selectMode(e.target.value as WaterMode)
                updateSearch({ baseline: e.target.value })
              }}
            >
              {Object.entries(comparisonModes).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select
              aria-label="Basin storage units"
              value={unit}
              onChange={(e) => {
                selectUnit(e.target.value as WaterUnit)
                updateSearch({ waterUnit: e.target.value })
              }}
            >
              {Object.entries(units).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select aria-label="Observation midpoint" value={index} onChange={(e) => pick(+e.target.value)}>
              {mass.periods
                .map(([s], i) => (
                  <option value={i} key={s}>
                    {displayMonth(s, true)}
                  </option>
                ))
                .reverse()}
            </select>
          </>
        }
      >
        <select
          className="store-basin"
          aria-label="Large drainage basin"
          value={area ? code : ''}
          onChange={(e) => chooseRegion(Number(e.target.value))}
        >
          {!area && <option value="">Choose a large basin</option>}
          {local.length > 0 && (
            <optgroup label={'Within ' + id}>
              {local.map((k) => (
                <option value={k} key={k}>
                  {regions[k].name}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="World">
            {codes
              .filter((k) => !local.includes(k))
              .map((k) => (
                <option value={k} key={k}>
                  {regions[k].name}
                </option>
              ))}
          </optgroup>
        </select>
        {area ? (
          <BasinHistory
            key={code}
            record={code}
            mass={mass}
            history={results[code]}
            reference={{ mode, unit }}
            index={index}
            pick={pick}
            name={area.name}
          />
        ) : (
          <>
            <p className="sub">No estimate at this pin. Basin coverage starts at 200,000 km² of matched land.</p>
            <div className="store-pair">
              {[7003, 3005, 1003].map((k) => (
                <button type="button" onClick={() => chooseRegion(k)} key={k}>
                  {regions[k].name}
                </button>
              ))}
            </div>
          </>
        )}
      </FieldMap>
      <div className="store-meta">
        <BasinList
          areas={regions}
          readings={values}
          period={displayMonth(selected, true)}
          selected={code}
          unit={unit === 'mm' ? 'mm' : 'km³'}
          mass={mass}
          select={(k) => {
            chooseRegion(k)
            document.getElementById('basin-storage')?.scrollIntoView()
          }}
        />
        <details className="store-more">
          <summary>Coverage · {mass.periods.length} satellite windows, 2002–26</summary>
          <p>
            Each colour represents a whole FAO drainage area. The satellite signal measures a change in mass. The map
            expresses it as an equivalent layer of water, or its volume. It cannot separate usable freshwater from other
            stores.
          </p>
          <p>
            Select a cell to map that observation. White gaps have no midpoint. Two windows share October 2011 and
            another two share April 2015. Each keeps its own dates and appears separately in the ranking.
          </p>
          <p>
            We include basins with at least 90% area coverage and 200,000 km² on the CSR land mask. Areas are weighted
            on the ellipsoid. The reference month is the mean of the six matching observations in 2004–09.
          </p>
          <p>
            Data downloaded from <a href={storageCredit.csr}>UT Austin · Center for Space Research</a>.{' '}
            <a href={storageCredit.methods}>Save, Bettadpur & Tapley (2016)</a> ·{' '}
            <a href={storageCredit.mass}>Save (2020)</a> · <a href={massUrl}>All aggregates</a>
          </p>
        </details>
      </div>
      <div className="store-nav">
        <a href={related('water')}>River basins →</a>
        <a href={related('exposure') + '&risk=spei12'}>Drought →</a>
      </div>
    </div>
  )
}
