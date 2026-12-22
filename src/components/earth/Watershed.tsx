import { useMemo, useState } from 'react'
import { fieldPath, mapToPixel } from '../../model/earth/projection.ts'
import { coverLayer, by4 } from '../../model/earth/cover.ts'
import {
  pointFor,
  cellAt,
  globalView,
  magnify,
  param,
  populationLayer,
  updateSearch,
  type Coordinate,
  type View,
} from '../../model/earth/field.ts'
import { weatherLayer } from '../../model/earth/weather.ts'
import { basinSource, waterSubjects, type Basins, type BasinField } from '../../model/earth/water.ts'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useJSON, useBinary } from './useGrid.ts'
import FieldMap from './FieldMap.tsx'
import {
  isPressure,
  pressureLayer,
  pressureMonths,
  pressures,
  pressureSources,
  stride,
  subBasinCount,
  type Pressure,
} from '../../model/earth/pressure.ts'
import { PressureTable, PressureLegend, PressureMethod } from './Pressure.tsx'
const subjects = { ...waterSubjects, ...pressures }
type Background = BasinField | Pressure
const local = (point: Coordinate, zoom: number) =>
  magnify({ view: globalView, ratio: zoom, pivot: mapToPixel({ view: globalView, point }), center: true })
const nile = local([30, 13], 3.7)
function areaKey(k: BasinField) {
  if (k === 'LC02' || k === 'LC04') return coverLayer(k)
  if (k === 'pop') return populationLayer
  const layer = weatherLayer({ key: k, era: '91' })
  return k === 'elevation' ? layer : { ...layer, detail: '1991–2020 · ' + layer.detail }
}
type Outlines = Record<number, Coordinate[][]>
function Outline({ lines, view }: { lines: Coordinate[][]; view: View }) {
  const path = useMemo(() => fieldPath({ type: 'MultiLineString', coordinates: lines }), [lines])
  if (!path) return null
  return (
    <>
      <path d={path} fill="none" stroke="#fffde7" strokeWidth={4 / view.k} strokeLinejoin="round" />
      <path
        d={path}
        fill="#fadb7209"
        fillRule="evenodd"
        stroke="#482619"
        strokeWidth={2 / view.k}
        strokeLinejoin="round"
      />
    </>
  )
}
export default function Watershed(props: DeskProps) {
  const { id, choose, countries } = props
  const [key, select] = useState(() =>
    param<Background>({ key: 'terrain', values: Object.keys(subjects) as Background[], fallback: 'pre' }),
  )
  const [revision, reset] = useState(0)
  const [, locate] = useState(0)
  const table = useJSON<Basins>('/atlas/earth/basins.json')
  const lines = useJSON<Outlines>('/atlas/earth/basin-lines.json')
  const raster = useBinary('/atlas/earth/basins.bin', 4320 * 4320)
  const ids = useMemo(() => (raster?.result ? new Uint16Array(raster.result) : undefined), [raster])
  const pressure = isPressure(key)
  const [month, setMonth] = useState(() =>
    Number(param({ key: 'waterMonth', values: pressureMonths.map((_, i) => String(i)), fallback: '0' })),
  )
  const sub = useBinary(pressure ? pressureSources.grid : undefined, 4320 * 4320)
  const monthly = useBinary(pressure ? pressureSources.profiles : undefined, subBasinCount * stride * 4)
  const profiles = useMemo(() => (monthly?.result ? new Float32Array(monthly.result) : undefined), [monthly])
  const subIndex = useMemo(() => (sub?.result ? new Uint16Array(sub.result) : undefined), [sub])
  const active = useMemo(
    () => (isPressure(key) ? pressureLayer({ indicator: key, month, table: profiles }) : areaKey(key)),
    [key, month, profiles],
  )
  function change(background: Background, period = month) {
    select(background)
    setMonth(period)
    updateSearch({
      terrain: background,
      waterMonth: isPressure(background) && background !== 'dryMonths' ? period : undefined,
    })
  }
  const point = pointFor({ ...props, url: new URL(location.href) })
  const code = (p: Coordinate) => ids?.[cellAt({ point: p, width: 4320 }).index] ?? 65535
  const region = code(point)
  const record = table?.value?.[region]
  const shapes = lines?.value?.[region]
  const territories = Object.entries(record?.land ?? {}).sort((a, b) => b[1] - a[1])
  const size = territories.reduce((sum, [, n]) => sum + n, 0)
  const options = useMemo(
    () =>
      Object.entries(table?.value ?? {})
        .filter(([, v]) => Object.keys(v.land).length > 0)
        .sort(([, a], [, b]) => a.name.localeCompare(b.name)),
    [table],
  )
  function focus(basin: number, iso?: string) {
    const area = table?.value?.[basin]
    if (!area) return
    const entries = Object.entries(area.land).sort((a, b) => b[1] - a[1])
    const target = iso ?? (area.anchors[id] ? id : entries[0]?.[0])
    if (!target) return
    const p = area.anchors[target] ?? area.center
    choose(target)
    const center = iso ? p : area.center
    const surface = entries.reduce((s, [, area]) => s + area, 0)
    const view = local(center, Math.min(11, Math.max(3, 6500 / Math.sqrt(surface))))
    updateSearch({ lon: p[0], lat: p[1], view: [view.k, view.x, view.y].map((n) => n.toFixed(3)).join(',') })
    reset((n) => n + 1)
  }
  return (
    <>
      <FieldMap
        {...props}
        key={revision}
        streams
        layer={active}
        initial={id === 'EGY' ? nile : undefined}
        onPin={() => locate((n) => n + 1)}
        onSample={(p) => table?.value?.[code(p)]?.name}
        overlay={(view) => (shapes ? <Outline lines={shapes} view={view} /> : null)}
        heading={<span>{pressure ? 'Seasonal water pressure' : 'River basins'}</span>}
        legend={isPressure(key) ? <PressureLegend indicator={key} /> : undefined}
        tools={
          <>
            <select value={key} aria-label="Basin background" onChange={(e) => change(e.target.value as Background)}>
              {Object.entries(subjects).map(([v, n]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </select>
            {pressure && key !== 'dryMonths' && (
              <select
                aria-label="Monthly water pressure"
                value={month}
                onChange={(e) => change(key, Number(e.target.value))}
              >
                {pressureMonths.map((label, i) => (
                  <option value={i} key={label}>
                    {i === 0 ? 'Annual' : label}
                  </option>
                ))}
              </select>
            )}
          </>
        }
      >
        {isPressure(key) ? (
          <PressureTable
            indicator={key}
            month={month}
            change={change}
            row={subIndex?.[cellAt({ point, width: 4320 }).index]}
            table={profiles}
            failed={monthly?.error || sub?.error}
          />
        ) : (
          <div className="earth-basin">
            <select
              aria-label="Drainage area"
              value={options.some(([k]) => Number(k) === region) ? region : ''}
              onChange={(e) => focus(Number(e.target.value))}
            >
              <option disabled value="">
                Select a basin
              </option>
              {options.map(([id, r]) => (
                <option key={id} value={id}>
                  {r.name}
                </option>
              ))}
            </select>
            {size > 0 ? (
              <>
                <p className="sub">
                  ≈{size.toLocaleString('en', { maximumSignificantDigits: 4 })} km² mapped land ·{' '}
                  <a href={basinSource}>FAO, 2026</a>
                </p>
                <div className="earth-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Territory</th>
                        <th>km²</th>
                        <th>Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {territories.map(([iso, area]) => (
                        <tr key={iso} className={id === iso ? 'picked' : ''}>
                          <td>
                            <button type="button" onClick={() => focus(region, iso)}>
                              {countries.find((c) => c.id === iso)?.name ?? iso}
                            </button>
                          </td>
                          <td>
                            <a href="/atlas/earth/basins.json" download>
                              {area.toLocaleString('en')}
                            </a>
                          </td>
                          <td>{area / size < 0.0005 ? '<0.1' : ((100 * area) / size).toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <small>Land shares only. Small overlaps can reflect differences in mapped borders.</small>
              </>
            ) : (
              <p className="sub">
                {raster?.error || table?.failed
                  ? 'Drainage map unavailable.'
                  : !table || !raster
                    ? 'Loading basins…'
                    : 'No matching land at this pin.'}
              </p>
            )}
          </div>
        )}
      </FieldMap>
      <div className="earth-ties pressure-link">
        {pressure ? (
          <button type="button" onClick={() => change('pre')}>
            Basin countries & rainfall ↑
          </button>
        ) : (
          <button type="button" onClick={() => change('dryMonths')}>
            High-stress months at this pin ↑
          </button>
        )}
      </div>
      {pressure && <PressureMethod />}
      <details className="earth-method">
        <summary>Basin boundaries, rivers and small overlaps</summary>
        <p>
          <a href={basinSource}>FAO. 2026. Major hydrological basins v2</a> ·{' '}
          <a href="https://storage.googleapis.com/fao-maps-catalog-data/projects/SDG6-Basin-Maps/FAO_MBM_v2.zip">
            Original boundaries
          </a>{' '}
          · <a href={by4.href}>{by4.label}</a>. The dark line traces the selected basin or coastal drainage region.
          River lines and country outlines come from <a href="https://www.naturalearthdata.com/">Natural Earth</a>.
        </p>
        <p>
          Each 5′ cell counts toward the basin and atlas territory containing its centre. Rows are weighted by surface
          area on a sphere with radius 6,371 km. Shares use the total area assigned to listed territories. Small
          overlaps can result from different border definitions. Some islands have no shared cell. The selector includes{' '}
          {options.length} of 230 regions.
        </p>
        <p>
          <a href="/atlas/earth/basins.bin" download>
            Basin IDs ↓
          </a>{' '}
          ·{' '}
          <a href="/atlas/earth/basins.json" download>
            Mapped areas and pin locations ↓
          </a>
        </p>
      </details>
    </>
  )
}
