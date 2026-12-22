import { localMaps } from '../../model/atlas-period.ts'
import { useMemo, useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import {
  assessment,
  assessmentFiles,
  forestTerms,
  forestry,
  woodArchive,
  forestDisplay,
  years,
  forestHistory,
  annualInterval,
  forestSource,
  inventory,
} from '../../model/earth/forests.ts'
import { param, updateSearch } from '../../model/earth/field.ts'
import { coverLayer, coverNames, faoterms, type CoverCode } from '../../model/earth/cover.ts'
import { weatherLayer } from '../../model/earth/weather.ts'
import { datasetFile, latestYear, quantity, series, type SeriesBook } from '../../model/earth/observations.ts'
import { published } from '../../model/atlas-sections.ts'
import forest from '../../data/atlas/earth/forest.json'
import timber from '../../data/atlas/earth/wood.json'
import { useJSON } from './useGrid.ts'
import FieldMap from './FieldMap.tsx'
import { NationalMap } from './NationalMap.tsx'
import { ResourceTable } from './ResourceTable.tsx'
import Series from './Series.tsx'
import Timber from './Timber.tsx'
import '../../styles/earth-produce.css'

const groupings = {
  area: [
    ['area', 'Forest'],
    ['landShare', 'Share of land'],
    ['natural', 'Natural regeneration'],
    ['primary', 'Of which primary'],
    ['planted', 'Planted'],
    ['plantations', 'Of which plantations'],
    ['mangroves', 'Mangroves'],
  ],
  stock: [
    ['stock', 'Standing volume'],
    ['stockHa', 'Per hectare'],
    ['production', 'Production objective'],
    ['protected', 'In protected areas'],
    ['management', 'Management plan'],
    ['biomass', 'Above-ground carbon'],
  ],
  wood: [
    ['round', 'Roundwood'],
    ['industrial', 'Industrial'],
    ['fuel', 'Fuel'],
    ['roundOut', 'Exports'],
    ['roundIn', 'Imports'],
  ],
  products: [
    ['sawn', 'Sawnwood'],
    ['panels', 'Panels'],
    ['pulp', 'Wood pulp'],
    ['paper', 'Paper and board'],
    ['pellets', 'Wood pellets'],
  ],
} as const
const backgrounds = {
  LC04: 'Tree cover',
  LC02: 'Cropland',
  LC01: 'Built-up land',
  pre: 'Annual rainfall',
  balance: 'Water balance',
}
type Background = keyof typeof backgrounds
function field(key: Background) {
  if (Object.hasOwn(coverNames, key)) return coverLayer(key as CoverCode)
  const layer = weatherLayer({ key: key === 'pre' ? 'pre' : 'balance', era: '91' })
  return { ...layer, detail: '1991–2020 · ' + layer.detail }
}
type Lookup = { records?: SeriesBook; select: (key: string, year: number) => void }
function Changes({ records, select }: { records?: SeriesBook; select: Lookup['select'] }) {
  const entries = years.slice(0, -1).map((yr) => {
    const row = forestHistory({ records, year: yr })
    return {
      yr,
      net: row?.annual,
      up: records?.['1d_expansion']?.[yr]?.[0],
      down: records?.['1d_deforestation']?.[yr]?.[0],
      row,
    }
  })
  const max = Math.max(0.001, ...entries.map((d) => Math.abs(d.net ?? 0)))
  return (
    <div className="forest-intervals">
      <div className="earth-plain-title">
        <h3>Forest area change</h3>
        <small>thousand ha/yr</small>
      </div>
      <div className="earth-scroll">
        <table>
          <thead>
            <tr>
              <th>Period</th>
              <th>
                <a href={forestTerms + '#page=14'}>Expansion</a>
              </th>
              <th>
                <a href={forestTerms + '#page=14'}>Converted¹</a>
              </th>
              <th colSpan={2}>Net</th>
            </tr>
          </thead>
          <tbody>
            {entries.map(({ yr, up, down, net, row }) => (
              <tr key={yr}>
                <td>
                  <a href="#forest-comparison" onClick={() => select('net', yr)}>
                    {annualInterval(yr)}
                  </a>
                </td>
                <td>{up != null ? <a href={assessment}>{quantity(up, 4)}</a> : '—'}</td>
                <td>{down != null ? <a href={assessment}>{quantity(down, 4)}</a> : '—'}</td>
                <td className="forest-net">
                  <span>
                    {net != null && (
                      <i
                        style={{
                          left: 50 + (Math.min(net, 0) / max) * 49 + '%',
                          width: (Math.abs(net) / max) * 49 + '%',
                          background: net < 0 ? '#ab5833' : '#226653',
                        }}
                      />
                    )}
                  </span>
                </td>
                <td>
                  {net != null && row ? (
                    <a
                      href={assessmentFiles}
                      title={'(' + row.after + ' − ' + row.before + ') ÷ ' + (row.year - row.first)}
                    >
                      {net > 0 ? '+' : ''}
                      {quantity(net, 4)}
                    </a>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small>
        ¹ Deforestation · Conversion to another land use. Net = difference between two reported areas ÷ years elapsed.
      </small>
    </div>
  )
}
function Disturbance({ records, select }: Lookup) {
  const last = latestYear({ records, code: '5b_fire_forest', cutoff: 2023 })
  const [picked, set] = useState<number>()
  const year = picked ?? last ?? 2022
  if (!last)
    return (
      <div>
        <h3>Forest burned</h3>
        <p className="sub">No published observation in this series.</p>
      </div>
    )
  return (
    <div>
      <Series
        title="Forest burned"
        start={2000}
        active={year}
        pick={set}
        unit="thousand ha"
        axisZero
        compact
        lines={[
          {
            label: 'Area affected',
            href: assessment,
            color: '#a35433',
            points: series({ records, code: '5b_fire_forest', start: 2000, end: 2023 }),
          },
        ]}
      />
      <small>
        <a href="#forest-comparison" onClick={() => select('fire', year)}>
          Compare countries in {year} →
        </a>{' '}
        · The same hectare can burn in more than one year.
      </small>
    </div>
  )
}
function ForestPin({ name, records, select }: Lookup & { name: string }) {
  const area = records?.['1a_forestArea']?.[2025]?.[0]
  const total = records?.['1a_landArea']?.[2025]?.[0]
  return (
    <div className="forest-pin">
      <div className="earth-plain-title">
        <h3>{name}</h3>
        <a href={assessment}>FAO · 2025</a>
      </div>
      <p className="sub">National forest area · million hectares</p>
      <div className="forest-stocks">
        {years
          .slice()
          .reverse()
          .map((yr) => {
            const ha = records?.['1a_forestArea']?.[yr]?.[0]
            const bound = Math.max(0.01, ...years.map((y) => records?.['1a_forestArea']?.[y]?.[0] ?? 0))
            return (
              <div key={yr}>
                <a href="#forest-comparison" onClick={() => select('area', yr)}>
                  {yr}
                </a>
                <span>{ha != null && <i style={{ width: (ha / bound) * 100 + '%' }} />}</span>
                {ha != null ? (
                  <a href={assessment} title={ha + ' thousand ha'}>
                    {quantity(ha * 0.001, 4)}
                  </a>
                ) : (
                  <span>—</span>
                )}
              </div>
            )
          })}
      </div>
      {total != null && total > 0 && area != null && (
        <div className="earth-plain-title">
          <a href="#forest-comparison" onClick={() => select('landShare', 2025)}>
            Share of land
          </a>
          <a title={area + ' ÷ ' + total + ' × 100'} href={assessment}>
            {quantity((area / total) * 100, 4)}%
          </a>
        </div>
      )}
      <small>The grid describes land cover. The inventory also considers land use.</small>
    </div>
  )
}
const names: Record<string, string> = forest.original,
  woodNames: Record<string, string> = timber.original
function resolve({ date, key }: { date: number; key: string }) {
  const { dates, defaultYear } = inventory(key)
  return dates.includes(date) ? date : defaultYear
}
export default function Forests(props: DeskProps) {
  const { id, countries } = props
  const name = countries.find((c) => c.id === id)!.name
  const [mode, setMode] = useState(() =>
    param<Background>({ key: 'terrain', values: Object.keys(backgrounds) as Background[], fallback: 'LC04' }),
  )
  const layer = useMemo(() => field(mode), [mode])
  const [current, focus] = useState(() =>
    param({ key: 'measure', values: Object.keys(forestDisplay), fallback: 'landShare' }),
  )
  const [year, date] = useState(() =>
    resolve({ key: current, date: Number(new URL(location.href).searchParams.get('year')) }),
  )
  const choice = inventory(current)
  const related = localMaps({ id, year, query: new URLSearchParams(location.search) })
  const [inventoryYear, selectInventoryYear] = useState(() =>
    Number(param({ key: 'inventory', values: years.map(String), fallback: '2025' })),
  )
  const [removalYear, selectWoodYear] = useState(() =>
    Number(param({ key: 'wood', values: inventory('round').dates.map(String), fallback: '2025' })),
  )
  const accounts = useJSON<SeriesBook>(names[id] ? datasetFile('forest', id) : undefined)
  const products = useJSON<SeriesBook>(woodNames[id] ? datasetFile('wood', id) : undefined)
  const records = accounts?.value,
    output = products?.value
  function select(key: string, when: number) {
    const value = resolve({ date: when, key })
    focus(key)
    date(value)
    updateSearch({ measure: key, year: value })
  }
  function time(key: 'inventory' | 'wood', n: number) {
    if (key === 'inventory') selectInventoryYear(n)
    else selectWoodYear(n)
    updateSearch({ [key]: n })
  }
  const link = { choose: select, indicators: forestDisplay, anchor: 'forest-comparison', source: forestSource }
  return (
    <>
      <FieldMap
        {...props}
        layer={layer}
        heading="Forests"
        tools={
          <select
            value={mode}
            aria-label="Forest map layer"
            onChange={(e) => {
              setMode(e.target.value as Background)
              updateSearch({ terrain: e.target.value })
            }}
          >
            {Object.entries(backgrounds).map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </select>
        }
      >
        <ForestPin name={name} records={records} select={select} />
      </FieldMap>
      <div className="earth-ties">
        <a href="#forest-comparison">Country comparison ↓</a>
        <a href="#timber">Growth & removals ↓</a>
        <a href="#removals">Wood production ↓</a>
        <a href={related('exposure', year >= 2001 && year <= 2020 ? year : 0) + '&risk=forestFire&unit=absolute'}>
          Forest fires →
        </a>
        {published.includes('land') && <a href={related('land')}>Cropland →</a>}
        <a href={related('emissions') + '&measure=landUse#by-source'}>Land-use CO₂ →</a>
        <a href={'/industries/forestry/?country=' + id}>Forestry & pulp →</a>
      </div>
      <section className="earth-block" id="inventory">
        <header>
          <h2>{name} · Forest inventory</h2>
          <select
            aria-label="Forest inventory year"
            value={inventoryYear}
            onChange={(e) => time('inventory', Number(e.target.value))}
          >
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </header>
        <p className="sub">
          <a href={assessment}>Global Forest Resources Assessment</a> · {names[id] ?? name} · Mha = million hectares
        </p>
        {records ? (
          <div className="earth-pair">
            <ResourceTable
              {...link}
              title="Area"
              header={inventoryYear}
              year={inventoryYear}
              edition={records}
              measurements={groupings.area}
            />
            <ResourceTable
              {...link}
              title="Volume and use"
              header={inventoryYear}
              year={inventoryYear}
              edition={records}
              measurements={groupings.stock}
            />
          </div>
        ) : (
          <p>
            {accounts?.failed
              ? 'Forest inventory unavailable.'
              : names[id]
                ? 'Loading…'
                : 'No matching forest assessment.'}
          </p>
        )}
        <div className="earth-credit">
          <span>A · national report</span>
          <span>I · FAO desk study</span>
          <span>— missing</span>
          {names[id] && (
            <a download href={datasetFile('forest', id)}>
              All inventory years ↓
            </a>
          )}
        </div>
        <details className="earth-method">
          <summary>Forest, tree cover and harvestable area</summary>
          <p>
            <a href={forestTerms + '#page=9'}>FAO’s forest definition</a> uses an area over 0.5 ha, more than 10% canopy
            cover and trees above 5 m or able to reach it. Predominantly agricultural and urban land is excluded.
            Temporarily bare sites expected to regenerate can remain forest.
          </p>
          <p>
            <a href={forestTerms + '#page=12'}>Primary forest</a> falls within natural regeneration. Plantations are one
            kind of planted forest. Mangroves, management plans, production objectives and protection can overlap. Their
            areas cannot be added or subtracted to estimate timber supply.
          </p>
          <p>
            <a href={forestTerms + '#page=16'}>Growing stock</a> is a standing volume over bark. Annual removals depend
            on forest growth, access, species, restrictions and cost. Dividing removals by stock cannot establish a
            sustainable harvest.
          </p>
          {id === 'CHN' && (
            <p>
              The forest assessment uses FAO region 159. The products series lists mainland China separately under code
              156.
            </p>
          )}
        </details>
      </section>
      <section className="earth-block" id="disturbance">
        <header>
          <h2>{name} · Change and disturbance</h2>
          <a href={forestTerms + '#page=14'}>Definitions ↗</a>
        </header>
        <div className="earth-pair earth-two">
          {!accounts && names[id] ? (
            <p className="sub">Loading assessment…</p>
          ) : (
            <>
              <Changes records={records} select={select} />
              <Disturbance records={records} select={select} key={id} />
            </>
          )}
        </div>
      </section>
      <Timber {...props} />
      <section className="earth-block" id="removals">
        <header>
          <h2>{name} · Wood production</h2>
          <select
            value={removalYear}
            aria-label="Wood production year"
            onChange={(e) => time('wood', Number(e.target.value))}
          >
            {inventory('round').dates.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </header>
        <p className="sub">
          <a href={forestry}>FAOSTAT</a> · {woodNames[id] ?? name} · Raw wood and processed products are successive
          stages.
        </p>
        {output ? (
          <>
            <div className="earth-pair">
              <ResourceTable
                {...link}
                title="Roundwood"
                unit="million m³/yr"
                year={removalYear}
                edition={output}
                measurements={groupings.wood}
              />
              <ResourceTable
                {...link}
                title="Products"
                header={removalYear}
                year={removalYear}
                edition={output}
                measurements={groupings.products}
              />
            </div>
            <div className="earth-pair earth-two">
              <Series
                start={1961}
                unit="million m³/yr"
                title="Removals"
                active={removalYear}
                pick={(n) => time('wood', n)}
                axisZero
                lines={['industrial', 'fuel'].map((key, i) => ({
                  label: i ? 'Fuel' : 'Industrial',
                  color: i ? '#97592c' : '#155e53',
                  href: forestry,
                  points: series({ records: output, code: key, start: 1961, end: 2025 }).map((n) =>
                    n == null ? n : n / 1e6,
                  ),
                }))}
              />
              <Series
                start={1961}
                unit="bn current USD"
                title="Wood, pulp & paper"
                active={removalYear}
                pick={(n) => time('wood', n)}
                axisZero
                lines={['woodOut', 'woodIn'].map((key, i) => ({
                  label: i ? 'Imports' : 'Exports',
                  color: i ? '#97592c' : '#155e53',
                  href: forestry,
                  points: series({ records: output, code: key, start: 1961, end: 2025 }).map((n) =>
                    n == null ? n : n / 1e6,
                  ),
                  digits: 3,
                }))}
              />
            </div>
          </>
        ) : (
          <p>
            {products?.failed
              ? 'Forest products unavailable.'
              : woodNames[id]
                ? 'Loading…'
                : 'No matching product records.'}
          </p>
        )}
        <div className="earth-credit">
          <span>A · official</span>
          <span>E · estimate</span>
          <span>I · imputed</span>
          <span>X · external</span>
          <span>— missing</span>
          {woodNames[id] && (
            <a download href={datasetFile('wood', id)}>
              All wood series ↓
            </a>
          )}
        </div>
        <div className="earth-ties">
          <a href={'/economy/?country=' + id + '&product=4403&flow=exports'}>Wood in the rough →</a>
          <a href={'/economy/?country=' + id + '&product=4407&flow=exports'}>Sawn wood →</a>
          <a href={'/economy/?country=' + id + '&product=4703&flow=exports'}>Chemical pulp →</a>
        </div>
      </section>
      <NationalMap
        {...props}
        title="Forests by country"
        anchor="forest-comparison"
        book={choice.isWood ? 'wood' : 'forest'}
        edition={choice.isWood ? timber : forest}
        display={forestDisplay}
        years={choice.dates}
        year={year}
        current={current}
        href={forestSource}
        series={choice.isWood ? output : records}
        change={select}
        interval={choice.flow ? annualInterval : undefined}
      />
      <div className="earth-credit">
        <a href={assessment}>FAO. 2026. Global Forest Resources Assessment · accessed 21 December 2026.</a>
        <a href={assessmentFiles}>FRA 2025 · tables ↓</a>
        <a href={woodArchive}>FAO. 2026. FAOSTAT · forestry production and trade ↓</a>
        <a href="/atlas/earth/readme.txt">Grid definitions</a>
        <span>CC BY 4.0</span>
        <a href={faoterms.href}>{faoterms.label}</a>
        <span>
          National figures retain the source geography. China covers area 159 in FRA and mainland 156 in FAOSTAT.
        </span>
      </div>
    </>
  )
}
