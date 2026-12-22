import { useMemo, useState, type KeyboardEvent } from 'react'
import { useRanking } from '../useRanking.tsx'
import {
  affiliation,
  asParty,
  ballotMatches,
  cabinetEnds,
  cabinetHistory,
  cabinetKinds,
  cabinetPosition,
  coalitionHref,
  officeSeats,
  partyCatalog,
  partyFamilies,
  ppeg,
  roleLabel,
  seatNotes,
  supportSeats,
  timelineSeat,
  traceable,
  type Cabinet,
  type CoalitionBook,
  type CoalitionParty,
  type ElectionRecord,
  type ParliamentaryPoll,
  type TimelineMode,
} from '../../model/relations/coalitions.ts'
import { dateLabel, type Election } from '../../model/relations/politics.ts'
import { count, decimal, param, update } from './hooks.ts'
import './coalitions.css'

type SelectCode = (code: string) => void
type Series = {
  book: CoalitionBook
  entries: ElectionRecord[]
  index: number
  pick: (index: number) => void
  code: string
  catalog: Map<string, string>
  select: SelectCode
}
const recordDate = (row: ElectionRecord) => row.cabinet?.date ?? row.poll.date
const share = (n: number, total: number) => decimal((100 * n) / total) + '%'
const percentage = (n: number) => (n > 0 && n < 0.005 ? '<0.005%' : decimal(n, 2) + '%')
const total = (n?: number) => (n == null ? '—' : count(n))

