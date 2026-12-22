import { useState } from 'react'
import { param, updateSearch } from '../../model/earth/field.ts'
import {
  application,
  bulletin,
  capacityConflict,
  egyptFile,
  egyptBoundaries,
  irrigationName,
  irrigationFlow,
  outerSeason,
  riverPlan,
  seasonNames,
  seasons,
  sources,
  volumes,
  plant,
  plantTypes,
  waterMap,
  type Volume,
  type EgyptData,
  type EgyptShapes,
  type Season,
} from '../../model/earth/egypt.ts'
import { useJSON } from './useGrid.ts'
import { WaterDelivery } from './WaterDelivery.tsx'
import { useRanking } from '../useRanking.tsx'
import '../../styles/earth-egypt.css'

function n(value: number, precision = 2) {
  return value.toLocaleString('en', { maximumFractionDigits: precision })
}
function link({ data, edition = '2020', page }: { data: EgyptData; edition?: string; page: number }) {
  return bulletin({ data, edition, page })
}

function Irrigation({
  data,
  year,
  crop,
  onSelect,
}: {
  data: EgyptData
  year: string
  crop: string
  onSelect: (yr: string, key: string) => void
}) {
  const book = data.irrigation[year]
  const src = link({ data, edition: year, page: book.page })
  const [aswan, canal, field] = book.flows[crop]
  const { ratio: through, disputed } = irrigationFlow({ data, year, crop })
  const category = outerSeason(crop)
  const model = application({ data, year, key: crop })
  const rank = useRanking('field')
  const rows = rank.sort(
    Object.entries(book.flows)
      .filter(([id]) => id.includes('-'))
      .map(([id, row]) => ({ id, row, name: irrigationName(id) })),
    {
      name: (r) => r.name,
      aswan: (r) => r.row[0],
      canal: (r) => r.row[1],
      field: (r) => r.row[2],
    },
  )
  const crops = Object.keys(book.flows)
    .filter((k) => k.includes('-'))
    .sort((a, b) => irrigationName(a).localeCompare(irrigationName(b)))
  const max = Math.max(aswan, canal, field)
  const sub = (v: number) => n(v / 1000, v >= 100000 ? 0 : v >= 10000 ? 1 : 3)
  const exact = (v: number) => n(v / 1000, 3)
  const fieldLabel = irrigationName(crop)
  return (
    <section className="earth-block eg-table" id="irrigation">
      <header>
        <h2>Egypt · From Aswan to the field</h2>
        <div className="earth-field-tools">
          <select value={crop} aria-label="Irrigated crop and season" onChange={(e) => onSelect(year, e.target.value)}>
            {seasons.map((k) => (
              <option key={k} value={k}>
                {seasonNames[k]}
              </option>
            ))}
            <optgroup label="Crop and season">
              {crops.map((k) => (
                <option key={k} value={k}>
                  {irrigationName(k)}
                </option>
              ))}
            </optgroup>
          </select>
          <select aria-label="Irrigation year" value={year} onChange={(e) => onSelect(e.target.value, crop)}>
            {Object.keys(data.irrigation)
              .reverse()
              .map((yr) => (
                <option key={yr}>{yr}</option>
              ))}
          </select>
        </div>
      </header>
      <p className="sub">
        <a href={link({ data, page: 11 })}>Crop area × water per unit of land</a> · Estimated annual requirement ·
        Million m³ · <a href={src}>CAPMAS · table 23</a>
      </p>
      <div className="eg-grid">
        <div>
          <h3>
            {fieldLabel} · {year}
          </h3>
          <div className="eg-flows">
            {['Aswan', 'Canal entrances', 'Fields'].map((name, i) => {
              const v = book.flows[crop][i]
              return (
                <div key={name}>
                  <span>{name}</span>
                  <span className="eg-bar">
                    <i style={{ width: (100 * v) / max + '%' }} />
                  </span>
                  <a href={src} title={n(v) + ' × 1,000 m³'}>
                    {sub(v)}
                  </a>
                </div>
              )
            })}
          </div>
          <p className="eg-note">
            {disputed && year === '2018' ? (
              <>
                <a href={link({ data, edition: year, page: 41 })}>Table 19</a> and <a href={src}>table 23</a> allocate
                the same Aswan total differently between Nile-season soybean and sesame. Both ratios are withheld.
              </>
            ) : disputed ? (
              <>
                <a href={src}>Table 23</a> reverses the chickpea and lupine labels between languages. Its English labels
                match the <a href={link({ data, page: 27 })}>field amounts</a> but disagree with{' '}
                <a href={link({ data, page: 40 })}>upstream amounts</a>. Both ratios are withheld.
              </>
            ) : through ? (
              <>
                Field requirement ·{' '}
                <a href={src} title={exact(field) + ' ÷ ' + exact(aswan)}>
                  <b>{n(through.reach, 1)}%</b> of Aswan
                </a>
                . The difference includes seepage and evaporation.
              </>
            ) : (
              <>
                The <a href={src}>downstream requirement</a> exceeds the upstream figure. CAPMAS reports both. No
                delivery ratio is shown.
              </>
            )}
          </p>
          <div className="earth-scroll">
            <table aria-label="Irrigation requirements by year">
              <thead>
                <tr>
                  <th>Year</th>
                  <th>Aswan</th>
                  <th>Canals</th>
                  <th>Fields</th>
                  <th>Field %</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(data.irrigation).map(([yr, d]) => {
                  const v = d.flows[crop]
                  const { ratio } = irrigationFlow({ data, year: yr, crop })
                  const source = link({ data, edition: yr, page: d.page })
                  return (
                    <tr key={yr} className={yr === year ? 'picked' : ''}>
                      <td>
                        {v ? (
                          <button type="button" onClick={() => onSelect(yr, crop)}>
                            {yr}
                          </button>
                        ) : (
                          yr
                        )}
                      </td>
                      {[0, 1, 2].map((j) => (
                        <td key={j}>
                          {v ? (
                            <a href={source} title={n(v[j]) + ' × 1,000 m³'}>
                              {sub(v[j])}
                            </a>
                          ) : (
                            '—'
                          )}
                        </td>
                      ))}
                      <td>
                        {ratio ? (
                          <a href={source} title={exact(v[2]) + ' ÷ ' + exact(v[0])}>
                            {n(ratio.reach, 1)}%
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <h3>Field demand by crop · {year}</h3>
          <div className="earth-scroll eg-crops">
            <table aria-label="Crop irrigation requirements">
              <thead>
                <tr>
                  <th>{rank.heading('name', 'Crop', true)}</th>
                  <th>{rank.heading('aswan', 'Aswan')}</th>
                  <th>{rank.heading('canal', 'Canals')}</th>
                  <th>{rank.heading('field', 'Fields')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ id, name, row }) => (
                  <tr key={id} className={id === crop ? 'picked' : ''}>
                    <td>
                      <button type="button" aria-pressed={id === crop} title={name} onClick={() => onSelect(year, id)}>
                        {name}
                      </button>
                    </td>
                    {row.map((v, j) => (
                      <td key={j}>
                        <a href={src} title={n(v) + ' × 1,000 m³'}>
                          {sub(v)}
                        </a>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {model ? (
        <div className="eg-grid eg-case">
          <div>
            <h3>{fieldLabel} · Irrigation methods</h3>
            <p className="eg-note">
              <a href={link({ data, page: category === 'all' ? 64 : 63 + seasons.indexOf(category) })}>
                CAPMAS comparison
              </a>{' '}
              · {model.count === 1 ? 'One crop' : model.count + ' crop and season combinations'} ·{' '}
              {n(model.coverage, 1)}% of {fieldLabel.toLowerCase()} field demand.
              {model.output != null && (
                <>
                  {' '}
                  The three cases hold output at <a href={link({ data, page: 69 })}>{n(model.output * 1000)} tonnes</a>.
                </>
              )}
            </p>
            <div className="earth-scroll">
              <table aria-label="Field application by irrigation method">
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Million m³</th>
                    <th>Reduction</th>
                    {model.output != null && <th>kg / m³</th>}
                  </tr>
                </thead>
                <tbody>
                  {model.rows.map((r, j) => (
                    <tr key={j}>
                      <td>{['Flood', 'Sprinkler', 'Drip'][j]}</td>
                      <td>
                        <a href={link({ data, page: category === 'all' ? 64 : 63 + seasons.indexOf(category) })}>
                          {sub(r.value)}
                        </a>
                      </td>
                      <td>
                        {j === 0 ? (
                          'Base'
                        ) : (
                          <a
                            title={
                              exact(model.water[0]) +
                              ' − ' +
                              exact(r.value) +
                              ' = ' +
                              exact(r.reduction) +
                              ' million m³'
                            }
                            href={egyptFile}
                          >
                            {n(r.percent, 1)}%
                          </a>
                        )}
                      </td>
                      {r.kg != null && (
                        <td>
                          <a
                            href={link({ data, page: 69 + j })}
                            title={n(model.output * 1000) + ' t ÷ ' + n(r.value) + ' thousand m³'}
                          >
                            {n(r.kg)}
                          </a>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <h3>Water used again</h3>
            <p className="eg-note">
              Drip lowers applications by <a href={egyptFile}>{sub(model.rows[2].reduction)} million m³</a> in this
              comparison. <a href={riverPlan}>Some drainage returns to the Nile system</a>, so the basin-wide saving may
              be smaller.
            </p>
            <p className="eg-note">
              Seven governorates reported reusing{' '}
              <a href={link({ data, page: 55 })}>{n(data.drain.total)} million m³</a> of agricultural drainage from
              August 2019 to July 2020.
            </p>
          </div>
        </div>
      ) : (
        <p className="eg-note">
          {year === '2020' ? (
            'This crop has no matching three-method comparison.'
          ) : (
            <button type="button" onClick={() => onSelect('2020', crop)}>
              Irrigation methods · 2020 study →
            </button>
          )}
        </p>
      )}
      <details className="earth-method">
        <summary>Crop coverage, return flows and source discrepancies</summary>
        <p>
          <a href={link({ data, page: 10 })}>CAPMAS</a> estimates each stage from cultivated areas and water
          requirements. At field level these include excess application and leakage. The field percentage divides field
          volume by the Aswan requirement. Gauged river flows and treaty allocations use different definitions.
        </p>
        <p>
          {Object.entries(data.irrigation).map(([yr, d]) => (
            <a key={yr} href={link({ data, edition: yr, page: d.page })}>
              {yr} · Table 23 ↗
            </a>
          ))}{' '}
          In 2018, Aswan amounts for Nile-season soybean and sesame differ between{' '}
          <a href={link({ data, edition: '2018', page: 41 })}>table 19</a> and{' '}
          <a href={link({ data, edition: '2018', page: 45 })}>table 23</a>. In 2019, field demand exceeds the upstream
          figure for summer soybean. In 2020, English crop names for chickpeas and lupine in{' '}
          <a href={link({ data, page: 46 })}>table 23</a> disagree with <a href={link({ data, page: 40 })}>table 17</a>.
          The table shows the English rows as printed and omits those ratios.
        </p>
        <p>
          <a href={link({ data, page: 64 })}>Winter</a> · <a href={link({ data, page: 65 })}>Summer</a> ·{' '}
          <a href={link({ data, page: 66 })}>Nile</a> · <a href={link({ data, page: 67 })}>Fruit</a>. Each reduction is
          the difference from flood irrigation divided by the flood volume for matching crops. Some printed differences
          vary by 1,000 m³. The calculations use the volume columns.
        </p>
        <p>
          For six named crops, <a href={link({ data, page: 69 })}>tables 42–44</a> give the same production under all
          three methods. Water productivity divides that output by field volumes from tables 38–41. CAPMAS uses its own
          crop totals here. <a href="/planet/land/?country=EGY&crop=WHE#harvest">FAOSTAT harvests</a> can differ. Actual
          adoption, cost and soil suitability are unknown. The comparisons and the separate drainage account overlap.
        </p>
        <a href={egyptFile}>Source rows and volumes ↓</a>
      </details>
      <div className="earth-ties">
        <a href="#egypt-water">Governorates ↓</a>
        <a href="/planet/land/?country=EGY&crop=WHE&field=screen&inputs=H&supply=I">Irrigated wheat potential →</a>
        <a href="/planet/storage/?country=EGY&reservoir=4478#reservoirs">Lake Nasser →</a>
      </div>
    </section>
  )
}
function Governorates({
  data,
  year,
  onYear,
  season,
  onSeason,
  source,
  sourceState,
}: {
  source: Volume
  sourceState: (key: Volume) => void
  data: EgyptData
  year: string
  onYear: (yr: string) => void
  season: Season
  onSeason: (key: Season) => void
}) {
  const geo = useJSON<EgyptShapes>(egyptBoundaries)
  const [region, setRegion] = useState(() =>
    param({ key: 'governorate', values: Object.keys(data.areas), fallback: '' }),
  )
  const [north, setNorth] = useState(() => new URL(location.href).searchParams.get('egZoom') === 'delta')
  const [hover, preview] = useState<string>()
  const rank = useRanking('amount')
  const table = waterMap({ data, source, season, year })
  const sorted = rank.sort(table.rows, {
    name: (r) => r.name,
    amount: (r) => r.amount,
    share: (r) => r.amount,
    count: (r) => r.plants?.count,
  })
  const picked =
    table.rows.find((r) => r.id === region) ?? table.rows.slice().sort((a, b) => (b.amount ?? -1) - (a.amount ?? -1))[0]
  const current = table.rows.find((r) => r.id === hover) ?? picked
  const plants = current.plants
  const overDesign = plants && capacityConflict(plants)
  const desal = source === 'sea' || source === 'brackish'
  const extra = link({ data, edition: '2023/24', page: 37 })
  const scope =
    source === 'field'
      ? '22 reported governorates'
      : source === 'drain'
        ? 'Seven reported governorates'
        : desal
          ? 'All reporting agencies'
          : source === 'artesian'
            ? 'All reported by HCWW'
            : 'Holding Company for Water and Wastewater (HCWW) only'
  const format = (v?: number) => (v === undefined ? '—' : n(v, source === 'field' ? (v >= 100 ? 0 : 3) : 1))
  function pick(id: string) {
    setRegion(id)
    preview(undefined)
    updateSearch({ governorate: id })
  }
  return (
    <section className="earth-block eg-table" id="egypt-water">
      <header>
        <h2>Water by governorate</h2>
        <div className="earth-field-tools">
          <select
            aria-label="Egypt water source"
            value={source}
            onChange={(e) => {
              const next = e.target.value as Volume
              sourceState(next)
              updateSearch({ egSource: next })
              if (rank.key.startsWith('count') && (next === 'field' || next === 'drain'))
                rank.set({ field: 'amount', ascending: false })
            }}
          >
            {Object.entries(volumes).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          {source === 'field' && (
            <>
              <select
                aria-label="Irrigation season"
                value={season}
                onChange={(e) => onSeason(e.target.value as Season)}
              >
                {seasons.map((k) => (
                  <option key={k} value={k}>
                    {seasonNames[k]}
                  </option>
                ))}
              </select>
              <select aria-label="Governorate irrigation year" value={year} onChange={(e) => onYear(e.target.value)}>
                {Object.keys(data.irrigation)
                  .reverse()
                  .map((yr) => (
                    <option key={yr}>{yr}</option>
                  ))}
              </select>
            </>
          )}
        </div>
      </header>
      <p className="sub">
        {table.period} · {scope} · <a href={table.href}>{format(table.total)} million m³</a>
        {desal && (
          <>
            {' '}
            · <a href={extra}>New cities included</a>
          </>
        )}
      </p>
      <div className="eg-grid eg-regions">
        <div>
          <div className="eg-place">
            <h3>
              {current.name} ·{' '}
              <a href={table.href}>{current.amount == null ? 'No figure' : format(current.amount) + ' million m³'}</a>
            </h3>
            <button
              type="button"
              onClick={() => {
                updateSearch({ egZoom: north ? undefined : 'delta' })
                setNorth(!north)
              }}
            >
              {north ? 'All Egypt' : 'Nile Delta'}
            </button>
          </div>
          {geo?.value ? (
            <svg
              viewBox={north ? '365 -8 374 274' : '0 0 1124 1008'}
              role="img"
              aria-label={volumes[source] + ', ' + table.period + '. Select a governorate using the table or map.'}
              className="eg-map"
              fillRule="evenodd"
              onPointerLeave={() => preview(undefined)}
            >
              {table.rows.map((r) => (
                <path
                  key={r.id}
                  d={geo.value!.paths[r.id]}
                  fill={table.scale.shade(r.amount)}
                  stroke="#fff"
                  strokeWidth={north ? 1.1 : 2.6}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'touch') preview(r.id)
                  }}
                  onPointerLeave={() => preview(undefined)}
                  onClick={() => pick(r.id)}
                />
              ))}
              <path
                d={geo.value.paths[current.id]}
                fill="none"
                stroke="#131a17"
                strokeWidth={north ? 1.8 : 4.5}
                pointerEvents="none"
              />
            </svg>
          ) : (
            <p>{geo?.failed ? 'Boundaries unavailable. Select a row in the table.' : 'Loading boundaries…'}</p>
          )}
          <div className="eg-key">
            <span>Million m³ · √ scale</span>
            <span>
              No figure <i />
            </span>
          </div>
          <div className="earth-band" style={{ background: table.scale.gradient }}>
            {current.amount != null && <i style={{ left: table.scale.position(current.amount) * 100 + '%' }} />}
          </div>
          <div className="earth-ticks">
            {table.scale.ticks.map((t) => (
              <span key={t.value} style={{ left: t.at * 100 + '%' }}>
                {t.label}
              </span>
            ))}
          </div>
          {geo?.value && (
            <div className="earth-credit">
              <a href={geo.value.source}>{geo.value.credit}</a>
              <a href={geo.value.licenseUrl}>{geo.value.license}</a>
              <a href={egyptBoundaries}>Adapted boundaries ↓</a>
            </div>
          )}
        </div>
        <div>
          {plants && (
            <div className="eg-plant">
              <p>
                <b>{current.name}</b> ·{' '}
                <a href={table.href}>
                  {plants.stations} HCWW {plants.stations === 1 ? 'plant' : 'plants'} · {n(plants.amount, 1)} million m³
                </a>
                {desal && (
                  <>
                    +
                    <a href={extra}>
                      {plants.otherCount} in new cities · {n(plants.extra, 1)} million m³
                    </a>
                  </>
                )}
              </p>
              {plants.stations > 0 && (
                <p>
                  <a href={link({ data, edition: '2023/24', page: 12 })}>HCWW daily capacity</a> ·{' '}
                  <a href={table.href}>{n(plants.rate * 1000)} m³</a> actual /{' '}
                  <a href={table.href}>{n(plants.capacity * 1000)} m³</a> design
                </p>
              )}
              {overDesign != null && (
                <p>
                  Annual output implies{' '}
                  <a href={table.href} title={n(plants.amount * 1000000) + ' m³ ÷ 366 days'}>
                    {n(overDesign)} m³/day
                  </a>
                  , above design. {plants.rate === 0 && 'The same table reports zero actual capacity.'}
                </p>
              )}
            </div>
          )}
          <div className="earth-scroll eg-area-rows" key={source} onPointerLeave={() => preview(undefined)}>
            <table aria-label="Water volume by governorate">
              <thead>
                <tr>
                  <th>{rank.heading('name', 'Governorate', true)}</th>
                  {plants && <th>{rank.heading('count', 'Plants')}</th>}
                  <th>{rank.heading('amount', 'Million m³')}</th>
                  <th>{rank.heading('share', 'Share')}</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => (
                  <tr
                    key={r.id}
                    className={current.id === r.id ? 'picked' : ''}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== 'touch') preview(r.id)
                    }}
                  >
                    <td>
                      <button type="button" onClick={() => pick(r.id)} aria-pressed={picked.id === r.id}>
                        {r.name}
                      </button>
                    </td>
                    {r.plants && (
                      <td>
                        <a href={r.plants.otherCount ? extra : table.href}>{r.plants.count}</a>
                      </td>
                    )}
                    <td>
                      {r.amount != null ? (
                        <a href={r.plants?.extra ? extra : table.href} title={n(r.amount, 3) + ' million m³'}>
                          {format(r.amount)}
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      {r.amount == null ? (
                        '—'
                      ) : (
                        <a href={egyptFile} title={n(r.amount, 3) + ' ÷ ' + n(table.total, 3)}>
                          {r.amount > 0 && (100 * r.amount) / table.total < 0.01
                            ? '<0.01'
                            : n((100 * r.amount) / table.total, 2)}
                          %
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="eg-note">
            {source === 'field'
              ? 'All crops in the selected season. Five governorates have no row in the irrigation account.'
              : source === 'drain'
                ? 'The source lists seven governorates. The other twenty have no observation in this table.'
                : 'Production follows the plant location. Water may travel beyond its governorate.'}
          </p>
        </div>
      </div>
      <details className="earth-method">
        <summary>Governorate coverage, dates and boundaries</summary>
        <p>
          These are area totals on 2017 boundaries. A coloured governorate can include large desert areas. The
          irrigation map uses{' '}
          <a href={link({ data, edition: year, page: data.irrigation[year].page - 11 })}>table 13</a> for every crop in
          the season, including crops absent from the method comparison. The map uses the same scale for all four years.
          The 2020 summer rows sum to 3,000 m³ more than the reported total.
        </p>
        <p>
          <a href={link({ data, page: 55 })}>Drainage reuse</a> spans a different period.{' '}
          <a href={link({ data, edition: '2023/24', page: 30 })}>HCWW</a> and the{' '}
          <a href={extra}>New Urban Communities Authority</a> report desalination by location. The Suez Canal Authority
          reported no desalination plants. For surface water the map covers HCWW alone. Daily rates are in thousands of
          m³ in the publication and annual output is tabulated separately.
        </p>
        <p>
          Shares divide each row by the reported total for the displayed source and period. The daily rate and design
          columns do not establish the volume a plant could add to the water supply.
        </p>
      </details>
    </section>
  )
}

function Municipal({ data, select }: { data: EgyptData; select: (source: Volume) => void }) {
  const rank = useRanking('now')
  const unit = data.municipal.totals
  const current = unit['2023/24'][0],
    previous = unit['2022/23'][0]
  const a = link({ data, edition: '2023/24', page: 21 }),
    b = link({ data, edition: '2022/23', page: 21 })
  const rows = sources.map((source, i) => ({
    source,
    label: plantTypes[i],
    count: current[3 + 2 * i],
    now: current[2 + 2 * i],
    before: previous[2 + 2 * i],
  }))
  const sorted = rank.sort(rows, {
    name: (r) => r.label,
    now: (r) => r.now,
    before: (r) => r.before,
    count: (r) => r.count,
  })
  const sea = plant({ data, source: 'sea' })!
  return (
    <section id="plants" className="earth-block eg-table">
      <header>
        <h2>Egypt · Drinking water production</h2>
        <a href={a}>CAPMAS · table 3 ↗</a>
      </header>
      <p className="sub">Purified water · Million m³ per year · Plants in 2023/24</p>
      <div className="eg-grid">
        <div>
          <div className="earth-scroll">
            <table aria-label="Purified water production in Egypt">
              <thead>
                <tr>
                  <th>{rank.heading('name', 'Source', true)}</th>
                  <th>{rank.heading('before', '2022/23')}</th>
                  <th>{rank.heading('now', '2023/24')}</th>
                  <th>{rank.heading('count', 'Plants')}</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => (
                  <tr key={r.source}>
                    <td>
                      <button
                        type="button"
                        onClick={() => select(r.source)}
                        title={'Show ' + r.label.toLowerCase() + ' on the map'}
                      >
                        {r.label} ↑
                      </button>
                    </td>
                    <td>
                      <a href={b}>{n(r.before, 1)}</a>
                    </td>
                    <td>
                      <a href={a}>{n(r.now, 1)}</a>
                    </td>
                    <td>
                      <a href={a}>{n(r.count)}</a>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Total</td>
                  <td>
                    <a href={b}>{n(previous[0], 1)}</a>
                  </td>
                  <td>
                    <a href={a}>{n(current[0], 1)}</a>
                  </td>
                  <td>
                    <a href={a}>{n(current[1])}</a>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="eg-note">
            Desalination ·{' '}
            <a href={a}>
              {n(current[2])} million m³ seawater + {n(current[4])} million m³ well water
            </a>{' '}
            = <a href={egyptFile}>{n((current[2] + current[4]) / 1000, 4)} km³</a> of purified water in 2023/24.
          </p>
          <p className="eg-note">
            The 2022/23 total exceeds the sum of the four rows by <a href={b}>0.4 million m³</a>.
          </p>
        </div>
        <div>
          <h3>Seawater · {n((100 * sea.value) / current[0], 2)}% of output</h3>
          <p className="eg-note">
            The <a href={link({ data, edition: '2023/24', page: 17 })}>{sea.count} seawater plants</a> supplied{' '}
            <a href={a}>{n(sea.value)} million m³</a> in 2023/24. One additional km³ per year would equal{' '}
            <a title={'1,000 ÷ ' + n(sea.value)} href={egyptFile}>
              {n(1000 / sea.value)} times
            </a>{' '}
            that annual output.
          </p>
          <p className="eg-note">
            <a href={link({ data, edition: '2023/24', page: 30 })}>{sea.stations} HCWW plants</a> produced{' '}
            {n(sea.amount)} million m³. They reported actual capacity of {n(sea.rate * 1000)} m³/day against{' '}
            {n(sea.capacity * 1000)} m³/day of design capacity.{' '}
            <a href={link({ data, edition: '2023/24', page: 37 })}>The other {sea.otherCount} plants</a> in new cities
            produced {n(sea.extra)} million m³.
          </p>
          <a href="#delivery">Desalination and lift costs ↓</a>
        </div>
      </div>
    </section>
  )
}
function Study({ data }: { data: EgyptData }) {
  const [year, setYear] = useState(() =>
    param({ key: 'irrYear', values: Object.keys(data.irrigation), fallback: '2020' }),
  )
  const [crop, setCrop] = useState(() =>
    param({ key: 'irrCrop', values: Object.keys(data.irrigation[year].flows), fallback: 'all' }),
  )
  const [season, setSeason] = useState(() => param({ key: 'egSeason', values: seasons, fallback: outerSeason(crop) }))
  const [source, sourceState] = useState(() =>
    param<Volume>({ key: 'egSource', values: Object.keys(volumes) as Volume[], fallback: 'field' }),
  )
  const [omitted, showNotice] = useState('')
  function selectYear(yr: string, key: string, keep = false) {
    const next = Object.hasOwn(data.irrigation[yr].flows, key) ? key : outerSeason(key)
    const s = keep ? season : outerSeason(next)
    showNotice(key === next ? '' : irrigationName(key) + ' has no row for ' + yr + '. Showing the season total.')
    setYear(yr)
    setCrop(next)
    setSeason(s)
    updateSearch({ irrYear: yr, irrCrop: next, egSeason: s })
  }
  function selectMap(value: Volume) {
    sourceState(value)
    updateSearch({ egSource: value })
    if (location.hash !== '#egypt-water') location.hash = 'egypt-water'
    document.getElementById('egypt-water')?.scrollIntoView()
  }
  return (
    <>
      {omitted && <p role="status">{omitted}</p>}
      <Irrigation {...{ data, year, crop }} onSelect={selectYear} />
      <Governorates
        {...{ data, year, season, source, sourceState }}
        onYear={(yr) => selectYear(yr, crop, true)}
        onSeason={(s) => {
          setSeason(s)
          updateSearch({ egSeason: s })
        }}
      />
      <Municipal data={data} select={selectMap} />
    </>
  )
}

export default function Egypt() {
  const request = useJSON<EgyptData>(egyptFile)
  const data = request?.value
  return (
    <>
      {data ? (
        <Study data={data} />
      ) : (
        <p role="status">
          {request?.failed ? (
            <a href={egyptFile}>Egypt’s irrigation file is unavailable. Retry the source.</a>
          ) : (
            'Loading Egypt’s water accounts…'
          )}
        </p>
      )}
      <WaterDelivery base={data?.municipal.totals['2023/24'][0][2]} />
    </>
  )
}
