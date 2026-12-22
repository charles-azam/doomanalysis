import { useEffect, useRef, useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { useFile } from './useFile.ts'
import { annualReading, type Deployment } from '../../model/resources/energy.ts'
import { compass } from '../../model/earth/field.ts'
import { param, share as saveSection, total } from '../../model/resources/format.ts'
import {
  type HydroPlant,
  type RiverMetric,
  type RiverBook,
  headExamples,
  stationTypes,
  stationLabel,
  stationKey,
  hydroFile,
  hydroSources as sources,
  plantAt,
  plantEnergy,
} from '../../model/resources/hydropower.ts'
import { HydroMap, type Rivers } from './HydroMap.tsx'
import { SmallHydro } from './SmallHydro.tsx'
import { CatalogueNote } from './StoragePlants.tsx'
import { unchallengedHead } from '../../model/resources/storage-plants.ts'
import './hydropower.css'

function RiverTable({
  id,
  name,
  book,
  data,
  showMetric,
  generation,
}: {
  id: string
  name: string
  book: RiverBook
  data: Deployment
  showMetric: (metric: RiverMetric) => void
  generation: () => void
}) {
  const row = book[id]
  const output = (place: string) => annualReading({ series: data.hydro[place]?.gwh, year: 2024, form: 'gwh' })
  const gen = output(id)
  const all = output('WLD')
  const measures = [
    ['river', 'River energy', 57900],
    ['under500', 'Unused · below $500/MWh', 10890],
    ['under100', 'Unused · below $100/MWh', 5270],
  ] as const
  return (
    <>
      <p className="sub">
        TWh/year · <a href={sources.study}>Xu et al. · 2023</a> ·{' '}
        <a href={sources.tables + '#page=20'}>Cost assumptions</a>
      </p>
      <table className="res-table hydro-metrics">
        <thead>
          <tr>
            <th>Show on map</th>
            <th>{name}</th>
            <th>World</th>
          </tr>
        </thead>
        <tbody>
          {measures.map(([k, label, global]) => (
            <tr key={k}>
              <th scope="row">
                <button type="button" onClick={() => showMetric(k)}>
                  {label} ↑
                </button>
              </th>
              <td>{row ? <a href={sources.tables + '#page=' + row.page}>{total(row[k])}</a> : '—'}</td>
              <td>
                <a href={sources.paper + '#page=6'}>≈{total(global)}</a>
              </td>
            </tr>
          ))}
          <tr className="total">
            <th scope="row">
              <button type="button" onClick={generation}>
                Generated · 2024 ↑
              </button>
            </th>
            {[gen, all].map((r, i) => (
              <td key={i}>
                {r ? (
                  <a href={r.source} title={r.note}>
                    {r.label}
                  </a>
                ) : (
                  '—'
                )}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="res-foot">
        River energy covers theoretical flow and vertical drop. The two cost limits describe unused sites at the study
        date. The cheaper sites are a subset of the larger estimate. <a href={all?.source}>IRENA</a> reports generation
        separately.
      </p>
      {!row && <p className="res-foot">The study has no matched row for {name}.</p>}
      <details>
        <summary>Environmental exclusions and grid costs</summary>
        <p>
          <a href={sources.paper + '#page=15'}>1979–2016 flows</a> · The study models dams and diversion canals. It
          excludes restricted locations, screens out developed reaches using reservoir records and sets aside{' '}
          <a href={sources.tables + '#page=20'}>30% of mean flow</a>.
        </p>
        <p>
          <a href={sources.tables + '#page=25'}>Capital costs</a> include connection to a nearby line and compensation
          for displacement. The model discounts costs and energy over{' '}
          <a href={sources.tables + '#page=26'}>40 years at 10%</a>. The thresholds give modelled generation costs.
          Financing, permits and grid headroom remain local questions.
        </p>
        <p>
          <a href={sources.tables + '#page=21'}>Table S2</a> · {Object.keys(book).length} matched economies. The source
          labels one more row “GBS”. We left it unassigned. World estimates include places outside this table.{' '}
          <a href="#hydro-heat">Compare the 2017 study ↓</a>
        </p>
      </details>
    </>
  )
}

function StationDetails({ plant, id }: { plant: HydroPlant; id: string }) {
  const url = hydroFile(id)
  const label = stationLabel(plant)
  const ideal = plantEnergy({ head: unchallengedHead(plant) })
  return (
    <div className="hydro-station">
      <h3>
        <a href={url} title={plant.name}>
          {label}
        </a>
      </h3>
      <p className="res-foot">
        <a href={url}>{plant.id}</a> · {stationTypes[plant.type]}
        {plant.point ? ' · ' + compass(plant.point) : ' · Location missing'}
      </p>
      <dl className="energy-pairs">
        <div>
          <dt>Nameplate</dt>
          <dd>
            <a href={url}>{total(plant.mw)} MW</a>
          </dd>
        </div>
        <div>
          <dt>Reported head</dt>
          <dd>{plant.head ? <a href={url}>{total(plant.head)} m</a> : '—'}</dd>
        </div>
        {plant.river && (
          <div>
            <dt>River</dt>
            <dd>
              <a href={url}>{plant.river}</a>
            </dd>
          </div>
        )}
        {(plant.reservoir || plant.dam) && (
          <div>
            <dt>{plant.reservoir ? 'Reservoir' : 'Dam'}</dt>
            <dd>
              <a href={url}>{plant.reservoir || plant.dam}</a>
            </dd>
          </div>
        )}
        {plant.grand && (
          <div>
            <dt>Reservoir ID</dt>
            <dd>
              <a href={sources.gdw}>GRanD {plant.grand}</a>
            </dd>
          </div>
        )}
      </dl>
      {plant.grand && (
        <p className="res-foot">
          <a href={'/planet/storage/?country=' + id + '&reservoir=' + plant.grand + '#reservoirs'}>
            Monthly storage · 1999–2018 →
          </a>
        </p>
      )}
      <CatalogueNote id={plant.id} />
      {ideal != null && (
        <details>
          <summary>Ideal energy from 1 million m³ · {total(Math.round(ideal))} MWh</summary>
          <p>
            <a href={sources.paper + '#page=17'}>Gravity alone</a> · 1,000 kg/m³ × 1 million m³ × 9.81 m/s² ×{' '}
            <a href={url}>{total(plant.head)} m</a>, divided by 3.6 billion joules per MWh. Assumes constant head, with
            all this water passing through a lossless turbine.
          </p>
          <p>Actual energy depends on usable flow and efficiency. Pumped storage also consumes power to lift water.</p>
        </details>
      )}
      {label !== plant.name && (
        <details>
          <summary>Original catalogue label</summary>
          <p>
            <a href={url}>{plant.name}</a>
          </p>
        </details>
      )}
      {plant.duplicate && (
        <p className="res-foot">Two records share this name and position. Their capacities are kept separate.</p>
      )}
    </div>
  )
}

function StationTable({
  rows,
  name,
  id,
  active,
  pick,
}: {
  rows: HydroPlant[]
  name: string
  id: string
  active: HydroPlant
  pick: (entry: HydroPlant) => void
}) {
  const [phrase, filter] = useState('')
  const [open, expand] = useState(false)
  const rank = useRanking('mw')
  const query = stationKey(phrase)
  const list = open
    ? rank.sort(
        rows.filter(
          (r) =>
            !query ||
            [r.id, r.name, stationLabel(r), stationTypes[r.type], r.river, r.dam, r.reservoir, r.grand].some(
              (value) => value != null && stationKey(String(value)).includes(query),
            ),
        ),
        {
          name: stationLabel,
          mw: (r) => r.mw,
          type: (r) => stationTypes[r.type],
          head: (r) => r.head,
          river: (r) => r.river,
          reservoir: (r) => r.reservoir,
        },
      )
    : []
  const url = hydroFile(id)
  return (
    <details onToggle={(e) => expand(e.currentTarget.open)}>
      <summary>
        Find a plant · {rows.length.toLocaleString('en')} records for {name}
      </summary>
      <label className="hydro-search">
        Search{' '}
        <input
          value={phrase}
          type="search"
          placeholder="Plant, dam, river, ID or type"
          onChange={(e) => filter(e.currentTarget.value)}
        />
      </label>
      <div className="res-table-wrap scroll" key={phrase + rank.key}>
        <table className="res-table hydro-table">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Plant', true)}</th>
              <th>{rank.heading('mw', 'MW')}</th>
              <th>{rank.heading('head', 'Head · m')}</th>
              <th>{rank.heading('type', 'Type', true)}</th>
              <th>{rank.heading('river', 'River', true)}</th>
              <th>{rank.heading('reservoir', 'Reservoir', true)}</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id} className={r.id === active.id ? 'hydro-current' : undefined}>
                <th scope="row">
                  <button
                    type="button"
                    aria-pressed={r.id === active.id}
                    title={r.name}
                    onClick={() => {
                      pick(r)
                      document.getElementById('plants')?.scrollIntoView()
                    }}
                  >
                    {stationLabel(r)} ↑
                  </button>
                </th>
                <td>
                  <a href={url}>{total(r.mw)}</a>
                </td>
                <td>{r.head ? <a href={url}>{total(r.head)}</a> : '—'}</td>
                <td>{stationTypes[r.type]}</td>
                <td>{r.river || '—'}</td>
                <td>{r.reservoir || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {open && !list.length && <p>No matching plant.</p>}
      </div>
      <p className="res-foot">
        <a href={url}>Country extract ↓</a> · <a href={sources.records}>GloHydroRes · station inventory</a> · Published
        names can include multiple spellings. Entries may predate the 2024 inventory, and one dam can have multiple
        plant records. Records without coordinates appear in this list only.
      </p>
      <p className="res-foot">
        We retain GRanD identifiers where country and names match, the inventory plant lies within 20 km of the mapped
        barrier, and historical barrier locations agree within 5 km. This product incorporates data from the{' '}
        <a href={sources.gdw}>GDW database © Global Dam Watch (2024)</a>.
      </p>
    </details>
  )
}

type Props = DeskProps & {
  book: RiverBook
  data: Deployment
  showMetric: (metric: RiverMetric) => void
  generation: () => void
}
export function Hydropower({ id, countries, book, data, showMetric, generation }: Props) {
  const country = countries.find((c) => c.id === id)!
  const [requested, select] = useState(() => param('plant'))
  const [ready, load] = useState(
    () =>
      typeof window !== 'undefined' &&
      (typeof IntersectionObserver === 'undefined' ||
        ['#hydro', '#plants', '#small-hydro', '#projects'].includes(location.hash)),
  )
  const anchor = useRef<HTMLElement>(null)
  useEffect(() => {
    if (ready || !anchor.current) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          load(true)
          observer.disconnect()
        }
      },
      { rootMargin: '1000px' },
    )
    observer.observe(anchor.current)
    return () => observer.disconnect()
  }, [ready])
  const stations = useFile<HydroPlant[]>(ready ? hydroFile(id) : undefined)
  const rivers = useFile<Rivers>(ready ? '/atlas/earth/rivers.json' : undefined)
  const active = stations && plantAt({ plants: stations, requested })
  function pick(entry: HydroPlant) {
    select(entry.id)
    saveSection({ section: 'plants', values: { plant: entry.id } })
  }
  return (
    <section className="res-chapter hydro" id="hydro" ref={anchor}>
      <div className="res-head">
        <h2>Hydropower · {country.name}</h2>
        <a href="#small-hydro">Norway · grid access and investment ↓</a>
      </div>
      <div className="res-split">
        <div>
          <RiverTable
            id={id}
            name={country.name}
            book={book}
            data={data}
            showMetric={showMetric}
            generation={generation}
          />
        </div>
        <div>
          <h3>Energy from one million cubic metres</h3>
          <p className="sub">Ideal conversion · Same water volume at four reported drops</p>
          <table className="res-table hydro-metrics">
            <thead>
              <tr>
                <th>Plant</th>
                <th>Head</th>
                <th>Ideal MWh</th>
              </tr>
            </thead>
            <tbody>
              {headExamples.map((example) => (
                <tr key={example.id}>
                  <th scope="row">
                    <a href={'/planet/energy/?country=' + example.country + '&plant=' + example.id + '#hydro'}>
                      {example.name}
                    </a>
                  </th>
                  <td>
                    <a href={hydroFile(example.country)}>{total(example.head)} m</a>
                  </td>
                  <td>
                    <a href={sources.paper + '#page=17'}>
                      {total(Math.round(plantEnergy({ head: example.head })! * 10) / 10)}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="res-foot">
            Head is the vertical drop available to the turbine. At 100% efficiency, 1 million m³ yields{' '}
            <a href={sources.paper + '#page=17'}>2.725 MWh per metre</a>. Real turbines lose some energy.
          </p>
        </div>
      </div>
      <div id="plants" className="res-rule">
        {stations && active ? (
          <>
            <div className="res-split">
              <div>
                <HydroMap
                  rows={stations}
                  active={active}
                  pick={pick}
                  label={country.name + ' hydropower stations'}
                  numeric={country.numeric}
                  rivers={rivers}
                />
                <p className="res-foot">
                  Larger dots show higher capacity · <a href={sources.data}>Shah et al. · GloHydroRes 2024</a> ·{' '}
                  <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> ·{' '}
                  <a href="https://www.naturalearthdata.com/">Natural Earth</a>
                </p>
              </div>
              <StationDetails id={id} plant={active} />
            </div>
            <StationTable key={id} rows={stations} id={id} name={country.name} active={active} pick={pick} />
          </>
        ) : (
          <p className="sub">
            {stations === null
              ? 'Station inventory unavailable.'
              : !stations
                ? 'Loading local stations…'
                : 'No matching records for ' + country.name + ' in the plant inventory.'}
          </p>
        )}
      </div>
      <SmallHydro ready={ready} rivers={rivers} />
    </section>
  )
}
