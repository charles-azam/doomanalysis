import { activityLink } from '../../model/atlas-connections.ts'
import { localMaps } from '../../model/atlas-period.ts'
import { useMemo, useState } from 'react'
import { useNearbySection } from './useNearbySection.ts'
import { useRanking } from '../useRanking.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import { faoterms } from '../../model/earth/cover.ts'
import { param, pointFor, positionInUrl, updateSearch, type Coordinate } from '../../model/earth/field.ts'
import { changeDates, quantity, datasetFile, type SeriesBook } from '../../model/earth/observations.ts'
import {
  landArchive,
  priceSource,
  landSource,
  landIndicators,
  cropCodes,
  cropArchive,
  cropLayers,
  earthCrops,
  harvestCrop,
  cropSource,
  measuredGap,
  isOption,
  yieldMethod,
  cropField,
  type Plate,
  type CropCode,
  type CropLayer,
  type Harvested,
  type Inputs,
  caseCrops,
  type CaseCrop,
} from '../../model/earth/land.ts'
import { fao, firstHarvest, archive, type Market } from '../../model/agriculture.ts'
import { productYear } from '../../model/trade-products.ts'
import edition from '../../data/atlas/earth/land.json'
import { useJSON } from './useGrid.ts'
import { ResourceTable } from './ResourceTable.tsx'
import FieldMap from './FieldMap.tsx'
import { AtPin, CropPotential } from './CropPotential.tsx'
import { NationalMap } from './NationalMap.tsx'
import Series from './Series.tsx'
import '../../styles/earth-produce.css'
import { AreaChoices, LandScreen, MissingMaize } from './Access.tsx'
import {
  gradeFile,
  screeningLayer,
  caseList,
  surfaceList,
  type Graded,
  type Scenario,
  type Screen,
  type Surface,
  type WaterSystem,
} from '../../model/earth/access.ts'
const allFields = { ...cropLayers, screen: 'Land suitability' }
type FieldKey = keyof typeof allFields
const years = changeDates({ from: 1961, to: 2024 })
const fieldAreas = [
  ['land', 'Total land'],
  ['utilized', 'Agriculture'],
  ['cropland', 'Cropland'],
  ['pastures', 'Permanent pasture'],
  ['forest', 'Forest'],
  ['inland', 'Inland waters'],
] as const
const arable = [
  ['arable', 'Arable'],
  ['permanent', 'Permanent crops'],
  ['seasonal', 'Temporary crops'],
  ['fallow', 'Temporary fallow'],
  ['equipped', 'Equipped for irrigation'],
  ['watered', 'Irrigated cropland'],
] as const
const fileNames: Record<string, string> = edition.original
const mappedFile = cropArchive + 'harvested.json'
const millions = (n?: number | null) => (n == null ? '—' : n < 1000 && n > 0 ? '<0.001' : quantity(n / 1e6, 4))
function Mapped({
  name,
  plate,
  unavailable,
  busy,
  show,
}: {
  name: string
  plate?: Plate
  unavailable?: boolean
  busy: boolean
  show: (v: CropLayer) => void
}) {
  const gap = measuredGap({ plate })
  return (
    <div className="earth-ledger crop-match">
      <div>
        <h3>{name}</h3>
        <span>
          <a href={cropSource('production')}>GAEZ · 2020</a>
        </span>
      </div>
      {plate ? (
        <>
          <div>
            <button type="button" onClick={() => show('area')}>
              Harvested
            </button>
            <a href={cropSource('area')}>{millions(plate.harvest)} Mha</a>
          </div>
          <div>
            <button type="button" onClick={() => show('production')}>
              Mapped output
            </button>
            <a href={cropSource('production')}>{millions(plate.production)} Mt</a>
          </div>
          <div>
            <button type="button" onClick={() => show('gap')}>
              Apparent gap
            </button>
            <a href={cropSource('gap')}>{plate.gap != null ? millions(plate.gap) + ' Mt' : '—'}</a>
          </div>
          {plate.harvest < 1 && <small>Less than one mapped hectare. Assignment near borders is uncertain.</small>}
          {gap && plate.base != null && plate.gap != null && (
            <>
              <figure className="crop-composed">
                <figcaption>
                  <a href="#gap-method">On matched land</a> <b>{quantity(gap.coverage, 4)}% of area</b>
                </figcaption>
                <span>
                  <i style={{ width: gap.ratio + '%' }} />
                </span>
                <figcaption>
                  <a href={mappedFile} download>
                    {millions(plate.base)} Mt produced
                  </a>
                  <a href={mappedFile} download>
                    +{millions(plate.gap)} Mt gap
                  </a>
                </figcaption>
              </figure>
              <small>
                Modelled difference on existing harvested land. Costs and water availability still constrain output.
              </small>
            </>
          )}
        </>
      ) : (
        <p className="sub">
          {unavailable
            ? 'Grid estimates unavailable.'
            : busy
              ? 'Loading mapped estimates…'
              : 'No matching harvested cells.'}
        </p>
      )}
    </div>
  )
}
type CropView = { id: string; name: string; crop: CropCode }
function MarketFigures({ id, crop, name }: CropView) {
  const [title, hs] = earthCrops[crop]
  const path = '/atlas/agriculture/' + hs + '.json'
  const data = useJSON<Market>(path)
  const values = data?.value?.countries.find((r) => r.id === id)
  const harvest = values?.harvest
  const [year, set] = useState(() =>
    Number(
      param({
        key: 'harvest',
        values: changeDates({ from: firstHarvest, to: productYear }).map(String),
        fallback: String(productYear),
      }),
    ),
  )
  const activity = hs === '1006' && activityLink({ slug: 'rice', id, year })
  const index = year - firstHarvest
  const pick = (n: number) => {
    set(n)
    updateSearch({ harvest: n })
  }
  const scale = (nums: (number | null)[]) => nums.map((n) => (n == null ? n : n / 1e6))
  const ratio = harvest?.yield[index]
  return (
    <section className="earth-block" id="harvest">
      <header>
        <h2>
          {name} · {title} harvest
        </h2>
        <a href={'/industries/agriculture/?country=' + id + '&product=' + hs + '#product'}>Farms and food →</a>
      </header>
      <p className="sub">
        <a href={fao}>FAOSTAT</a> · Reported national series · {year}{' '}
        {ratio != null && (
          <>
            {' '}
            · <a href={archive}>{quantity(ratio / 1000, 4)} t/ha</a>
          </>
        )}
        {crop === 'RCW' ? ' · All paddy rice' : ''}
      </p>
      {harvest ? (
        <div className="earth-pair">
          <Series
            title="Harvest"
            unit="million tonnes"
            start={firstHarvest}
            active={year}
            pick={pick}
            axisZero
            compact
            lines={[{ points: scale(harvest.tonnes), href: fao, label: title, color: '#236855', digits: 4 }]}
          />
          <Series
            title="Area harvested"
            unit="million hectares"
            start={firstHarvest}
            active={year}
            pick={pick}
            axisZero
            compact
            lines={[{ points: scale(harvest.ha), href: fao, label: title, color: '#236855', digits: 4 }]}
          />
        </div>
      ) : (
        <p className="sub">
          {data?.failed
            ? 'Harvest file unavailable.'
            : data?.value
              ? 'No matching national series.'
              : 'Loading harvest…'}
        </p>
      )}
      <div className="earth-ties">
        <a href={'/economy/?country=' + id + '&product=' + hs + '&flow=exports'}>{title} buyers →</a>
        <a href={'/economy/?country=' + id + '&product=' + hs + '&flow=imports'}>Suppliers →</a>
        {activity && <a href={activity.href}>{activity.label} →</a>}
        <a download href={path}>
          Harvest & trade ↓
        </a>
      </div>
      <details className="earth-method">
        <summary>Area and weight conventions</summary>
        <p>
          Harvested land counts each harvest, including repeat plantings. National harvests use reported commodity
          weights. The attainable yields above use dry weight. FAOSTAT includes agency estimates and imputed entries.
          The download gives source flags.
        </p>
        <p>
          <a href={archive}>FAO production series ↓</a> · The map uses an earlier FAOSTAT release centred on 2020.
          Changes in reporting, allocation and boundaries can shift national totals.
        </p>
      </details>
    </section>
  )
}
function GapTable({ countries, id, choose, atlas, crop }: DeskProps & { atlas?: Harvested; crop: CropCode }) {
  const order = useRanking('gap')
  const rows = countries.flatMap((place) => {
    const at = atlas?.[crop]?.[place.id]
    if (!at) return []
    return [{ ...place, ...at, ...measuredGap({ plate: at }) }]
  })
  const sorted = order.sort(rows, {
    name: (r) => r.name,
    harvest: (r) => r.harvest,
    output: (r) => r.production,
    base: (r) => r.base,
    coverage: (r) => r.coverage,
    gap: (r) => r.gap,
    per: (r) => r.perHa,
  })
  const world = atlas?.[crop]?.WLD
  return (
    <section id="gaps" className="earth-block">
      <header>
        <h2>{earthCrops[crop][0]} · Production gaps</h2>
        <a href={cropSource('gap')}>FAO & IIASA ↗</a>
      </header>
      <p className="sub">
        Current harvest pattern · 2020 · {rows.length} of {countries.length} economies ·{' '}
        <a href="#gap-method">Matching method ↓</a>
      </p>
      {world && (
        <div className="earth-scroll land-gaps">
          <table>
            <thead>
              <tr>
                <th>{order.heading('name', 'Country', true)}</th>
                <th>
                  {order.heading('harvest', 'Harvested')}
                  <small>Mha</small>
                </th>
                <th>
                  {order.heading('output', 'Output')}
                  <small>Mt</small>
                </th>
                <th>
                  {order.heading('coverage', 'Matched')}
                  <small>% of ha</small>
                </th>
                <th>
                  {order.heading('base', 'Matched output')}
                  <small>Mt</small>
                </th>
                <th>
                  {order.heading('gap', 'Gap')}
                  <small>Mt</small>
                </th>
                <th>
                  {order.heading('per', 'Gap / ha')}
                  <small>t</small>
                </th>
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
                    <a href={mappedFile} download>
                      {millions(r.harvest)}
                    </a>
                  </td>
                  <td>
                    <a href={mappedFile} download>
                      {millions(r.production)}
                    </a>
                  </td>
                  <td>
                    <a href={mappedFile} download>
                      {quantity(r.coverage, 4)}
                    </a>
                  </td>
                  <td>
                    <a href={mappedFile} download>
                      {millions(r.base)}
                    </a>
                  </td>
                  <td>
                    <a href={mappedFile} download>
                      <b>{millions(r.gap)}</b>
                    </a>
                  </td>
                  <td>
                    <a href={mappedFile} download>
                      {quantity(r.perHa, 3)}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {world && (
        <div className="earth-credit">
          <b>World grid</b> <a href={cropSource('area')}>{millions(world.harvest)} Mha harvested</a>
          <a href={cropSource('production')}>{millions(world.production)} Mt output</a>
          <a href={cropSource('gap')}>{millions(world.gap)} Mt apparent gap</a>
          <a href={mappedFile} download>
            Country sums ↓
          </a>
        </div>
      )}
      <details id="gap-method" className="earth-method">
        <summary>Harvest pattern, matching and coverage</summary>
        <p>
          <a href={cropSource('area')}>GAEZ v5</a> distributes 2019–2021 statistics across a grid for 2020. The grid
          cells are estimates. Country figures use cell centres inside{' '}
          <a href="https://www.naturalearthdata.com/">Natural Earth</a> boundaries. The world total includes unassigned
          cells. A small mapped area can come from a single border cell. Use the national series to check local
          production.
        </p>
        <p>
          The <a href={yieldMethod}>apparent gap</a> uses existing crop areas and their rain-fed or irrigated status. It
          compares modelled potential with allocated output. The gap grid codes zero as missing. Matched hectares and
          production count only cells with a numeric gap. Gap per hectare divides by those hectares. Large tonnage gaps
          can reflect a concentration of production. This map cannot rank farm efficiency.
        </p>
        <p>
          The irrigation experiment compares two attainable yields on existing cropland. Subtracting the allocated
          harvest from either yield would mix different units and land areas. The gap table gives no estimate of
          feasible, affordable or additional production. A region can face binding limits on labour, water and
          nutrients.
        </p>
      </details>
    </section>
  )
}
function LandAccount(props: DeskProps) {
  const { id, countries } = props
  const [year, date] = useState(() => Number(param({ key: 'year', values: years.map(String), fallback: '2024' })))
  const related = localMaps({ id, year, query: new URLSearchParams(location.search) })
  const [current, focus] = useState(() =>
    param({ key: 'measure', values: Object.keys(landIndicators), fallback: 'cropland' }),
  )
  const data = useJSON<SeriesBook>(fileNames[id] ? datasetFile('land', id) : undefined)
  const name = countries.find((p) => p.id === id)!.name
  function select(key: string, when: number) {
    date(when)
    focus(key)
    updateSearch({ year: when, measure: key })
  }
  const ledger = {
    choose: select,
    indicators: landIndicators,
    anchor: 'land-comparison',
    source: () => landSource,
    year,
    edition: data?.value,
    unit: 'million ha',
  }
  return (
    <>
      <section id="land-account" className="earth-block">
        <header>
          <h2>{name} · Land use</h2>
          <select aria-label="Land account year" value={year} onChange={(e) => select(current, Number(e.target.value))}>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </header>
        <p className="sub">
          <a href={landSource}>FAOSTAT</a> · {fileNames[id] ?? name} · Land excludes inland waters. Cropland includes
          arable land and permanent crops.
        </p>
        {data?.value ? (
          <div className="earth-pair">
            <ResourceTable {...ledger} title="Area" measurements={fieldAreas} />
            <ResourceTable {...ledger} title="Cultivation" measurements={arable} />
          </div>
        ) : (
          <p className="sub">
            {data?.failed ? 'Land records unavailable.' : fileNames[id] ? 'Loading…' : 'No national record.'}
          </p>
        )}
        <div className="earth-credit">
          <span>A · official</span>
          <span>E · estimate</span>
          <span>I · imputed</span>
          <span>X · external</span>
          <span>— missing</span>
          <a href={landArchive}>Land use archive ↓</a>
          <a href={faoterms.href}>{faoterms.label}</a>
        </div>
        <div className="earth-ties">
          <a href={related('forests')}>Forests →</a>
          <a href={related('water') + '&measure=4250#account'}>Agricultural withdrawals →</a>
          {id === 'EGY' && <a href="/planet/water/?country=EGY&irrCrop=winter-wheat#irrigation">Water per crop →</a>}
        </div>
      </section>
      <NationalMap
        {...props}
        title="Land by country"
        book="land"
        edition={edition}
        display={landIndicators}
        years={years}
        year={year}
        current={current}
        href={() => landSource}
        change={select}
        series={data?.value}
      />
      <div className="earth-credit">
        <a href={landSource}>FAO. 2026. FAOSTAT · Land use</a>
        <a href={priceSource}>Producer prices</a>
        <a href={cropSource('yield')}>FAO &amp; IIASA. 2025. GAEZ v5</a>
        <a href="/atlas/earth/readme.txt">Grid definitions</a>
        <span>Accessed 21 December 2026 · CC BY 4.0</span>
      </div>
    </>
  )
}
export default function Land(props: DeskProps) {
  const { id, countries } = props
  const name = countries.find((c) => c.id === id)!.name
  const [crop, grow] = useState(() => param<CropCode>({ key: 'crop', values: cropCodes, fallback: 'WHE' }))
  const [key, set] = useState(() =>
    param<FieldKey>({ key: 'field', values: Object.keys(allFields) as FieldKey[], fallback: 'production' }),
  )
  const [inputs, manage] = useState(() => param<Inputs>({ key: 'inputs', values: ['L', 'H'], fallback: 'H' }))
  const [supply, setSupply] = useState(() => param<WaterSystem>({ key: 'supply', values: ['I', 'R'], fallback: 'R' }))
  const [rice, setRice] = useState(() => param({ key: 'rice', values: ['dry', 'wet'] as const, fallback: 'wet' }))
  const [surface, setSurface] = useState(() => param<Surface>({ key: 'surface', values: surfaceList, fallback: 'all' }))
  const variety = crop === 'RCW' && rice === 'dry' ? 'RCD' : crop
  const experiment = key === 'screen' || isOption(key)
  const screen: Screen = useMemo(() => ({ crop: variety, surface, supply, inputs }), [variety, surface, supply, inputs])
  const [, pin] = useState(0)
  const atlas = useJSON<Harvested>(mappedFile)
  const row = atlas?.value?.[crop]?.[id]
  const layer = useMemo(
    () => (key === 'screen' ? screeningLayer(screen) : cropField({ key, crop: variety, inputs })),
    [key, variety, inputs, screen],
  )
  const url = new URL(location.href)
  const explicit = positionInUrl(url)
  const point: Coordinate = explicit ?? row?.point ?? pointFor({ id, countries, url })
  const { ref: anchor, active: draw } = useNearbySection<HTMLDivElement>({
    ids: ['plot', 'value', 'potential', 'screen', 'land-account', 'land-comparison'],
    margin: 380,
  })
  function change(c: CropCode) {
    grow(c)
    updateSearch({ crop: c })
  }
  function changeCrop(c: CaseCrop) {
    if (c === 'RCW' || c === 'RCD') {
      setRice(c === 'RCD' ? 'dry' : 'wet')
      updateSearch({ rice: c === 'RCD' ? 'dry' : undefined })
    }
    change(harvestCrop(c))
  }
  function show(k: FieldKey) {
    set(k)
    updateSearch({ field: k })
  }
  function chooseInputs(v: Inputs) {
    manage(v)
    updateSearch({ inputs: v })
  }
  function apply(s: Scenario) {
    setSupply(s.supply)
    updateSearch({ supply: s.supply })
    chooseInputs(s.inputs)
  }
  const areas = useJSON<Graded>(key === 'screen' || draw ? gradeFile(screen) : undefined)
  const lookup = { screen, name, id, data: areas?.value, failed: areas?.failed }
  const heading = (
    <select
      className="earth-choose"
      aria-label="Crop"
      value={experiment ? variety : crop}
      onChange={(e) => changeCrop(e.target.value as CaseCrop)}
    >
      {experiment
        ? caseList.map((c) => (
            <option key={c} value={c}>
              {caseCrops[c]}
            </option>
          ))
        : cropCodes.map((c) => (
            <option key={c} value={c}>
              {c === 'RCW' ? 'Rice · all systems' : earthCrops[c][0]}
            </option>
          ))}
    </select>
  )
  const tools = (
    <>
      <select aria-label="Crop map" value={key} onChange={(e) => show(e.target.value as FieldKey)}>
        {Object.entries(allFields).map(([v, n]) => (
          <option key={v} value={v}>
            {n}
          </option>
        ))}
      </select>
      {key === 'screen' && (
        <select
          aria-label="Water supply"
          value={supply}
          onChange={(e) => apply({ ...screen, supply: e.target.value as WaterSystem })}
        >
          <option value="R">Rain-fed</option>
          <option value="I">Irrigated</option>
        </select>
      )}
      {experiment && (
        <select aria-label="Map inputs" value={inputs} onChange={(e) => chooseInputs(e.target.value as Inputs)}>
          <option value="H">High inputs</option>
          <option value="L">Low inputs</option>
        </select>
      )}
    </>
  )
  const study = <LandScreen {...props} {...lookup} apply={apply} changeCrop={changeCrop} open={() => show('screen')} />
  return (
    <>
      <div id="crop-map">
        {!layer ? (
          <>
            <div className="earth-field-title">
              <h2>{heading}</h2>
              <div className="earth-field-tools">{tools}</div>
            </div>
            <MissingMaize screen={screen} />
          </>
        ) : (
          <FieldMap
            {...props}
            layer={layer}
            startPoint={point}
            onPin={() => pin((n) => n + 1)}
            heading={heading}
            tools={tools}
          >
            {key === 'screen' ? (
              <AreaChoices
                {...lookup}
                select={(s) => {
                  setSurface(s)
                  updateSearch({ surface: s })
                }}
              />
            ) : isOption(key) ? (
              <AtPin crop={variety} inputs={inputs} point={point} />
            ) : (
              <Mapped name={name} plate={row} busy={!atlas} unavailable={atlas?.failed} show={show} />
            )}
          </FieldMap>
        )}
      </div>
      {layer && !explicit && row?.point && (
        <p className="sub land-pin-note">
          Initial pin · Cell with the most mapped {earthCrops[crop][0].toLowerCase()} hectares in {name}.
        </p>
      )}
      <div className="earth-ties">
        <a href="#screen">Land suitability ↓</a>
        <a href="#gaps">Production gaps ↓</a>
        <a href="#plot">Irrigation ↓</a>
        <a href="#harvest">Harvest ↓</a>
        <a href="#potential">Compare crops ↓</a>
        <a href="#land-account">Land use ↓</a>
        <a href={'/planet/exposure/?country=' + id + '&lat=' + point[1] + '&lon=' + point[0] + '&weight=land'}>
          Cropland drought →
        </a>
      </div>
      {key === 'screen' && study}
      <MarketFigures id={id} crop={crop} name={name} />
      <GapTable {...props} crop={crop} atlas={atlas?.value} />
      <div ref={anchor}>
        {draw ? (
          <CropPotential
            crop={variety}
            inputs={inputs}
            point={point}
            id={id}
            name={name}
            change={(selected, level) => {
              changeCrop(selected)
              chooseInputs(level)
              show('difference')
            }}
            chooseInputs={chooseInputs}
          />
        ) : (
          <div className="earth-block" id="plot">
            <span id="potential">Irrigation and crop yield…</span>
          </div>
        )}
      </div>
      {key !== 'screen' &&
        (draw ? (
          study
        ) : (
          <div id="screen" className="earth-block">
            Land suitability…
          </div>
        ))}
      <LandAccount {...props} />
    </>
  )
}