function SeriesChart({ book, entries, index, pick, catalog, code, select }: Series) {
  const [over, setOver] = useState<number>()
  const fallback = entries.some((e) => e.cabinet?.seats != null) ? 'government' : 'largest'
  const mode: TimelineMode = code ? 'caucus' : fallback
  const chartName = fallback === 'government' ? 'Government seats' : 'Largest group at election'
  const title = code ? (catalog.get(code) ?? code) : chartName
  const current = entries[over ?? index] ?? entries[index]
  const size = (entry: ElectionRecord) => timelineSeat({ entry, mode, code, book })
  const person = (entry: ElectionRecord) => entry.cabinet?.leader ?? 'Election only'
  const description = (entry: ElectionRecord) => {
    const seats = size(entry)
    return (
      dateLabel(recordDate(entry)) +
      ' · ' +
      person(entry) +
      ' · ' +
      (seats == null
        ? 'No seat figure'
        : total(seats) + ' / ' + total(entry.poll.seats) + ' · ' + share(seats, entry.poll.seats))
    )
  }
  const highlight = code ? affiliation({ entry: current, labels: book.labels, code }) : undefined
  const ordered = [...catalog.entries()].sort((a, b) => a[1].localeCompare(b[1], 'en'))
  const n = entries.length
  const dates = new Set([
    0,
    n - 1,
    ...(n >= 7 ? [Math.round((n - 1) / 2)] : []),
    ...(n >= 16 ? [Math.round((n - 1) / 4), Math.round((3 * (n - 1)) / 4)] : []),
  ])
  function move(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const j = ({ ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: n - 1 } as Record<string, number>)[e.key]
    if (j == null) return
    e.preventDefault()
    if (!entries[j]) return
    e.currentTarget.parentElement?.querySelectorAll('button')[j]?.focus({ preventScroll: true })
    setOver(undefined)
    pick(j)
  }
  return (
    <figure className="rl-chart office-chart">
      <figcaption className="rl-options">
        <label>
          Seat share
          <select aria-label="Track seat share" value={code} onChange={(e) => select(e.target.value)}>
            <option value="">{chartName}</option>
            <optgroup label="Party or alliance · PPEG code">
              {ordered.map(([key, name]) => (
                <option key={key} value={key}>
                  {name + ' · ' + key}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        <a
          href={mode === 'government' ? ppeg.definition + 13 : ppeg.votes + 11}
          title={title + ' · ' + description(current)}
        >
          {dateLabel(recordDate(current))} · {person(current)} ·{' '}
          <b>{size(current) != null ? share(size(current)!, current.poll.seats) : '—'}</b>
        </a>
      </figcaption>
      <div
        role="group"
        aria-label={title + ' as a share of seats, in order of formation'}
        className="rl-plot"
        onPointerLeave={() => setOver(undefined)}
      >
        <small className="rl-maximum">100%</small>
        <small className="office-mid">50%</small>
        <small className="rl-zero">0</small>
        {entries.map((entry, i) => {
          const value = size(entry),
            date = recordDate(entry)
          const label = title + ' · ' + description(entry)
          return (
            <button
              type="button"
              className={value == null ? 'rl-gap' : ''}
              key={date}
              title={label}
              aria-label={label}
              aria-pressed={i === index}
              tabIndex={i === index ? 0 : -1}
              onClick={() => {
                setOver(undefined)
                pick(i)
              }}
              onKeyDown={(e) => move(e, i)}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') setOver(i)
              }}
            >
              {value != null && (
                <i style={{ height: (100 * value) / entry.poll.seats + '%', minHeight: value > 0 ? '1.5px' : 0 }} />
              )}
              {dates.has(i) && <span>{date.slice(0, 4)}</span>}
            </button>
          )
        })}
      </div>
      <p className="rl-smallsub">
        {code ? (
          <>
            <strong>{highlight ? asParty({ label: book.labels[highlight.key], poll: current.poll }) : title}</strong>
            {' · '}
            {highlight
              ? (current.cabinet ? roleLabel(highlight) : 'Election only') +
                ' · ' +
                total(highlight.seats) +
                ' / ' +
                total(current.poll.seats) +
                ' seats'
              : 'No linked row for ' + code}
            {highlight?.posts != null && current.cabinet && (
              <>
                {' '}
                · {total(highlight.posts)} / {total(current.cabinet.posts)} posts
              </>
            )}
            {' · '}
            <button className="rl-link" type="button" onClick={() => select('')}>
              {chartName} ↩
            </button>
          </>
        ) : (
          <>
            One column per cabinet start{entries.some((e) => !e.cabinet) ? ' or unpaired election' : ''} · Equal spacing
            · Hatching marks missing values
          </>
        )}
      </p>
    </figure>
  )
}

type Sheet = 'combined' | 'government' | 'parliament'
type TableProps = { entry: ElectionRecord; book: CoalitionBook; kind: Sheet; code: string; select: SelectCode }
const sheetTitle = {
  combined: 'Votes, seats and ministerial posts',
  government: 'Cabinet register',
  parliament: 'Parliamentary returns',
}
const rowTitle = ({ party, kind, book }: { party: CoalitionParty; kind: Sheet; book: CoalitionBook }) =>
  'PPEG ' + kind + ' · CSV row ' + count(party.row) + ' · ' + book.labels[party.key][0]
function Rows({ entry, book, kind, code, select }: TableProps) {
  const { poll, cabinet } = entry
  const ballot = kind === 'parliament',
    roster = kind === 'government'
  const rows = ballot ? poll.parties : roster ? cabinet!.register! : cabinet!.parties
  const rank = useRanking(roster ? 'posts' : 'seats')
  const name = (p: CoalitionParty) => asParty({ label: book.labels[p.key], poll })
  const bySize = rank.sort(rows, {
    party: name,
    role: (p) => (p.role ? roleLabel(p) : undefined),
    vote: (p) => p.vote,
    seats: (p) => p.seats,
    posts: (p) => p.posts,
    count: (p) => p.votes,
  })
  const raw = !roster && rows.some((r) => r.votes != null)
  const posts = !ballot && cabinet?.posts != null
  const band = !roster && posts
  const voteBook = ballot ? ppeg.votes + 11 : ppeg.definition + 12
  const postBook = roster ? ppeg.register : ppeg.definition + 11
  return (
    <div className={'scroll rl-scroller office-table office-' + kind}>
      <table className="rl-table" aria-label={sheetTitle[kind]}>
        <thead>
          <tr>
            <th>{rank.heading('party', 'Party or list', true)}</th>
            {raw && <th className="rl-num office-count">{rank.heading('count', 'Votes')}</th>}
            {!roster && <th className="rl-num">{rank.heading('vote', 'Vote %')}</th>}
            {!roster && <th className="rl-num">{rank.heading('seats', 'Seats')}</th>}
            {band && (
              <th className="office-pair political-band">
                <span>0</span>
                <span>50</span>
                <span>100%</span>
              </th>
            )}
            {posts && <th className="rl-num">{rank.heading('posts', 'Posts')}</th>}
            {!ballot && <th className="office-role">{rank.heading('role', 'Role', true)}</th>}
          </tr>
        </thead>
        <tbody>
          {bySize.map((p) => {
            const [key, label, , local] = book.labels[p.key]
            const title = rowTitle({ party: p, kind, book })
            const role = p.role ? roleLabel(p) : '—'
            const track = traceable(key) && ((!roster && !ballot) || !cabinet)
            const selected = track && key === code
            const voteTitle =
              title +
              (p.votes != null ? ' · ' + count(p.votes) + ' votes' : '') +
              (p.estimate ? ' · Estimated by PPEG' : '')
            return (
              <tr key={p.row} className={selected ? 'selected' : undefined}>
                <th scope="row">
                  {track ? (
                    <button
                      type="button"
                      className="rl-link"
                      aria-pressed={selected}
                      title={title + ' · ' + (local ?? label)}
                      onClick={() => select(selected ? '' : key)}
                    >
                      {name(p)}
                    </button>
                  ) : (
                    <a href={ppeg[kind]} title={title}>
                      {name(p)}
                    </a>
                  )}
                  {ballot && p.alliance && <small>Member of {p.alliance}</small>}
                  {!ballot && p.role && <small className="office-mobile">{role}</small>}
                  {selected && (
                    <small className="office-code">
                      <a href={ppeg.definition + 10}>
                        {key}
                        {p.family != null ? ' · ' + partyFamilies[p.family] : ''}
                      </a>
                      {local && local !== name(p) && <> · {local}</>}
                    </small>
                  )}
                </th>
                {raw && (
                  <td className="rl-num office-count">
                    {p.votes == null ? (
                      '—'
                    ) : (
                      <a title={title} href={ppeg.votes + 10}>
                        {count(p.votes)}
                      </a>
                    )}
                  </td>
                )}
                {!roster && (
                  <td className="rl-num">
                    {p.vote == null ? (
                      '—'
                    ) : (
                      <a
                        title={voteTitle}
                        href={p.estimate ? (ballot ? ppeg.votes + 10 : ppeg.definition + 12) : voteBook}
                      >
                        {p.estimate ? '≈' : ''}
                        {percentage(p.vote)}
                        {p.votes != null && <small className="office-mobile">{count(p.votes)}</small>}
                      </a>
                    )}
                  </td>
                )}
                {!roster && (
                  <td className="rl-num">
                    {p.seats == null ? (
                      '—'
                    ) : (
                      <a
                        title={title + ' · ' + share(p.seats, poll.seats) + ' of seats'}
                        href={ballot ? voteBook : ppeg.definition + 13}
                      >
                        <b>{count(p.seats)}</b>
                      </a>
                    )}
                  </td>
                )}
                {band && (
                  <td className="office-pair political-band">
                    <span
                      className="political-bars"
                      role="img"
                      aria-label={
                        (p.seats != null ? share(p.seats, poll.seats) : 'Unknown') +
                        ' seats · ' +
                        (p.posts != null ? share(p.posts, cabinet!.posts!) : 'Unknown') +
                        ' posts'
                      }
                    >
                      {p.seats != null && <i style={{ width: (100 * p.seats) / poll.seats + '%' }} />}
                      {p.posts != null && <b style={{ width: (100 * p.posts) / cabinet!.posts! + '%' }} />}
                    </span>
                  </td>
                )}
                {posts && (
                  <td className="rl-num">
                    {p.posts == null ? (
                      '—'
                    ) : (
                      <a title={title + ' · ' + share(p.posts, cabinet!.posts!) + ' of posts'} href={postBook}>
                        {count(p.posts)}
                      </a>
                    )}
                  </td>
                )}
                {!ballot && (
                  <td className={'office-role ' + (p.role ?? '')}>
                    {p.role ? (
                      <a title={title} href={postBook}>
                        {role}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
function CountryNote({ id, poll, cabinet }: { id: string; poll: ParliamentaryPoll; cabinet?: Cabinet }) {
  if (id === 'SWE' && cabinet?.date === '2022-10-18')
    return (
      <p className="office-note">
        <a href="https://www.val.se/english/election-results/elections-to-the-riksdag-and-regional-and-municipal-councils/election-results-2022">
          68 Moderates + 19 Christian Democrats + 16 Liberals
        </a>
        {' · '}
        <a href="https://www.government.se/speeches/2022/10/statement-of-government-policy/">
          73 Sweden Democrats supported the government from outside.
        </a>{' '}
        <a href="https://www.riksdagen.se/en/news/articles/2022/oct/17/ulf-kristersson-approved-as-prime-minister_cms40110c18-74aa-4e0b-a28e-19df166633dben/">
          On 17 October the Riksdag approved Kristersson by 176 to 173.
        </a>
      </p>
    )
  if (id === 'FRA' && poll.date === '2024-06-30')
    return (
      <p className="office-note">
        <a href="https://www.archives-resultats-elections.interieur.gouv.fr/resultats/legislatives2024/ensemble_geographique/">
          Interior Ministry candidate labels · Ensemble 150 seats, Union de la gauche 178.
        </a>{' '}
        <a href={ppeg.combined}>PPEG blocs · Ensemble 159, New Popular Front 180.</a>
      </p>
    )
  if (id === 'DEU' && poll.date === '2025-02-23')
    return (
      <p className="office-note">
        <a href="https://www.bundeswahlleiterin.de/en/bundestagswahlen/2025/ergebnisse/bund-99.html">
          CDU 164 + CSU 44
        </a>{' '}
        · PPEG groups both parties under DE36.
      </p>
    )
  if (id === 'IND' && poll.date === '2024-06-01')
    return (
      <p className="office-note">
        <a href="https://www.presidentofindia.gov.in/press_releases/press-communique-13">
          BJP-led National Democratic Alliance
        </a>{' '}
        · <a href={ppeg.combined}>293 seats as an alliance</a> ·{' '}
        <a href="/societies/politics/?country=IND#india">240 for the BJP alone →</a>
      </p>
    )
  if (id === 'CHE')
    return (
      <p className="office-note">
        <a href="https://www.admin.ch/en/federal-council-election-procedure">
          The Federal Assembly elects a president from the seven councillors each year.
        </a>{' '}
        <a href="/societies/politics/?country=CHE#swiss">Cantons and Council →</a>
      </p>
    )
  if (id === 'DNK' && poll.seats === 175)
    return (
      <p className="office-note">
        PPEG counts 175 seats.{' '}
        <a href="https://www.ft.dk/dokumenter/bestil-publikationer/publikationer/mingrundlov/min-grundlov/kapitel-4/paragraf-28">
          The Faroe Islands and Greenland elect two more each.
        </a>
      </p>
    )
  if (id === 'GEO' && cabinet?.date === '2024-11-28')
    return (
      <p className="office-note">
        <a href={ppeg.combined}>Combined file · Georgian Dream listed as support.</a>{' '}
        <a href={ppeg.government}>Cabinet file · Georgian Dream leads, People’s Power supports.</a> The files disagree.
      </p>
    )
  return null
}

function OfficeTotal({ cabinet, poll }: { cabinet: Cabinet; poll: ParliamentaryPoll }) {
  const support = supportSeats(cabinet)
  const reported = cabinet.parties.some((p) => p.role === 'support')
  const seats = officeSeats(cabinet)
  return (
    <>
      <p className="office-total">
        <a href={ppeg.definition + 8}>
          <strong>{cabinet.leader}</strong> · {dateLabel(cabinet.date)}
        </a>
        {cabinet.seats != null && (
          <a href={ppeg.definition + 13}>
            Government <b>{total(cabinet.seats)}</b> / {count(poll.seats)} seats
          </a>
        )}
        {reported && (
          <a href={ppeg.definition + 11}>
            Support <b>{total(support)}</b> {support === 1 ? 'seat' : 'seats'}
          </a>
        )}
        {cabinet.posts != null ? (
          <a href={ppeg.definition + 11}>
            <b>{count(cabinet.posts)}</b> ministerial posts
          </a>
        ) : (
          <a href={ppeg.definition + 7}>{cabinetKinds[cabinet.kind]} · post count unavailable</a>
        )}
      </p>
      {cabinet.adjusted && (
        <p className="rl-smallsub">
          <a href={ppeg.government}>{seatNotes[cabinet.adjusted]}</a>
          {seats !== cabinet.seats && <> Election rows sum to {count(seats)} seats for the government groups.</>}
        </p>
      )}
      {cabinet.alternateSeats != null && (
        <p className="rl-smallsub">
          The sources disagree on government seats ·{' '}
          <a href={ppeg.government}>Cabinet register {total(cabinet.seats)}</a>
          {' · '}
          <a href={ppeg.combined}>Combined file {total(cabinet.alternateSeats)}</a>
        </p>
      )}
    </>
  )
}

function Sources({ entry, book, code }: { entry: ElectionRecord; book: CoalitionBook; code: string }) {
  const { cabinet } = entry
  const party = code && affiliation({ entry, labels: book.labels, code })
  const table = cabinet ? 'combined' : 'parliament'
  return (
    <details className="rl-disclosure">
      <summary>Definitions, dates and source rows</summary>
      <dl>
        {cabinet && (
          <>
            <dt>Cabinet</dt>
            <dd>
              <a href={ppeg.definition + 9}>{cabinetKinds[cabinet.kind]}</a> · {cabinetEnds[cabinet.ended]}. PPEG can
              count an electoral alliance as one party. Its <a href={ppeg.definition + 8}>start date</a> can be
              appointment, swearing-in or confirmation.
            </dd>
          </>
        )}
        <dt>Votes</dt>
        <dd>
          <a href={ppeg.votes + 6}>Lower or sole chamber</a> · first round in two-round systems, list vote in mixed
          proportional systems, first preferences under transferable voting. PPEG{' '}
          <a href={ppeg.votes + 11}>weights tiers by seats</a> when it combines two tallies. The{' '}
          <a href={ppeg.votes + 10}>≈ symbol</a> marks estimated allocations of alliance votes. Absolute counts appear
          only for matching, reconciled, single-tier returns.
        </dd>
        <dt>Seats</dt>
        <dd>
          Each party keeps its election result. The <a href={ppeg.definition + 13}>government total</a> can reflect
          later changes in affiliation. A majority of seats does not establish how members voted.
        </dd>
        <dt>Roles</dt>
        <dd>
          <a href={ppeg.definition + 11}>Support</a> records agreements PPEG identified outside the governing coalition.
          Coverage varies. A dash in that column means no role recorded. Posts count heads of ministries. In some
          single-party cabinets PPEG assigns all posts to the leading party when affiliations are missing. Later
          reshuffles are less completely covered than first cabinets.
        </dd>
        <dt>Party codes</dt>
        <dd>
          <a href={ppeg.definition + 10}>Manifesto Project families</a> use PPEG’s labels at that date. A code can
          change names. Alliance and member codes stay separate. Generic residual groups have no timeline.
        </dd>
        <dt>Source files</dt>
        <dd>
          <a href={ppeg.doi}>Krause, Döring, Stoppe &amp; WZB Berlin · PPEG 2025v1</a> · CC0.{' '}
          <a href={ppeg.parliament}>Parliament</a> · <a href={ppeg.government}>Cabinet</a> ·{' '}
          <a href={ppeg.combined}>Combined</a> · CSV in ZIP, header row 1.
          {party && (
            <>
              {' '}
              <a href={ppeg[table]}>
                {code} · {table} row {count(party.row)}
              </a>
              .
            </>
          )}
        </dd>
      </dl>
    </details>
  )
}

function Recorded({
  id,
  name,
  book,
  elections,
}: {
  id: string
  name: string
  book: CoalitionBook
  elections: Election[]
}) {
  const entries = useMemo(() => cabinetHistory(book), [book])
  const catalog = useMemo(() => partyCatalog(book), [book])
  const [index, focus] = useState(() => cabinetPosition({ entries, poll: param('poll'), cabinet: param('cabinet') }))
  const [code, track] = useState(() => (catalog.has(param('caucus')) ? param('caucus') : ''))
  const entry = entries[index],
    { poll, cabinet } = entry
  const linked = elections.find((election) => ballotMatches({ election, poll }))
  const pick = (next: number) => {
    const row = entries[next]
    if (!row) return
    focus(next)
    update({ poll: row.cabinet ? null : row.poll.date, cabinet: row.cabinet?.date ?? null, caucus: code || null })
  }
  const select = (value: string) => {
    track(value)
    update({ caucus: value || null })
  }
  const common = { book, entry, code, select }
  const valid = poll.valid
  const start = book.polls.at(-1)!.date.slice(0, 4)
  const end = recordDate(entries.at(-1)!).slice(0, 4)
  const estimated = (cabinet?.parties ?? poll.parties).some((r) => r.estimate)
  const returnQuery = new URLSearchParams({ country: id })
  if (cabinet) returnQuery.set('cabinet', cabinet.date)
  else returnQuery.set('poll', poll.date)
  if (code) returnQuery.set('caucus', code)
  if (linked) returnQuery.set('ballot', linked.key)
  return (
    <section id="coalitions" className="office">
      <div className="rl-heading">
        <h2>{name} · From votes to office</h2>
        <div className="rl-options office-select">
          <label>
            Election
            <select
              aria-label="PPEG parliamentary election"
              value={poll.date}
              onChange={(e) => pick(cabinetPosition({ entries, poll: e.target.value, cabinet: '' }))}
            >
              {book.polls.map((p) => (
                <option key={p.date} value={p.date}>
                  {dateLabel(p.date)}
                </option>
              ))}
            </select>
          </label>
          {cabinet && (
            <label>
              Cabinet
              <select
                aria-label="Cabinet start after election"
                value={cabinet.date}
                onChange={(e) => pick(cabinetPosition({ entries, poll: poll.date, cabinet: e.target.value }))}
              >
                {poll.cabinets.map((c) => (
                  <option key={c.date} value={c.date}>
                    {dateLabel(c.date) + ' · ' + c.leader}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>
      <p className="sub">
        <a href={ppeg.site}>PPEG 2025v1</a> · {start}–{end} archive · {book.polls.length} elections ·{' '}
        {entries.filter((e) => !!e.cabinet).length} cabinet starts
        {linked && (
          <>
            {' · '}
            <a href={'/societies/politics/?' + returnQuery.toString() + '#ballot'}>IPU result for this election ↑</a>
          </>
        )}
      </p>
      <SeriesChart {...{ book, entries, index, pick, catalog, code, select }} />
      {cabinet ? (
        <OfficeTotal poll={poll} cabinet={cabinet} />
      ) : (
        <p className="office-total">No cabinet linked to this election in PPEG 2025v1.</p>
      )}
      <CountryNote id={id} poll={poll} cabinet={cabinet} />
      <p className="rl-smallsub">
        {cabinet?.posts != null && (
          <>
            <span className="office-key">
              <span className="political-vote">Seat share</span>
              {' · '}
              <span className="political-seat">Post share</span>
              {' · '}
            </span>
          </>
        )}
        <a href={ppeg.votes + 6}>
          {poll.tiers
            ? 'Two electoral tiers'
            : id === 'FRA' && poll.date >= '2022'
              ? 'First-round votes'
              : 'Parliamentary vote'}{' '}
          · {total(poll.seats)} seats
        </a>
        {estimated && (
          <>
            {' · '}
            <a href={ppeg.votes + 10}>≈ estimated</a>
          </>
        )}
        {' · '}Select a party to trace it
      </p>
      <Rows key={recordDate(entry)} {...common} kind={cabinet ? 'combined' : 'parliament'} />
      {cabinet?.register && (
        <details className="rl-disclosure" key={'roster' + cabinet.date}>
          <summary>
            Cabinet register · {cabinet.register.length} {cabinet.register.length === 1 ? 'entry' : 'entries'} before
            grouping
          </summary>
          <p>
            Separate <a href={ppeg.government}>government file</a> · party groupings or post counts differ from the
            combined table.
          </p>
          <Rows {...common} kind="government" />
        </details>
      )}
      {cabinet && (
        <details className="rl-disclosure" key={'poll' + poll.date}>
          <summary>
            Original election rows · {dateLabel(poll.date)}
            {valid ? ' · ' + count(valid) + ' valid votes' : ''}
          </summary>
          <p>
            <a href={ppeg.parliament}>Parliamentary file</a> · election groupings before the{' '}
            <a href={ppeg.definition + 6}>cabinet match</a>.
          </p>
          <Rows {...common} kind="parliament" />
        </details>
      )}
      <Sources entry={entry} book={book} code={code} />
    </section>
  )
}

export default function Coalitions(props: { id: string; name: string; book: CoalitionBook; elections: Election[] }) {
  if (!props.book.polls.length)
    return (
      <p id="coalitions" className="rl-smallsub">
        {props.name} is outside the <a href={ppeg.site}>73-country PPEG archive</a>. See{' '}
        <a href={coalitionHref({ id: 'SWE', cabinet: '2022-10-18' })}>Sweden’s support agreement</a> or{' '}
        <a href={coalitionHref({ id: 'FRA', cabinet: '2025-10-10' })}>France’s cabinet changes</a>.
      </p>
    )
  return <Recorded key={props.id} {...props} />
}
