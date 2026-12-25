import { useMemo, useState } from 'react'
import {
  annualChange,
  article,
  climateTile,
  cruURL,
  periods,
  tileBytes,
  variables,
  weatherLayer,
  weatherPoint,
  zoneSource,
  type ClimateKey,
  type Era,
  type Nations,
  type WeatherPoint,
} from '../../model/earth/weather.ts'
import { cellAt, clamp, compass, param, pointFor, updateSearch } from '../../model/earth/field.ts'
import { localMaps } from '../../model/atlas-period.ts'
import { published } from '../../model/atlas-sections.ts'
import { useRanking } from '../useRanking.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import Series, { type Line } from './Series.tsx'
import FieldMap from './FieldMap.tsx'
import { useBinary, useJSON } from './useGrid.ts'
import '../../styles/climate.css'
import { HumidityMap } from './Humidity.tsx'
import { fromAirQuery, type AirView } from '../../model/earth/humidity.ts'
const allLayers = { ...variables, humidity: 'Humidity & wet bulb' }
type MapName = keyof typeof allLayers

const monthNames = 'January February March April May June July August September October November December'.split(' ')
const years: Era[] = ['91', '61', '25', 'd91', 'd25']
const temp = '#a1452d',
  rain = '#186883'
const keyOf = (n?: number, digits = 1, signed = false) =>
  n == null ? '—' : (signed && n > 0 ? '+' : '') + n.toLocaleString('en', { maximumFractionDigits: digits })
