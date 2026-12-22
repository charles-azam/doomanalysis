import { useNearbySection } from '../earth/useNearbySection.ts'
import { useMemo, useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import FieldMap from '../earth/FieldMap.tsx'
import { useBinary } from '../earth/useGrid.ts'
import { cellAt, globalView, magnify, type Coordinate } from '../../model/earth/field.ts'
import { mapToPixel } from '../../model/earth/projection.ts'
import { amount, param, share as saveSection, total, valid } from '../../model/resources/format.ts'
import {
  atLocation,
  basinNames,
  fuelSources as sources,
  geology,
  provinceLayer,
  showFuel,
  type Assessment,
  type AssessmentBook,
  type BasinMetric,
} from '../../model/resources/fuels.ts'
import resource from '../../data/atlas/resources/basins.json'
const book: AssessmentBook = resource
const byId = new Map(book.areas.map((area) => [area.id, area]))
const guyanaUnit = byId.get('60210101')!
const snapshot = '/atlas/resources/fuels/basins.json'
const base = 'https://pubs.usgs.gov/dds/dds-069/dds-069-ff/'
const metrics = Object.keys(basinNames) as BasinMetric[]
const unitName = (measure: BasinMetric) => (measure === 'oil' ? 'bn bbl' : 'Tcf')

function Interval({ area, measure }: { area: Assessment; measure: BasinMetric }) {
  const limits = geology({ unit: area, measure })
  if (!limits) return <p className="sub">No estimate for this product.</p>
  const { low, median, high, mean } = limits
  const ticks = [
    ['F95', low],
    ['F50', median],
    ['F5', high],
  ] as const
  const peak = Math.max(high, mean)
  const fraction = (v: number) => (peak ? (100 * v) / peak : 0)
  return (
    <>
      <div className="fuel-ledger-row">
        <strong>Mean · {unitName(measure)}</strong>
        <a href={snapshot} className="res-stat">
          {showFuel(mean)}
        </a>
      </div>
      {peak > 0 && (
        <div className="petroleum-interval" aria-hidden="true">
          <div style={{ left: fraction(low) + '%', width: fraction(high - low) + '%' }} />
          <i style={{ left: fraction(median) + '%' }} />
          <b style={{ left: fraction(mean) + '%' }} />
        </div>
      )}
      <div className="petroleum-ticks">
        {ticks.map(([name, v]) => (
          <div key={name}>
            <small>{name}</small>
            <a href={snapshot}>{showFuel(v)}</a>
          </div>
        ))}
      </div>
      <p className="res-foot">
        F95, F50 and F5 are volumes USGS gave a 95%, 50% and 5% chance of meeting or exceeding.
      </p>
    </>
  )
}

function AssessmentReading({
  areas,
  measure,
  requested,
  inspect,
  locate,
  loading,
}: {
  areas: Assessment[]
  measure: BasinMetric
  requested?: string
  inspect: (id: string) => void
  locate: (unit: Assessment) => void
  loading: boolean
}) {
  const top = areas[0]
  if (!top)
    return (
      <div className="petroleum-reading">
        <h3>{loading ? 'Reading assessment…' : 'Outside mapped units'}</h3>
        {!loading && (
          <>
            <p className="sub">This point has no quantitative estimate in the 2012 assessment.</p>
            <button type="button" className="res-link" onClick={() => locate(guyanaUnit)}>
              Locate Guyana–Suriname
            </button>
          </>
        )}
      </div>
    )
  const selected = areas.find((unit) => unit.id === requested) ?? top
  return (
    <div className="petroleum-reading">
      {areas.length > 1 && (
        <div className="petroleum-overlap">
          <small>{areas.length} units overlap · map colour follows the largest mean</small>
          {areas.map((a) => (
            <button type="button" key={a.id} onClick={() => inspect(a.id)} aria-pressed={a.id === selected.id}>
              <span>{a.name}</span>
              <span>{showFuel(geology({ unit: a, measure })?.mean)}</span>
            </button>
          ))}
        </div>
      )}
      <p className="res-foot">
        {selected.province} · {selected.observed.slice(0, 4)}
      </p>
      <h3>
        <a href={selected.page}>{selected.name}</a>
      </h3>
      <Interval area={selected} measure={measure} />
      <details className="res-rule fuel-note">
        <summary>Field size and geological risk</summary>
        <p className="res-foot">
          USGS gave a <a href={snapshot}>{amount(100 * selected.chance)}% chance</a> of at least one undiscovered field
          reaching <a href={snapshot}>{total(selected.minimum)} million barrels of oil equivalent</a>. The estimates
          already include that risk.
        </p>
        <p className="res-foot">
          <a href={base + 'tabtables.zip'}>
            AU {selected.id} · {selected.observed}
          </a>
          {selected.inputProvince !== selected.province && <> · Input name {selected.inputProvince}</>}
          {selected.title !== selected.name && <> · Map name {selected.title}</>}
        </p>
      </details>
    </div>
  )
}

function ProvinceList({
  measure,
  locate,
  current,
}: {
  measure: BasinMetric
  locate: (unit: Assessment) => void
  current?: string
}) {
  const [text, filter] = useState('')
  const ranking = useRanking('mean')
  const phrase = text.trim().toLocaleLowerCase('en')
  const sorted = ranking.sort(
    book.areas.filter((unit) =>
      [unit.name, unit.region, unit.id, unit.title, unit.province, unit.inputProvince]
        .join(' ')
        .toLocaleLowerCase('en')
        .includes(phrase),
    ),
    {
      name: (r) => r.name,
      province: (r) => r.province,
      year: (r) => r.observed,
      low: (r) => r[measure][0],
      median: (r) => r[measure][1],
      high: (r) => r[measure][2],
      mean: (r) => r[measure][3],
    },
  )
  return (
    <div className="res-rule">
      <div className="res-line">
        <h3>Geological units · {unitName(measure)}</h3>
        <div className="fuel-filter">
          <small>
            {sorted.length} of {book.areas.length}
          </small>
          <input
            type="search"
            value={text}
            placeholder="Province, unit or region"
            aria-label="Filter geological units"
            onChange={(event) => filter(event.target.value)}
          />
        </div>
      </div>
      <div
        className="scroll res-table-wrap petroleum-list"
        key={ranking.key + measure + phrase}
        role="region"
        aria-label="Conventional resource estimates"
      >
        <table className="res-table">
          <thead>
            <tr>
              <th>{ranking.heading('name', 'Assessment unit', true)}</th>
              <th>{ranking.heading('province', 'Province', true)}</th>
              <th>{ranking.heading('year', 'Year')}</th>
              <th>{ranking.heading('mean', 'Mean')}</th>
              <th>{ranking.heading('low', 'F95')}</th>
              <th>{ranking.heading('median', 'F50')}</th>
              <th>{ranking.heading('high', 'F5')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((unit) => {
              const range = geology({ unit, measure })
              return (
                <tr key={unit.id} className={current === unit.id ? 'fuel-selected' : ''}>
                  <th scope="row">
                    <button
                      type="button"
                      className="res-link"
                      onClick={() => locate(unit)}
                      title={'Locate AU ' + unit.id + ' on map'}
                    >
                      {unit.name}
                    </button>
                  </th>
                  <td>{unit.province}</td>
                  <td>
                    <a href={unit.page}>{unit.observed.slice(0, 4)}</a>
                  </td>
                  {(['mean', 'low', 'median', 'high'] as const).map((key) => (
                    <td key={key}>
                      {range ? (
                        <a title={total(range[key]) + ' ' + unitName(measure) + ' · ' + unit.id} href={snapshot}>
                          {showFuel(range[key])}
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
        {!sorted.length && <p className="sub">No matching unit in this assessment.</p>}
      </div>
    </div>
  )
}

export function PetroleumBasins({ guyana, ...props }: DeskProps & { guyana?: number | null }) {
  const [measure, setMeasure] = useState<BasinMetric>(() =>
    valid({ key: 'basin', labels: basinNames, fallback: 'oil' }),
  )
  const [requested, select] = useState<string | undefined>(() => byId.get(param('unit') ?? '')?.id)
  const [reset, remount] = useState(0)
  const layer = useMemo(() => provinceLayer({ book, measure }), [measure])
  const { active, ref } = useNearbySection({ ids: ['basins'] })
  const raw = useBinary(active ? '/atlas/resources/basins.bin' : undefined, 4320 * 4320)?.result
  const grid = useMemo(() => (raw ? new Uint16Array(raw) : undefined), [raw])
  const pin = (byId.get(requested ?? '') ?? guyanaUnit).pin as Coordinate
  function sample(point: Coordinate) {
    const code = grid?.[cellAt({ point, width: 4320 }).index]
    return atLocation({ book, code, measure })
  }
  function inspect(id?: string) {
    select(id)
    saveSection({ section: 'basins', values: { unit: id ?? null } })
  }
  function locate(unit: Assessment, mode = measure) {
    const point = unit.pin as Coordinate
    const ratio = Math.max(2, Math.min(14, 330 / Math.sqrt(unit.count)))
    const view = magnify({ view: globalView, ratio, pivot: mapToPixel({ point, view: globalView }), center: true })
    select(unit.id)
    setMeasure(mode)
    saveSection({
      section: 'basins',
      values: {
        unit: unit.id,
        lat: point[1],
        lon: point[0],
        view: [view.k, view.x, view.y].map((x) => x.toFixed(5)).join(','),
        basin: mode,
      },
    })
    remount((n) => n + 1)
    window.dispatchEvent(new Event('atlas-position'))
    document.getElementById('basins')?.scrollIntoView()
  }
  return (
    <section ref={ref} id="basins" className="res-chapter">
      <FieldMap
        {...props}
        active={active}
        key={reset}
        layer={layer}
        startPoint={pin}
        heading="Conventional oil & gas"
        tools={
          <select
            value={measure}
            aria-label="Undiscovered conventional resource"
            onChange={(event) => {
              const selected = event.target.value as BasinMetric
              setMeasure(selected)
              saveSection({ section: 'basins', values: { basin: selected } })
            }}
          >
            {metrics.map((key) => (
              <option key={key} value={key}>
                {basinNames[key]}
              </option>
            ))}
          </select>
        }
        onPin={(point) => inspect(sample(point)[0]?.id)}
        onSample={(point) => sample(point)[0]?.name}
      >
        {({ point, loading }) => (
          <AssessmentReading
            areas={sample(point)}
            requested={requested}
            inspect={inspect}
            loading={loading}
            measure={measure}
            locate={locate}
          />
        )}
      </FieldMap>
      <div className="res-split res-rule">
        <div>
          <h3>
            <button type="button" className="res-link" onClick={() => locate(guyanaUnit, 'oil')}>
              Guyana–Suriname Basin
            </button>
          </h3>
          <div className="fuel-ledger-row">
            <span>2010 · Slope and Fan Reservoirs</span>
            <a href={guyanaUnit.page}>{showFuel(geology({ unit: guyanaUnit, measure: 'oil' })?.mean)} bn bbl mean</a>
          </div>
          <div className="fuel-ledger-row">
            <span>2015 · Liza discovery</span>
            <a href={sources.guyana}>Stabroek block</a>
          </div>
          <div className="fuel-ledger-row">
            <span>2019 · first crude production</span>
            <a href={sources.guyana.replace('#page=6', '#page=3')}>Guyana</a>
          </div>
          <div className="fuel-ledger-row">
            <span>2025 · Guyana output</span>
            <a href="/atlas/resources/fuels/hydrocarbons.json">{showFuel(guyana)} M bbl/d</a>
          </div>
        </div>
        <div>
          <h3>Assessment dates · 2003–12</h3>
          <p className="res-foot">
            Each estimate covers an entire geological unit. A unit can cross borders or sit above another. The volumes
            were undiscovered at assessment. Later discoveries and extraction change what remains.
          </p>
          <p className="res-foot">
            <a href={sources.conventional}>USGS scope</a> · Selected conventional provinces and the Arctic appraisal.
            Excludes heavy oil, oil sands, tight gas and shale. Tcf means trillion cubic feet.
          </p>
        </div>
      </div>
      <ProvinceList measure={measure} locate={locate} current={requested} />
    </section>
  )
}
