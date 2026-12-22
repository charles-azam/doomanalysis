import { useMemo, useState, type PointerEvent } from 'react'
import { published } from '../../model/atlas-sections.ts'
import { regionalSources } from '../../data/atlas/society/regional.ts'
import { type LocalReading, type RegionalSheet } from '../../model/society/regions.ts'
import { cantonSurveyLink } from '../../model/society/regionalLinks.ts'
import { dateLabel } from '../../model/relations/alliances.ts'
import {
  agreement,
  cantons,
  cantonsByRegion,
  decision,
  groups,
  legalTypes,
  partyRows,
  paths,
  proposalTitle,
  referendumScale,
  result,
  selection,
  swissSources as src,
  swissvotesLink,
  voteSource,
  type Decision,
  type Proposal,
  type Rule,
  type SwissBook,
} from '../../model/relations/switzerland.ts'
import { useRanking } from '../useRanking.tsx'
import RegionalMap from '../society/RegionalMap.tsx'
import { Loading } from './Common.tsx'
import { count, decimal, strip, update, useFile } from './hooks.ts'
import '../society/regions.css'
import './switzerland.css'

const pct = (v?: number | null) => (v == null ? '—' : decimal(v, 2) + '%')
const qty = (n?: number | null) => (n == null ? '—' : count(n))
const votes = (n: number) => (n % 1 === 0 ? String(n) : (Math.floor(n) || '') + '½')
const date = (v: Proposal) => dateLabel(v.date)
const why = (d: Decision) =>
  d.annulled ? 'Annulled' : (d.passed ? 'Approved' : 'Rejected') + (d.vote.provisional ? ' · provisional' : '')
const plot = { x: 34, y: 18, w: 303, h: 190 }
const x = (d: Decision) => plot.x + (d.home.share * plot.w) / 100
const y = (d: Decision) => plot.y + plot.h - (d.share * plot.h) / 100
const featured = [6360, 5670, 5800, 6650, 3880, 2240, 1910, 2880, 4850, 3380]
const mapScale = referendumScale()
const tests = ['popular', 'regional']
const actorLabel = (v: string) => groups[v].split(' · ')[0]
const links: Record<number, string> = {
  1910: src.women,
  2240: src.women,
  2880: src.jura,
  3470: src.rules,
  3880: src.europe,
  5670: src.families,
  5800: src.migration,
  5960: src.court,
  6360: src.company,
}
function Scatter({
  all,
  selected,
  preview,
  inspect,
  pick,
}: {
  all: Decision[]
  selected: Decision
  preview?: Decision
  inspect: (d?: Decision) => void
  pick: (d: Decision) => void
}) {
  const points = useMemo(() => all.filter((d) => d.vote.cantonRule), [all])
  const focus = preview ?? selected
  function closest(e: PointerEvent<SVGSVGElement>) {
    const area = e.currentTarget.getBoundingClientRect()
    const u = ((e.clientX - area.left) * 352) / area.width,
      v = ((e.clientY - area.top) * 232) / area.height
    let best: Decision | undefined
    let distance = e.pointerType === 'touch' ? 400 : 100
    for (const d of points) {
      const value = (x(d) - u) ** 2 + (y(d) - v) ** 2
      if (value < distance) {
        best = d
        distance = value
      }
    }
    return best
  }
  return (
    <figure className="sw-scatter">
      <figcaption className="soc-row">
        <strong>Double majority</strong>
        <a href={src.constitution}>{count(points.length)} proposals</a>
      </figcaption>
      <svg
        viewBox="0 0 352 232"
        role="img"
        aria-label="Popular yes share on the horizontal axis and share of canton votes on the vertical. Choose a proposal using the menu."
        onPointerMove={(e) => {
          if (e.pointerType !== 'touch') inspect(closest(e))
        }}
        onPointerLeave={() => inspect()}
        onPointerUp={(e) => {
          const d = closest(e)
          if (d) pick(d)
        }}
        onPointerCancel={() => inspect()}
      >
        <rect x={plot.x} y={plot.y} width={plot.w} height={plot.h} fill="#fbfcfa" />
        <rect x={plot.x + plot.w / 2} y={plot.y} width={plot.w / 2} height={plot.h / 2} fill="#e1eee8" />
        {[0, 25, 50, 75, 100].map((n) => {
          const a = plot.x + (n * plot.w) / 100,
            b = plot.y + plot.h - (n * plot.h) / 100
          return (
            <g key={n}>
              <path
                d={'M' + a + ' ' + plot.y + 'v' + plot.h + ' M' + plot.x + ' ' + b + 'h' + plot.w}
                stroke={n === 50 ? '#556c65' : '#cbd4ce'}
                strokeWidth={n === 50 ? 1.1 : 0.55}
              />
              <text x={a} y="222" textAnchor="middle">
                {n}
                {n === 100 ? '%' : ''}
              </text>
              <text x="29" y={b + 3} textAnchor="end">
                {n}
                {n === 100 ? '%' : ''}
              </text>
            </g>
          )
        })}
        <text x={plot.x} y="10">
          Canton votes in favour
        </text>
        {points.map((d) => (
          <circle
            key={d.vote.number}
            cx={x(d)}
            cy={y(d)}
            r={tests.includes(d.type) ? 3.1 : 2.25}
            fill={tests.includes(d.type) ? '#944827' : d.passed ? '#176253' : '#5f6f78'}
            fillOpacity={tests.includes(d.type) ? 0.93 : 0.56}
          />
        ))}
        {focus.vote.cantonRule && (
          <g>
            <circle cx={x(focus)} cy={y(focus)} r="6.1" fill="#fff" stroke="#1b312c" strokeWidth="1.25" />
            <circle cx={x(focus)} cy={y(focus)} r="3.6" fill="#b34721" />
          </g>
        )}
      </svg>
      <div className="sw-caption">
        <span>
          <i />
          Split decision · {points.filter((d) => tests.includes(d.type)).length}
        </span>
        <span>People voting yes →</span>
      </div>
    </figure>
  )
}

