import TableScroll from './TableScroll.tsx'
import { useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { householdsLink } from '../../model/society/households.ts'
import {
  frHistory,
  frName,
  frParts,
  frSettings,
  frSources,
  frText,
  type FranceBook,
  type Entry,
} from '../../model/society/france.ts'
import { updateQuery, useData, useQuery } from './useData.ts'
import { Series, Waiting } from './Series.tsx'
import FranceAreas from './FranceAreas.tsx'
import FranceFamily from './FranceFamily.tsx'
import './france.css'

type View = ReturnType<typeof frSettings> & {
  book: FranceBook
  names: Map<string, string>
}
const chooseYear = (frYear: number) => updateQuery({ frYear })
const chooseOrigin = (frGroup: string) => updateQuery({ frGroup })
const groups = (view: View) =>
  Object.keys(view.book.origins).filter((key) => key !== 'all' && view.book.origins[key].immigrants)
const label = (view: View, code: string) => frName({ code, names: view.names })
function moveTo(partner: string) {
  updateQuery({ partner, scope: null, frGroup: null, frBirth: null, frResidence: null })
  history.replaceState(history.state, '', '#france')
  window.dispatchEvent(new Event('hashchange'))
}

function Composition({ view }: { view: View }) {
  const { composition } = view.book
  const rows = [
    [3, 'Born abroad', 'Includes people born French'],
    [7, 'Immigrants', 'Born abroad without French citizenship at birth'],
    [8, 'Foreign citizens', 'No French citizenship in 2025'],
  ] as const
  return (
    <>
      <div className="soc-row">
        <h3>France · 2025</h3>
        <small>
          <a href={frSources.definitions}>Source: Insee</a> · 25 Jun 2026 · Provisional
        </small>
      </div>
      <dl className="fr-summary">
        {rows.map(([i, title, note]) => (
          <div key={i}>
            <dt>{title}</dt>
            <dd>
              <a href={frSources.definitions}>{frText({ value: composition[i][0] })}</a>{' '}
              <span>{frText({ value: composition[i][1], ratio: true })}</span>
            </dd>
            <dd>{note}</dd>
          </div>
        ))}
      </dl>
      <p className="soc-caption">
        Of the immigrants, <a href={frSources.definitions}>{frText({ value: composition[5][0] })}</a> acquired French
        citizenship. <a href={frSources.definitions}>{frText({ value: composition[2][0] })}</a> foreign citizens were
        born in France.
      </p>
    </>
  )
}

function Timeline({ view }: { view: View }) {
  const { book, group, years, year, ratio, total } = view
  const title = total ? 'Residents of France' : label(view, group) + ' · Residents of France'
  const lines = (['immigrants', 'foreigners'] as const).map((field) => ({
    label: field === 'immigrants' ? 'Immigrants' : 'Foreign citizens',
    values: frHistory({ book, group, ratio, field }),
    href: total ? frSources.definitions : field === 'immigrants' ? frSources.stock : frSources.nationality,
  }))
  const breaks = years.filter((y) => y <= 2006 || y === 2014 || y === 2024)
  return (
    <div>
      <h3>{title}</h3>
      <div className="fr-order migration-tools">
        <select aria-label="French residents by origin" value={group} onChange={(e) => chooseOrigin(e.target.value)}>
          <option value="all">All origins</option>
          {groups(view).map((key) => (
            <option key={key} value={key}>
              {label(view, key)}
            </option>
          ))}
        </select>
        <select
          aria-label="French resident units"
          value={ratio ? 'share' : 'people'}
          onChange={(e) => updateQuery({ frUnit: e.target.value })}
        >
          <option value="people">People</option>
          <option value="share">{total ? '% of residents' : '% of each group'}</option>
        </select>
      </div>
      <Series
        years={years}
        lines={lines}
        year={year}
        select={chooseYear}
        title={title}
        format={(value, full) => frText({ value, ratio, compact: !full })}
        unit={year >= 2024 ? 'provisional' : ''}
        ticks={total ? [1921, 1946, 1968, 1990, 2006, 2025] : [2006, 2010, 2014, 2018, 2022, 2025]}
        breaks={breaks}
        zero
      />
      <p className="soc-caption">
        {ratio && !total ? 'Shares of all immigrants by birthplace and all foreign citizens by nationality. ' : ''}
        {total ? 'Metropolitan France through 1982. ' : ''}Mayotte enters in 2014.{' '}
        <a href={frSources.definitions}>The collection method changed in 2024.</a>
      </p>
    </div>
  )
}

function EntryCell({
  entry,
  field,
  shares,
}: {
  entry: Entry
  field: 'birth' | 'nationality' | 'residentShare'
  shares: boolean
}) {
  const cell = entry[field]
  if (cell == null) return <>—</>
  const value = typeof cell === 'number' ? cell : cell[shares ? 1 : 0]
  const title =
    typeof cell === 'number'
      ? '2025 · % of resident immigrants'
      : frText({ value: cell[0] }) + ' · ' + frText({ value: cell[1], ratio: true })
  return (
    <a href={field === 'residentShare' ? frSources.definitions : frSources.entries} title={title}>
      {frText({ value, ratio: shares })}
    </a>
  )
}

function Entries({ view }: { view: View }) {
  const { book, shares, peer } = view
  const rank = useRanking('birth')
  const rows = rank.sort(
    Object.entries(book.arrivals)
      .filter(([k, entry]) => k !== 'all' && (shares || entry.birth || entry.nationality))
      .map(([code, entry]) => ({ code, name: label(view, code), entry })),
    {
      name: (r) => r.name,
      birth: (r) => r.entry.birth?.[shares ? 1 : 0],
      nationality: (r) => r.entry.nationality?.[shares ? 1 : 0],
      residentShare: (r) => r.entry.residentShare,
    },
  )
  const current = rows.find((r) => r.code === peer)
  const render = ({ code, name, entry }: { code: string; name: string; entry: Entry }) => (
    <tr key={code} className={code === peer ? 'selected' : ''}>
      <th scope="row">
        {view.names.has(code) ? (
          <button type="button" className="migration-back" onClick={() => moveTo(code === peer ? '' : code)}>
            {name}
          </button>
        ) : (
          name
        )}
      </th>
      <td>
        <EntryCell {...{ entry, shares }} field="birth" />
      </td>
      <td>
        <EntryCell {...{ entry, shares }} field="nationality" />
      </td>
      {shares && (
        <td>
          <EntryCell {...{ entry, shares }} field="residentShare" />
        </td>
      )}
    </tr>
  )
  return (
    <div>
      <div className="soc-row">
        <h3>Entries to France · 2024</h3>
        <select
          aria-label="French entries by country"
          value={shares ? 'share' : 'people'}
          onChange={(e) => updateQuery({ frEntries: e.target.value })}
        >
          <option value="people">People</option>
          <option value="share">% of column</option>
        </select>
      </div>
      <p className="soc-caption">
        Immigrants by birthplace · Foreign citizens by nationality
        {shares ? ' · 2025 residents by immigrant birthplace' : ''}
      </p>
      <TableScroll label="entries to France" className="scroll fr-list" resetOn={peer + rank.key + shares}>
        <table>
          <thead>
            <tr>
              <th>{rank.heading('name', 'Origin', true)}</th>
              <th>{rank.heading('birth', 'Birth')}</th>
              <th>{rank.heading('nationality', 'Nationality')}</th>
              {shares && <th>{rank.heading('residentShare', 'Residents')}</th>}
            </tr>
          </thead>
          <tbody>
            {current && render(current)}
            {render({ code: 'all', name: 'Total', entry: book.arrivals.all })}
            {rows.filter((r) => r.code !== peer && !frParts.includes(r.code)).map(render)}
          </tbody>
        </table>
      </TableScroll>
      <p className="soc-caption">
        Selected countries published by <a href={frSources.entries}>Insee</a>. The two entry columns overlap. Neither
        records the previous address.
      </p>
    </div>
  )
}

function Origins({ view }: { view: View }) {
  const { book, group } = view
  const rank = useRanking('immigrants')
  const all = Object.entries(book.origins).map(([code, entry]) => ({
    code,
    name: label(view, code),
    immigrants: entry.immigrants?.at(-1),
    foreigners: entry.foreigners?.at(-1),
    parents: entry.parents?.[0],
    one: entry.parents?.[1],
  }))
  const list = rank.sort(
    all.filter((r) => r.code !== 'all'),
    {
      name: (r) => r.name,
      immigrants: (r) => r.immigrants,
      foreigners: (r) => r.foreigners,
      parents: (r) => r.parents,
      one: (r) => r.one,
    },
  )
  return (
    <details className="soc-notes" id="fr-origins">
      <summary>Origins & parents · 2025</summary>
      <p>
        Immigrants by birthplace. Foreign citizens by nationality. People born in France with an immigrant parent can be
        any age. Their origin follows the immigrant parent, or the father when both parents immigrated. Rows and columns
        overlap.
      </p>
      <TableScroll label="origins and parents" className="scroll fr-list fr-origin-list">
        <table>
          <thead>
            <tr>
              <th>{rank.heading('name', 'Origin', true)}</th>
              <th>{rank.heading('immigrants', 'Immigrants')}</th>
              <th>{rank.heading('foreigners', 'Foreign citizens')}</th>
              <th>{rank.heading('parents', 'Born in France to immigrants')}</th>
              <th>{rank.heading('one', 'Of whom, one immigrant parent')}</th>
            </tr>
          </thead>
          <tbody>
            {[...all.filter((r) => r.code === 'all'), ...list].map((r) => (
              <tr key={r.code} className={r.code === group ? 'selected' : ''}>
                <th scope="row">
                  {r.immigrants == null ? (
                    r.name
                  ) : (
                    <a href="#france" onClick={() => chooseOrigin(r.code)}>
                      {r.name}
                    </a>
                  )}
                </th>
                <td>
                  <a href={frSources.stock}>{frText({ value: r.immigrants })}</a>
                </td>
                <td>
                  <a href={frSources.nationality}>{frText({ value: r.foreigners })}</a>
                </td>
                <td>
                  <a href={frSources.parents}>{frText({ value: r.parents })}</a>
                </td>
                <td>
                  <a href={frSources.parents}>{frText({ value: r.one, ratio: true })}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p>
        <a href={frSources.stock}>Birthplace</a> and <a href={frSources.nationality}>nationality</a> are provisional
        population estimates for France. The <a href={frSources.parents}>parent survey</a> covers ordinary housing
        outside Mayotte, with estimates from age 75. A dash means no separate category.
      </p>
    </details>
  )
}

function Loaded({ desk, book }: { desk: DeskProps; book: FranceBook }) {
  const query = useQuery()
  const names = new Map(desk.countries.map((c) => [c.id, c.name]))
  const view: View = { ...frSettings({ book, query }), book, names }
  const [unfold, load] = useState(() => typeof window !== 'undefined' && location.hash === '#france-areas')
  return (
    <>
      <Composition view={view} />
      <div className="soc-columns fr-compare">
        <Timeline view={view} />
        <Entries view={view} />
      </div>
      <p className="soc-credit">
        Source: Insee · <a href={frSources.stock}>Birthplace</a> · <a href={frSources.nationality}>Nationality</a> ·{' '}
        <a href={frSources.entries}>Arrivals</a> · 4 Jun 2026 · <a href={frSources.parents}>Parents</a> · 22 Jun 2026
      </p>
      <Origins view={view} />
      <details
        className="soc-notes"
        id="france-areas"
        onToggle={(e) => {
          if (e.currentTarget.open) load(true)
        }}
      >
        <summary>Departments · Birthplace, work & previous residence · 2023 census</summary>
        {unfold && <FranceAreas names={names} />}
      </details>
      <FranceFamily data={book.family} timing={view.timing} />
      <p className="soc-caption">
        <a href={householdsLink({ query, group: view.group })}>Family origins · Partners and languages at home →</a>
      </p>
    </>
  )
}

export default function FranceProfile(desk: DeskProps) {
  const records = useData<FranceBook>('france')
  return (
    <section className="fr-profile">
      {records.data ? (
        <Loaded book={records.data} desk={desk} />
      ) : (
        <Waiting {...records} label="French national statistics" />
      )}
    </section>
  )
}
