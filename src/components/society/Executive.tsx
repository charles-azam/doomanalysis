import TableScroll from './TableScroll.tsx'
import { lebanonLink } from '../../model/society/links.ts'
import { useState, type PointerEvent } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { published } from '../../model/atlas-sections.ts'
import {
  accessFor,
  atYear,
  matchElsewhere,
  regional,
  roles,
  spanLabel,
  timeWindow,
  type AccessPeriod,
  type AccessView,
  type ExecutiveBook,
  type Role,
} from '../../model/society/executive.ts'
import { useData, useQuery, updateQuery } from './useData.ts'
import { Waiting } from './Series.tsx'
import './executive.css'

type Props = { book: ExecutiveBook; view: AccessView; desk: DeskProps }
const chooseYear = (year: number) => updateQuery({ accessYear: year })
const chooseGroup = (group?: string) => updateQuery({ accessGroup: group })

function Status({ period, href }: { period?: AccessPeriod; href: string }) {
  if (!period) return <>—</>
  const [title, definition, color] = roles[period.status]
  return (
    <a
      className="executive-status"
      href={
        href +
        '#page=' +
        (period.status === 'STATE COLLAPSE' || period.status === 'IRRELEVANT' || period.status === 'SELF-EXCLUSION'
          ? 6
          : 5)
      }
      title={period.status + ' · ' + definition}
    >
      <i style={{ background: color }} aria-hidden="true" />
      {title}
    </a>
  )
}

