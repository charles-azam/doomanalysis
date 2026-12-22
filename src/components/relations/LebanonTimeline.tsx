import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { published } from '../../model/atlas-sections.ts'
import { periods, references, type Period, type Citation } from '../../data/atlas/relations/lebanon-history.ts'
import {
  activeYears,
  forActor,
  haririPositions,
  includesYear,
  namedParticipant,
  nearestObservation,
  nextActive,
  opponentSupport,
  timelineRows,
  years,
  type LebanonBook,
  type Relationship,
} from '../../model/relations/lebanon.ts'
import { ucdp, archiveHref } from '../../model/relations/conflict.ts'
import { governments } from '../../model/relations/lebanon-links.ts'
import { eventHref } from '../../model/relations/incidents.ts'
import { censusSeries } from '../../model/society/population.ts'
import { useRanking } from '../useRanking.tsx'
import { YearPicker } from './Common.tsx'
import { count, compact } from './hooks.ts'

type Context = { data: LebanonBook; year: number; chooseYear: (value: number) => void }
type Focus = Context & { period: Period; actor: string; chooseActor: (value: string) => void }

export function Cite({ source }: { source: Citation }) {
  return (
    <a target="_blank" rel="noreferrer" href={source.href}>
      {source.label}
    </a>
  )
}
function span(period: Period) {
  return period.first + '–' + String(period.last).slice(period.first < 2000 && period.last >= 2000 ? 0 : 2)
}

