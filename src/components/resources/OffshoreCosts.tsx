import { useState } from 'react'
import { geoAzimuthalEqualArea, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-50m.json'
import { useRanking } from '../useRanking.tsx'
import { mapScale } from '../../model/map-scale.ts'
import { fraction, param, share as saveSection, valid } from '../../model/resources/format.ts'
import { fieldNames } from '../../model/resources/fuels.ts'
import {
  areaName,
  boem,
  boemPage,
  offer,
  type OffshoreBook,
  type OffshoreOffer,
  type OffshoreResource,
} from '../../model/resources/offshore.ts'
import raw from '../../data/atlas/resources/boem.json'

const book = raw as unknown as OffshoreBook
const areas = Object.keys(book.boundaries)
const groups = ['AK', 'AT', 'GU', 'PA']
const products: Record<OffshoreResource, string> = { oil: 'billion barrels', gas: 'trillion cubic feet' }
const geographyData = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const shores = feature(geographyData, geographyData.objects.countries).features.filter((f) =>
  [
    'United States of America',
    'Canada',
    'Mexico',
    'Russia',
    'Cuba',
    'Bahamas',
    'Belize',
    'Guatemala',
    'Honduras',
    'Haiti',
    'Dominican Rep.',
  ].includes(f.properties.name),
)

const scale = mapScale({ values: [0, 100], unit: '%' })
const span = { width: 472, height: 247 }
function draw(isArctic: boolean) {
  const codes = areas.filter((c) => (book.areas[c].region === 'Alaska') === isArctic)
  const projection = geoAzimuthalEqualArea()
    .rotate(isArctic ? [159, -63] : [96, -36])
    .fitExtent(
      [
        [17, 14],
        [span.width - 17, span.height - 14],
      ],
      { type: 'GeometryCollection', geometries: codes.map((c) => book.boundaries[c]) },
    )
    .clipExtent([
      [0, 0],
      [span.width, span.height],
    ])
  const path = geoPath(projection).digits(1)
  const land = shores
    .map((f) => path(f))
    .filter(Boolean)
    .join('')
  const paths = codes.map((c) => ({ id: c, d: path(book.boundaries[c])! }))
  return { land, paths }
}
const arctic = draw(true)
const lower = draw(false)
function percent(r: OffshoreOffer) {
  return fraction({ value: r.economic, sum: r.technical })
}
function shareLabel(row: OffshoreOffer) {
  return row.percent == null ? 'No ratio' : percent(row) + ' economic'
}
function OffshoreMap({
  arcticArea,
  rows,
  current,
  choose,
}: {
  arcticArea: boolean
  rows: OffshoreOffer[]
  current: OffshoreOffer
  choose: (code: string) => void
}) {
  const [hover, preview] = useState<string>()
  const map = arcticArea ? arctic : lower
  const here = map.paths.some((p) => p.id === current.code)
  const active = here ? current : undefined
  const selected = rows.find((r) => r.code === hover) ?? active
  const title = arcticArea ? 'Alaska' : 'Contiguous US'
  const pair = rows.find((r) => r.code === map.paths[0].id)!
  const path = map.paths.find((p) => p.id === selected?.code)
  return (
    <div className="boem-map">
      <div className="res-line">
        <h3>{title}</h3>
        <a href={boemPage(43)}>
          ${pair.barrel}/bbl · ${pair.gas.toFixed(2)}/Mcf
        </a>
      </div>
      <svg
        viewBox={'0 0 ' + span.width + ' ' + span.height}
        role="group"
        aria-label={title + ' shelf. Select a planning area on the map or in the table.'}
        onMouseLeave={() => preview(undefined)}
      >
        <rect width={span.width} height={span.height} fill="#eef2f3" />
        <path d={map.land} fill="#dfdfd8" stroke="#babcb5" strokeWidth="0.5" />
        {map.paths.map(({ id, d }) => {
          const row = rows.find((r) => r.code === id)!
          return (
            <path
              key={id}
              d={d}
              fill={scale.shade(row.percent)}
              stroke="#fefdf9"
              strokeWidth="0.95"
              onMouseEnter={() => preview(id)}
              onClick={() => choose(id)}
              aria-label={row.name + ' · ' + shareLabel(row)}
              style={{ cursor: 'pointer' }}
            >
              <title>{row.name + ' · ' + shareLabel(row)}</title>
            </path>
          )
        })}
        {path && (
          <g pointerEvents="none" fill="none" strokeLinejoin="round">
            <path d={path.d} stroke="white" strokeWidth="3.6" />
            <path d={path.d} stroke="#161c16" strokeWidth="1.8" />
          </g>
        )}
      </svg>
      <div className="res-line boem-caption">
        {selected ? (
          <>
            <b>{selected.name}</b>
            <a href={selected.source}>{shareLabel(selected)}</a>
          </>
        ) : (
          <span>{map.paths.length} planning areas</span>
        )}
      </div>
    </div>
  )
}
function PairTable({
  current,
  product,
  pick,
}: {
  current: OffshoreOffer
  product: OffshoreResource
  pick: (barrel: number) => void
}) {
  const rows = book.oil.map((barrel) => offer({ book, code: current.code, product, barrel })!)
  const ranking = useRanking('unused')
  const sorted = ranking.sort(rows, {
    oil: (r) => r.barrel,
    gas: (r) => r.gas,
    volume: (r) => r.economic,
    share: (r) => r.percent,
  })
  const range = current.area[product]
  return (
    <div className="boem-case">
      <h3>{current.name}</h3>
      <p className="sub">
        Technical mean ·{' '}
        <a href={current.source}>
          {range.technical.toFixed(2)} {products[product]}
        </a>
      </p>
      <table className="res-table">
        <thead>
          <tr>
            <th>{ranking.heading('oil', '$/bbl')}</th>
            <th>{ranking.heading('gas', '$/Mcf')}</th>
            <th colSpan={2}>{ranking.heading('volume', 'Economic')}</th>
            <th>{ranking.heading('share', 'Share')}</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.barrel} className={row.barrel === current.barrel ? 'fuel-selected' : ''}>
              <th scope="row">
                <button
                  type="button"
                  className="res-link"
                  onClick={() => pick(row.barrel)}
                  aria-pressed={row.barrel === current.barrel}
                  title="Apply this price pair to both maps"
                >
                  ${row.barrel}
                </button>
              </th>
              <td>
                <a href={row.source}>${row.gas.toFixed(2)}</a>
              </td>
              <td className="boem-bar">
                <div>{row.percent != null && <i style={{ width: row.percent + '%' }} />}</div>
              </td>
              <td>
                <a href={row.source}>{row.economic.toFixed(2)}</a>
              </td>
              <td>{percent(row)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="res-foot">
        Bar length shows the fraction of technical volume that passes the economic test. Mcf means 1,000 cubic feet.
      </p>
      {current.area.region === 'Alaska' && (
        <p className="res-foot">
          <a href={boemPage(50)}>Chukchi Sea</a> · Oil development assumes continued operation of the Trans-Alaska
          Pipeline. The gas case assumes a pipeline to a liquefaction plant and exports to East Asia.
        </p>
      )}
    </div>
  )
}

function PlanningTable({
  rows,
  product,
  current,
  choose,
}: {
  rows: OffshoreOffer[]
  product: OffshoreResource
  current: OffshoreOffer
  choose: (code: string) => void
}) {
  const ranking = useRanking('technical')
  const sorted = ranking.sort(rows, {
    area: (r) => r.name,
    technical: (r) => r.technical,
    economic: (r) => r.economic,
    percent: (r) => r.percent,
  })
  return (
    <div>
      <h3>Planning areas</h3>
      <p className="sub">
        {fieldNames[product]} · {products[product]} · regional gas prices above
      </p>
      <div
        className="scroll res-table-wrap boem-list"
        role="region"
        aria-label="Planning area ranking"
      >
        <table className="res-table">
          <thead>
            <tr>
              <th>{ranking.heading('area', 'Area', true)}</th>
              <th>{ranking.heading('technical', 'Technical')}</th>
              <th>{ranking.heading('economic', 'Economic')}</th>
              <th>{ranking.heading('percent', 'Share')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.code} className={row.code === current.code ? 'fuel-selected' : ''}>
                <th scope="row">
                  <button
                    className="res-link"
                    type="button"
                    onClick={() => choose(row.code)}
                    aria-pressed={row.code === current.code}
                  >
                    {row.name}
                  </button>
                </th>
                <td>
                  <a href={row.source}>{row.technical.toFixed(2)}</a>
                </td>
                <td>
                  <a href={row.source}>{row.economic.toFixed(2)}</a>
                </td>
                <td>{percent(row)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
export function OffshoreCosts() {
  const [code, select] = useState(() => (Object.hasOwn(book.areas, param('shelf') ?? '') ? param('shelf')! : 'CHU'))
  const [product, change] = useState<OffshoreResource>(() =>
    valid({ key: 'shelfFuel', labels: fieldNames, fallback: 'oil' }),
  )
  const [barrel, price] = useState(() => (book.oil.includes(Number(param('barrel'))) ? Number(param('barrel')) : 60))
  function choose(shelf: string) {
    select(shelf)
    saveSection({ section: 'offshore-cost', values: { shelf } })
  }
  function pick(value: number) {
    price(value)
    saveSection({ section: 'offshore-cost', values: { barrel: value } })
  }
  const rows = areas.map((key) => offer({ book, code: key, product, barrel })!)
  const missing = rows.filter((row) => row.percent == null)
  const current = offer({ book, code, barrel, product })!
  return (
    <>
      <div className="res-head">
        <h2>US offshore resources · price and access</h2>
        <div>
          <select
            aria-label="Offshore product"
            value={product}
            onChange={(event) => {
              const next = event.target.value as OffshoreResource
              change(next)
              saveSection({ section: 'offshore-cost', values: { shelfFuel: next } })
            }}
          >
            <option value="oil">Oil</option>
            <option value="gas">Natural gas</option>
          </select>
          <select
            aria-label="Assumed crude price"
            value={barrel}
            onChange={(event) => pick(Number(event.target.value))}
          >
            {book.oil.map((n) => (
              <option key={n} value={n}>
                ${n} per barrel
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="sub">
        BOEM 2026 · Economic share of technically recoverable, undiscovered {product} · Each oil price fixes a gas price
        for each region
      </p>
      <div className="res-split">
        <OffshoreMap arcticArea rows={rows} current={current} choose={choose} />
        <OffshoreMap arcticArea={false} rows={rows} current={current} choose={choose} />
      </div>
      <div className="boem-legend">
        <div style={{ background: scale.gradient }} />
        <div>
          {[0, 25, 50, 75, 100].map((n) => (
            <span key={n}>{n}%</span>
          ))}
        </div>
      </div>
      {missing.length > 0 && (
        <div className="res-empty-key boem-missing">
          <i style={{ background: scale.shade() }} />
          No ratio · {missing.map((r) => r.name).join(', ')}
        </div>
      )}
      <div className="res-line res-rule">
        <select aria-label="Planning area or region" value={code} onChange={(event) => choose(event.target.value)}>
          <optgroup label="Regions">
            {groups.map((id) => (
              <option key={id} value={id}>
                {areaName(book.areas[id])}
              </option>
            ))}
          </optgroup>
          <optgroup label="Planning areas">
            {[...areas]
              .sort((a, b) => areaName(book.areas[a]).localeCompare(areaName(book.areas[b])))
              .map((id) => (
                <option key={id} value={id}>
                  {areaName(book.areas[id])}
                </option>
              ))}
          </optgroup>
        </select>
        <a href={boem.site}>BOEM national assessment ↗</a>
      </div>
      <div className="res-split boem-tables">
        <PairTable current={current} product={product} pick={pick} />
        <PlanningTable rows={rows} product={product} current={current} choose={choose} />
      </div>
      <p className="res-foot">
        <a href={boemPage(36)}>BOEM excludes fields with negative net present value</a>. Gas is valued at energy parity
        with oil in Alaska and at 30% of parity elsewhere. These are modelled discoveries after exploration and
        development. Leasing and approval remain separate questions.
      </p>
      <details className="fuel-note">
        <summary>Prices, scope and planning boundaries</summary>
        <p className="res-foot">
          <a href={boemPage(42)}>Technical assessment</a> as of 1 January 2024. The{' '}
          <a href={boemPage(38)}>economic model</a> uses an 11% discount rate, 3% inflation and a 12.5% royalty.
          Published mean volumes are rounded to two decimals. A rounded zero can conceal a small volume. The 2026
          assessment and historical USGS map overlap in the Arctic and cannot be added.
        </p>
        <p className="res-foot">
          <a href="/atlas/resources/fuels/boem.json">Source tables and map key</a> ·{' '}
          <a href={boem.gis}>BOEM planning boundaries</a> simplified for display. Only the 22 areas with paired
          estimates appear. Colour represents the share of the whole area’s technical volume, independent of the size of
          the polygon. Grey land and unshaded waters have no mapped share. The gas ratio for the Straits of Florida is
          undefined because both volumes round to zero.
        </p>
      </details>
    </>
  )
}