function MatchList({ book, view, desk }: Props) {
  const { focus, selected, year } = view
  const rank = useRanking('country')
  if (!focus?.period) return null
  const matches = matchElsewhere({ book, selected, group: focus, year })
  const names = new Map(desk.countries.map((country) => [country.id, country.name]))
  const rows = matches.flatMap(({ code, label, page, peers }) =>
    peers.map((peer) => ({
      ...peer,
      code,
      label,
      page,
      country: (peer.place && names.get(peer.place)) || peer.source,
    })),
  )
  const sorted = rank.sort(rows, {
    name: (r) => r.name,
    country: (r) => r.country,
    status: (r) => roles[r.period.status][0],
    code: (r) => r.label ?? r.code,
  })
  return (
    <div className="executive-matches">
      <h3>Across borders · {year}</h3>
      <p className="soc-caption">
        {rows.length ? (
          <>
            <a href={book.credit.tekMethod + '#page=1'}>EPR–TEK</a> matches ethnographic names, including subgroups.
            Rows require a record in both places in {year}. Shared labels establish neither political ties nor
            allegiance.
          </>
        ) : (
          'No separate cross-border match in the EPR tables for this year.'
        )}
      </p>
      {rows.length > 0 && (
        <div className="scroll community-list">
          <table aria-label="Other EPR records with matching ethnographic names">
            <thead>
              <tr>
                <th>{rank.heading('country', 'Place', true)}</th>
                <th>{rank.heading('name', 'Local label', true)}</th>
                <th>{rank.heading('status', 'Executive', true)}</th>
                <th>{rank.heading('code', 'TEK entry', true)}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.code + '-' + r.id}>
                  <th scope="row">
                    {r.place ? (
                      <a
                        href={'?country=' + r.place + '&accessYear=' + year + '&accessGroup=' + r.id + '#access'}
                        title={r.source}
                      >
                        {r.country} →
                      </a>
                    ) : (
                      r.source
                    )}
                  </th>
                  <td>
                    <a href={book.credit.matches}>{r.name}</a>
                  </td>
                  <td>
                    <Status href={book.credit.codebook} period={r.period} />
                  </td>
                  <td>
                    <a href={r.page ? book.credit.atlas + '#page=' + r.page : book.credit.matches}>
                      {r.label ?? 'TEK ' + r.code}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Detailed({ view, book, desk }: Props) {
  const { focus, year } = view
  const rank = useRanking('period')
  if (!focus) return null
  const records = rank.sort(focus.periods, {
    period: (r) => r.start,
    status: (r) => roles[r.status][0],
    regional: (r) => (r.regional == null ? null : Number(r.regional)),
  })
  return (
    <div className="executive-detail">
      <div>
        <h3>
          {focus.name} · <a href={book.credit.csv}>#{focus.id}</a>
        </h3>
        <p className="soc-caption">Each row follows one source interval. Select a period to inspect its first year.</p>
        <div className="scroll community-list">
          <table aria-label={focus.name + ' · periods of access'}>
            <thead>
              <tr>
                <th>{rank.heading('period', 'Period')}</th>
                <th>{rank.heading('status', 'Executive', true)}</th>
                <th>{rank.heading('regional', 'Regional')}</th>
              </tr>
            </thead>
            <tbody>
              {records.map((period) => (
                <tr key={period.start} className={period.start <= year && period.end >= year ? 'selected' : ''}>
                  <th scope="row">
                    <button type="button" className="census-term" onClick={() => chooseYear(period.start)}>
                      {spanLabel(period)}
                    </button>
                  </th>
                  <td>
                    <Status period={period} href={book.credit.codebook} />
                  </td>
                  <td>
                    <a href={book.credit.codebook + '#page=7'}>{regional(period.regional)}</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {focus.period && <p className="soc-caption">{roles[focus.period.status][1]}</p>}
        {!focus.period && <p className="soc-caption">No separate EPR record for this group in {year}.</p>}
      </div>
      <MatchList book={book} view={view} desk={desk} />
    </div>
  )
}

function Timeline({ view, book }: { view: AccessView; book: ExecutiveBook }) {
  const [preview, inspect] = useState<number>()
  const rank = useRanking('source')
  const { span, visible, year, focus } = view
  const active = preview ?? year
  const position = (year: number) => (100 * (year - span.start)) / span.length
  const axis = [
    span.start,
    ...Array.from({ length: 8 }, (_, i) => 1950 + i * 10).filter(
      (y) => y > span.start + span.length * 0.16 && y < span.end - span.length * 0.16 && y % 20 === 0,
    ),
    span.end,
  ]
  const present = visible.map((row) => ({ ...row, current: atYear({ record: row, year: active }) }))
  const sorted = rank.sort(present, {
    name: (r) => r.name,
    status: (r) => (r.period ? roles[r.period.status][0] : null),
    regional: (r) => (r.period?.regional == null ? null : Number(r.period.regional)),
  })
  function nearest(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    return Math.max(
      span.start,
      Math.min(span.end, span.start + Math.floor(((event.clientX - box.left) / box.width) * span.length)),
    )
  }
  const observed = new Set(visible.flatMap((row) => row.periods.map((p) => p.status)))
  const categories = (Object.keys(roles) as Role[]).filter((r) => observed.has(r))
  return (
    <>
      <TableScroll label="executive access records" className="scroll community-list executive-list">
        <table aria-label={'National executive access in ' + view.state.name + ' according to EPR'}>
          <thead>
            <tr>
              <th>{rank.heading('name', 'EPR label', true)}</th>
              <th>
                <div className="access-axis">
                  {axis.map((y) => (
                    <span key={y} style={{ left: position(y + 0.5) + '%' }}>
                      {y}
                    </span>
                  ))}
                </div>
              </th>
              <th>{rank.heading('status', 'Executive · ' + active, true)}</th>
              <th>{rank.heading('regional', 'Regional')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.id}>
                <th scope="row">
                  <button
                    type="button"
                    className="census-term"
                    onClick={() => chooseGroup(focus ? undefined : row.id)}
                    aria-pressed={focus?.id === row.id}
                    title={focus ? 'Show all groups' : 'Inspect periods and cross-border labels'}
                  >
                    {row.name}
                  </button>
                </th>
                <td>
                  <div
                    className="access-track"
                    aria-hidden="true"
                    onPointerMove={(e) => {
                      if (e.pointerType !== 'touch') inspect(nearest(e))
                    }}
                    onPointerLeave={() => inspect(undefined)}
                    onPointerCancel={() => inspect(undefined)}
                    onPointerUp={(e) => {
                      if (e.button === 0) {
                        chooseYear(nearest(e))
                        inspect(undefined)
                      }
                    }}
                  >
                    {row.periods.map((p) => (
                      <i
                        key={p.start}
                        style={{
                          left: position(p.start) + '%',
                          width: ((p.end - p.start + 1) * 100) / span.length + '%',
                          background: roles[p.status][2],
                        }}
                        title={spanLabel(p) + ' · ' + roles[p.status][0]}
                      />
                    ))}
                    <span style={{ left: position(active + 0.5) + '%' }} />
                  </div>
                </td>
                <td>
                  <Status period={row.current} href={book.credit.codebook} />
                </td>
                <td>
                  <a href={book.credit.codebook + '#page=7'}>{regional(row.current?.regional)}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <div className="access-legend">
        {categories.map((role) => (
          <span key={role} title={roles[role][1]}>
            <i style={{ background: roles[role][2] }} aria-hidden="true" />
            {roles[role][0]}
          </span>
        ))}
        <span>— No code</span>
      </div>
    </>
  )
}

function Metadata({ book }: { book: ExecutiveBook }) {
  const { credit } = book
  return (
    <>
      <details className="soc-notes">
        <summary>Definitions, dates & original codes</summary>
        <p>
          <a href={credit.codebook + '#page=3'}>EPR</a> includes groups that a significant national actor claims to
          represent or that face targeted political discrimination. Noncitizens are generally excluded, with exceptions
          for some longstanding or stateless groups. Labels and political relevance can change.
        </p>
        <p>
          Source periods describe the executive on 1 January or on the first day of independence.
          <a href={credit.codebook + '#page=7'}> Regional autonomy</a> requires effective influence in a subnational
          executive. A dash means EPR supplies no code for the field.
        </p>
        <div className="executive-glossary">
          {(Object.keys(roles) as Role[]).map((role) => (
            <p key={role}>
              <b>{role}</b> · {roles[role][1]}
            </p>
          ))}
        </div>
        <p>
          <a href={credit.matches}>TEK names ↓</a> · <a href={credit.atlas}>Atlas</a> ·{' '}
          <a href={credit.tekMethod}>TEK codebook</a>. Matches have no dates of their own. Narrow and umbrella groups
          can share a code. Several codes have no separate atlas entry.
        </p>
        <p>
          {credit.authors}. <a href={credit.article}>{credit.publication}</a> {credit.changes}
        </p>
        <p>{credit.notice}</p>
      </details>
      <p className="soc-credit">
        <a href={credit.source}>EPR Core</a> & <a href={credit.tek}>EPR–TEK</a> 2021 · Vogt, Bormann, Rüegger, Cederman,
        Hunziker & Girardin. <a href={credit.csv}>Original CSV ↓</a> ·{' '}
        <a href="/atlas/society/access.json" download>
          Adapted data ↓
        </a>{' '}
        · <a href={credit.license}>CC BY-NC-SA 4.0 · Noncommercial</a>
      </p>
    </>
  )
}

export default function Executive(desk: DeskProps) {
  const query = useQuery()
  const result = useData<ExecutiveBook>('access')
  if (!result.data)
    return (
      <section id="access" className="community-block">
        <h2>Executive access</h2>
        <Waiting {...result} label="executive access records" />
      </section>
    )
  const book = result.data
  const view = accessFor({ book, id: desk.id, query })
  const name = desk.countries.find((c) => c.id === desk.id)?.name ?? desk.id
  if (!view)
    return (
      <section className="community-block" id="access">
        <h3>Executive access</h3>
        <p className="soc-caption">
          No separate <a href={book.credit.source}>EPR Core 2021</a> record for {name}.
        </p>
      </section>
    )
  const { choices, selected, span, state, year, inactive, unassessed, focus } = view
  return (
    <section className="community-block" id="access">
      <div className="soc-row">
        <h2>Executive access · {state.place ? name : state.name}</h2>
        <div className="community-options">
          {choices.length > 1 && (
            <select
              aria-label="EPR political unit"
              value={selected}
              onChange={(e) => updateQuery({ accessState: e.target.value, accessYear: null, accessGroup: null })}
            >
              {choices.map((key) => (
                <option key={key} value={key}>
                  {book.states[key].name} · {spanLabel(timeWindow({ state: book.states[key] }))}
                </option>
              ))}
            </select>
          )}
          <select aria-label="Executive access year" value={year} onChange={(e) => chooseYear(Number(e.target.value))}>
            {Array.from({ length: span.length }, (_, i) => (
              <option key={i}>{span.end - i}</option>
            ))}
          </select>
        </div>
      </div>
      <p className="sub">
        <a href={book.credit.source}>EPR Core 2021</a> · Expert assessments of representatives’ influence ·{' '}
        {spanLabel(span)}. No population or seat shares. Select a group for dated records and cross-border matches.
      </p>
      <div className="soc-row">
        <p className="soc-caption">
          Source unit ·{' '}
          <a href={book.credit.csv}>
            {state.name} · GW {selected}
          </a>{' '}
          · 1 January or first day of independence.
          {inactive && ' EPR finds no politically relevant ethnic division for this period.'}
          {unassessed && ' EPR did not assess the executive during institutional collapse.'}
          {selected === '451' && ' The CSV also records an interruption in 1993–96 omitted from the codebook list.'}
        </p>
        {focus && (
          <button type="button" className="census-term" onClick={() => chooseGroup()}>
            All groups
          </button>
        )}
      </div>
      <Timeline key={selected} book={book} view={view} />
      {focus && <Detailed key={focus.id} book={book} view={view} desk={desk} />}
      <Metadata book={book} />
      {desk.id === 'LBN' && published.includes('lebanon') && (
        <a href={lebanonLink({ year, section: 'history' })}>
          Lebanon · Institutions & coalitions{year >= 1975 ? ' · ' + year : ''} →
        </a>
      )}
    </section>
  )
}
