import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { dutyLabel, observedExamples, operationName, type Peacekeeping } from '../../model/relations/peacekeeping.ts'
import { productYear } from '../../model/trade-products.ts'
import { lastYear } from '../../data/atlas/metrics.ts'
import { published } from '../../model/atlas-sections.ts'
import { lebanonParticipant, lebanonEntry, type LebanonIndex } from '../../model/relations/lebanon-links.ts'
import { annualObligations, compactDuty, dateLabel, dutyText, type Security } from '../../model/relations/alliances.ts'
import {
  calendar,
  sources,
  tradeSource,
  tradeFilters,
  pairJourney,
  type PairSeries,
} from '../../model/relations/pairs.ts'
import { references, type Entry } from '../../data/atlas/relations/diplomacy.ts'
import { boundaries } from '../../data/atlas/relations/chronology.ts'
import type { TradeMilestones } from '../../model/relations/multilateral.ts'
import { diplomaticPosts, postColor, rankDetail, rankTitle, type Missions } from '../../model/relations/missions.ts'
import { compact, count, decimal, param, useFile } from './hooks.ts'

const cash = (n: number) => '$' + compact(n)
const major = [1946, 1960, 1970, 1980, 1990, 2000, 2010, 2020, 2026]
const position = (y: number) => ((y - calendar[0] + 0.5) * 100) / calendar.length + '%'

type BandProps = {
  name: string
  chosen: number
  label: ReactNode
  pick: (y: number) => void
  hover: (y?: number) => void
  values: (number | null)[]
  limit: number
  style?: 'gold' | 'dots' | 'ink' | 'events' | 'posts'
  shades?: (string | undefined)[]
  peak: string
  href: string
  group?: boolean
  title?: string
}

function Band({ name, chosen, label, pick, hover, values, limit, style, shades, peak, href, group, title }: BandProps) {
  function locate(e: PointerEvent<HTMLDivElement>) {
    const bounds = e.currentTarget.getBoundingClientRect()
    const cell = Math.floor(((e.clientX - bounds.left) / bounds.width) * calendar.length)
    return calendar[Math.max(0, Math.min(calendar.length - 1, cell))]
  }
  function navigate(e: KeyboardEvent<HTMLDivElement>) {
    const next = (
      {
        ArrowLeft: chosen - 1,
        ArrowRight: chosen + 1,
        ArrowUp: chosen + 1,
        ArrowDown: chosen - 1,
        PageUp: chosen + 10,
        PageDown: chosen - 10,
        Home: 1946,
        End: 2026,
      } as Record<string, number>
    )[e.key]
    if (next === undefined) return
    e.preventDefault()
    pick(Math.max(1946, Math.min(2026, next)))
  }
  return (
    <div className={'pair-row' + (group ? ' pair-section' : '')}>
      <span className="pair-caption">
        {name}
        <small>{peak}</small>
      </span>
      <div
        role="slider"
        aria-label={name + ' year'}
        aria-valuemin={1946}
        aria-valuemax={2026}
        aria-valuenow={chosen}
        aria-valuetext={chosen + ' · ' + (title || 'No observation')}
        tabIndex={0}
        className={'pair-track ' + (style ? 'pair-' + style : '')}
        onKeyDown={navigate}
        onPointerMove={(e) => {
          if (e.pointerType !== 'touch') hover(locate(e))
        }}
        onPointerLeave={() => hover(undefined)}
        onClick={(e) => {
          const bounds = e.currentTarget.getBoundingClientRect()
          const index = Math.max(
            0,
            Math.min(calendar.length - 1, Math.floor(((e.clientX - bounds.left) / bounds.width) * calendar.length)),
          )
          pick(calendar[index])
        }}
      >
        {values.map((n, i) => (
          <i key={calendar[i]} className={calendar[i] === chosen ? 'pair-cell-chosen' : ''}>
            {n !== null && (
              <b
                style={{
                  height: Math.min(100, (n / limit) * 100) + '%',
                  minHeight: n > 0 ? '1.5px' : 0,
                  backgroundColor: shades?.[i],
                }}
              />
            )}
          </i>
        ))}
      </div>
      <span className="pair-number">
        <a href={href} title={title}>
          {label}
        </a>
      </span>
    </div>
  )
}