type Selector = { all: Decision[]; selected: Decision; pick: (d: Decision) => void }
function Picker({ all, selected, pick }: Selector) {
  const [filter, set] = useState<Rule>('all')
  const [search, type] = useState('')
  const entries = useMemo(() => {
    const term = strip(search)
    return all
      .filter(
        ({ vote, type }) =>
          (filter === 'all' || filter === type) &&
          (!term || strip([vote.number, vote.date, proposalTitle(vote), vote.title, vote.fr].join(' ')).includes(term)),
      )
      .toReversed()
  }, [all, filter, search])
  const browse = (d?: Decision) => {
    if (d) {
      pick(d)
      type('')
      if (filter !== 'all' && d.type !== filter) set('all')
    }
  }
  const quick = featured.map((n) => all.find((d) => d.vote.number === n)!)
  const outside = !entries.includes(selected)
  const option = (d: Decision) => (
    <option key={d.vote.number} value={d.vote.number}>
      {date(d.vote)} · {proposalTitle(d.vote)}
    </option>
  )
  return (
    <div className="sw-picker">
      <select
        value={filter}
        aria-label="Federal majority rule and result"
        onChange={(e) => {
          const f = e.target.value as Rule
          set(f)
          type('')
          if (f !== 'all' && selected.type !== f) pick(all.findLast((d) => d.type === f)!)
        }}
      >
        {(Object.keys(paths) as Rule[]).map((k) => (
          <option key={k} value={k}>
            {paths[k]} · {all.filter((d) => k === 'all' || d.type === k).length}
          </option>
        ))}
      </select>
      <input
        type="search"
        value={search}
        aria-label="Search proposals by title or year"
        placeholder="Year or title"
        onChange={(e) => type(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            browse(entries[0])
          }
        }}
      />
      <select
        value={outside ? '' : selected.vote.number}
        aria-label="Federal proposal"
        onChange={(e) => browse(all.find((d) => d.vote.number === Number(e.target.value)))}
      >
        {outside && (
          <option value="" disabled>
            {entries.length ? count(entries.length) + ' matches · choose a vote' : 'No matching proposal'}
          </option>
        )}
        {filter === 'all' && !search && <optgroup label="Selected votes">{quick.map(option)}</optgroup>}
        <optgroup label={search ? 'Matching votes' : 'Newest first'}>
          {entries.filter((d) => filter !== 'all' || search || !featured.includes(d.vote.number)).map(option)}
        </optgroup>
      </select>
    </div>
  )
}