// Aligned columns share one year. Missing series never fall to the baseline.
export function TimeStrips({ data, year, chooseYear, period }: { period: Period } & Context) {
  const [over, setOver] = useState<number>()
  const at = over ?? year
  const pop = years.map((y) => data.population[y])
  const fatalities = years.map((y) => data.deaths.LBN[y]?.[0])
  const ticks = [1975, 1985, 1995, 2005, 2015, 2026]
  const position = (y: number) => ((y - years[0] + 0.5) / years.length) * 100 + '%'
  const getYear = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return years[
      Math.max(0, Math.min(years.length - 1, Math.floor((years.length * (e.clientX - rect.left)) / rect.width)))
    ]
  }
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const value = (
      {
        ArrowLeft: year - 1,
        ArrowDown: year - 1,
        ArrowUp: year + 1,
        ArrowRight: year + 1,
        Home: years[0],
        End: years.at(-1),
        PageDown: year - 5,
        PageUp: year + 5,
      } as Record<string, number>
    )[e.key]
    if (!value) return
    e.preventDefault()
    setOver(undefined)
    chooseYear(Math.max(years[0], Math.min(years.at(-1)!, value)))
  }
  const rows = [
    { name: 'Residents', values: pop, source: censusSeries, range: '1 July · UN', empty: 'Through 2023' },
    { name: 'Direct deaths', values: fatalities, source: ucdp.deaths, range: 'UCDP', empty: '1989–2025' },
  ]
  const datum = (v?: number) => (v === undefined ? '—' : count(v))
  return (
    <div className="lb-time">
      <div className="lb-readings">
        {rows.map(({ name, values, source, empty, range }) => {
          const n = values[at - years[0]]
          const fatalities = data.deaths.LBN[at]
          return (
            <div key={name}>
              <small>
                {name} · {at}
              </small>
              <strong>
                <a href={source} title={range}>
                  {datum(n)}
                </a>
              </strong>
              <small>
                {n === undefined
                  ? empty
                  : range === 'UCDP' && fatalities[1] !== fatalities[2]
                    ? count(fatalities[1]) + '–' + count(fatalities[2])
                    : range}
              </small>
            </div>
          )
        })}
      </div>
      <div
        className="lb-series"
        role="slider"
        aria-label="Lebanon, year of observation"
        aria-valuemin={years[0]}
        aria-valuemax={years.at(-1)}
        aria-valuenow={year}
        aria-valuetext={
          year + ', residents ' + datum(data.population[year]) + ', deaths ' + datum(data.deaths.LBN[year]?.[0])
        }
        tabIndex={0}
        onKeyDown={key}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          setOver(undefined)
          chooseYear(getYear(e))
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) chooseYear(getYear(e))
          else if (e.pointerType !== 'touch') setOver(getYear(e))
        }}
        onPointerLeave={() => setOver(undefined)}
        onBlur={() => setOver(undefined)}
        onLostPointerCapture={() => setOver(undefined)}
      >
        {rows.map(({ name, values }) => {
          const high = Math.max(...values.filter(Number.isFinite))
          return (
            <div className="lb-bars" aria-hidden="true" key={name}>
              {values.map((v, i) => (
                <div
                  key={years[i]}
                  className={
                    (v == null ? 'lb-blank ' : '') +
                    (includesYear(period, years[i]) ? 'lb-in ' : '') +
                    (years[i] === at ? 'lb-at' : '')
                  }
                >
                  {v != null && <i style={{ height: (100 * v) / high + '%', minHeight: v ? '1.5px' : '0px' }} />}
                </div>
              ))}
              <small>{compact(high)}</small>
              <small>0</small>
            </div>
          )
        })}
        <div className="lb-years" aria-hidden="true">
          {ticks.map((t) => (
            <small key={t} style={{ left: position(t) }}>
              {t}
            </small>
          ))}
        </div>
      </div>
    </div>
  )
}
function Ties({ rows, actor, chooseActor, data, year, chooseYear, period }: Focus & { rows: Relationship[] }) {
  const rank = useRanking('chronology')
  const ordered = rank.sort(rows, {
    date: (r) => rows.indexOf(r),
    kind: (r) => r.kind,
    from: (r) => data.names[r.from],
    to: (r) => data.names[r.to],
  })
  const linking = (id: string) => (
    <button
      type="button"
      className="lb-person"
      aria-pressed={actor === id}
      onClick={() => chooseActor(actor === id ? '' : id)}
    >
      {data.names[id]}
    </button>
  )
  const shown = timelineRows(ordered)
  const positions = shown.some((r) => r.entry.roster === 'hariri') ? haririPositions(data.ties.election) : null
  function participants(row: Relationship) {
    const roster = row.participants
    if (!roster?.length) return null
    const names = (
      <dl className="lb-offices">
        {roster.map((p) => (
          <div key={'person' in p ? p.person : p.name}>
            <dt>{'person' in p ? linking(p.person) : p.name}</dt>
            <dd>
              {p.role}
              {p.party && <> · {linking(p.party)}</>}
            </dd>
          </div>
        ))}
      </dl>
    )
    if (roster.length < 3) return names
    return (
      <details className="lb-delegates" open={!!namedParticipant({ actor, row })}>
        <summary>{roster.length} participants and their offices</summary>
        {names}
      </details>
    )
  }
  return (
    <div className="lb-list">
      <div className="lb-grid lb-columns">
        <span>{rank.heading('date', 'Date')}</span>
        <span>
          {rank.heading('from', 'Actor', true)} · {rank.heading('to', 'Other party', true)}
        </span>
        <span>{rank.heading('kind', 'Relationship', true)} &amp; source</span>
      </div>
      {shown.map(({ entry: r, actors: from }, i) => {
        const detail = r.details
        const impact = detail?.find((d) => d.year === year)
        const present = activeYears(r).includes(year)
        return (
          <div
            className={'lb-grid lb-relation' + (present ? ' lb-current' : '')}
            key={[r.year, r.from, r.to, r.kind, i].join('-')}
          >
            <div className="lb-when">
              {r.via === 'dyad' && r.observed && r.observed.length > 1 ? (
                <span className="lb-estimates">
                  {r.observed.map((y) => (
                    <button
                      key={y}
                      type="button"
                      className="rl-link"
                      aria-pressed={year === y}
                      onClick={() => chooseYear(y)}
                    >
                      {y}
                    </button>
                  ))}
                </span>
              ) : !r.details && !r.support ? (
                <button
                  type="button"
                  className="rl-link"
                  title={'Show observations in ' + r.year}
                  onClick={() => chooseYear(r.year)}
                >
                  {r.date}
                </button>
              ) : (
                r.date
              )}
            </div>
            <div className={'lb-names' + (from.length > 1 ? ' lb-roster' : '')}>
              <span>
                {from.map((key, i) => (
                  <span key={key}>
                    {i ? ', ' : ''}
                    {linking(key)}
                  </span>
                ))}
              </span>
              <span className="lb-arrow" aria-label={r.directed ? 'to' : 'and'}>
                {r.directed ? '→' : '—'}
              </span>
              {linking(r.to)}
            </div>
            <div className="lb-notes">
              <strong>{r.kind}</strong>
              {r.caution && <strong className="lb-caution"> · {r.caution}</strong>}
              {' · '}
              {r.note} {r.against && <>· against {linking(r.against)} </>}
              {detail && (
                <span className="lb-estimates">
                  {detail.map((d) => (
                    <span key={d.year}>
                      <button
                        type="button"
                        className="rl-link"
                        aria-pressed={year === d.year}
                        title={'Low ' + count(d.low) + ' · high ' + count(d.high)}
                        onClick={() => chooseYear(d.year)}
                      >
                        {d.year} · {count(d.best)}
                      </button>
                      {detail.length === 1 && d.low !== d.high && (
                        <small>
                          {' '}
                          ({count(d.low)}–{count(d.high)})
                        </small>
                      )}
                    </span>
                  ))}
                  {impact && detail.length > 1 && impact.low !== impact.high && (
                    <small>
                      {impact.year} · bounds {count(impact.low)}–{count(impact.high)}
                    </small>
                  )}
                </span>
              )}
              {r.support && (
                <span className="lb-estimates">
                  {r.support.map((row) => (
                    <span key={row.id}>
                      <button
                        type="button"
                        className="rl-link"
                        aria-pressed={year === row.year}
                        onClick={() => chooseYear(row.year)}
                      >
                        {row.year}
                      </button>
                      {' · '}
                      <small>
                        <a
                          href={
                            published.includes('conflict')
                              ? archiveHref({ id: row.country, year: row.year, support: row.id })
                              : r.source.href
                          }
                          title={'UCDP record ' + row.id + ' · ' + row.country + ' archive'}
                        >
                          ID {row.id}
                        </a>
                      </small>
                    </span>
                  ))}
                </span>
              )}
              <small>
                <Cite source={r.support ? { href: r.source.href, label: 'UCDP · External Support' } : r.source} />
                {r.event && (
                  <>
                    {' '}
                    ·{' '}
                    <a href={eventHref({ id: 'LBN', year: r.year, event: r.event, study: true, actor: r.from })}>
                      GED ID {r.event} →
                    </a>
                  </>
                )}
                {r.eventPair && (
                  <>
                    {' · '}
                    <a
                      href={eventHref({
                        id: 'LBN',
                        year: impact?.year ?? r.year,
                        eventPair: r.eventPair,
                        study: true,
                        actor,
                      })}
                    >
                      Dated records · {impact?.year ?? r.year} →
                    </a>
                  </>
                )}
                {r.also && (
                  <>
                    {' '}
                    · <Cite source={r.also} />
                  </>
                )}
                {published.includes('conflict') && r.source.href.startsWith('https://www.peaceagreements.org/') && (
                  <>
                    {' '}
                    ·{' '}
                    <a href={'/societies/conflict/?country=LBN&measure=peace&year=' + r.year + '#peacemaking'}>
                      Agreements · {r.year} →
                    </a>
                  </>
                )}
                {published.includes('politics') && r.roster === 'hariri' && (
                  <>
                    {' '}
                    ·{' '}
                    <a href="/societies/politics/?country=LBN&ballot=LB-LC01-E20180506#ballot">
                      2018 parliamentary blocs →
                    </a>
                  </>
                )}
                {r.kind === 'Electoral alliance' && (
                  <>
                    {' '}
                    ·{' '}
                    <a href={'/societies/lebanon/?actor=' + r.from + '&year=' + r.year + '#electoral-alliances'}>
                      Shared lists →
                    </a>
                  </>
                )}
              </small>
              {r.roster === 'hariri' && positions?.source && (
                <div className="lb-handover">
                  <a href="/societies/lebanon/?year=2019&actor=hassan#history">
                    December · {positions.backing.length} backed Diab, {positions.opposition.length} declared opposition
                    →
                  </a>{' '}
                  <small>
                    <Cite source={positions.source} />
                  </small>
                </div>
              )}
              {participants(r)}
              {r.views && (
                <div className="lb-views">
                  {r.views.map((v) => (
                    <div key={v.name}>
                      <b>{v.name}</b> {v.text}{' '}
                      <small>
                        <Cite source={v.source} />
                      </small>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      })}
      {!rows.length && <p className="sub">No matching relationship in the {span(period)} chronology.</p>}
    </div>
  )
}
function Evidence({ rows, ...props }: Focus & { rows: Relationship[] }) {
  const has = rows.some((r) => r.via)
  const archive = rows.filter((r) => r.via)
  const events = rows.filter((r) => !r.via)
  const show = props.actor || !events.length
  const against = opponentSupport({ actor: props.actor, rows: props.data.ties[props.period.id] })
  return (
    <>
      {events.length > 0 && <Ties {...props} rows={events} />}
      {has && (
        <details className="rl-disclosure lb-archive" key={props.period.id + '-' + props.actor} open={!!show}>
          <summary>
            UCDP · Fighting and external support ({archive.length} {archive.length === 1 ? 'record' : 'records'})
          </summary>
          <Ties {...props} rows={archive} />
          <p className="rl-smallsub">
            <a href={ucdp.dyadBook}>1975–88 · state conflict pairs</a> ·{' '}
            <a href={ucdp.eventBook}>1989–2025 · direct deaths in Lebanon</a> ·{' '}
            <a href={ucdp.supportBook}>1975–2017 · external support</a>. A pair can appear in the chronology and the
            conflict archive.
          </p>
        </details>
      )}
      {against.length > 0 && (
        <details className="rl-disclosure lb-archive" key={'against-' + props.period.id + '-' + props.actor}>
          <summary>Support to this actor’s opponents ({against.length})</summary>
          <Ties {...props} rows={against} />
        </details>
      )}
    </>
  )
}
export function LebanonTimeline(props: Focus) {
  const { data, period, actor, chooseActor, chooseYear, year } = props
  const rows = forActor({ actor, rows: data.ties[period.id] })
  const nearest = nextActive({ actor, period, ties: data.ties })
  const names = Object.entries(data.names).sort((a, b) => a[1].localeCompare(b[1]))
  const conflictYear = year >= 1989 && year <= 2025
  const actorId = data.actorIds[actor]
  const government = governments[actor]
  const periodYear = (p: Period) => nearestObservation({ actor, rows: data.ties[p.id], year: p.snapshot })
  return (
    <section id="history">
      <div className="rl-heading">
        <h2>War and political alliances</h2>
        <div className="rl-options lb-filters">
          <select
            aria-label="Organization, officeholder or government"
            value={actor}
            onChange={(e) => chooseActor(e.target.value)}
          >
            <option value="">All actors</option>
            {names.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <YearPicker year={year} years={years} pick={chooseYear} label="Year of observation" />
        </div>
      </div>
      <p className="sub lb-toplinks">
        Selected records · 1975–2026 <a href="#districts">Parliament by district</a> <a href="#residents">Residents</a>{' '}
        <a href="#switzerland">Switzerland</a>
      </p>
      <div className="lb-periods" role="group" aria-label="Period">
        {periods.map((p) => {
          const matches = timelineRows(forActor({ actor, rows: data.ties[p.id] })).length
          return (
            <button
              type="button"
              key={p.id}
              aria-pressed={period.id === p.id}
              className={matches ? '' : 'lb-quiet'}
              onClick={() => chooseYear(periodYear(p))}
            >
              <small>{span(p)}</small>
              <b>{p.short}</b>
              {actor && <small>{matches || '—'}</small>}
            </button>
          )
        })}
      </div>
      <div className="lb-summary" aria-live="polite">
        {period.headline}{' '}
        <small>
          <Cite source={period.source} />
        </small>
      </div>
      <TimeStrips data={data} year={year} period={period} chooseYear={chooseYear} />
      <div className="lb-caption">
        <span>
          {actor && (
            <>
              <b>Both charts cover all of Lebanon.</b>{' '}
            </>
          )}
          Separate scales · Hatching marks gaps · <a href={ucdp.deathBook}>UCDP begins in 1989</a>
        </span>
        {published.includes('conflict') && year <= 2025 && (
          <a href={'/societies/conflict/?country=LBN&records=' + year + (conflictYear ? '&year=' + year : '#records')}>
            {year} · {conflictYear ? 'Violence in Lebanon' : 'Conflict records'} →
          </a>
        )}
      </div>
      <div className="rl-heading lb-ties-head">
        <h3>
          {actor ? data.names[actor] : 'Organizations and governments'} · {span(period)}
        </h3>
        {actor ? (
          <div className="rl-options">
            {actorId === 4185 ? (
              <a href={ucdp.support}>ESD provider 4185 · ID 10247</a>
            ) : actorId === 6866 ? (
              <a href={references.actorNames}>UCDP coalition 6866</a>
            ) : (
              actorId && <a href={ucdp.actor + actorId}>UCDP actor {actorId}</a>
            )}
            {published.includes('relations') && government && rows.some((r) => activeYears(r).includes(year)) && (
              <a href={'/societies/relations/?country=LBN&partner=' + government + '&year=' + year}>
                LBN · {government} in {year} →
              </a>
            )}
            <button type="button" className="rl-link" onClick={() => chooseActor('')}>
              All actors
            </button>
          </div>
        ) : (
          <small>Choose a name to follow its ties</small>
        )}
      </div>
      {rows.length ? (
        <Evidence {...props} rows={rows} />
      ) : (
        <p className="sub">
          No matching relationship for this actor in the {span(period)} chronology.{' '}
          {actorId != null && data.eventYears.includes(year) && (
            <>
              <a href="#incidents">Event records · {year} ↓</a>
              {' · '}
            </>
          )}
          <button className="rl-link" type="button" onClick={() => chooseYear(periodYear(nearest))}>
            Nearest period in the chronology · {span(nearest)} →
          </button>
        </p>
      )}
      <details className="rl-disclosure">
        <summary>Selection, dates and source limits</summary>
        <p>
          Each period combines documented events with separate Uppsala Conflict Data Program (UCDP) records. A blank
          period means we have no matching entry here. The selected year sets the two national charts. An arrow runs
          from an actor to its counterpart, meeting or cabinet.
        </p>
        <p>
          Sources distinguish the Phalangist militia from Kataeb as an electoral party, the Lebanese Forces militia from
          the later party and Michel Aoun from forces under his command. A shared cabinet establishes membership only.
          Support for a nominee and a vote of confidence in a cabinet are separate decisions.
        </p>
        <p>
          <a href="https://www.peaceagreements.org/agreements/729/">PA-X</a> lists organizations at Doha. The{' '}
          <a href="https://digitallibrary.un.org/record/639813/files/S_2008_654-EN.pdf#page=7">UN</a> names leaders and
          their offices at the September talks. The actor filter includes only roles the source identifies. Attending
          the same talks says nothing about a bilateral alliance.
        </p>
        <p>
          <a href="https://www.peaceagreements.org/">PA-X</a> · Bell and Badanjak (2019), Bell et al. (2026). Professor
          Christine Bell conceived the database. © University of Edinburgh, copyright and database rights. Selected
          roles adapted under <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>
          {' · '}
          <a href="https://www.peaceagreements.org/media/documents/Terms_of_Use.pdf">Terms</a>.
        </p>
        <p>
          <a href={ucdp.dyad}>State conflict pairs</a> cover active years before the event series. From 1989 the{' '}
          <a href={ucdp.events}>event file</a> supplies named opponents and direct deaths by location, including
          combatants and civilians. The archive leaves out civilian targets, unnamed insurgents and broad population
          labels. The national chart includes all three forms of organized violence.
        </p>
        <p>
          <a href={ucdp.support}>External Support 18.1</a> covers government conflicts in Lebanon and the
          Israel–Hezbollah conflict over southern Lebanon. Each line gives the provider, recipient and opposing party.
          UCDP marks each record as confirmed. The 2006 deployment reported under ID 8638 is disputed. The actor filter
          counts the provider and recipient. A separate list shows support to the selected actor’s opponents.
        </p>
        <p>
          The <a href={references.actorNames}>UCDP register</a> places the Lebanese National Movement and National
          Salvation Front under code 237. The early movement has a separate entry in the chronology.
          <a href={references.groupNames}> Jabhat al-Nusra changed its name in July 2016</a> and joined other factions
          to form HTS in January 2017. UCDP uses the later HTS name for a 2014 support record. Coalition 6866 covers HTS
          and Saraya Ahl al-Sham together. Code 4185 comes from the support file.
        </p>
        <p>
          <a href={ucdp.source}>UCDP 26.1</a> · Adapted under{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Sundberg &amp; Melander (2013), Davies,
          Pettersson &amp; Öberg (2026), Harbom, Melander &amp; Wallensteen (2008), Meier, Karlén, Pettersson &amp;
          Croicu (2022).
        </p>
      </details>
    </section>
  )
}