export default function PairTimeline({
  id,
  partner,
  year,
  setYear,
  series,
  missions,
  security,
  peacekeeping,
  trade: milestones,
  notes,
  home,
  peer,
}: {
  id: string
  partner: string
  year: number
  setYear: (next: number) => void
  series: PairSeries
  missions?: Missions
  security?: Security
  peacekeeping?: Peacekeeping
  trade?: TradeMilestones
  notes: Entry[]
  home: string
  peer: string
}) {
  const [preview, hover] = useState<number>()
  const { observations: rows } = series
  const chosen = preview ?? year
  const participant = published.includes('lebanon') ? lebanonParticipant({ id, partner }) : ''
  const index = useFile<LebanonIndex>(participant ? '/atlas/relations/lebanon-index.json' : '')
  const record = index.data?.[participant]
  const study = record && lebanonEntry({ record, year: chosen })
  const current = rows[chosen - 1946]
  const pick = (value: number) => {
    hover(undefined)
    setYear(value)
  }
  const shared = { chosen, pick, hover }
  const posts = missions ? calendar.map((year) => diplomaticPosts({ missions, partner, year })) : []
  const postBands = (['sent', 'received'] as const).map((direction) => {
    const forward = direction === 'sent'
    const list = posts.map((p) => p[direction])
    const post = list[chosen - 1946]
    return (
      list.some(Boolean) && (
        <Band
          {...shared}
          key={direction}
          name={'Post · ' + (forward ? id + ' → ' + partner : partner + ' → ' + id)}
          peak={forward ? 'Diplomatic rank' : '1960–2025'}
          values={list.map((p) => (p ? 1 : null))}
          limit={1}
          style="posts"
          shades={list.map((p) => p && postColor(p))}
          href="#missions"
          title={rankDetail(post)}
          label={rankTitle(post)}
        />
      )
    )
  })
  const top = (...keys: ('outbound' | 'inbound' | 'abroad' | 'residents')[]) =>
    Math.max(0, ...rows.flatMap((row) => keys.map((key) => row[key] ?? 0)))
  const tradeMax = top('outbound', 'inbound')
  const stockMax = top('abroad', 'residents')
  const migrationActive = published.includes('migration')
  const seriesRow = (key: 'outbound' | 'inbound' | 'abroad' | 'residents', name: string) => {
    const trade = key === 'outbound' || key === 'inbound'
    const v = current[key]
    const first = key === 'outbound' || key === 'abroad'
    const limit = trade ? tradeMax : stockMax
    const render = trade ? cash : compact
    const annotation =
      v == null
        ? 'No observation'
        : trade
          ? 'US$' + count(v) + (current.mirror ? ' · counterpart record' : '')
          : count(v) + (v === 1 ? ' person' : ' people')
    const src =
      trade && v != null
        ? tradeSource({ id, partner, year: chosen, mirror: current.mirror })
        : trade
          ? sources.imf
          : sources.stock
    return (
      <Band
        {...shared}
        name={name}
        values={rows.map((row) => row[key])}
        limit={limit || 1}
        style={trade ? (first ? undefined : 'gold') : 'dots'}
        group={first}
        peak={limit ? (first ? '0–' + render(limit) : trade ? 'Same US$ scale' : 'Same scale') : 'No series'}
        label={
          v == null ? (
            '—'
          ) : trade ? (
            <>
              {cash(v)}
              {current.mirror ? '*' : ''}
            </>
          ) : (
            count(v)
          )
        }
        title={annotation}
        href={src}
      />
    )
  }
  const roles = [
    { key: 'same', name: 'On the same side', note: 'Both governments participated on the same side' },
    { key: 'opposite', name: 'On opposite sides', note: 'The two governments participated on opposite sides' },
    {
      key: 'territory',
      name: 'Territory at issue',
      note: 'One government participated and the other place was the territory at issue',
    },
  ] as const
  const peak = Math.max(1, ...rows.flatMap((r) => Object.values(r.sides)))
  const aidPeak = Math.max(1, ...rows.map((r) => r.aid.length))
  const balance = current.outbound != null && current.inbound != null ? current.outbound - current.inbound : null
  const maxDeals = Math.max(1, ...rows.map((r) => r.pacts.length))
  const currentNotes = notes.filter((n) => n.year === chosen)
  const steps = milestones?.events[chosen] ?? []
  const promise = security && annualObligations({ security, year: chosen })
  const protocol =
    promise?.documents.includes(3180) && security?.accession && chosen < Number(security.accession.joined.slice(0, 4))
      ? security.accession
      : undefined
  const obligations = protocol ? 'NATO protocol' : promise ? compactDuty({ ...promise, id, partner }) : null
  const pledges = security?.records.length
    ? calendar.map((year) => annualObligations({ security, year })?.documents.length ?? null)
    : []
  const noteYears = [...new Set(notes.map((n) => n.year))].sort((a, b) => a - b)
  const sharedOperations = peacekeeping?.byYear[chosen]
  const reported = chosen === 2026 ? observedExamples({ id, partner }) : []
  const decisions = current.decisions
  const tradeHref =
    '/economy/?country=' + id + '&partner=' + partner + tradeFilters({ product: param('product'), flow: param('flow') })
  const migration = pairJourney({
    id,
    partner,
    year: chosen,
    query: new URLSearchParams(typeof window === 'undefined' ? '' : location.search),
  })
  return (
    <>
      <div className="pair-history">
        <div className="pair-row pair-axis">
          <span className="pair-caption">Annual record</span>
          <div className="pair-track">
            {major.map((y) => (
              <span
                key={y}
                style={{ left: position(y) }}
                className={'pair-tick' + (y === 1970 || y === 1990 || y === 2010 || y === 2020 ? ' pair-minor' : '')}
              >
                {y}
              </span>
            ))}
            <b style={{ left: position(chosen) }} className="pair-year-marker" aria-hidden="true" />
          </div>
          <b className="pair-number">{chosen}</b>
        </div>
        {seriesRow('outbound', 'Goods · ' + id + ' → ' + partner)}
        {seriesRow('inbound', 'Goods · ' + partner + ' → ' + id)}
        {seriesRow('abroad', 'Migrant stock · ' + id + ' → ' + partner)}
        {seriesRow('residents', 'Migrant stock · ' + partner + ' → ' + id)}
        <Band
          {...shared}
          group
          name="UN voting agreement"
          peak="0–100% · yes/no"
          values={rows.map((row) => row.decisions.agreement)}
          limit={100}
          style="ink"
          href="#votes"
          label={
            decisions.agreement == null ? (
              '—'
            ) : (
              <>
                {decimal(decisions.agreement)}%{' '}
                <small>
                  {decisions.same}/{decisions.comparable}
                </small>
              </>
            )
          }
          title={
            decisions.agreement == null
              ? 'No shared yes/no votes'
              : decisions.same +
                ' of ' +
                decisions.comparable +
                (decisions.comparable === 1 ? ' vote matched' : ' votes matched')
          }
        />
        {peacekeeping && peacekeeping.rows.length > 0 && (
          <Band
            {...shared}
            name="Shared UN missions"
            peak="Same month · 1990–2020"
            values={calendar.map((y) => peacekeeping.byYear[y]?.length ?? null)}
            limit={Math.max(...Object.values(peacekeeping.byYear).map((v) => v.length))}
            href="#peacekeeping"
            title={dutyLabel({ record: peacekeeping, year: chosen })}
            label={
              peacekeeping.byYear[chosen]?.length ??
              (chosen > 2020 || chosen < 1990 ? (
                <small>{dutyLabel({ record: peacekeeping, year: chosen })}</small>
              ) : (
                '—'
              ))
            }
          />
        )}
        {postBands}
        {pledges.length > 0 && (
          <Band
            {...shared}
            name="Security agreements"
            peak="ATOP · 1946–2003"
            values={pledges}
            limit={Math.max(1, ...pledges.map((n) => n ?? 0))}
            href="#security"
            title={
              promise
                ? promise.documents.length +
                  ' shared · ' +
                  id +
                  ' → ' +
                  partner +
                  ' · ' +
                  dutyText(promise.sent) +
                  ' / ' +
                  partner +
                  ' → ' +
                  id +
                  ' · ' +
                  dutyText(promise.received) +
                  (protocol ? ' · NATO accession on ' + dateLabel(protocol.joined) : '')
                : chosen > 2003
                  ? 'Beyond ATOP 3.0'
                  : 'No shared agreement in ATOP'
            }
            label={
              promise ? (
                <>
                  {promise.documents.length} <small>{obligations}</small>
                </>
              ) : chosen > 2003 ? (
                <small>Ends in 2003</small>
              ) : (
                '—'
              )
            }
          />
        )}
        {series.pacts.length > 0 && (
          <Band
            {...shared}
            name="Trade agreements"
            peak={'1958–2023 · up to ' + maxDeals}
            values={rows.map((row) => row.pacts.length || null)}
            limit={maxDeals}
            href="#treaties"
            label={current.pacts.length || '—'}
            title={current.pacts.map((r) => r.name).join(' · ')}
          />
        )}
        {milestones?.rows.length ? (
          <Band
            {...shared}
            name="Trade milestones"
            peak="GATT · WTO"
            values={rows.map((row) => milestones.events[row.year]?.length ?? null)}
            limit={Math.max(1, ...Object.values(milestones.events).map((v) => v.length))}
            style="events"
            href="#multilateral"
            label={steps.length || '—'}
            title={steps.map((s) => s.label).join(' · ') || 'No dated step'}
          />
        ) : null}
        {roles.map(
          ({ key, name, note }) =>
            rows.some((r) => r.sides[key]) && (
              <Band
                {...shared}
                key={key}
                name={name}
                peak={'0–' + peak + ' pairs · 1946–2025'}
                values={rows.map((row) => row.sides[key] || null)}
                limit={peak}
                style={key === 'same' ? undefined : 'gold'}
                href="#military"
                label={current.sides[key] || '—'}
                title={
                  current.sides[key]
                    ? note +
                      ' · ' +
                      current.sides[key] +
                      ' active conflict ' +
                      (current.sides[key] === 1 ? 'pair' : 'pairs')
                    : 'No linked record'
                }
              />
            ),
        )}
        {series.aid.length > 0 && (
          <Band
            {...shared}
            name="Official support"
            peak={'0–' + aidPeak + ' · 1975–2017'}
            values={rows.map((row) => row.aid.length || null)}
            limit={aidPeak}
            style="gold"
            href="#military"
            label={current.aid.length || '—'}
            title={
              current.aid.length +
              ' government-to-government support ' +
              (current.aid.length === 1 ? 'record' : 'records')
            }
          />
        )}
        {notes.length > 0 && (
          <Band
            {...shared}
            name="Diplomacy"
            peak={'Selected · ' + noteYears[0] + (noteYears.length > 1 ? '–' + noteYears.at(-1) : '')}
            values={rows.map((row) => (notes.some((n) => n.year === row.year) ? 1 : null))}
            limit={1}
            style="events"
            href="#diplomacy"
            label={
              currentNotes.length > 1 ? currentNotes.length + ' records' : currentNotes.length ? 'See record' : '—'
            }
            title={currentNotes.map((n) => n.label).join(' · ')}
          />
        )}
        {record && study && (
          <Band
            {...shared}
            name={'Lebanon study · ' + participant}
            peak="Selected records · 1975–2026"
            style="events"
            values={calendar.map((y) => (record.dates[y] ? 1 : null))}
            limit={1}
            href={study.href}
            label={study.exact ? 'See record' : <small>Nearest · {study.date}</small>}
            title={(study.exact ? '' : 'Nearest record · ') + study.date + ' · ' + study.labels.join(' · ')}
          />
        )}
      </div>
      <div className="pair-note">
        <span>
          <a href={sources.imf}>Goods 1948–2025</a> in current US$ · <a href={sources.stock}>Migrant stock 1990–2024</a>{' '}
          by origin → residence on 1 July · Blanks mark gaps
        </span>
        <span>
          <a href="#institutions">Voting rights →</a>
          <a href={tradeHref}>Trade · {tradeHref.includes('&product=') ? productYear : lastYear} →</a>
          {migrationActive && <a href={migration.href}>Migration · {migration.year} →</a>}
        </span>
      </div>
      <div className="pair-year-readout" aria-live="polite">
        <div>
          <b>
            {chosen} · {home} and {peer}
          </b>{' '}
          {balance !== null && (
            <>
              {' '}
              · {id} goods balance{' '}
              <a
                href={tradeSource({ id, partner, year: chosen, mirror: current.mirror })}
                title={count(current.outbound!) + ' − ' + count(current.inbound!) + ' = ' + count(balance) + ' US$'}
              >
                {balance < 0 ? '−' : balance > 0 ? '+' : ''}
                {cash(Math.abs(balance))}
              </a>
            </>
          )}
          {chosen === 2026 && <small>UN votes through 17 September</small>}
        </div>
        {steps.length > 0 && (
          <p>
            <a href="#multilateral">Trade milestones</a> ·{' '}
            {steps.map((s, i) => (
              <span key={s.label}>
                {i > 0 ? ' · ' : ''}
                <a href={s.source}>{s.label}</a>
              </span>
            ))}
          </p>
        )}
        {currentNotes.map((currentNote) => (
          <p key={currentNote.label}>
            <a href={currentNote.url}>{currentNote.label}</a> · {currentNote.text}
          </p>
        ))}
        {study?.exact && (
          <p>
            <a href={study.href}>
              {participant === id ? home : peer} in the Lebanon study · {study.date}
            </a>
            {' · '}
            {study.labels.join(' · ')}
          </p>
        )}
        {sharedOperations && (
          <p>
            <a href="#peacekeeping">Shared UN missions · {chosen}</a> ·{' '}
            {sharedOperations.map(operationName).join(' · ')}
          </p>
        )}
        {reported.length > 0 && (
          <p>
            <a href="#peacekeeping">UN report · 31 Aug 2026</a> ·{' '}
            {reported.map((r) => r.operation + ' (' + r.area + ')').join(' · ')}
          </p>
        )}
        {promise && (
          <p>
            <a href="#security">ATOP · {chosen}</a> · {id} → {partner} · {dutyText(promise.sent)} · {partner} → {id} ·{' '}
            {dutyText(promise.received)}
            {protocol && (
              <>
                {' '}
                · <a href={protocol.source}>NATO protocol signed {dateLabel(protocol.signed)}</a> ·{' '}
                <a href={references.nato}>Both members from {dateLabel(protocol.joined)}</a>
              </>
            )}
          </p>
        )}
        {current.pacts.length > 0 && (
          <p>
            {current.pacts
              .map((t) => (
                <a href="#treaties" key={t.key}>
                  {t.name}
                </a>
              ))
              .reduce<ReactNode[]>((arr, item) => (arr.length ? [...arr, ' · ', item] : [item]), [])}
          </p>
        )}
        {roles.map(
          ({ key, note }) =>
            current.sides[key] > 0 && (
              <p key={key}>
                {note} in{' '}
                <a href="#military">
                  {current.sides[key]} conflict {current.sides[key] === 1 ? 'pair' : 'pairs'}
                </a>
                .
              </p>
            ),
        )}
        {current.aid.length > 0 && (
          <p>
            <a href="#military">
              {current.aid.length} direct assistance {current.aid.length === 1 ? 'record' : 'records'}
            </a>
          </p>
        )}
        {current.mirror && (
          <p>
            * Counterpart values for this reporter-year. Exports use the partner’s CIF imports, imports its FOB exports.
          </p>
        )}
        {boundaries({ id, partner, year: chosen }).map((note) => (
          <p key={note.text} className="rl-smallsub">
            {note.text} <a href={note.source}>Record ↗</a>
          </p>
        ))}
      </div>
    </>
  )
}