function DecisionHeadline({ item }: { item: Decision }) {
  const v = item.vote
  return (
    <div className="sw-headline">
      <div>
        <h3>
          <a href={links[v.number] ?? swissvotesLink(v)}>{proposalTitle(v)}</a>
        </h3>
        <p className="rl-smallsub">
          <a href={swissvotesLink(v)}>{date(v)}</a> · {legalTypes[v.kind]} ·{' '}
          {v.cantonRule ? 'Both majorities required' : 'Popular majority required'}
        </p>
      </div>
      <div className="sw-figures">
        <span>
          <a href={voteSource(v)}>{pct(item.home.share)}</a>
          <small>Popular yes</small>
        </span>
        <span>
          <a href={src.constitution}>{v.cantonRule ? votes(item.yes) + ' / ' + item.weight : '—'}</a>
          <small>Canton votes</small>
        </span>
        <span>
          <a href={item.annulled ? src.court : swissvotesLink(v)}>{why(item)}</a>
          <small>
            {item.annulled
              ? 'Court · 2019'
              : item.type === 'popular'
                ? 'Cantons rejected'
                : item.type === 'regional'
                  ? 'Voters rejected'
                  : item.type === 'single'
                    ? 'Voters decide'
                    : item.passed
                      ? 'Two majorities'
                      : 'No majority'}
          </small>
        </span>
      </div>
    </div>
  )
}

function Evidence({ item }: { item: Decision }) {
  const v = item.vote
  return (
    <>
      {v.cantonRule && item.halfYes > 0 && (
        <p className="rl-smallsub">
          <a href={voteSource(v)}>{item.fullYes + item.halfYes} cantons voted yes</a> · {item.fullYes} × 1 +{' '}
          {item.halfYes} × ½ = <a href={src.constitution}>{votes(item.yes)} canton votes</a>.
        </p>
      )}
      {item.annulled && (
        <p className="rl-smallsub">
          The vote failed on 28 February 2016. The{' '}
          <a href={src.court}>Federal Supreme Court annulled it on 10 April 2019</a>.
        </p>
      )}
      {v.provisional && (
        <p className="rl-smallsub">
          <a href={voteSource(v)}>Provisional Federal Statistical Office count</a>
          {v.published != null && (
            <>
              {' '}
              · <a href={swissvotesLink(v)}>Swissvotes gives {pct(v.published)}</a>
            </>
          )}
          .
        </p>
      )}
      {v.valid && (
        <p className="rl-smallsub">
          <a href={src.rules}>Paired ballot before 1987</a> · Yes divided by {qty(v.valid.CH)} valid papers, including
          papers left blank on this question.
          {v.exceptions && (
            <>
              {' '}
              <a href={swissvotesLink(v)}>Swissvotes records {v.exceptions.join(' and ')} for Yes</a> despite a share
              below 50% on this base. Both counts give the same national decision.
            </>
          )}
        </p>
      )}
      {v.original && (
        <p className="rl-smallsub">
          <a href={voteSource(v)}>FSO counts</a> agree with the cantons’ sum.{' '}
          <a href={swissvotesLink(v)}>
            Swissvotes lists {count(v.original[0])} yes and {count(v.original[1])} no
          </a>
          .
        </p>
      )}
    </>
  )
}

