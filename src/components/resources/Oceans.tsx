import { useState, useEffect } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { useFile } from './useFile.ts'
import { HistoryPlot, ResourceMap, ProductTrade } from './Shared.tsx'
import { MarineMap } from './MarineMap.tsx'
import { SeaSupply } from './SeaSupply.tsx'
import { Aquaculture } from './Aquaculture.tsx'
import { Feed } from './Feed.tsx'
import { Landings } from './Landings.tsx'
import { Peru } from './Peru.tsx'
import raw from '../../data/atlas/resources/oceans.json'
import assessed from '../../data/atlas/resources/stock-status.json'
import { amount, total, mass, fraction, valid, param, replace, share } from '../../model/resources/format.ts'
import {
  groupNames,
  seaAreas,
  seaLabels,
  countryLabels,
  mainArea,
  nationalGround,
  areaAt,
  first,
  last,
  isFood,
  nationalValue,
  nationalLabel,
  nationalSeries,
  splitMode,
  foodRate,
  production,
  foodWorkbook,
  balances,
  fleetSource,
  boundaries,
  assessment,
  nationalStock,
  foodFirst,
  foodLast,
  oceanProducts,
  type Mode,
  type SeaMetric,
  type NationalMetric,
  type SeaProfile,
  type OceanData,
  type Stock,
  type Status,
} from '../../model/resources/oceans.ts'
import './oceans.css'

const data = raw as OceanData,
  status = assessed as Status
const reference =
  'https://www.fao.org/sustainable-development-goals-data-portal/data/indicators/1441-fish-stocks-sustainability/en'
const profileUrl = (id: string) => '/atlas/resources/oceans/' + id + '.json'
const sourceByMode = (metric: NationalMetric) =>
  metric === 'stock' ? nationalStock : isFood(metric) ? balances : fleetSource
const unit = (mode: NationalMetric) =>
  mode === 'stock'
    ? '% sustainable'
    : mode === 'perCapita'
      ? 'kg/person/year'
      : mode === 'plants'
        ? 'Wet tonnes'
        : isFood(mode)
          ? 'Tonnes, live equivalent'
          : 'Live-weight tonnes'
const measure: Record<NationalMetric, string> = {
  catch: 'Wild aquatic animals landed, including catches for feed',
  marine: 'Animals raised in seawater, including shellfish in shell',
  finfish: 'Sea farms · Fish only, including salmon and trout',
  bivalves: 'Sea farms · Oysters, mussels, scallops, clams & related groups',
  shellfish: 'Sea farms · Crustaceans and other molluscs outside those four groups',
  brackish: 'Animals farmed in brackish water',
  plants: 'Wild and farmed algae in marine fishing areas',
  stock: 'Share of assessed stocks at biologically sustainable levels',
  rivers: 'Animals caught in inland waters',
  ponds: 'Animals raised in freshwater',
  available: 'Aquatic animals available for food, including inland production and trade',
  nonfood: 'Fishmeal, oil, feed, bait and other non-food uses',
  perCapita: 'Aquatic animals available for food per resident',
}
function followSection(id: 'fleet' | 'grounds') {
  document.getElementById(id)?.scrollIntoView({ block: 'start' })
}
function startYear() {
  const year = Number(param('year'))
  return Number.isInteger(year) && year >= first && year <= last ? year : last
}
function activeGround() {
  const id = param('area')
  return id && seaAreas.includes(id) ? id : undefined
}
function StockLine({ stock, scope }: { stock?: Stock; scope: string }) {
  const aggregate = ['48', '58', '88'].includes(scope)
  const item = aggregate ? status.areas.antarctic : stock
  const nation = scope.length === 3
  return (
    <div className="sea-stock">
      <div className="res-line">
        <b>{aggregate ? 'Antarctic areas combined' : 'Sustainable stocks'}</b>
        <a href={nation ? nationalStock : assessment}>{item ? amount(item.share) + '%' : 'No assessment'}</a>
      </div>
      {item && (
        <>
          <div className="sea-stock-line" aria-hidden>
            <i style={{ width: item.share + '%' }} />
          </div>
          <div className="res-foot">
            <a href={nation ? nationalStock : assessment}>{nation ? 'SDG 14.4.1' : 'FAO'} · 2023</a> · {item.sample}{' '}
            {nation ? 'stocks reported' : 'stocks assessed'}
            {item.unknown != null && ' · ' + amount(item.unknown) + '% unknown'}
            {item.caution && ' · Low reliability flag'}
          </div>
        </>
      )}
    </div>
  )
}

