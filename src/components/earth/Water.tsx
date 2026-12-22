import { localMaps } from '../../model/atlas-period.ts'
import { useState } from 'react'
import {
  annualSource,
  waterDefinitions,
  waterData,
  waterIndicators,
  dependenceInputs,
  dependencyDefinition,
  waterExpression,
  withdrawalDefinitions,
  withdrawalRows,
  stressDefinition,
  egyptAccounts,
} from '../../model/earth/water.ts'
import { param, updateSearch } from '../../model/earth/field.ts'
import { faoterms } from '../../model/earth/cover.ts'
import { published } from '../../model/atlas-sections.ts'
import { changeDates, datasetFile, quantity, type SeriesBook } from '../../model/earth/observations.ts'
import edition from '../../data/atlas/earth/water.json'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useJSON } from './useGrid.ts'
import Watershed from './Watershed.tsx'
import { NationalMap } from './NationalMap.tsx'
import TexasWater from './TexasWater.tsx'
import Egypt from './Egypt.tsx'
import '../../styles/water.css'
const years = changeDates({ from: 1961, to: 2023 })
const flags = edition.flags as Record<string, string>
const fileNames = edition.original as Record<string, string>
const groups = [
  {
    name: 'Renewable water',
    link: waterDefinitions,
    values: [
      ['4157', 'Renewed within the country'],
      ['4182', 'External, accounted'],
      ['4188', 'Total renewable'],
      ['4196', 'Classed as exploitable'],
      ['4549', 'Environmental flows'],
    ],
  },
  {
    name: 'Water withdrawals',
    link: withdrawalDefinitions,
    values: [
      ['4250', 'Agriculture'],
      ['4251', 'Municipal'],
      ['4252', 'Industry'],
      ['4253', 'Total withdrawals'],
      ['4263', 'Of which freshwater'],
    ],
  },
  {
    name: 'Flows across borders',
    link: waterDefinitions,
    values: [
      ['4159', 'Surface water entering'],
      ['4162', 'Secured by treaty'],
      ['4164', 'Accounted surface inflow'],
      ['4176', 'External surface supply'],
      ['4452', 'Accounted groundwater inflow'],
    ],
  },
  {
    name: 'Sources of withdrawals',
    link: withdrawalDefinitions,
    values: [
      ['4261', 'Fresh surface water'],
      ['4262', 'Fresh groundwater'],
      ['4451', 'Agricultural drainage reuse'],
      ['4535', 'Treated municipal reuse'],
      ['4264', 'Desalinated water produced'],
    ],
  },
]
function Accounts({ records, year, id, name }: { records: SeriesBook; year: number; id: string; name: string }) {
  const at = (code: string) => records[code]?.[year]
  const percent = (code: string) => (at(code) ? quantity(at(code)![0], 4) + '%' : '—')
  const ratio = waterExpression({ at, key: '4192' })
  const stress = waterExpression({ at, key: '4550' })
  const inputs = ratio ? dependenceInputs({ at }) : undefined
  const external = at('4182')?.[0]
  const rows = withdrawalRows({ records, year })
  const differs = rows && Math.abs(rows.sum - rows.total) > Math.max(0.0001, Math.abs(rows.total) * 0.001)
  return (
    <>
      <div className="earth-water-ratios">
        <div>
          <h3>External dependence</h3>
          <b>
            <a href={annualSource('4192', year)}>{percent('4192')}</a>
          </b>
          <small>{ratio ? ratio + ' × 100' : 'FAO dependency ratio'}</small>
        </div>
        <div>
          <h3>Water stress</h3>
          <b>
            <a href={annualSource('4550', year)}>{percent('4550')}</a>
          </b>
          <small>{stress ? stress + ' × 100' : 'Freshwater ÷ available renewables'}</small>
        </div>
        <div>
          <h3>Per person</h3>
          <b>
            <a href={annualSource('4190', year)}>{quantity(at('4190')?.[0], 4)}</a>
          </b>
          <small>Renewable m³ per year</small>
        </div>
      </div>
      <div className="earth-pair">
        {groups.map((g) => (
          <div key={g.name}>
            <div className="delivery-line">
              <h3>
                <a href={g.link}>{g.name}</a>
              </h3>
              <small>km³/yr</small>
            </div>
            {g.values.map(([code, label]) => {
              const row = at(code)
              const bold = code === '4188' || code === '4253'
              return (
                <div key={code} className={'water-entry' + (bold ? ' addition' : '')}>
                  <span>{label}</span>
                  {row ? (
                    <a href={annualSource(code, year)} title={row[0] + ' · ' + flags[row[1]]}>
                      {quantity(row[0], 4)} <small>{row[1]}</small>
                    </a>
                  ) : (
                    <span>—</span>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <div className="earth-credit">
        <span>A · official</span>
        <span>E · estimate</span>
        <span>I · imputed or carried forward</span>
        <span>X · other agency</span>
        <span>— missing</span>
        <a download href={datasetFile('water', id)}>
          {fileNames[id] ?? name} · all values ↓
        </a>
      </div>
      {inputs && external != null && Math.abs(external - inputs.inflow) > 0.00001 && (
        <p className="sub">
          <a href={dependencyDefinition}>External dependence</a> uses{' '}
          <a href={datasetFile('water', id)}>{quantity(inputs.inflow, 6)} km³/yr</a> of accounted inflow. Net external
          supply after downstream commitments is <a href={annualSource('4182', year)}>{quantity(external, 6)} km³/yr</a>
          .
        </p>
      )}
      {id === 'EGY' && at('4159')?.[0] === 84 && at('4164')?.[0] === 55.5 && (
        <div className="earth-water-egypt">
          <b>The Nile at Egypt’s border</b>
          <p>
            FAO lists <a href={egyptAccounts}>84 km³/yr entering</a> and{' '}
            <a href={egyptAccounts}>55.5 km³/yr secured by treaty</a>. Only the second volume enters the surface supply
            account.
          </p>
        </div>
      )}
      {id === 'EGY' && year === 2023 && at('4264')?.[1] === 'I' && (
        <p className="sub">
          Desalination · <a href={annualSource('4264', 2023)}>{quantity(at('4264')?.[0])} km³</a> is imputed for 2023.
          See <a href="#plants">Egypt’s 2023/24 plant returns ↓</a> for seawater and wells.
        </p>
      )}
      <details className="earth-method">
        <summary>
          Supply, withdrawals and stress
          {differs && ' · Source rows ' + quantity(rows.sum, 5) + ' vs ' + quantity(rows.total, 5) + ' km³'}
        </summary>
        {differs && (
          <p>
            The five entries under sources add to{' '}
            <a href={datasetFile('water', id)} title={rows.amounts.map((v) => quantity(v, 5)).join(' + ')}>
              {quantity(rows.sum, 5)} km³
            </a>
            . The reported <a href={annualSource('4253', year)}>withdrawal total is {quantity(rows.total, 5)} km³</a>.
            They measure different stages, including plant production and direct reuse. The difference does not measure
            losses.
          </p>
        )}
        <p>
          <a href={dependencyDefinition}>FAO’s dependency ratio</a> measures the share originating outside the country,
          before allocations downstream. We check it against accounted inflow divided by the sum of that inflow and
          internal supply. <a href={waterDefinitions}>Border river flows</a> already enter the surface component.
        </p>
        {inputs && (
          <p>
            {year} · <a href={annualSource('4164', year)}>{quantity(inputs.surface, 6)} surface</a>
            {inputs.groundwater < 0 ? ' − ' : ' + '}
            <a href={annualSource('4452', year)}>{quantity(Math.abs(inputs.groundwater), 6)} groundwater</a> ={' '}
            {quantity(inputs.inflow, 6)} km³/yr of accounted inflow. Internal supply ·{' '}
            <a href={annualSource('4157', year)}>{quantity(inputs.internal, 6)} km³/yr</a>.
          </p>
        )}
        <p>
          <a href={waterDefinitions}>Renewable resources</a> are long-term flows. External supply adjusts natural
          inflows for treaty commitments and border rivers. Some countries have negative net external supply. Water can
          be shared by several countries along a river.
        </p>
        <p>
          <a href={withdrawalDefinitions}>Withdrawals</a> include water that returns to the system. Freshwater includes
          groundwater from reserves that may renew slowly. The cross-border and withdrawal breakdowns use separate
          source variables. Reporting gaps and reuse can prevent exact reconciliation.
        </p>
        <p>
          <a href={stressDefinition}>SDG 6.4.2</a> compares freshwater withdrawals with renewable resources after
          environmental flows. Values above 100% can occur. The displayed value comes from FAO. Arithmetic appears when
          the reported inputs reproduce the ratio. Report years can refer to estimates or repeated long-term values.
        </p>
      </details>
    </>
  )
}
export default function Water(props: DeskProps) {
  const { id, countries } = props
  const [year, date] = useState(() => Number(param({ key: 'year', values: years.map(String), fallback: '2023' })))
  const [current, focus] = useState(() =>
    param({ key: 'measure', values: Object.keys(waterIndicators), fallback: '4550' }),
  )
  const name = countries.find((p) => p.id === id)!.name
  const related = localMaps({ id, year, query: new URLSearchParams(location.search) })
  const data = useJSON<SeriesBook>(fileNames[id] ? datasetFile('water', id) : undefined)
  const records = data?.value
  const select = (key: string, when: number) => {
    date(when)
    focus(key)
    updateSearch({ year: when, measure: key })
  }
  return (
    <>
      <Watershed {...props} />
      <div className="earth-ties">
        <a href="#account">{name} · Water account ↓</a>
        <a href="#water-comparison">Country comparison ↓</a>
        <a href={related('storage')}>Reservoirs & aquifers →</a>
        <a href={related('exposure') + '&risk=spei12'}>Drought →</a>
        <a href={related('exposure', 0) + '#flood'}>Flood exposure →</a>
        <a href={id === 'EGY' ? '#irrigation' : '/planet/water/?country=EGY#irrigation'}>
          Egypt · Irrigation {id === 'EGY' ? '↓' : '→'}
        </a>
        {id === 'EGY' && <a href="#plants">Drinking water ↓</a>}
        <a href={id === 'EGY' ? '#delivery' : '/planet/water/?country=EGY#delivery'}>
          Egypt · Cost of delivery {id === 'EGY' ? '↓' : '→'}
        </a>
        <a href={id === 'USA' ? '#texas' : '/planet/water/?country=USA#texas'}>
          Texas · Supply by cost {id === 'USA' ? '↓' : '→'}
        </a>
      </div>
      <section id="account" className="earth-block">
        <header>
          <h2>{name} · Water account</h2>
          <select
            value={year}
            aria-label="Water account year"
            onChange={(e) => select(current, Number(e.target.value))}
          >
            {years.map((yr) => (
              <option key={yr}>{yr}</option>
            ))}
          </select>
        </header>
        <p className="sub">
          Country totals · Supply and use in billion cubic metres per year · <a href={waterData}>FAO AQUASTAT</a>
        </p>
        {records && Object.values(records).some((v) => v[year]) ? (
          <Accounts records={records} id={id} year={year} name={name} />
        ) : (
          <p>
            {data?.failed
              ? 'Water file unavailable.'
              : !records && fileNames[id]
                ? 'Loading…'
                : 'No matching national observations for ' + year + '.'}
          </p>
        )}
        <div className="earth-ties">
          <a href={'/industries/water/?country=' + id}>Water industry →</a>
          {published.includes('land') && <a href={related('land')}>Crop yields →</a>}
          <a href={'/industries/agriculture/?country=' + id}>Agriculture →</a>
          <a href={'/industries/electricity/?country=' + id}>Electricity →</a>
        </div>
      </section>
      {id === 'EGY' && <Egypt />}
      {id === 'USA' && <TexasWater />}
      <NationalMap
        {...props}
        title="Water by country"
        book="water"
        edition={edition}
        display={waterIndicators}
        years={years}
        year={year}
        current={current}
        href={annualSource}
        formula={({ row, key }) => {
          const expression = waterExpression({ at: (code) => row[code], key })
          return expression ? 'Flows in km³/yr · ' + expression + ' × 100' : undefined
        }}
        change={select}
        series={records}
      />
      <div className="earth-credit">
        <a href={waterData}>FAO · AQUASTAT, 1961–2023. Accessed 21 December 2026.</a>
        <a href={faoterms.href}>{faoterms.label}</a>
        <a href="https://data.fao.org/catalog/dataset/945666e6-7803-4621-b8ef-cfd885a84596">
          Dissemination system · CC BY-NC-SA 4.0
        </a>
        <span>Selected variables by economy and reporting year.</span>
      </div>
    </>
  )
}
