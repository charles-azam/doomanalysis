import type { ReactNode } from 'react'
import { useRanking } from '../useRanking.tsx'
import {
  allianceSources,
  confidenceLevels,
  cooperationLabels,
  dateLabel,
  dutyText,
  type Security as Register,
} from '../../model/relations/alliances.ts'
import { periodLabel } from '../../model/relations/missions.ts'
import { references } from '../../data/atlas/relations/diplomacy.ts'
import { archiveNote } from '../../data/atlas/relations/chronology.ts'
import './security.css'

type Selection = { security: Register; year: number; pick: (next: number) => void }
type Pair = Selection & { id: string; partner: string }
function Commitments({ security, id, partner, year, pick }: Pair) {
  const rank = useRanking('period')
  const changes = rank.sort(security.changes, {
    period: (r) => r.last,
    sent: (r) => dutyText(r.sent),
    received: (r) => dutyText(r.received),
  })
  return (
    <div className="scroll rl-scroller">
      <table className="rl-table pact-roles">
        <thead>
          <tr>
            <th>{rank.heading('period', 'Years')}</th>
            <th>{rank.heading('sent', id + ' → ' + partner, true)}</th>
            <th>{rank.heading('received', partner + ' → ' + id, true)}</th>
          </tr>
        </thead>
        <tbody>
          {changes.map((r) => (
            <tr key={r.first} className={r.first <= year && r.last >= year ? 'selected' : ''}>
              <td>
                <button className="rl-link" title={'Select ' + r.last} type="button" onClick={() => pick(r.last)}>
                  {periodLabel(r)}
                </button>
              </td>
              {[r.sent, r.received].map((flags, i) => (
                <td key={i}>
                  <a href={allianceSources.codebook + '#page=53'}>
                    {flags.includes('D') ? (
                      <>
                        <b>Defence</b>
                        {dutyText(flags).slice('Defence'.length)}
                      </>
                    ) : (
                      dutyText(flags)
                    )}
                  </a>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
function Documents({ security, year, pick }: Selection) {
  const rank = useRanking('start')
  const rows = rank.sort(security.documents, {
    start: (r) => r.start,
    title: (r) => r.title,
    shared: (r) => r.years[0],
  })
  return (
    <div className="scroll rl-scroller">
      <table className="rl-table pact-list">
        <thead>
          <tr>
            <th>{rank.heading('start', 'Original date')}</th>
            <th>{rank.heading('title', 'Agreement', true)}</th>
            <th>{rank.heading('shared', 'Both listed')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.n} className={r.years.includes(year) ? 'selected' : ''}>
              <td>
                <a href={allianceSources.series}>{dateLabel(r.start)}</a>
              </td>
              <td>
                <a href={r.url ?? allianceSources.series}>{r.title}</a>
                <small>
                  <a href={allianceSources.sheets} title={'ATOP ' + r.n + ' · All coding sheets (ZIP, 13 MB)'}>
                    ATOP {r.n}
                  </a>
                  {r.secondary ? ' · Secondary sources only' : ''}
                </small>
              </td>
              <td>
                <button
                  type="button"
                  className="rl-link"
                  title={'Select ' + r.years[0]}
                  onClick={() => pick(r.years[0])}
                >
                  {r.dates}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
function CooperationLedger({ security, year, pick }: Selection) {
  const rank = useRanking('signed')
  const rows = rank.sort(security.cooperation, {
    signed: (r) => r.signed,
    effective: (r) => r.effective || null,
    subject: (r) => cooperationLabels[r.category],
    source: (r) => r.source || null,
  })
  return (
    <section id="cooperation">
      <h3>Defence cooperation · 1980–2010</h3>
      <p className="rl-smallsub">
        <a href={allianceSources.dca}>Kinne · DCAD 1.0</a> · Signed bilateral frameworks with treaty records. The
        subject describes the agreement’s scope.
      </p>
      <div className="scroll rl-scroller">
        <table className="rl-table pact-cooperation">
          <thead>
            <tr>
              <th>{rank.heading('signed', 'Signed')}</th>
              <th>{rank.heading('effective', 'In force from')}</th>
              <th>{rank.heading('subject', 'Subject', true)}</th>
              <th>{rank.heading('source', 'Record', true)}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.code} className={Number(r.signed.slice(0, 4)) === year ? 'selected' : ''}>
                <td>
                  <button
                    type="button"
                    className="rl-link"
                    title={'Select ' + r.signed.slice(0, 4)}
                    onClick={() => pick(Number(r.signed.slice(0, 4)))}
                  >
                    {dateLabel(r.signed)}
                  </button>
                </td>
                <td>
                  <a href={allianceSources.dca}>{dateLabel(r.effective)}</a>
                </td>
                <td>
                  {cooperationLabels[r.category]}
                  <small>
                    <a href={allianceSources.definitions + '#page=6'}>
                      {r.confidence === 'atypical'
                        ? 'Atypical agreement'
                        : confidenceLevels[r.confidence] + ' confidence'}
                    </a>
                  </small>
                </td>
                <td>
                  {r.source || 'Treaty archive unspecified'}
                  <small>
                    <a href={allianceSources.dca}>{r.code}</a>
                  </small>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function Security({ security, id, partner, year, pick }: Pair) {
  const context = archiveNote({ id, partner })
  const has = security.changes.length > 0,
    cooperation = security.cooperation.length > 0
  if (!has && !cooperation)
    return (
      <section id="security">
        <h3 id="cooperation">Security agreements</h3>
        <p className="rl-smallsub">
          No entry for this pair in <a href={allianceSources.series}>ATOP 3.0 · 1946–2003</a> or the{' '}
          <a href={allianceSources.dca}>DCAD treaty records · 1980–2010</a>.
        </p>
      </section>
    )
  const shared = { security, year, pick }
  const dated = (n: number, note: ReactNode) =>
    security.documents.some((d) => d.n === n) ? <p className="rl-smallsub">{note}</p> : null
  return (
    <section id="security" className="pact-book">
      {has && (
        <>
          <h3>Security commitments · 1946–2003</h3>
          <p className="rl-smallsub">
            <a href={allianceSources.series}>Leeds et al. · ATOP 3.0</a> · Written pledges in either direction across
            all shared agreements. Coverage ends in 2003.
          </p>
          {security.accession && (
            <p className="rl-smallsub">
              ATOP marks NATO defence from the{' '}
              <a href={security.accession.source}>accession protocol of {dateLabel(security.accession.signed)}</a>. Both
              countries were members from <a href={references.nato}>{dateLabel(security.accession.joined)}</a>.
              {security.accession.signed.startsWith('2003') && ' Invitations came in November 2002.'}
            </p>
          )}
          <Commitments {...shared} id={id} partner={partner} />
          {context && (
            <p className="rl-smallsub">
              {context.text} <a href={context.source}>Record ↗</a>
            </p>
          )}
          <Documents {...shared} />
          <p className="rl-smallsub">
            The original date marks the agreement’s start in ATOP. Shared years can start later and include partial
            years.
          </p>
          {dated(
            4750,
            <>
              The parties initialled the <a href="https://bih.osce.org/bih/58725">Dayton agreement</a> on 21 November
              and signed on 14 December 1995.
            </>,
          )}
        </>
      )}
      {cooperation ? (
        <CooperationLedger {...shared} />
      ) : (
        <p className="rl-smallsub topic-only" id="cooperation">
          No entry for this pair in <a href={allianceSources.dca}>DCAD · 1980–2010</a>.
        </p>
      )}
      <details className="rl-disclosure">
        <summary>Terms, dates and coverage</summary>
        <dl>
          {has && (
            <>
              <dt>Defence</dt>
              <dd>
                A commitment to respond to an attack on an ally. The circumstances, covered territory and choice of
                response depend on the agreement. “Other military action” covers support in circumstances beyond a
                direct attack.
              </dd>
              <dt>Other terms</dt>
              <dd>
                Neutrality concerns conflict with a third party. Non-aggression concerns force against the partner.
                Consultation means coordinating in a crisis.{' '}
                <a href={allianceSources.codebook + '#page=21'}>Codebook</a>
              </dd>
              <dt>Dates</dt>
              <dd>
                ATOP generally uses signature dates or accession protocols. They can precede legal entry into force.
                Each row describes any part of a calendar year. Both countries can be signatories without making
                reciprocal commitments.
              </dd>
              <dt>Archive</dt>
              <dd>
                <a href={allianceSources.series}>Leeds, Ritter, Mitchell and Long · ATOP 3.0</a>, directed country
                pairs. The authors <a href={allianceSources.revised}>subsequently revised the series</a>. The ATOP
                numbers open the <a href={allianceSources.sheets}>coding sheets · ZIP, 13 MB</a>. Germany follows the
                Federal Republic before 1990.
              </dd>
            </>
          )}
          {cooperation && (
            <>
              <dt>Cooperation</dt>
              <dd>
                <a href={allianceSources.dca}>Brandon Kinne · Defense Cooperation Agreement Dataset 1.0</a>. Includes
                agreements recorded in treaty sources. Press-only accounts and conflicting dates or signatory codes are
                omitted.
              </dd>
              <dt>Confidence</dt>
              <dd>
                The <a href={allianceSources.definitions + '#page=6'}>confidence label</a> concerns the subject assigned
                by the coder. Atypical agreements can cross categories. A blank date means entry into force is unknown
                or did not occur. Present status and implementation are outside this series.
              </dd>
            </>
          )}
          <dt>Reuse</dt>
          <dd>
            Historical registers released under <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>.
          </dd>
        </dl>
      </details>
    </section>
  )
}
