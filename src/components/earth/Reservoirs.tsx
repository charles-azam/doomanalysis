import { useMemo, useState } from 'react'
import { param, updateSearch, compass } from '../../model/earth/field.ts'
import { quantity } from '../../model/earth/observations.ts'
import {
  blockWidth,
  storageCredit,
  csvLink,
  storageRoot,
  reservoirRoot,
  formatSite,
  fillScale,
  capacityScale,
  reservoirDates,
  displayMonth,
  reservoirHistory,
  coverage,
  calendarPeers,
  selectedSite,
  reservoirMeasures,
  reservoirMonth,
  maxReservoirId,
  type Reservoir,
  type ReservoirIndex,
  type ReservoirMeasure,
  type History,
} from '../../model/earth/storage.ts'
import { useBinary, useJSON } from './useGrid.ts'
import type { DeskProps } from '../AtlasDesk.tsx'
import StorageMap, { WaterKey } from './StorageMap.tsx'
import WaterCalendar from './WaterCalendar.tsx'
import SiteList from './SiteList.tsx'

const sitesUrl = reservoirRoot + 'locations.json'
const src = storageCredit.grs
const gdw = storageCredit.gdw
const vol = (x: number) => quantity(x, 4)
const pct = (x: number) => quantity(x, 3) + '%'
const yms = reservoirDates.slice().reverse()
function HistoryPanel({
  site,
  index,
  pick,
  keyBelow,
}: {
  site: Reservoir
  index: number
  pick: (i: number) => void
  keyBelow: boolean
}) {
  const block = useBinary(reservoirRoot + 'h' + Math.floor(site.idx / blockWidth) + '.bin', blockWidth * 240 * 12)
  const rows = useMemo(
    () => (block?.result ? reservoirHistory({ site: site.idx, data: new Float32Array(block.result) }) : []),
    [block, site],
  )
  if (!rows.length) return <p className="sub">{block?.error ? 'History unavailable.' : 'Loading monthly levels…'}</p>
  const item = rows[index]
  const stats = coverage(rows)
  const { median, peers } = calendarPeers({ data: rows, index })
  const known = rows.filter((r) => r.value != null && !r.initial)
  const minimum = known.reduce<History | undefined>(
    (best, r) => (!best || r.value! < best.value! ? r : best),
    undefined,
  )
  const table = csvLink([
    [
      'GRanD',
      'Reservoir or dam',
      'Month',
      'Volume km3',
      'Surface km2',
      'Reference km3',
      'Fill percent',
      'Interpolated',
      'Initial filling',
    ],
    ...rows.map((r) => [
      site.idx,
      formatSite(site),
      r.stamp,
      r.volume,
      r.area,
      site.reference,
      r.value,
      r.value == null ? '' : r.interpolated ? 'Y' : 'N',
      r.value == null ? '' : r.initial ? 'Y' : 'N',
    ]),
  ])
  return (
    <>
      <WaterCalendar
        title={formatSite(site) + ' · percent full'}
        source={src}
        data={rows}
        index={index}
        pick={pick}
        stops={fillScale}
        label={pct}
      />
      {keyBelow && <WaterKey stops={fillScale} unit="%" value={item.value} />}
      <div className="store-pair">
        <span>Stored / reference</span>
        <a href={src}>
          {item.volume == null ? '—' : vol(item.volume)} / {vol(site.reference)} km³
        </a>
      </div>
      <div className="store-pair">
        <span>
          {displayMonth(item.stamp).slice(0, 3)} median · {peers.length} years
        </span>
        <a href={src}>{median == null ? '—' : pct(median)}</a>
      </div>
      <div className="store-pair">
        <span>Lowest fill</span>
        {minimum ? (
          <button type="button" onClick={() => pick(rows.indexOf(minimum))}>
            {displayMonth(minimum.stamp)} · {pct(minimum.value!)}
          </button>
        ) : (
          '—'
        )}
      </div>
      <p className="store-light">
        ● {stats.interpolated} interpolated / {stats.available} months
        {stats.initial > 0 ? ' · ╱ ' + stats.initial + ' filling' : ''} ·{' '}
        <a href={table} download={'reservoir-' + site.idx + '.csv'}>
          CSV ↓
        </a>
      </p>
      <details className="store-more">
        <summary>Area, capacity and monthly estimates</summary>
        <p>
          {displayMonth(item.stamp)} · Surface{' '}
          {item.area == null ? '—' : <a href={src}>{quantity(item.area, 5)} km²</a>}.{' '}
          {item.volume != null && (
            <>
              Stored water {quantity(item.volume, 6)} km³ ÷ {quantity(site.reference, 6)} km³ ≈ {pct(item.value!)} full.
            </>
          )}
        </p>
        <p>
          Study capacity follows the ratio between reported volume and fill. The separate <a href={gdw}>GDW register</a>{' '}
          gives {site.register != null ? vol(site.register) + ' km³' : 'no figure'}. The study infers volume from water
          area and a fitted or surveyed basin shape.
        </p>
        <p>
          Medians and minima exclude initial filling, include interpolated months, and skip gaps. The latest month is
          December 2018. These historical estimates cannot tell us how much water is available to release now.
        </p>
      </details>
    </>
  )
}
function PlantLinks({ idx }: { idx: number }) {
  const plants = useJSON<Record<number, [string, string, string][]>>(storageRoot + 'plants.json')
  const linked = plants?.value?.[idx]
  if (!linked) return null
  return (
    <>
      {linked.map(([iso, id, name]) => (
        <a key={id} href={'/planet/energy/?country=' + iso + '&plant=' + id + '#plants'}>
          {name} · power →
        </a>
      ))}
    </>
  )
}
function locationLabel(site: Reservoir) {
  return [
    site.name ? site.dam : undefined,
    site.river,
    site.year ?? undefined,
    site.use,
    site.lake === 'Yes' ? 'Regulated lake' : undefined,
  ]
    .filter(Boolean)
    .join(' · ')
}
export default function Reservoirs({ id, choose, countries }: DeskProps) {
  const input = useJSON<ReservoirIndex>(sitesUrl)
  const sites = useMemo(() => Object.entries(input?.value ?? {}).map(([k, s]) => ({ ...s, idx: Number(k) })), [input])
  const [index, pick] = useState(() => {
    const x = reservoirDates.indexOf(new URL(location.href).searchParams.get('level') ?? '')
    return x < 0 ? 239 : x
  })
  const year = 1999 + Math.floor(index / 12)
  const mapInput = useBinary(reservoirRoot + year + '.bin', 12 * (maxReservoirId + 1) * 2)
  const map = useMemo(() => (mapInput?.result ? new Uint16Array(mapInput.result) : undefined), [mapInput])
  const [measure, display] = useState(() =>
    param<ReservoirMeasure>({ key: 'reservoirMap', values: ['fill', 'content', 'reference'], fallback: 'fill' }),
  )
  const [, recheck] = useState(0)
  const q = new URL(location.href).searchParams
  const requested = Number(q.get('reservoir'))
  const active =
    sites.find((s) => s.idx === requested && s.iso.some((x) => x === 'GUF' || x === 'MTQ')) ??
    selectedSite({ sites, id, index: requested, wanted: (s) => s.reference })
  const here = countries.find((c) => c.id === id)
  const values = useMemo(() => {
    const results = new Map<number, number>()
    for (const site of sites) {
      const row = reservoirMonth({ data: map, site: site.idx, month: index })
      const amount =
        measure === 'reference'
          ? site.reference
          : row && (measure === 'content' ? (site.reference * row.pct) / 100 : row.pct)
      if (amount != null) results.set(site.idx, amount)
    }
    return results
  }, [measure, sites, map, index])
  function selectDate(i: number) {
    pick(i)
    updateSearch({ level: reservoirDates[i] })
  }
  function select(site: Reservoir) {
    const code = site.iso.find((x) => countries.some((p) => p.id === x))
    if (code && !site.iso.includes(id)) choose(code)
    updateSearch({ reservoir: site.idx })
    recheck((n) => n + 1)
  }
  if (!input?.value)
    return (
      <p className={input?.failed ? 'sub' : 'sub store-loading'}>
        {input?.failed ? 'Site register unavailable.' : 'Loading reservoir sites…'}
      </p>
    )
  const ratio = measure === 'fill'
  const unit = ratio ? '%' : 'km³'
  const stops = ratio ? fillScale : capacityScale
  const state = (r: Reservoir) => reservoirMonth({ data: map, site: r.idx, month: index })
  const format = (x: number) => (ratio ? pct(x) : vol(x) + ' km³')
  const stamp = reservoirDates[index]
  return (
    <>
      <div className="earth-field-title">
        <div>
          <h2>Reservoirs</h2>
          <p className="sub">
            Monthly storage estimates · 1999–2018 · <a href={src}>Li et al.</a> · {sites.length.toLocaleString('en')}{' '}
            locations
          </p>
        </div>
        <div className="earth-field-tools">
          <select
            value={measure}
            aria-label="Reservoir map measure"
            onChange={(e) => {
              display(e.target.value as ReservoirMeasure)
              updateSearch({ reservoirMap: e.target.value })
            }}
          >
            {Object.entries(reservoirMeasures).map(([k, label]) => (
              <option value={k} key={k}>
                {label}
              </option>
            ))}
          </select>
          <select
            aria-label="Reservoir month"
            value={stamp}
            onChange={(e) => selectDate(reservoirDates.indexOf(e.target.value))}
          >
            {yms.map((s) => (
              <option key={s} value={s}>
                {displayMonth(s)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="earth-layout has-info">
        <div>
          <div className="store-month" aria-busy={!map && !mapInput?.error && measure !== 'reference'}>
            <StorageMap
              sites={sites}
              active={active}
              pick={select}
              values={values}
              name={formatSite}
              {...{ stops, unit, format }}
              title="Reservoirs"
              country={here?.numeric ?? ''}
            />
            {!map && measure !== 'reference' && (
              <span className="store-pending" role="status">
                {mapInput?.error ? 'Monthly file unavailable.' : 'Loading reservoir levels…'}
              </span>
            )}
          </div>
          <div className="store-nav store-examples">
            {[4478, 610, 597, 5410, 4056].map((k) => {
              const s = sites.find((r) => r.idx === k)!
              return (
                <button key={k} type="button" aria-pressed={active?.idx === k} onClick={() => select(s)}>
                  {s.name?.replace(' Reservoir', '') ?? s.dam}
                </button>
              )
            })}
          </div>
        </div>
        <aside>
          {!active ? (
            <p>No matched reservoir in {here?.name}. Choose a point on the world map.</p>
          ) : (
            <>
              <h3>
                <a href={gdw}>{formatSite(active)}</a>
              </h3>
              <p className="store-light">
                {locationLabel(active)} · <a href={sitesUrl}>GRanD {active.idx}</a>
              </p>
              <HistoryPanel site={active} index={index} pick={selectDate} keyBelow={!ratio} />
              <div className="store-nav">
                <PlantLinks idx={active.idx} />
                {active.idx === 4478 && <a href="/planet/water/?country=EGY#irrigation">Aswan · Irrigation →</a>}
                <a
                  href={
                    '/planet/water/?country=' +
                    id +
                    '&lon=' +
                    active.point[0] +
                    '&lat=' +
                    active.point[1] +
                    '&view=1,0,0'
                  }
                >
                  {compass(active.point)} · basin →
                </a>
              </div>
            </>
          )}
        </aside>
      </div>
      <div className="store-meta">
        <SiteList
          title="Find a reservoir"
          sites={sites}
          id={id}
          countries={countries}
          selected={active}
          pick={select}
          anchor="reservoirs"
          order="capacity"
          period={displayMonth(stamp)}
          columns={{
            capacity: { label: 'Study km³', value: (r) => r.reference, format: vol, source: src },
            pct: { label: 'Fill', value: (r) => state(r)?.pct, format: pct, source: src },
            stored: {
              label: '≈ km³',
              value: (r) => {
                const f = state(r)
                return f ? (r.reference * f.pct) / 100 : undefined
              },
              format: vol,
              source: src,
            },
          }}
        />
        <details className="store-more">
          <summary>Uncertainty · 56 locations withheld</summary>
          <p>
            <a href={storageCredit.grsPaper}>Li et al. (2023)</a> checked 277 reservoirs. The average normalized error
            was 22.45% for individual sites and 4.15% for their combined volume. These are aggregate error measures
            across the validation set.
          </p>
          <p>
            Map volume ≈ fill rounded to 0.01 percentage points × study capacity. Select a site for its original volume
            series. The map includes interpolated and filling months. Study capacity includes regulated lakes and may
            differ from the dam register.
          </p>
          <p>
            The 7,245 source series match by GRanD ID. We omit 56 sites whose <a href={gdw}>Global Dam Watch</a> river
            point is over 5 km from the older inventory. A dot marks the river point, not the reservoir's extent. A
            cross-border site appears once on the map.
          </p>
        </details>
      </div>
      <div className="earth-credit">
        <a href={src}>Li · GRS (2023) ↗</a>
        <a href={gdw}>Lehner et al. · GDW v1.0 ↗</a>
        <a href={storageCredit.guide}>Technical guide</a>
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        <a href={sitesUrl}>Locations ↓</a>
        <a href="https://www.naturalearthdata.com/">Natural Earth</a>
      </div>
    </>
  )
}
