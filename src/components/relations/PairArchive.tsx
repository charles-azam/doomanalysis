import type { Entry } from '../../data/atlas/relations/diplomacy.ts'
import { protocol } from '../../data/atlas/relations/chronology.ts'
import { useEffect, useRef, type ReactNode } from 'react'
import { published } from '../../model/atlas-sections.ts'
import { sources, topics, type PairSeries } from '../../model/relations/pairs.ts'
import { missionSource } from '../../model/relations/missions.ts'
import { aidLabels, govt, groupYears, spans, ucdp, type Actors } from '../../model/relations/conflict.ts'
import { useRanking } from '../useRanking.tsx'
import { ActorPair, ConflictSources } from './Records.tsx'

function Diplomacy({ notes, year, pick }: { notes: Entry[]; year: number; pick: (y: number) => void }) {
  const rank = useRanking('year')
  const documentSet = notes.map((row) => row.label).join('|')
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = scroller.current
    if (!box) return
    const chosen = box.querySelector<HTMLTableRowElement>('tbody tr.selected')
    if (!chosen) return
    const top = chosen.getBoundingClientRect().top - box.getBoundingClientRect().top
    const heading = box.querySelector('thead')?.getBoundingClientRect().height ?? 0
    if (top < heading || top + chosen.offsetHeight > box.clientHeight) box.scrollTop += top - heading
  }, [year, documentSet])
  if (!notes.length)
    return (
      <p id="diplomacy" className="rl-smallsub topic-only">
        This selection of diplomatic records has no entry for the pair.
      </p>
    )
  return (
    <section id="diplomacy">
      <h3>Selected diplomatic records</h3>
      <p className="rl-smallsub">
        Dated acts and statements. Later treaty changes and withdrawals may fall outside this selection.
      </p>
      <div ref={scroller} className="scroll rl-scroller">
        <table className="rl-table pair-notes">
          <thead>
            <tr>
              <th>{rank.heading('year', 'Year')}</th>
              <th>{rank.heading('event', 'Record', true)}</th>
              <th>Action and sources</th>
            </tr>
          </thead>
          <tbody>
            {rank.sort(notes, { year: (r) => r.year, event: (r) => r.label }).map((entry) => (
              <tr key={entry.label} className={entry.year === year ? 'selected' : ''}>
                <td>
                  <button className="rl-link" type="button" onClick={() => pick(entry.year)}>
                    {entry.year}
                  </button>
                </td>
                <th>{entry.label}</th>
                <td>
                  {entry.text}{' '}
                  <small>
                    <a href={entry.url} target="_blank" rel="noreferrer">
                      {entry.citation} ↗
                    </a>
                    {entry.extra && (
                      <>
                        {' '}
                        ·{' '}
                        <a href={entry.extra[1]} target="_blank" rel="noreferrer">
                          {entry.extra[0]} ↗
                        </a>
                      </>
                    )}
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

function Pacts({ pacts, year, pick }: { pacts: PairSeries['pacts']; year: number; pick: (y: number) => void }) {
  const rank = useRanking('year')
  const rows = pacts.map((row) => ({ ...row, covered: topics.filter((_, index) => row.areas[index] === '1') }))
  const sorted = rank.sort(rows, {
    year: (r) => r.last,
    name: (r) => r.name,
    topics: (r) => (r.areas ? r.covered.length : null),
  })
  return (
    <section id="treaties">
      <h3>Trade agreements</h3>
      <p className="rl-smallsub">
        <a href={sources.dta}>World Bank · Deep Trade Agreements v2</a> · Pair records through 2023. The last year shown
        can be the end of observation.
      </p>
      {sorted.length ? (
        <div className="scroll rl-scroller">
          <table className="rl-table pair-treaties">
            <thead>
              <tr>
                <th>{rank.heading('year', 'Years')}</th>
                <th>{rank.heading('name', 'Agreement', true)}</th>
                <th>{rank.heading('topics', 'Topics covered')}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.key + '-' + r.first} className={r.first <= year && r.last >= year ? 'selected' : ''}>
                  <td>
                    <button className="rl-link" type="button" title={'Select ' + r.first} onClick={() => pick(r.first)}>
                      {r.first}
                      {r.first !== r.last ? '–' + r.last : ''}
                    </button>
                  </td>
                  <td>
                    <a href={sources.dtaFile}>{r.name}</a>{' '}
                    <small>
                      {r.coverage} · WB {r.key}
                    </small>
                    {r.predecessor && (
                      <small>
                        The <a href={protocol.signers}>original protocol</a> names Yugoslavia. The{' '}
                        <a href={protocol.listing}>WTO</a> lists Serbia. We start in 2007, the first full year after the{' '}
                        <a href={protocol.dates}>state union ended</a>.
                      </small>
                    )}
                  </td>
                  <td>
                    {r.areas ? (
                      <details>
                        <summary>
                          {r.covered.length} / {topics.length}
                        </summary>
                        <small>{r.covered.join(' · ') || 'No coded topics'}</small>
                      </details>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="rl-smallsub">
            Topic counts describe the scope of the text. A mention alone does not establish a binding obligation.
          </p>
        </div>
      ) : (
        <p className="rl-smallsub">No matching years in this edition.</p>
      )}
    </section>
  )
}

function Military({ series, id, year, actors }: { series: PairSeries; id: string; year: number; actors: Actors }) {
  const rank = useRanking('year')
  const aidRank = useRanking('year')
  const groups = groupYears({
    rows: series.campaigns,
    key: (r) => [r.id, r.role, r.first, r.second, r.location, r.subject].join('|'),
  })
  const sorted = rank.sort(groups, {
    year: (g) => g.row.year,
    role: (g) => g.row.role,
    party: (g) => g.row.first + g.row.second,
    location: (g) => g.row.location,
  })
  const groupedAid = groupYears({
    rows: series.aid,
    key: (r) => [r.fromId, r.toId, r.againstId, r.kinds, r.location, r.coalition].join('|'),
  })
  const aid = aidRank.sort(groupedAid, {
    year: (g) => g.row.year,
    actor: (g) => g.row.from,
    activity: (g) => g.row.kinds,
  })
  const link = (y: number) =>
    published.includes('conflict')
      ? '/societies/conflict/?country=' + id + '&records=' + y + (y >= 1989 ? '&year=' + y : '') + '#records'
      : ucdp.dyad
  return (
    <section id="military">
      <h3>Shared conflict records</h3>
      <p className="rl-smallsub">
        <a href={ucdp.dyad}>UCDP Dyadic 26.1</a> · 1946–2025 · Positions of governments or their troops in the same
        conflict pair. A troop contribution may be part of a multinational mission.
      </p>
      {sorted.length ? (
        <div className="scroll rl-scroller">
          <table className="rl-table pair-campaigns">
            <thead>
              <tr>
                <th>{rank.heading('year', 'Years')}</th>
                <th>{rank.heading('role', 'Roles', true)}</th>
                <th>{rank.heading('party', 'Primary parties', true)}</th>
                <th>{rank.heading('location', 'At issue', true)}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(({ key, row, years }) => (
                <tr key={key} className={years.includes(year) ? 'selected' : ''}>
                  <td>
                    <a href={link(years.includes(year) ? year : row.year)}>{spans(years)}</a>
                  </td>
                  <td>{row.role}</td>
                  <td>
                    <ActorPair row={row} actors={actors} />
                  </td>
                  <td>
                    <a href={ucdp.clash + row.conflict} target="_blank" rel="noreferrer">
                      {row.location}
                    </a>
                    {row.subject !== row.location && <small>{row.subject}</small>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rl-smallsub">No matching pair of governments or disputed territory in this edition.</p>
      )}
      <h3>Government-to-government support</h3>
      <p className="rl-smallsub">
        <a href={ucdp.support}>UCDP ESD 18.1</a> · 1975–2017 · Confirmed assistance in an active armed conflict
      </p>
      {aid.length ? (
        <div className="scroll rl-scroller">
          <table className="rl-table pair-treaties">
            <thead>
              <tr>
                <th>{aidRank.heading('year', 'Years')}</th>
                <th>{aidRank.heading('actor', 'From → to', true)}</th>
                <th>{aidRank.heading('activity', 'Assistance', true)}</th>
              </tr>
            </thead>
            <tbody>
              {aid.map(({ key, row, years }) => (
                <tr key={key} className={years.includes(year) ? 'selected' : ''}>
                  <td>
                    <a href={ucdp.support} title={'ESD row ' + row.id}>
                      {spans(years)}
                    </a>
                  </td>
                  <td>
                    {govt(row.from)} → {govt(row.to)}
                    <small>Against {govt(row.against)}</small>
                  </td>
                  <td>
                    {aidLabels(row.kinds)}
                    <small>{row.coalition}</small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rl-smallsub">No matching support record. This series excludes peacetime cooperation.</p>
      )}
    </section>
  )
}

export default function PairArchive({
  series,
  id,
  year,
  actors,
  notes,
  pick,
  security,
  multilateral,
}: {
  series: PairSeries
  id: string
  year: number
  actors: Actors
  notes: Entry[]
  pick: (year: number) => void
  security: ReactNode
  multilateral: ReactNode
}) {
  return (
    <>
      <div className="chapter">
        <h2>Agreements and participation</h2>
      </div>
      <Diplomacy notes={notes} year={year} pick={pick} />
      {security}
      {multilateral}
      <Pacts pacts={series.pacts} year={year} pick={pick} />
      <Military series={series} id={id} year={year} actors={actors} />
      <details className="rl-disclosure">
        <summary>Series, boundaries and reuse</summary>
        <dl>
          <dt>Goods</dt>
          <dd>
            <a href={sources.imf}>International Monetary Fund · International Trade in Goods by Partner</a> · 1948–2025,
            current US dollars, rounded to the nearest dollar. Exports are valued at the exporting border (FOB), imports
            include freight and insurance (CIF). IMF series can include estimates. When a reporter-year is absent, *
            marks counterpart data with valuations reversed. The IMF’s{' '}
            <a href={sources.imfTerms}>special terms for statistical data</a> apply.
          </dd>
          <dt>Migrant stock</dt>
          <dd>
            <a href={sources.stock}>UN DESA · International Migrant Stock 2024</a> · Eight snapshots from 1990 through
            2024. The arrow runs from origin to residence on 1 July. Origin usually means country of birth. Some
            destinations use citizenship or imputed estimates. These are counts of people living in the destination at
            each date.
          </dd>
          <dt>Voting</dt>
          <dd>
            <a href={sources.un}>
              United Nations Dag Hammarskjöld Library, United Nations General Assembly Voting Data
            </a>
            , resolutions 1 to 81/1, United Nations, 2026. Version 6, downloaded 21 December 2026. Recorded votes on
            adopted resolutions only. The denominator includes only pairs of yes/no votes. A recorded non-vote takes
            precedence over an abstention when both occur. No roll call appears for 1964. © United Nations.{' '}
            <a href={sources.unTerms}>Noncommercial reuse with attribution</a>.
          </dd>
          <dt>Diplomatic posts</dt>
          <dd>
            <a href={missionSource.series}>Moyer et al. · Diplometrics v3</a>, University of Denver, 1960–2025. Annual
            listings from the Europa yearbooks, released under{' '}
            <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>. Entries may lag actual changes.
            Ambassador rank includes nuncios and equivalents. The directory groups interim and permanent chargés. The{' '}
            <a href={missionSource.manual + '#page=9'}>codebook</a> documents changes in how multiple accreditations
            were reported around 1982. The map keeps interruptions separate even if the other direction has an entry.
          </dd>
          <dt>Trade agreements</dt>
          <dd>
            <a href={sources.dta}>World Bank DTA v2</a> · Bilateral worksheet through 2023, restricted to years listed
            in both directions. Topics count the 52 WTO+ and WTO-X coverage fields when both join unambiguously. Adapted
            under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
          </dd>
          <dt>Boundaries</dt>
          <dd>
            Economic series follow the source’s geographic codes, including observations before independence or
            reunification. UN rolls keep distinct predecessor codes separate. Diplomatic posts use the Federal Republic
            for Germany, unified Vietnam from 1976 and Yemen from 1991, and Russia from 1992. The directory excludes
            Palestine. The separate list of dated diplomatic events is selective.
          </dd>
        </dl>
      </details>
      <ConflictSources />
    </>
  )
}