type ListProps = {
  profile: LoadedProfile
  year: number
  mode: Mode
  part: 's' | 'p' | 'g'
  title: string
  labels: Record<string, string>
  active?: string
  pick?: (next: string) => void
  canPick?: (code: string) => boolean
}
type LoadedProfile = SeaProfile | null | undefined
function Composition({ profile, mode, year, part, title, labels, active, pick, canPick }: ListProps) {
  const ranking = useRanking()
  const list = splitMode({ profile, mode, year, part })
  const sum = profile?.series[mode]?.[year - first]
  const high = list[0]?.value ?? 1
  const ordered = ranking.sort(list, {
    name: (r) => labels[r.key] || r.key,
    value: (r) => r.value,
    share: (r) => r.value,
  })
  return (
    <div className="sea-composition">
      <div className="sea-col-header">
        {ranking.heading('name', title, true)}
        {ranking.heading('value', 'Tonnes')}
        {ranking.heading('share', 'Share')}
      </div>
      <div className="scroll" key={[year, mode, profile?.id, ranking.key].join('-')} aria-label={title} role="region">
        {ordered.map((row) => {
          const name = labels[row.key] ?? row.key
          return (
            <div key={row.key} className={'sea-col-row' + (row.key === active ? ' selected' : '')}>
              {pick && (!canPick || canPick(row.key)) ? (
                <button className="res-link" type="button" onClick={() => pick(row.key)}>
                  {name}
                </button>
              ) : (
                <span>{name}</span>
              )}
              <a href={fleetSource} title={total(row.value) + ' t'}>
                {mass(row.value)}
              </a>
              <span>{fraction({ value: row.value, sum })}</span>
              <i aria-hidden style={{ width: (row.value / high) * 100 + '%' }} />
            </div>
          )
        })}
        {!ordered.length && (
          <p className="sub">
            {profile === undefined
              ? 'Loading…'
              : profile === null
                ? 'Source detail unavailable.'
                : 'No positive records for this selection.'}
          </p>
        )}
      </div>
    </div>
  )
}
function AreaRanking({
  area,
  year,
  mode,
  pick,
}: {
  area: string
  year: number
  mode: SeaMetric
  pick: (code: string) => void
}) {
  const ranking = useRanking()
  const ordered = ranking.sort(
    seaAreas.map((code) => ({ code, value: areaAt({ area: code, data, status, mode, year }) })),
    {
      name: (r) => groupNames[r.code],
      value: (r) => r.value,
      stocks: (r) => status.areas[r.code]?.sample,
    },
  )
  return (
    <div className="sea-group-rank">
      <div className="res-rank-head">
        {ranking.heading('name', 'Area', true)}
        {mode === 'stock' && ranking.heading('stocks', 'Stocks')}
        {ranking.heading('value', mode === 'stock' ? 'Sustainable' : String(year))}
      </div>
      <div className="scroll" key={ranking.key} aria-label="Fishing areas" role="region">
        {ordered.map((row) => (
          <div key={row.code} className={'res-rank-line' + (row.code === area ? ' selected' : '')}>
            <button type="button" aria-pressed={row.code === area} onClick={() => pick(row.code)}>
              <span>
                <small>{row.code}</small> {groupNames[row.code]}
              </span>
              {mode === 'stock' && <small>{status.areas[row.code]?.sample ?? '—'}</small>}
            </button>
            {row.value != null ? (
              <a href={mode === 'stock' ? assessment : fleetSource} title={total(row.value) + ' ' + unit(mode)}>
                {nationalLabel({ mode, value: row.value })}
              </a>
            ) : (
              <span>—</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
function RegionalAccount({
  area,
  mode,
  year,
  pickArea,
  setYear,
  chooseCountry,
  countries,
  id,
}: DeskProps & {
  area: string
  mode: SeaMetric
  year: number
  pickArea: (code: string) => void
  setYear: (year: number) => void
  chooseCountry: (code: string) => void
}) {
  const profile = useFile<SeaProfile>(mode === 'stock' ? undefined : profileUrl(area))
  const latest = mode === 'stock' ? 2023 : year
  const current = areaAt({ area, data, status, mode, year })
  const global = areaAt({ area: 'world', data, status, mode, year })
  const series = mode !== 'stock' ? data.grounds[area]?.[mode] : undefined
  const label = seaLabels[mode]
  const list = mode === 'stock' ? undefined : { profile, mode, year }
  const known = new Set(countries.map((r) => r.id))
  const estimates = list ? profile?.modes[list.mode]?.estimated?.[year - first] : undefined
  return (
    <>
      <div className="resource-grid sea-chart">
        <MarineMap area={area} mode={mode} year={latest} select={pickArea} data={data} status={status} />
        <div className="sea-panel">
          <select value={area} aria-label="Fishing area" onChange={(e) => pickArea(e.target.value)}>
            {seaAreas.map((code) => (
              <option key={code} value={code}>
                {groupNames[code]} · {code}
              </option>
            ))}
          </select>
          {mode === 'stock' ? (
            <>
              <StockLine stock={status.areas[area]} scope={area} />
              <AreaRanking area={area} year={latest} mode={mode} pick={pickArea} />
            </>
          ) : (
            <>
              <div className="res-line">
                <a href={fleetSource} className="res-stat" title={total(current) + ' t'}>
                  {current == null ? 'No data' : mass(current)}
                </a>
                {current != null && global != null && <span>{fraction({ value: current, sum: global })} of world</span>}
                <select aria-label="Fishing year" value={year} onChange={(e) => setYear(+e.target.value)}>
                  {Array.from({ length: last - first + 1 }, (_, i) => (
                    <option key={i}>{last - i}</option>
                  ))}
                </select>
              </div>
              {series ? (
                <HistoryPlot
                  values={series}
                  start={first}
                  year={year}
                  setYear={setYear}
                  label={groupNames[area] + ' · ' + label}
                  format={mass}
                />
              ) : (
                <p className="sub">No series here for this form of production.</p>
              )}
              <StockLine stock={status.areas[area]} scope={area} />
            </>
          )}
        </div>
      </div>
      {list && (
        <div className="res-cols sea-tablebar">
          <Composition
            {...list}
            part="p"
            active={id}
            labels={data.names}
            title={mode === 'catch' ? 'Reporting fleet' : 'Producer'}
            pick={chooseCountry}
            canPick={(code) => known.has(code)}
          />
          <Composition {...list} part="s" labels={data.species} title="Species" />
          <Composition {...list} part="g" labels={data.groups} title="Species group" />
        </div>
      )}
      <details>
        <summary>
          {mode === 'stock' ? 'Stock coverage & methods' : 'All areas, coverage & methods'} ·{' '}
          {mode === 'stock' ? '2023' : year}
        </summary>
        <div className="res-split">
          {mode !== 'stock' && <AreaRanking area={area} year={year} mode={mode} pick={pickArea} />}
          <div>
            <p>
              Areas follow <a href={boundaries}>FAO’s 19 marine fishing grounds</a>. A vessel’s flag usually identifies
              its catch, wherever landed. Farms belong to the producing country. Capture excludes discards and losses
              before landing.
            </p>
            <p>
              <a href={assessment}>SOFIA 2026 · fig. 1.19</a> counts assessed stocks equally. Stocks with enough biomass
              to support maximum sustainable yield qualify. Regional figures exclude salmon, highly migratory sharks and
              tunas. The Antarctic assessment covers areas 48, 58 and 88 together. Survey coverage varies by region.
            </p>
            {mode !== 'stock' && (
              <p>
                {estimates != null && current != null && (
                  <>
                    FAO flags {fraction({ value: estimates, sum: current })} of this area’s {year} total as estimated or
                    imputed.{' '}
                  </>
                )}
                Each column groups the same tonnes. Species entries include catch-all categories. NEI means “not
                elsewhere included”. Where FAO gives no English name, the scientific name is shown. Blank
                cells include missing and withheld observations.
              </p>
            )}
          </div>
        </div>
        <p>
          <a href={profileUrl(area)}>Area series</a> · Aggregations and simplified boundaries by Doom Analysis.
        </p>
        <FishStatCredit />
      </details>
    </>
  )
}

function FishStatCredit({ food = false }: { food?: boolean }) {
  return (
    <p>
      FAO. 2026.{' '}
      <a href={food ? foodWorkbook : production}>
        FishStat ·{' '}
        {food ? 'Food balance sheets of aquatic products' : 'Global Fishery and Aquaculture Production Statistics'}
      </a>
      . Version 2026.1.0 · Accessed 21 December 2026 ·{' '}
      <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> ·{' '}
      <a href="https://www.fao.org/contact-us/terms/db-terms-of-use/en">FAO terms</a>
    </p>
  )
}

function FoodAccount({ id, name }: { id: string; name: string }) {
  const food = data.food[id]
  if (!food?.population || food.available == null)
    return (
      <section className="res-rule">
        <h3>{name} · Food balance</h3>
        <p className="sub">No FAO aquatic food balance for {foodLast}.</p>
      </section>
    )
  const per = foodRate({ food: food.available, pop: food.population })
  const flows: [string, number | null | undefined, number][] = [
    ['Production', food.production, 1],
    ['Food imports', food.imports, 1],
    ['Food exports', food.exports, -1],
    ['Stock adjustment', food.inventory, 1],
    ['Non-food uses', food.nonfood, -1],
  ]
  return (
    <section className="res-rule">
      <div className="res-line">
        <h3>{name} · Food balance</h3>
        <a href={balances}>{foodLast} · FAO</a>
      </div>
      <p className="sub">Aquatic animals from all waters · Live-weight equivalent</p>
      <dl className="sea-ledger">
        {flows.map(([title, value, sign]) => {
          const n = value == null ? undefined : value * sign
          return (
            <div key={title}>
              <dt>{title}</dt>
              <dd>
                <a href={balances} title={total(n) + ' t'}>
                  {n == null ? '—' : (n === 0 ? '' : n < 0 ? '−' : '+') + mass(Math.abs(n))}
                </a>
              </dd>
            </div>
          )
        })}
        <div>
          <dt>Available for food</dt>
          <dd>
            <a href={balances}>{mass(food.available)}</a>
          </dd>
        </div>
        <div>
          <dt>Per person</dt>
          <dd>
            <a href={balances}>{amount(per)} kg/year</a>
          </dd>
        </div>
      </dl>
      <details>
        <summary>Converting production to food</summary>
        <p>
          FAO balances production and food trade against changes in stocks and non-food uses, including products reduced
          to fishmeal and oil. Food may still be wasted. Exports include re-exports.
        </p>
        <p>
          {total(food.available)} tonnes ÷ {total(food.population)} thousand residents = {amount(per)} kg per resident.
          The food workbook ends in {foodLast}. Its own production series uses the release available to its authors.
        </p>
        <FishStatCredit food />
      </details>
    </section>
  )
}

function CountryWater({
  mode,
  profile,
  id,
  name,
  pickArea,
  year,
  setYear,
}: {
  mode: NationalMetric
  profile: LoadedProfile
  id: string
  name: string
  pickArea: (area: string, metric: SeaMetric, year: number) => void
  year: number
  setYear: (next: number) => void
}) {
  const series = nationalSeries({ profile, mode })
  const start = isFood(mode) ? foodFirst : first
  const end = isFood(mode) ? foodLast : last
  const shown = Math.min(end, Math.max(start, year))
  const read = (n: number) => nationalLabel({ mode, value: n })
  const value = series?.[shown - start]
  const row = mode === 'stock' || isFood(mode) ? undefined : { mode, profile, year: shown }
  return (
    <div className="res-rule">
      <div className="res-line">
        <h3>
          {name} · {countryLabels[mode].toLowerCase()}
        </h3>
        {mode !== 'stock' && (
          <a href={sourceByMode(mode)}>
            {shown} · <b>{value == null ? '—' : read(value)}</b>
          </a>
        )}
      </div>
      {mode === 'stock' ? (
        <>
          <StockLine stock={status.countries[id]} scope={id} />
          <p className="res-foot">
            Each country chooses its stock list. The indicator excludes stocks of{' '}
            <a href="https://unstats.un.org/sdgs/metadata/files/Metadata-14-04-01.pdf#page=2">unknown status</a>.{' '}
            <a href={reference}>FAO definition</a>
          </p>
        </>
      ) : series ? (
        <HistoryPlot
          start={start}
          values={series}
          year={shown}
          setYear={setYear}
          label={name + ' · ' + countryLabels[mode]}
          format={read}
        />
      ) : (
        <p className="sub">{profile === undefined ? 'Loading…' : 'No series available.'}</p>
      )}
      {row && series && (
        <div className="res-split sea-mini">
          <Composition
            {...row}
            part="p"
            labels={{ ...data.areas, ...groupNames }}
            title="Area"
            canPick={(area) => seaAreas.includes(area) && Object.hasOwn(seaLabels, row.mode)}
            pick={(area) => pickArea(area, row.mode as SeaMetric, shown)}
          />
          <Composition {...row} part="s" labels={data.species} title="Species" />
        </div>
      )}
      {profile && (
        <p className="res-foot">
          <a href={profileUrl(id)}>Country series</a> ·{' '}
          {isFood(mode) ? 'Food per person uses the population for each year.' : 'Figures include FAO estimates.'}
        </p>
      )}
    </div>
  )
}

export default function Oceans(props: DeskProps) {
  const { id, choose, countries } = props
  const name = countries.find((c) => c.id === id)!.name
  const [mode, setMode] = useState<SeaMetric>(() => valid({ key: 'sea', labels: seaLabels, fallback: 'catch' }))
  const [year, setYear] = useState(startYear)
  const [pinned, pin] = useState(() => ({ country: id, area: activeGround() }))
  const [national, setNational] = useState<NationalMetric>(() =>
    valid({ key: 'fish', labels: countryLabels, fallback: 'catch' }),
  )
  const [sample, sampleYear] = useState(() => {
    const n = Number(param('sample'))
    return Number.isInteger(n) && n >= first && n <= last ? n : last
  })
  const main = mainArea({ data, id, mode })
  const ground = nationalGround({ data, id, mode: national })
  function report(code: string) {
    const row = status.countries[code]
    return national === 'stock' && row
      ? row.sample + ' stocks · ' + row.unknown + '% unknown' + (row.caution ? ' · Low reliability' : '')
      : undefined
  }
  const area = (pinned.country === id && pinned.area === param('area') && pinned.area) || main || '87'
  const profile = useFile<SeaProfile>(profileUrl(id))
  const value = (code: string) => nationalValue({ data, status, id: code, mode: national })
  const label = (n: number, code?: string) =>
    nationalLabel({ mode: national, value: n }) +
    (national === 'stock' && code && status.countries[code]?.caution ? '*' : '')
  const source = sourceByMode(national)
  function setArea(next: string) {
    pin({ country: id, area: next })
    share({ section: 'grounds', values: { area: next } })
  }
  function setCountry(next: string) {
    choose(next)
    pin({ country: next, area })
    share({ section: 'fleet', values: { area, fish: mode, sample: year } })
    setNational(mode)
    sampleYear(year)
    followSection('fleet')
  }
  function changeYear(n: number) {
    setYear(n)
    share({ section: 'grounds', values: { year: n } })
  }
  function changeNational(next: NationalMetric) {
    setNational(next)
    sampleYear(last)
    share({ section: 'fleet', values: { fish: next, sample: null } })
  }
  function openGround(next: string, metric: SeaMetric, period: number) {
    setMode(metric)
    pin({ country: id, area: next })
    setYear(period)
    share({ section: 'grounds', values: { area: next, sea: metric, year: period } })
    followSection('grounds')
  }
  useEffect(() => {
    if (pinned.country !== id && param('area')) replace({ area: null })
  }, [id, pinned])
  return (
    <div className="resources oceans">
      <section id="grounds">
        <div className="res-head">
          <div>
            <h2>Fishing grounds</h2>
            <select
              aria-label="Marine map measure"
              value={mode}
              onChange={(e) => {
                setMode(e.target.value as SeaMetric)
                share({ section: 'grounds', values: { sea: e.target.value } })
              }}
            >
              {Object.entries(seaLabels).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <a href="#fleet">{name} · Production & food ↓</a>
        </div>
        <p className="sub">
          {measure[mode]} ·{' '}
          {mode === 'stock' ? <a href={assessment}>FAO · 2023</a> : <a href={fleetSource}>FAO FishStat · {year}</a>} ·{' '}
          <a href="#aquaculture">Coastal aquaculture</a> · <a href="#supply">Global supply curves</a>
        </p>
        <p className="sub">
          <a href="#anchoveta">Peru · Anchoveta & exports</a> &ensp; Norway · <a href="#landings">Landings</a> ·{' '}
          <a href="#salmon">Salmon sites</a> · <a href="#rights">Permit auctions</a> · <a href="#farm-costs">Costs</a> ·{' '}
          <a href="#feed">Feed</a>
        </p>
        <RegionalAccount
          {...props}
          area={area}
          year={year}
          mode={mode}
          pickArea={setArea}
          setYear={changeYear}
          chooseCountry={setCountry}
        />
      </section>
      <section className="res-chapter" id="fleet">
        <div className="res-head">
          <div>
            <h2>National production & food</h2>
            <select
              aria-label="National fisheries measure"
              value={national}
              onChange={(e) => changeNational(e.target.value as NationalMetric)}
            >
              {Object.entries(countryLabels).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="sub">
          {measure[national]} · Map for{' '}
          <a href={source}>
            {national === 'stock'
              ? '2023 · UN SDG reports'
              : isFood(national)
                ? foodLast + ' · FAO food balance'
                : last + ' · FAO FishStat'}
          </a>
          {national === 'catch' && ' · By vessel flag, across all fishing areas'}
          {national === 'stock' && ' · National lists differ · * Low reliability'}
        </p>
        <ResourceMap
          {...props}
          title={countryLabels[national]}
          source={source}
          unit={unit(national)}
          column={national === 'stock' ? '%' : national === 'perCapita' ? 'kg/person' : 'Tonnes'}
          values={value}
          label={label}
          detail={report}
        >
          <p className="res-foot">
            {name} · {value(id) == null ? 'No data' : label(value(id)!, id)}
            {report(id) && ' · ' + report(id)}
            {ground && (
              <>
                {' '}
                ·{' '}
                <button
                  type="button"
                  className="res-link"
                  onClick={() => openGround(ground.area, ground.mode, ground.year)}
                >
                  {groupNames[ground.area]} · Main area in {ground.year} ↑
                </button>
              </>
            )}
          </p>
        </ResourceMap>
        <div className="res-split sea-accounts">
          <CountryWater
            {...{ mode: national, id, profile, name, pickArea: openGround, year: sample }}
            setYear={(n) => {
              sampleYear(n)
              share({ section: 'fleet', values: { sample: n } })
            }}
          />
          <FoodAccount id={id} name={name} />
        </div>
        <ProductTrade
          {...props}
          title={name + ' · Fish products'}
          products={oceanProducts}
          note="· HS 2301 also covers non-aquatic animal meals."
        />
      </section>
      <Peru countries={countries} />
      <Landings ocean={data} mapGround={(next, plants) => openGround(next, plants ? 'plants' : 'catch', last)} />
      <Aquaculture {...props} />
      <Feed />
      <SeaSupply />
    </div>
  )
}