type Choices = { canton: string; choose: (code: string) => void; regions: RegionalSheet }
function CantonSelector({ canton, choose, regions }: Choices) {
  return (
    <select value={canton} aria-label="Swiss canton" onChange={(e) => choose(e.target.value)}>
      {regions.areas.map((area) => (
        <option value={cantonsByRegion[area.id]} key={area.id}>
          {area.name}
        </option>
      ))}
    </select>
  )
}

function CantonVotes({
  item,
  selected,
  choose,
  regions,
}: {
  item: Decision
  selected: string
  choose: Choices['choose']
  regions: RegionalSheet
}) {
  const [hover, inspect] = useState<LocalReading>()
  const active = hover ? cantonsByRegion[hover.area.id] : selected
  const v = item.vote
  const rows = useMemo(
    () =>
      regions.areas.map((area) => {
        const code = cantonsByRegion[area.id]
        return { area, value: result({ vote: v, code })?.share }
      }),
    [regions, v],
  )
  const pick = rows.find((row) => row.area.id === cantons[selected])!
  return (
    <div className="sw-canton">
      <RegionalMap
        origin="nuts"
        rows={rows}
        pick={(id) => choose(cantonsByRegion[id])}
        selected={pick}
        scale={mapScale}
        labels={regions.labels}
        settings={{ unit: 'share' }}
        title="Federal vote by canton"
        source={voteSource(v)}
        onInspect={inspect}
      />
      <div className="sw-local">
        {[active, 'CH'].map((code) => {
          const row = result({ vote: v, code })
          return (
            <span key={code}>
              <b>{code}</b>{' '}
              {row ? (
                <a href={voteSource(v)}>
                  {qty(row.yes)} yes · {qty(row.no)} no
                </a>
              ) : (
                'No separate return'
              )}
              {row?.turnout != null && (
                <>
                  {' '}
                  · <a href={voteSource(v)}>{pct(row.turnout)} turnout</a>
                </>
              )}
            </span>
          )
        })}
      </div>
    </div>
  )
}