const nationalFile = '/atlas/earth/countries.json'
function stations({ series, era, keyName }: { series: WeatherPoint; era: Era; keyName: ClimateKey }) {
  const key = keyName === 'pre' ? 'pre' : 'tmp'
  if (keyName !== key) return
  function total(i: number, end: number) {
    const n = series.stations(key).slice(i, end)
    return n.reduce<number>((a, b) => a + (b ?? 0), 0) + '/' + n.length * 12
  }
  const a = total(0, 30),
    b = total(30, 60),
    c = total(64, 65)
  return { '61': a, '91': b, '25': c, d91: b + ' and ' + a, d25: c + ' and ' + b }[era]
}
function Season({
  series,
  era,
  variable,
  link,
}: {
  series: WeatherPoint
  era: Era
  variable: ClimateKey
  link: string
}) {
  const target = era === 'd91' ? '91' : era === 'd25' ? '25' : era
  const pre = series.monthly('pre', target),
    tmp = series.monthly('tmp', target)
  const [m, select] = useState(0)
  const availability = stations({ series, era, keyName: variable })
  if (tmp[0] === undefined)
    return (
      <>
        <h3>At the pin</h3>
        <p className="sub">No land climate series for this cell. Select a point on land to see monthly values.</p>
      </>
    )
  const wet = pre as number[],
    mean = tmp as number[]
  const peak = Math.max(10, Math.ceil(Math.max(...wet) / 10) * 10)
  const floor = Math.floor(Math.min(...mean) / 5) * 5,
    high = Math.ceil(Math.max(...mean) / 5) * 5
  const y = (n: number) => 82 - ((n - floor) / Math.max(high - floor, 5)) * 67
  const x = (i: number) => 44 + 21 * i
  return (
    <div className="season">
      <div>
        <h3>At the pin</h3>
        <span>{periods[target]}</span>
      </div>
      <div>
        <strong>{monthNames[m]}</strong>
        <a href={link} download>
          Cell data ↓
        </a>
      </div>
      <div style={{ color: temp }}>
        Mean temperature <b>{keyOf(tmp[m])} °C</b>
      </div>
      <svg
        role="slider"
        tabIndex={0}
        aria-label="Local climate by month"
        aria-valuemin={1}
        aria-valuemax={12}
        aria-valuenow={m + 1}
        aria-valuetext={monthNames[m] + ', ' + keyOf(tmp[m]) + ' degrees C, ' + keyOf(pre[m]) + ' millimetres'}
        viewBox="0 0 292 211"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault()
            select((m + (e.key === 'ArrowRight' ? 1 : 11)) % 12)
          }
        }}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          select(clamp(Math.round((((e.clientX - box.left) * 292) / box.width - 44) / 21), 0, 11))
        }}
        onPointerDown={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          select(clamp(Math.round((((e.clientX - box.left) * 292) / box.width - 44) / 21), 0, 11))
        }}
      >
        <rect x={x(m) - 10} y={5} height={83} width={20} fill="#f3eee6" />
        {[floor, high].map((n, i) => (
          <g key={i}>
            <text x="28" y={y(n) + 4} textAnchor="end">
              {n}°
            </text>
            <line x1="33" x2="285" y1={y(n)} y2={y(n)} stroke="#deded9" />
          </g>
        ))}
        <polyline stroke={temp} strokeWidth={2} fill="none" points={mean.map((v, i) => x(i) + ',' + y(v)).join(' ')} />
        <circle cx={x(m)} cy={y(mean[m])} r={4} fill={temp} stroke="white" />
        <g fill={rain} fontSize={16}>
          <text x="1" y="106">
            Precipitation
          </text>
          <text x="289" y="106" textAnchor="end" fontWeight="bold">
            {keyOf(pre[m])} mm
          </text>
        </g>
        <text x="28" y="126" textAnchor="end">
          {peak}
        </text>
        <text x="28" y="191" textAnchor="end">
          0
        </text>
        {[122, 187].map((v) => (
          <line key={v} x1={34} x2={285} y1={v} y2={v} stroke="#deded9" />
        ))}
        {wet.map((n, i) => (
          <g key={i}>
            <rect
              x={x(i) - 7}
              y={187 - (65 * n) / peak}
              width={14}
              height={(65 * n) / peak}
              fill={i === m ? rain : '#7aaab8'}
            />
            <text x={x(i)} y={206} textAnchor="middle" fill={i === m ? '#111' : '#555'}>
              {monthNames[i][0]}
            </text>
          </g>
        ))}
      </svg>
      <div className="season-extra">
        <span>Mean daily high</span>
        <b>{keyOf(series.monthly('tmx', target)[m])} °C</b>
      </div>
      <div className="season-extra">
        <span>Wet days</span>
        <b>{keyOf(series.monthly('wet', target)[m])}</b>
      </div>
      {availability && (
        <small>
          {availability} months with station input · {variable === 'tmp' ? 'temperature' : 'precipitation'}
        </small>
      )}
    </div>
  )
}
function ClimateTable({ id, choose, countries, rows, year }: { rows: Nations; year: number } & DeskProps) {
  const order = useRanking('dt')
  const entries = countries.map((place) => {
    const data = rows[place.id]
    return {
      place,
      data,
      pre: data?.pre[year - 1901],
      tmp: data?.tmp[year - 1901],
      dt: data && annualChange(data.tmp),
      dp: data && annualChange(data.pre),
    }
  })
  const sorted = order.sort(entries, {
    name: (r) => r.place.name,
    tmp: (r) => r.tmp,
    pre: (r) => r.pre,
    dt: (r) => r.dt,
    dp: (r) => r.dp,
  })
  return (
    <section className="earth-block">
      <h2>Country comparison</h2>
      <p className="sub">
        {Object.keys(rows).length} of {countries.length} economies · National area averages · Δ compares 1991–2020 with
        1961–1990
      </p>
      <div className="earth-scroll">
        <table>
          <thead>
            <tr>
              <th>{order.heading('name', 'Country', true)}</th>
              <th>
                {order.heading('tmp', 'Mean °C')}
                <small>{year}</small>
              </th>
              <th>
                {order.heading('dt', 'Δ °C')}
                <small>30-year means</small>
              </th>
              <th>
                {order.heading('pre', 'mm')}
                <small>{year}</small>
              </th>
              <th>
                {order.heading('dp', 'Δ mm')}
                <small>30-year means</small>
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.place.id} className={id === r.place.id ? 'picked' : ''}>
                <td>
                  <button
                    type="button"
                    onClick={() => {
                      choose(r.place.id)
                      window.scrollTo({ top: 0, behavior: 'instant' })
                    }}
                  >
                    {r.place.name}
                  </button>
                </td>
                {(['tmp', 'dt', 'pre', 'dp'] as const).map((f) => (
                  <td key={f}>
                    {r.data ? (
                      <a
                        href={zoneSource(r.data, f === 'tmp' || f === 'dt' ? 'tmp' : 'pre')}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {keyOf(r[f], f === 'dt' ? 2 : f === 'pre' ? 0 : 1, f === 'dt' || f === 'dp')}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="earth-credit">
        <a href={cruURL}>UEA · CRU-CY 4.10 ↗</a>
        <a href={nationalFile} download>
          All annual series ↓
        </a>
      </div>
    </section>
  )
}
export default function Climate(props: DeskProps) {
  const { id, countries } = props
  const [variable, setVariable] = useState(() =>
    param<MapName>({ key: 'layer', values: Object.keys(allLayers) as MapName[], fallback: 'pre' }),
  )
  const [air, setAir] = useState(() => fromAirQuery(new URL(location.href).searchParams))
  function updateAir(patch: Partial<AirView>) {
    const v = { ...air, ...patch }
    setAir(v)
    if (patch.year !== undefined) selectYear(v.year)
    updateSearch({ air: v.measure, airYear: v.year, month: v.month })
  }
  const [period, setPeriod] = useState(() => param<Era>({ key: 'period', values: years, fallback: '91' }))
  const [year, setYear] = useState(() =>
    clamp(
      Math.trunc(Number(new URL(location.href).searchParams.get('year'))) ||
        (variable === 'humidity' ? air.year : 2025),
      1901,
      2025,
    ),
  )
  const [, moved] = useState(0)
  const available = years.filter((era) => !era.startsWith('d') || variable === 'tmp' || variable === 'pre')
  const era = available.includes(period) ? period : '91'
  const layer = useMemo(
    () => (variable === 'humidity' ? undefined : weatherLayer({ key: variable, era })),
    [variable, era],
  )
  const point = pointFor({ ...props, url: new URL(location.href) })
  const tile = climateTile(point)
  const region = useBinary(tile.url, tileBytes)
  const grid = region?.result ? weatherPoint({ data: region.result, index: tile.index }) : undefined
  const data = useJSON<Nations>(nationalFile)
  const row = data?.value?.[id]
  const nation = countries.find((c) => c.id === id)!.name
  const center = cellAt({ point, width: 720 }).center
  function selectYear(v: number) {
    setYear(v)
    updateSearch({ year: v })
    if (variable === 'humidity' && v >= 1973 && v <= 2024) {
      setAir((current) => ({ ...current, year: v }))
      updateSearch({ airYear: v })
    }
  }
  function lines(key: 'tmp' | 'pre') {
    const sets: Line[] = []
    if (row) sets.push({ label: nation, color: '#252c2a', href: zoneSource(row, key), points: row[key] })
    if (grid) {
      const coeff = grid.stations(key)
      const local = grid.history(key).map((n, i) => ((coeff[i] ?? 0) >= 10 ? n : null))
      if (local.some((v) => v != null))
        sets.push({
          label: 'Pin',
          color: key === 'tmp' ? temp : rain,
          href: tile.url,
          points: [...Array(60).fill(null), ...local],
        })
    }
    return sets
  }
  const locality = new URLSearchParams({ country: id, lat: String(point[1]), lon: String(point[0]) })
  const zoom = new URL(location.href).searchParams.get('view')
  if (zoom) locality.set('view', zoom)
  const related = localMaps({ id, query: locality, year })
  const heading = (
    <select
      className="earth-choose"
      aria-label="Map layer"
      value={variable}
      onChange={(e) => {
        const v = e.target.value as MapName
        setVariable(v)
        if (v === 'humidity') updateAir({ year: Math.min(2024, Math.max(1973, year)) })
        const p = v === 'pre' || v === 'tmp' || !period.startsWith('d') ? period : '91'
        setPeriod(p)
        updateSearch({ layer: v, period: p })
      }}
    >
      {Object.entries(allLayers).map(([v, label]) => (
        <option key={v} value={v}>
          {label}
        </option>
      ))}
    </select>
  )
  return (
    <>
      {variable === 'humidity' ? (
        <HumidityMap
          desk={props}
          heading={heading}
          view={air}
          update={updateAir}
          point={point}
          moved={() => moved((v) => v + 1)}
        />
      ) : (
        <FieldMap
          {...props}
          layer={layer!}
          onPin={() => moved((v) => v + 1)}
          heading={heading}
          tools={
            variable !== 'elevation' && (
              <select
                aria-label="Map period"
                value={era}
                onChange={(e) => {
                  const v = e.target.value as Era
                  setPeriod(v)
                  updateSearch({ period: v })
                }}
              >
                {available.map((v) => (
                  <option key={v} value={v}>
                    {periods[v]}
                  </option>
                ))}
              </select>
            )
          }
        >
          {grid ? (
            <Season variable={variable} era={era} link={tile.url} series={grid} />
          ) : (
            <p className="sub">{region?.error ? 'Local data unavailable.' : 'Loading local climate…'}</p>
          )}
        </FieldMap>
      )}
      <div className="earth-ties">
        {variable !== 'humidity' && (
          <a
            href={
              '/planet/?' +
              locality.toString() +
              '&layer=humidity&air=rh&airYear=' +
              Math.max(1973, Math.min(year, 2024))
            }
          >
            Humidity &amp; wet bulb →
          </a>
        )}
        <a
          href={
            '/planet/exposure/?' +
            locality.toString() +
            (variable === 'humidity'
              ? '&risk=tmax35&year=' + air.year
              : '&risk=spei03&year=' + Math.max(1902, Math.min(year, 2024)))
          }
        >
          Heat, floods and storms →
        </a>
        <a href={'/planet/emissions/?' + locality.toString() + '&year=' + year + '#uptake'}>Carbon uptake →</a>
        {(['water', 'land', 'forests', 'population'] as const).map(
          (key) =>
            published.includes(key) && (
              <a key={key} href={related(key)}>
                {
                  {
                    water: 'Water supply',
                    land: 'Crop potential',
                    forests: 'Forest cover',
                    population: 'Population density',
                  }[key]
                }{' '}
                →
              </a>
            ),
        )}
        <a
          href={
            '/societies/migration/?country=' +
            id +
            '&cause=disaster&measure=moves&displacedYear=' +
            (year >= 2008 ? year : 2025) +
            '#displacement'
          }
        >
          Disaster displacement →
        </a>
      </div>
      <section className="earth-block" id="climate-history">
        <header>
          <h2>{nation} and the selected cell</h2>
          <select aria-label="Comparison year" value={year} onChange={(e) => selectYear(Number(e.target.value))}>
            {Array.from({ length: 125 }, (_, i) => (
              <option key={i} value={2025 - i}>
                {2025 - i}
              </option>
            ))}
          </select>
        </header>
        <p className="sub">
          {row ? 'National series from 1901' : 'No national series'} · 0.5° CRU cell centred on {compass(center)} from
          1961 · Annual values
        </p>
        <div className="earth-pair">
          <Series
            lines={lines('tmp')}
            start={1901}
            active={year}
            title="Mean temperature"
            unit="°C"
            pick={selectYear}
          />
          <Series lines={lines('pre')} start={1901} active={year} title="Precipitation" unit="mm" pick={selectYear} />
        </div>
        <details className="earth-method">
          <summary>Coverage, calculations and grid downloads</summary>
          <p>
            Click the map to move the pin. The climate record is a 0.5° interpolated cell, roughly 56 km north to south.
            A station contributing to it may lie outside the cell. The country outline follows Natural Earth. CRU’s own
            areas define the national averages and can omit outlying territories.
          </p>
          <p>
            In sparsely observed areas, values can revert to a reference climate. The change maps and annual pin series
            require at least 80% of months with contributing stations for that variable in each period. This display
            rule allows 10 of 12 or 288 of 360 months. The original period maps and national series retain CRU values.
            Coverage changes with time.
          </p>
          <p>
            Cell temperatures and vapour pressure average monthly means weighted by days. Precipitation, frost days and
            wet days sum monthly values. Potential evapotranspiration sums daily rates times calendar days. The climatic
            balance measures precipitation minus that demand. It excludes runoff, storage and irrigation. The hottest
            month uses the highest monthly mean of daily highs in each year.
          </p>
          <p>
            Grids and local series are derived from <a href={article.href}>Harris et al. (2020)</a>, Climatic Research
            Unit, University of East Anglia.{' '}
            <a href="https://crudata.uea.ac.uk/cru/data/hrg/">Source units and licence</a> ·{' '}
            <a href="/atlas/earth/readme.txt">File layout and downloads</a>.
          </p>
        </details>
      </section>
      {data?.value ? (
        <ClimateTable {...props} rows={data.value} year={year} />
      ) : (
        <p className="sub">{data?.failed ? 'Country series unavailable.' : 'Loading countries…'}</p>
      )}
    </>
  )
}
