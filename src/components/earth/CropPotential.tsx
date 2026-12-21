import { useState } from 'react'
import { useBinary, useJSON } from './useGrid.ts'
import { cellAt, compass, missing, updateSearch, type Coordinate } from '../../model/earth/field.ts'
import { quantity } from '../../model/earth/observations.ts'
import {
  originalRaster,
  cropArchive,
  cropRaster,
  cropSource,
  cropValue,
  caseCrops,
  earthCrops,
  priceArchive,
  priceSource,
  yieldMethod,
  inputsMethod,
  gridMethod,
  type Inputs,
  type CropCode,
  type CaseCrop,
  type Cases,
  type Rates,
} from '../../model/earth/land.ts'
import { useRanking } from '../useRanking.tsx'
type Experiment = { crop: CropCode; inputs: Inputs; point: Coordinate; id: string; name: string }
const label = (n?: number, scale = 1) => (n == null ? '—' : quantity(n / scale, 4))
function useQuantity({
  key,
  crop,
  inputs,
  point,
}: { key: 'rain' | 'irrigation' | 'water' } & Pick<Experiment, 'crop' | 'inputs' | 'point'>) {
  const data = useBinary(cropRaster({ key, crop, inputs }), 4320 * 4320)
  const index = cellAt({ point, width: 4320 }).index
  if (!data) return { busy: true }
  if (!data.result) return { failed: true }
  const raw = new Uint16Array(data.result)[index]
  return { value: raw === missing ? undefined : raw }
}
const status: Record<string, string> = { A: 'official', E: 'estimated', X: 'external', I: 'imputed', B: 'series break' }
function ResponseValue({
  crop,
  name,
  priceAt,
  difference,
  yieldOnly,
}: {
  crop: CropCode
  name: string
  priceAt?: Record<number, [number, string]>
  difference?: number
  yieldOnly: boolean
}) {
  const dates = Object.keys(priceAt ?? {})
    .map(Number)
    .sort((a, b) => b - a)
  const [pref, change] = useState(() => Number(new URL(location.href).searchParams.get('priceYear')))
  const date = dates.includes(pref) ? pref : dates[0]
  const price = priceAt?.[date]
  const water = earthCrops[crop][2]
  const answer =
    difference != null && price ? cropValue({ dryKg: difference, moisture: water, price: price[0] }) : undefined
  return (
    <div className="earth-ledger crop-price">
      <div>
        <h3>Value of the difference</h3>
        {price && (
          <select
            aria-label="Producer price year"
            value={date}
            onChange={(e) => {
              change(Number(e.target.value))
              updateSearch({ priceYear: e.target.value })
            }}
          >
            {dates.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        )}
      </div>
      {price ? (
        <div>
          <a href={priceSource}>{name} · producer price</a>
          <a href={priceSource} title={status[price[1]]}>
            <b>${quantity(price[0], 5)}/t</b>
            <small>{price[1]}</small>
          </a>
        </div>
      ) : (
        <p className="sub">No matching national price in 2015–2024.</p>
      )}
      {answer && (
        <>
          <div>
            <a href={yieldMethod}>Harvest weight · {water}% moisture</a>
            <a href={yieldMethod}>{label(answer.tonnes)} t/ha</a>
          </div>
          <div>
            <a href="#value">Change in gross revenue</a>
            <a href="#value">
              <b>
                {answer.value < 0 ? '−' : ''}${quantity(Math.abs(answer.value), 4)}/ha
              </b>
            </a>
          </div>
          <small>Same crop, fixed price. Before irrigation and all other costs.</small>
        </>
      )}
      {!answer && price && (
        <p className="sub">{yieldOnly ? 'No paired yield at the pin.' : 'Reading the selected cell…'}</p>
      )}
    </div>
  )
}
function PotentialTable({
  crop,
  id,
  name,
  inputs,
  change,
}: {
  crop: CropCode
  id: string
  name: string
  inputs: Inputs
  change: (k: CropCode) => void
}) {
  const cases = useJSON<Cases>(cropArchive + 'scenarios.json')
  const [sort, set] = useState<Inputs>(inputs)
  const rank = useRanking('increment')
  const rows = (Object.keys(caseCrops) as CaseCrop[]).flatMap((code) => {
    const row = cases?.value?.[code]?.[id]
    if (!row) return []
    const r = sort === 'H' ? row[2] : row[4],
      w = sort === 'H' ? row[3] : row[5]
    return [{ code, name: caseCrops[code], r, w, increment: w - r, area: row[1], total: row[0] }]
  })
  const ordered = rank.sort(rows, { name: (r) => r.name, r: (r) => r.r, w: (r) => r.w, increment: (r) => r.increment })
  const current = rows.find((v) => v.code === crop)
  const cap = Math.max(...rows.map((r) => Math.max(1, r.r, r.w)))
  const path = cropArchive + 'scenarios.json'
  return (
    <section className="earth-block" id="potential">
      <header>
        <h2>{name} · Crops on the same land</h2>
        <select
          value={sort}
          aria-label="Cropland comparison inputs"
          onChange={(e) => {
            set(e.target.value as Inputs)
            updateSearch({ caseInputs: e.target.value })
          }}
        >
          <option value="H">High inputs</option>
          <option value="L">Low inputs</option>
        </select>
      </header>
      <p className="sub">
        Each crop tested separately on mapped cropland · 2001–2020 climate · Dry tonnes/ha ·{' '}
        <a href={cropSource('yield')}>GAEZ v5</a>
      </p>
      {current ? (
        <div className="earth-pair">
          <div className="earth-scroll land-tests">
            <table>
              <thead>
                <tr>
                  <th>{rank.heading('name', 'Crop', true)}</th>
                  <th aria-label="Yield comparison" />
                  <th>{rank.heading('r', 'Rain-fed')}</th>
                  <th>{rank.heading('w', 'Irrigated')}</th>
                  <th>{rank.heading('increment', 'Δ')}</th>
                </tr>
              </thead>
              <tbody>
                {ordered.map((row) => (
                  <tr key={row.code} className={row.code === crop ? 'picked' : ''}>
                    <td>
                      {row.code === 'RCD' ? (
                        <a href={cropSource('yield')}>{row.name}</a>
                      ) : (
                        <a href="#crop-map" onClick={() => change(row.code as CropCode)}>
                          {row.name}
                        </a>
                      )}
                    </td>
                    <td className="earth-split-bar">
                      <em style={{ width: (row.r / cap) * 100 + '%' }} />
                      <em style={{ width: (row.w / cap) * 100 + '%' }} />
                    </td>
                    <td>
                      <a href={path} download>
                        {label(row.r, 1000)}
                      </a>
                    </td>
                    <td>
                      <a href={path} download>
                        {label(row.w, 1000)}
                      </a>
                    </td>
                    <td>
                      <a href={path} download>
                        {row.increment > 0 ? '+' : ''}
                        {label(row.increment, 1000)}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <h3>
              {caseCrops[crop]} ·{' '}
              <a href={path} download>
                {current.area.toLocaleString('en')} ha
              </a>
            </h3>
            <p className="sub">
              Average across current cropland, including land with zero modelled yield. Each cell’s weight is its
              cropped area. The actual crop mix can differ substantially.
              {current.area < current.total && (
                <> {quantity(current.total - current.area)} mapped hectares have no paired yield.</>
              )}
            </p>
            <p className="sub">
              Irrigation assumes access to water. A site may lack the river flow, pumping capacity or finance needed to
              achieve that yield.
            </p>
            <div className="earth-ties">
              <a href={'/planet/water/?country=' + id + '&measure=4250#account'}>Water account →</a>
              <a href={'/industries/fertilizers/?country=' + id}>Fertilizers →</a>
            </div>
          </div>
        </div>
      ) : (
        <p>
          {cases?.failed
            ? 'Comparison unavailable.'
            : cases?.value
              ? 'No matched cropland cells.'
              : 'Loading cropland…'}
        </p>
      )}
      <details className="earth-method">
        <summary>Competing uses of one hectare</summary>
        <p>
          One row assumes a single crop across the same physical hectares. Wetland and dryland rice are separate
          options. Rows cannot be added. No area is assumed available for expansion. Places with zero matched hectares
          after rounding are omitted.
        </p>
        <p>
          <a href={cropSource('yield')}>GAEZ attainable yield</a> ×{' '}
          <a href="https://data.fao.org/catalog/dataset/190bdbf3-dd66-4515-a466-471661808612">
            circa 2020 cropped fraction
          </a>{' '}
          × cell area, summed and divided by included hectares. Results use unrounded source grids and are rounded to
          the nearest kg/ha before subtraction. Geographic assignment uses the cell centre and Natural Earth boundaries.
        </p>
      </details>
    </section>
  )
}
type YieldInputs = Pick<Experiment, 'crop' | 'inputs' | 'point'>
function useYields({ crop, inputs, point }: YieldInputs) {
  const rain = useQuantity({ key: 'rain', crop, point, inputs })
  const watered = useQuantity({ key: 'irrigation', crop, point, inputs })
  const water = useQuantity({ key: 'water', crop, point, inputs })
  const changeKg = rain.value != null && watered.value != null ? watered.value - rain.value : undefined
  return {
    rain,
    watered,
    water,
    changeKg,
    reading: !!(rain.busy || watered.busy || water.busy),
    failure: !!(rain.failed || watered.failed || water.failed),
  }
}
function YieldLedger({
  crop,
  inputs,
  values,
  pin,
}: {
  crop: CropCode
  inputs: Inputs
  values: ReturnType<typeof useYields>
  pin?: boolean
}) {
  const { rain, watered, water, changeKg, reading, failure } = values
  const source = (key: 'rain' | 'irrigation' | 'water') => originalRaster({ key, crop, inputs })
  return (
    <div className="earth-ledger">
      <div>
        <h3>{pin ? 'At the pin' : 'One crop cycle'}</h3>
        <span>Dry tonnes/ha</span>
      </div>
      <div>
        <a href={cropSource('yield')}>Rain-fed</a>
        <a href={source('rain')}>{label(rain.value, 1000)}</a>
      </div>
      <div>
        <a href={cropSource('yield')}>Irrigated</a>
        <a href={source('irrigation')}>{label(watered.value, 1000)}</a>
      </div>
      <div>
        <a href="#value">Difference</a>
        <a href="#value">
          <b>
            {changeKg != null && changeKg > 0 ? '+' : ''}
            {label(changeKg, 1000)}
          </b>
        </a>
      </div>
      {water.value != null && watered.value != null && watered.value > 0 && (
        <p className="sub">
          Net water need · <a href={source('water')}>{water.value} mm</a> or{' '}
          <a href="#value">{quantity(water.value * 10)} m³/ha</a>.
        </p>
      )}

      {watered.value === 0 && <p className="sub">No irrigated harvest in this model.</p>}
      {reading && <p className="sub">Reading the selected cell…</p>}
      {failure && <p className="sub">A source grid is unavailable.</p>}
      {!reading && !failure && changeKg == null && <p className="sub">No paired yields here.</p>}
      {changeKg != null && (
        <small>
          <a href={inputsMethod}>GAEZ</a> optimizes planting dates separately for each system.
        </small>
      )}
      {pin && (
        <p className="earth-ties">
          <a href="#plot">Price &amp; assumptions ↓</a>
        </p>
      )}
    </div>
  )
}
export function AtPin({ crop, inputs, point }: YieldInputs) {
  const values = useYields({ crop, inputs, point })
  return <YieldLedger crop={crop} inputs={inputs} values={values} pin />
}
export function CropPotential({
  crop,
  inputs,
  point,
  id,
  name,
  change,
  chooseInputs,
}: { change: (k: CropCode) => void; chooseInputs: (i: Inputs) => void } & Experiment) {
  const values = useYields({ crop, inputs, point })
  const { rain, watered, changeKg } = values
  const prices = useJSON<Rates>(cropArchive + 'prices.json')
  const amounts = prices?.value?.[crop]?.[id]
  const initial = new URL(location.href).searchParams.get('caseInputs')
  const coords = compass(cellAt({ point, width: 4320 }).center)
  return (
    <>
      <section className="earth-block" id="plot">
        <header>
          <h2>{caseCrops[crop]} · Irrigation at the pin</h2>
          <select aria-label="Yield management" value={inputs} onChange={(e) => chooseInputs(e.target.value as Inputs)}>
            <option value="H">High inputs</option>
            <option value="L">Low inputs</option>
          </select>
        </header>
        <p className="sub">
          {coords} · 5′ cell · 2001–2020 climate · Attainable dry yield on existing cropland ·{' '}
          <a href={inputsMethod}>Input assumptions</a>
        </p>
        <div className="earth-pair">
          <YieldLedger crop={crop} inputs={inputs} values={values} />
          {prices?.value ? (
            <ResponseValue
              crop={crop}
              name={name}
              priceAt={amounts}
              difference={changeKg}
              yieldOnly={!rain.busy && !watered.busy}
            />
          ) : (
            <p className="sub">{prices?.failed ? 'Prices unavailable.' : 'Loading prices…'}</p>
          )}
        </div>
        <details className="earth-method" id="value">
          <summary>Moisture, prices and water volume</summary>
          <p>
            Dry yield difference ÷ (1 − <a href={yieldMethod}>{earthCrops[crop][2]}% moisture</a>) gives the
            harvest-weight equivalent. Multiply by <a href={priceSource}>the national producer price</a>. Rice uses the
            wetland yield grid and the reported price of paddy rice.
          </p>
          <p>
            The <a href={gridMethod}>current cropland</a> grids use the more suitable parts of each cell. The{' '}
            <a href={cropSource('water')}>net irrigation requirement</a> covers one modelled crop cycle. A depth of 1 mm
            over a hectare is 10 m³. Gross withdrawals also depend on losses in storage, delivery and application.
          </p>
          <p>
            <a href={inputsMethod}>GAEZ chooses a crop calendar</a> for each system. The modelled difference includes
            that choice. It cannot tell us the yield of one extra cubic metre of water on the same farm.
          </p>
          <p>
            <a href={inputsMethod}>High inputs</a> combine improved varieties, mechanisation, nutrients and crop
            protection. The low-input system relies much more on labour and local varieties. Neither comparison sets a
            price on those inputs.
          </p>
          <p>
            <a href={priceArchive}>FAOSTAT · agricultural producer prices, 2015–2024 ↓</a> · Current USD per tonne · A
            official · E estimated · I imputed · B break · X external.{' '}
            <a href={cropArchive + 'prices.json'} download>
              Selected records ↓
            </a>
          </p>
        </details>
      </section>
      <PotentialTable
        crop={crop}
        id={id}
        name={name}
        inputs={initial === 'L' || initial === 'H' ? initial : inputs}
        change={change}
      />
    </>
  )
}