function CantonTable({ item, canton, choose, regions }: Choices & { item: Decision }) {
  const rank = useRanking('share')
  const vote = item.vote
  const rows = rank.sort(
    regions.areas.map((area) => {
      const code = cantonsByRegion[area.id]
      return { code, name: area.name, ...result({ vote, code }) }
    }),
    {
      place: (r) => r.name,
      share: (r) => r.share,
      yes: (r) => r.yes,
      no: (r) => r.no,
      weight: (r) => r.weight,
      turnout: (r) => r.turnout,
    },
  )
  const href = voteSource(vote)
  return (
    <details className="rl-disclosure">
      <summary>{Object.keys(vote.returns).length - 1} cantons · vote counts and turnout</summary>
      <div className="scroll rl-scroller">
        <table className="rl-table">
          <thead>
            <tr>
              <th>{rank.heading('place', 'Canton', true)}</th>
              <th className="rl-num">{rank.heading('share', 'Yes %')}</th>
              <th className="rl-num">{rank.heading('yes', 'Yes')}</th>
              <th className="rl-num">{rank.heading('no', 'No')}</th>
              <th className="rl-num">{rank.heading('turnout', 'Turnout')}</th>
              {vote.cantonRule && <th className="rl-num">{rank.heading('weight', 'Weight')}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.code} className={r.code === canton ? 'selected' : ''}>
                <th scope="row">
                  <button
                    type="button"
                    className="rl-link"
                    aria-pressed={r.code === canton}
                    onClick={() => choose(r.code)}
                  >
                    {r.name}
                  </button>
                </th>
                <td className="rl-num">
                  <a href={href}>{pct(r.share)}</a>
                </td>
                <td className="rl-num">
                  <a href={href}>{qty(r.yes)}</a>
                </td>
                <td className="rl-num">
                  <a href={href}>{qty(r.no)}</a>
                </td>
                <td className="rl-num">
                  <a href={href}>{pct(r.turnout)}</a>
                </td>
                {vote.cantonRule && (
                  <td className="rl-num">
                    {r.weight ? (
                      <a href={src.constitution}>
                        {votes(r.weight)} {r.accepted ? 'yes' : 'no'}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="rl-smallsub">
        <a href={src.constitution}>Article 142</a> · Obwalden, Nidwalden, the two Basels and the two Appenzells each
        have half a vote. <a href={src.jura}>Jura became a canton in 1979</a>. Turnout begins in 1910.
      </p>
    </details>
  )
}
type DecisionProps = { book: SwissBook; item: Decision; group: string; chooseGroup: (group: string) => void }
function Positions({ book, item, group, chooseGroup }: DecisionProps) {
  const vote = item.vote
  const rank = useRanking('share')
  const order = rank.sort(agreement({ book, vote, group }), {
    name: (r) => r.name,
    stance: (r) => r.label,
    compared: (r) => r.compared || null,
    same: (r) => (r.compared ? r.same : null),
    share: (r) => r.share,
  })
  const source = swissvotesLink(vote)
  const reference = actorLabel(group)
  const dates = Object.fromEntries(book.votes.map((v) => [v.number, v]))
  return (
    <div className="sw-positions">
      <div className="rl-heading">
        <h3>Ballot recommendations</h3>
        <div className="rl-options">
          <label>
            Compare with{' '}
            <select
              value={group}
              aria-label="Compare recommendations with"
              onChange={(e) => chooseGroup(e.target.value)}
            >
              {book.groups.map((code) => (
                <option key={code} value={code}>
                  {groups[code]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <p className="rl-smallsub">
        <a href={source}>
          {proposalTitle(vote)} · {date(vote)}
        </a>{' '}
        · Agreement since 1971 counts shared yes or no positions on the same proposal.
      </p>
      <div className="scroll rl-scroller">
        <table className="rl-table">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Organization', true)}</th>
              <th>{rank.heading('stance', 'This vote', true)}</th>
              <th className="rl-num">{rank.heading('same', 'Same')}</th>
              <th className="rl-num">{rank.heading('compared', 'Compared')}</th>
              <th className="rl-num">{rank.heading('share', 'With ' + reference)}</th>
              <th>Overlap</th>
            </tr>
          </thead>
          <tbody>
            {order.map((r) => (
              <tr key={r.code} className={group === r.code ? 'selected' : ''}>
                <th scope="row">
                  <button
                    className="rl-link"
                    type="button"
                    onClick={() => chooseGroup(r.code)}
                    aria-pressed={group === r.code}
                  >
                    {r.name}
                  </button>
                </th>
                <td>
                  <a href={source}>
                    {r.label}
                    {r.roll && <small>{r.roll} · yes–no</small>}
                  </a>
                </td>
                <td className="rl-num">{r.compared ? <a href={src.data}>{qty(r.same)}</a> : '—'}</td>
                <td className="rl-num">{r.compared ? <a href={src.data}>{qty(r.compared)}</a> : '—'}</td>
                <td className="rl-num">
                  <span className="sw-meter">
                    {r.share != null && <i style={{ width: r.share + '%' }} />}
                    <a href={src.data}>{r.share == null ? '—' : decimal(r.share, 1) + '%'}</a>
                  </span>
                </td>
                <td className="sw-dates">
                  {r.compared > 0 ? (
                    <>
                      <a href={swissvotesLink(dates[r.first])}>{dates[r.first].date.slice(0, 4)}</a>–
                      <a href={swissvotesLink(dates[r.last])}>{dates[r.last].date.slice(0, 4)}</a>
                    </>
                  ) : r.code === group ? (
                    'Reference'
                  ) : (
                    'No overlap'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="rl-smallsub">
        <a href={src.codebook + '#page=22'}>Swissvotes · recommendations</a> · The two parliamentary chambers report
        final votes. A dash means no record. Free votes, neutral positions and recommendations to vote blank stay
        outside the comparison.
      </p>
    </div>
  )
}
function Parliament({
  book,
  year,
  setYear,
  canton,
  choose,
  regions,
}: { book: SwissBook; year: number; setYear: (year: number) => void } & Choices) {
  const rank = useRanking('share')
  const { rows, seats } = partyRows({ book, year, canton })
  const election = book.parliament[year]
  const order = rank.sort(rows, {
    name: (r) => r.short,
    share: (r) => r.share,
    seats: (r) => r.members,
    women: (r) => r.women,
    cabinet: (r) => r.cabinet.length,
    local: (r) => r.local,
    elected: (r) => r.elected,
    votes: (r) => r.localVotes,
  })
  const names = Object.entries(election.cabinet).map(([code, members]) => ({
    name: rows.find((r) => r.code === code)!.short,
    members,
  }))
  return (
    <div className="sw-government">
      <div className="rl-heading">
        <h3>Parliament and the federal government</h3>
        <div className="rl-options">
          <label>
            Election{' '}
            <select
              value={year}
              aria-label="Swiss National Council election year"
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {Object.keys(book.parliament)
                .reverse()
                .map((y) => (
                  <option key={y}>{y}</option>
                ))}
            </select>
          </label>
          <CantonSelector {...{ canton, choose, regions }} />
        </div>
      </div>
      <p className="rl-smallsub">
        <a href={src.elected}>Voters elect the National Council · 200 seats</a>.{' '}
        <a href={src.assembly}>Both chambers together elect the seven federal councillors</a>.
      </p>
      <div className="sw-council">
        <span>
          <a href={src.council}>1 Jan {year + 1}</a>
          <small>Federal Council</small>
        </span>
        {names.map((n) => (
          <span key={n.name}>
            <strong>
              {n.name} · {n.members.length}
            </strong>
            {n.members.map((member) => (
              <small key={member}>
                <a href={src.council}>{member}</a>
              </small>
            ))}
          </span>
        ))}
      </div>
      <div className="scroll rl-scroller">
        <table className="rl-table">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Party', true)}</th>
              <th className="rl-num">{rank.heading('share', 'Swiss vote')}</th>
              <th className="rl-num">{rank.heading('seats', 'Seats')}</th>
              <th className="rl-num">{rank.heading('women', 'Women')}</th>
              <th className="rl-num">{rank.heading('cabinet', 'Cabinet')}</th>
              <th className="rl-num sw-first">{rank.heading('local', canton + ' %')}</th>
              <th className="rl-num">{rank.heading('votes', canton + ' votes')}</th>
              <th className="rl-num">{rank.heading('elected', canton + ' seats')}</th>
            </tr>
          </thead>
          <tbody>
            {order.map((r) => (
              <tr key={r.code}>
                <th scope="row">
                  <a href={src.abbreviations}>{r.short}</a>
                  <small>{r.name}</small>
                </th>
                <td className="rl-num">
                  <span className="sw-meter">
                    {r.share != null && <i style={{ width: r.share + '%' }} />}
                    <a href={src.returns}>{pct(r.share)}</a>
                  </span>
                </td>
                <td className="rl-num">
                  <a href={src.elected}>{qty(r.members)}</a>
                </td>
                <td className="rl-num">
                  <a href={src.elected}>{qty(r.women)}</a>
                </td>
                <td className="rl-num">
                  <a href={src.council}>{r.members != null ? r.cabinet.length : '—'}</a>
                </td>
                <td className="rl-num sw-first">
                  <a href={src.returns}>{pct(r.local)}</a>
                </td>
                <td className="rl-num">
                  <a href={src.returns}>{qty(r.localVotes)}</a>
                </td>
                <td className="rl-num">
                  <a href={src.elected}>{qty(r.elected)}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="rl-smallsub">
        {seats ? (
          <a href={src.elected}>
            {canton} · {seats} {seats === 1 ? 'seat' : 'seats'}
          </a>
        ) : (
          <a href={src.jura}>Jura joined in 1979</a>
        )}{' '}
        · <a href={src.partyShare}>National shares adjust for votes per ballot</a>. A voter can cast several party
        votes. Missing party counts stay blank even when a seat was filled.
      </p>
      {year >= 2011 && (
        <p className="rl-smallsub">
          <a href={src.returns}>FSO classification</a> · The national FDP result includes Liberal lists counted
          separately in some cantons. The Centre succeeded the CVP and BDP in 2021.
        </p>
      )}
      {year === 2007 && (
        <p className="rl-smallsub">
          <a href={src.government}>Schmid and Widmer-Schlumpf left the SVP for the new BDP later in 2008</a>.
        </p>
      )}
      {year === 2023 && (
        <p className="rl-smallsub">
          Later elections · <a href={src.council}>Martin Pfister succeeded Viola Amherd in 2025</a>.{' '}
          <a href={src.chiesa}>Parliament elected Marco Chiesa on 9 December 2026 for a 2027 start</a>.
        </p>
      )}
    </div>
  )
}

function SwissMethods() {
  return (
    <details className="rl-disclosure">
      <summary>Swiss votes · sources, disagreements and calculations</summary>
      <dl>
        <dt>Decisions</dt>
        <dd>
          <a href={src.votes}>FSO · votes by canton since 1866</a>. Excludes four preference questions between
          alternatives. <a href={src.september}>September</a> and <a href={src.november}>November 2026</a> are
          provisional. The printed figures use Swiss Federal Statistical Office counts.{' '}
          <a href={src.reuse}>© FSO 2026</a>.
        </dd>
        <dt>Popular vote</dt>
        <dd>
          Yes ÷ (yes + no). For <a href={src.rules}>24 paired proposals before 1987</a>, the denominator includes valid
          ballot papers with no answer to this question. The FSO and Swissvotes give different vote counts in 103 cases.
          The FSO national counts reconcile to canton returns. We retain both figures for inspection.
        </dd>
        <dt>Canton votes</dt>
        <dd>
          <a href={src.constitution}>Constitution · Article 142</a>. Each canton’s popular vote determines its position.
          Six have a half vote each. We add the weights of supporting cantons. A tie falls short. We retain two
          historical exceptions in the <a href={src.codebook + '#page=38'}>Swissvotes canton codes</a> and flag the
          conflicting evidence. The two majority tests match the reported ballot outcome for every proposal.
        </dd>
        <dt>Electorate</dt>
        <dd>
          Turnout uses ballots cast ÷ registered voters. Early returns have gaps and inconsistent totals. We show
          turnout from 1910. Men voted on <a href={src.women}>women’s federal voting rights in 1959 and 1971</a>.
        </dd>
        <dt>Organizations</dt>
        <dd>
          <a href={src.data}>Swissvotes · Année Politique Suisse, University of Bern</a>. Adapted titles, decision
          rules, positions and parliamentary votes, 30 Nov 2026 · <a href={src.licence}>CC BY 4.0</a>. Earlier titles
          appear in French where English is unavailable. Recommendations belong to national organizations. Each pair
          uses only joint observations since 1971. The agreement percentage is the number of matching positions divided
          by the number compared.
        </dd>
        <dt>Cabinet</dt>
        <dd>
          <a href={src.council}>Federal Chancellery · councillors and terms</a>. Seven members on 1 January following
          each election. The register gives one party per person. We use{' '}
          <a href={src.government}>the documented party changes</a> for Schmid, Widmer-Schlumpf and Amherd.{' '}
          <a href={src.formula}>Party composition since 1848</a>.
        </dd>
        <dt>Boundaries</dt>
        <dd>
          <a href={regionalSources.jrc}>Montgomery et al., EC Joint Research Centre · GHS-SPAS R2026</a> · © European
          Union 1995–2026 · <a href={regionalSources.license}>CC BY 4.0</a>. Simplified outlines locate the cantons.
          Counts follow the boundaries at each vote. Before <a href={src.jura}>1979</a>, Bern included the present
          canton of Jura.
        </dd>
      </dl>
    </details>
  )
}
function BallotCharts({ all, selected, pick, canton, choose, regions }: Selector & Choices) {
  const [preview, inspect] = useState<Decision>()
  const current = preview ?? selected
  return (
    <>
      <DecisionHeadline item={current} />
      <div className="sw-graphs">
        <Scatter
          {...{ all, selected, preview, inspect }}
          pick={(d) => {
            inspect(undefined)
            pick(d)
          }}
        />
        <CantonVotes item={current} selected={canton} {...{ choose, regions }} />
      </div>
    </>
  )
}
function SwissStudy({ book, regions }: { book: SwissBook; regions: RegionalSheet }) {
  const initial = () =>
    selection({ book, query: new URLSearchParams(typeof window === 'undefined' ? '' : location.search) })
  const [state, set] = useState(initial)
  const { number, canton, year, group } = state
  const all = useMemo(() => book.votes.map(decision), [book])
  const selected = all.find((d) => d.vote.number === number)!
  const [revision, reset] = useState(0)
  function pick(d: Decision) {
    set((s) => ({ ...s, number: d.vote.number }))
    update({ proposal: d.vote.number })
  }
  function choose(code: string) {
    set((s) => ({ ...s, canton: code }))
    update({ canton: code })
  }
  function chooseGroup(group: string) {
    set((s) => ({ ...s, group }))
    update({ align: group })
  }
  function setYear(year: number) {
    set((s) => ({ ...s, year }))
    update({ council: year })
  }
  const query = new URLSearchParams(typeof window === 'undefined' ? '' : location.search)
  const local = (link: 'language' | 'religion') => cantonSurveyLink({ canton, number, year, group, query, link })
  return (
    <>
      <Picker key={revision} {...{ all, selected, pick }} />
      <BallotCharts
        {...{ all, selected, canton, choose, regions }}
        pick={(d) => {
          pick(d)
          reset((v) => v + 1)
        }}
      />
      <Evidence item={selected} />
      <div className="rl-heading sw-links">
        <div className="rl-options">
          <label>
            Canton <CantonSelector {...{ canton, choose, regions }} />
          </label>
        </div>
        {published.includes('communities') && (
          <span>
            <a href={local('language')}>Language survey ↗</a> · <a href={local('religion')}>Religious affiliation ↗</a>
          </span>
        )}
        {published.includes('lebanon') && <a href="/societies/lebanon/#districts">Lebanon · 15 districts →</a>}
      </div>
      <CantonTable item={selected} {...{ canton, choose, regions }} />
      <Positions {...{ book, group, chooseGroup }} item={selected} />
      <Parliament {...{ book, regions, year, setYear, canton, choose }} />
      <SwissMethods />
    </>
  )
}
export default function Switzerland() {
  const data = useFile<SwissBook>('/atlas/relations/switzerland.json')
  const boundaries = useFile<RegionalSheet>('/atlas/society/regions/CHE.json')
  return (
    <section id="swiss" className="sw-study">
      <div className="rl-heading">
        <h2>Switzerland · Federal votes</h2>
        <a className="rl-smallsub" href={src.data}>
          Swissvotes · 1866–2026
        </a>
      </div>
      <p className="rl-smallsub">
        A constitutional amendment needs a majority of voters and a majority of canton votes.{' '}
        <a href={src.constitution}>Six cantons have half a vote each.</a>
      </p>
      {!data.data ? (
        <Loading what="Swiss ballots" request={data} />
      ) : !boundaries.data ? (
        <Loading what="canton boundaries" request={boundaries} />
      ) : (
        <SwissStudy book={data.data} regions={boundaries.data} />
      )}
    </section>
  )
}
