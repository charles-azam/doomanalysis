import { useNearbySection } from '../earth/useNearbySection.ts'
import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import { useFile } from './useFile.ts'
import { fraction, share as saveSection, total } from '../../model/resources/format.ts'
import { fleetSource, groupNames, type OceanData } from '../../model/resources/oceans.ts'
import { marineSources } from '../../model/resources/aquaculture.ts'
import {
  groupLabels,
  landingFile,
  landingView,
  routeLabels,
  splitLandings,
  type Group,
  type LandingBook,
  type LandingView,
  type Route,
} from '../../model/resources/landings.ts'
import './landings.css'

const tonnes = (g: number) => (g > 0 && g < 1000 ? '<0.001' : total(g >= 1e7 ? Math.round(g / 1e6) : g / 1e6))
type PageProps = { ocean: OceanData; mapGround: (id: string, plants: boolean) => void }
function Rows({ book, ocean, mapGround }: PageProps & { book: LandingBook }) {
  const [view, setView] = useState(() => landingView({ book, query: new URLSearchParams(location.search) }))
  const { group, route, year, focus, plants } = view
  function change(next: LandingView) {
    setView(next)
    saveSection({
      section: 'landings',
      values: {
        catchyear: next.year,
        landing: next.route,
        by: next.group,
        catchtype: next.plants ? 'seaweed' : null,
        focus: next.focus ? next.focus.field + '.' + next.focus.key : null,
      },
    })
  }
  const { matrix, total: uses, rows, mismatch } = splitLandings({ book, view })
  const ranking = useRanking('all')
  const label = (field: Group, key: string) => {
    if (field === 'flag') return ocean.names[key]
    if (field === 'place') return book.counties[key] ?? ocean.names[key]
    if (field === 'ground') return groupNames[key] ?? ocean.areas[key]
    if (key === 'KRI' && mismatch) return 'Krill · KRI*'
    return ocean.species[key].replace(/\(=.*\)$/, '')
  }
  const ordered = ranking.sort(rows, {
    name: (r) => label(group, r.key),
    all: (r) => r.all,
    food: (r) => r.food / r.all,
    oil: (r) => r.meal / r.all,
  })
  const raw = book.sources[year]
  const cell = (key: Route) => {
    const value = matrix[key]
    return (
      <td>
        {value === 0 ? (
          '0'
        ) : (
          <button
            type="button"
            aria-pressed={key === route}
            aria-label={routeLabels[key] + ' · ' + tonnes(value) + ' tonnes'}
            onClick={() => change({ ...view, route: key, focus: undefined })}
          >
            {tonnes(value)}
          </button>
        )}
      </td>
    )
  }
  const share = (value: number) => fraction({ value, sum: uses.all })
  const destinations = [
    ['Human food', uses.food],
    ['Fishmeal & oil', uses.meal],
    ['Feed, bait & other', uses.other],
    ['Unspecified', uses.unknown],
  ] as const
  const flag2024 = splitLandings({ book, view: { route: 'fleet', year: 2024, group: 'species', plants: false } })
  const krill = flag2024.rows.find((r) => r.key === 'KRI')!
  const selected: Record<Group, Group> = { flag: 'species', ground: 'species', place: 'species', species: 'place' }
  return (
    <>
      <div className="res-head">
        <h2>Norway · fishing fleet and landings</h2>
        <div>
          <select
            aria-label="Landing group"
            value={plants ? 'plants' : 'animals'}
            onChange={(e) =>
              change({
                ...view,
                plants: e.target.value === 'plants',
                route: 'ports',
                group: 'species',
                focus: undefined,
              })
            }
          >
            <option value="animals">Wild animals</option>
            <option value="plants">Seaweed</option>
          </select>
          <select
            aria-label="Catch year"
            value={year}
            onChange={(e) => change({ ...view, year: e.target.value === '2024' ? 2024 : 2025, focus: undefined })}
          >
            <option value={2025}>Catch year 2025</option>
            <option value={2024}>Catch year 2024</option>
          </select>
        </div>
      </div>
      <p className="sub">
        <a href={book.sources.register}>Fiskeridirektoratet</a> · Tonnes in round weight · Catch year {year}, including
        later landings
      </p>
      <div className="res-split">
        <div>
          <table className="res-table quay-rows">
            <thead>
              <tr>
                <th>Vessel flag</th>
                <th>In Norway</th>
                <th>Abroad</th>
                <th>Both</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Norway</th>
                {cell('local')}
                {cell('abroad')}
                {cell('fleet')}
              </tr>
              <tr>
                <th scope="row">Foreign</th>
                {cell('visitors')}
                <td>—</td>
                <td>—</td>
              </tr>
              <tr className="total">
                <th scope="row">All flags</th>
                {cell('ports')}
                <td>—</td>
                <td>—</td>
              </tr>
            </tbody>
          </table>
          <p className="res-foot">Choose a figure to trace the catch. Dashes fall outside Norway’s register.</p>
          <div className="res-line res-rule">
            <h3>{routeLabels[route]}</h3>
            <a href={landingFile}>{tonnes(uses.all)} t</a>
          </div>
          {focus && (
            <div className="quay-focus">
              <button
                type="button"
                className="res-link"
                onClick={() => change({ ...view, focus: undefined, group: focus.field })}
                aria-label={'Remove ' + label(focus.field, focus.key) + ' filter'}
              >
                {label(focus.field, focus.key)} ×
              </button>
              {focus.field === 'ground' && (
                <button type="button" className="res-link" onClick={() => mapGround(focus.key, plants)}>
                  FAO map · 2024 ↑
                </button>
              )}
            </div>
          )}
          <dl className="quay-uses">
            {destinations.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>
                  <i aria-hidden>
                    <span style={{ width: (100 * value) / uses.all + '%' }} />
                  </i>
                  <a href={landingFile}>{tonnes(value)} t</a>
                  <span>{share(value)}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="res-foot">
            Intended use at sale · <a href={book.sources.codebook + '#page=30'}>definitions</a>. Weights refer to the
            catch before processing. <a href="#feed">Feed use on farms ↓</a>
          </p>
        </div>
        <div>
          <div className="res-line">
            <select
              aria-label="Group landing records by"
              value={group}
              onChange={(e) => change({ ...view, group: e.target.value as Group })}
            >
              {Object.entries(groupLabels).map(([field, name]) => (
                <option key={field} value={field}>
                  {name}
                </option>
              ))}
            </select>
            <small>
              {focus ? 'Filtered by ' + groupLabels[focus.field].toLowerCase() : 'Choose a row to isolate it'}
            </small>
          </div>
          <div
            className="res-table-wrap quay-list"
            key={[ranking.key, group, route, year, focus?.key, plants].join('-')}
            tabIndex={0}
            role="region"
            aria-label="Landing records"
          >
            <table className="res-table">
              <thead>
                <tr>
                  <th>{ranking.heading('name', groupLabels[group], true)}</th>
                  <th>{ranking.heading('all', 'Tonnes')}</th>
                  <th>{ranking.heading('food', 'Food')}</th>
                  <th>{ranking.heading('oil', 'Meal/oil')}</th>
                </tr>
              </thead>
              <tbody>
                {ordered.map((r) => (
                  <tr key={r.key}>
                    <th scope="row">
                      {focus ? (
                        label(group, r.key)
                      ) : (
                        <button
                          type="button"
                          className="res-link"
                          onClick={() =>
                            change({ ...view, group: selected[group], focus: { field: group, key: r.key } })
                          }
                        >
                          {label(group, r.key)}
                        </button>
                      )}
                    </th>
                    <td>
                      <a href={landingFile}>{tonnes(r.all)}</a>
                    </td>
                    <td>
                      <a href={landingFile}>{fraction({ value: r.food, sum: r.all })}</a>
                    </td>
                    <td>
                      <a href={landingFile}>{fraction({ value: r.meal, sum: r.all })}</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="res-foot">
            Shares of each row by weight. Landing places use Norwegian counties and foreign countries.
          </p>
        </div>
      </div>
      {mismatch > 0 && (focus?.key === 'KRI' || group === 'species') && (
        <p className="res-foot">
          * The register pairs {total(mismatch / 1e6)} t of krill coded KRI with the Northeast Atlantic. We retain the
          weight. The species or fishing area is uncertain.
        </p>
      )}
      <details>
        <summary>Catch year, landing date and the FAO comparison</summary>
        <p>
          <a href={book.sources.codebook + '#page=18'}>Catch year</a> is when the vessel took the catch. A vessel may
          unload the following year. Round weight converts products to whole catch using official factors and excludes
          the weight of by-products. It measures neither edible meat nor finished feed.
        </p>
        <p>
          In 2024 the Norwegian register recorded <a href={landingFile}>{tonnes(flag2024.total.all)} t</a> of wild
          marine animals under the national flag.
          <a href={fleetSource}> FAO recorded {total(Math.round(ocean.countries.NOR.catch!))} t</a>. Antarctic krill
          accounts for most of the gap, with {tonnes(krill.all)} t in the register and{' '}
          <a href="/atlas/resources/oceans/NOR.json">{total(Math.round(book.krill))} t in FishStat</a>. Each total stays
          with its own source.
        </p>
        <p>
          Kilde: <a href={book.sources.methods}>Fiskeridirektoratet</a> · <a href={marineSources.license}>NLOD</a> ·{' '}
          <a href={raw}>{year} source CSV in ZIP</a> · <a href={landingFile}>Aggregated records</a>. English species
          names and area codes from <a href={fleetSource}>FAO</a>. The register can include research and sold
          recreational catch. Fish for meal or oil may contain bycatch.
        </p>
      </details>
    </>
  )
}

export function Landings(props: PageProps) {
  const { active, ref } = useNearbySection({ ids: ['landings'] })
  const book = useFile<LandingBook>(active ? landingFile : undefined)
  return (
    <section ref={ref} id="landings" className="res-chapter quay">
      {book ? (
        <Rows {...props} book={book} />
      ) : (
        <>
          <h2>Norway · fishing fleet and landings</h2>
          <p className="res-foot">{book === null ? 'Landing records unavailable.' : 'Loading landing records…'}</p>
        </>
      )}
    </section>
  )
}
