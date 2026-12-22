import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import { dateLabel, voteDate, type Election } from '../../model/relations/politics.ts'
import {
  ageURL,
  ages,
  ballotProfile,
  compareVintage,
  ipuMemberSources as links,
  memberPeriods,
  officeLabel,
  portfolios,
  profileAt,
  profileCounts,
  sdgURL,
  type House,
  type Members,
  type OfficeRow,
  type Portfolio,
  type Profile,
  type Report,
} from '../../model/relations/representation.ts'
import { count, decimal, param, update } from './hooks.ts'

const share = (n: number, total: number) => decimal((n * 100) / total, 1) + '%'
const labels = ['Women', 'Men', 'Other']

function Distribution({ profile }: { profile: Profile }) {
  const rank = useRanking('natural')
  const { members, totals, sex, median } = profileCounts(profile)
  const href = ageURL(profile)
  const columns = sex[2] > 0 ? [0, 1, 2] : [0, 1]
  const rows = rank.sort(
    profile.bins.map((bins, i) => ({ i, bins, total: totals[i] })),
    {
      age: (row) => row.i,
      women: (row) => row.bins[0],
      men: (row) => row.bins[1],
      other: (row) => row.bins[2],
      share: (row) => row.total,
    },
  )
  const limit = Math.ceil((10 * Math.max(...totals)) / members) * 10
  return (
    <div>
      <p className="rl-smallsub">
        <a href={href}>{count(members)} ages recorded</a>
        {profile.missing != null ? (
          <>
            {' '}
            · <a href={href}>{count(profile.missing)} missing</a>
          </>
        ) : (
          ' · Missing count unreported'
        )}
      </p>
      <table className="rl-table rep-bands">
        <thead>
          <tr>
            <th>{rank.heading('age', 'Age', true)}</th>
            {columns.map((i) => (
              <th key={i} className={'rl-num rep-label-' + i}>
                {rank.heading(labels[i].toLowerCase(), labels[i])}
              </th>
            ))}
            <th className="rep-axis">
              <span>0</span>
              <span>{limit / 2}</span>
              <span>{limit}%</span>
            </th>
            <th className="rl-num">{rank.heading('share', 'Share')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ i, bins, total }) => (
            <tr key={i}>
              <th scope="row">{ages[i]}</th>
              {columns.map((j) => (
                <td className="rl-num" key={j}>
                  <a href={href}>{count(bins[j])}</a>
                </td>
              ))}
              <td className="rep-axis">
                <a
                  href={href}
                  className="rep-stripe"
                  aria-label={ages[i] + ' · ' + count(total) + ' members'}
                  title={count(total) + ' members'}
                >
                  {columns.map((j) => (
                    <i
                      key={j}
                      className={'rep-fill-' + j}
                      style={{ width: (100 * 100 * bins[j]) / members / limit + '%' }}
                    />
                  ))}
                </a>
              </td>
              <td className="rl-num">
                <a href={href} title={count(total) + ' of ' + count(members)}>
                  {share(total, members)}
                </a>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th>All</th>
            {columns.map((i) => (
              <td key={i} className="rl-num">
                <a href={href}>{count(sex[i])}</a>
              </td>
            ))}
            <td colSpan={2} className="rl-num">
              <a href={href}>Median {median}</a>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

function ByTerm({ rows, selected, pick }: { rows: Profile[]; selected: Profile; pick: (p: Profile) => void }) {
  const rank = useRanking('from')
  const sorted = rank.sort(
    rows.map((row) => ({ row, ...profileCounts(row) })),
    {
      from: (p) => p.row.from,
      members: (p) => p.members,
      youngest: (p) => p.youngest / p.members,
      early: (p) => p.early / p.members,
      young: (p) => p.young / p.members,
    },
  )
  return (
    <div>
      <p className="rl-smallsub">Cumulative share of MPs with a recorded age</p>
      <div className="scroll rl-scroller">
        <table className="rl-table rep-history">
          <thead>
            <tr>
              <th>{rank.heading('from', 'Effective')}</th>
              <th className="rl-num">{rank.heading('members', 'Known')}</th>
              <th className="rl-num">{rank.heading('youngest', '≤30')}</th>
              <th className="rl-num">{rank.heading('early', '≤40')}</th>
              <th className="rl-num">{rank.heading('young', '≤45')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(({ row, members, youngest, early, young }) => {
              const href = ageURL(row)
              return (
                <tr key={row.code + row.from} className={row === selected ? 'selected' : ''}>
                  <th scope="row">
                    <button className="rl-link" type="button" aria-pressed={row === selected} onClick={() => pick(row)}>
                      {dateLabel(row.from)}
                    </button>
                  </th>
                  <td className="rl-num">
                    <a href={href}>{count(members)}</a>
                  </td>
                  {[youngest, early, young].map((n, i) => (
                    <td key={i} className="rl-num">
                      <a href={href} title={count(n) + ' of ' + count(members)}>
                        {share(n, members)}
                      </a>
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
const revisions: Record<string, string> = {
  'AT-LC01-2025-03-07': 'IPU revised the count after the formation of a new government.',
  'GE-LC01-2025-07-02': 'IPU revised the count following the revocation of seats.',
  'GE-LC01-2025-09-02': 'The composition changed with twelve replacement members.',
}

export function Composition({
  id,
  name,
  house,
  report,
  month,
  data,
  elections,
}: {
  id: string
  name: string
  house: House
  report?: Report
  month: string
  data: Members
  elections: Election[]
}) {
  const [picked, setPicked] = useState(() => param('cohort'))
  const rows = data.profiles.filter((r) => r.code.slice(3, 5) === house)
  const atDate = profileAt({ profiles: rows, report, month })
  const selected =
    rows.find((p) => p.code + '.' + p.from === picked) ??
    atDate ??
    rows.find((p) => p.from <= month + '-01') ??
    rows.at(-1)
  const pick = (p: Profile) => {
    setPicked(p.code + '.' + p.from)
    update({ cohort: p.code + '.' + p.from })
  }
  const heading = 'Age and sex · ' + name
  if (!selected)
    return (
      <section id="composition">
        <h3>{heading}</h3>
        <p className="rl-smallsub">
          <a href={links.age}>IPU Parline</a> has no age breakdown for this chamber in the archive.
        </p>
      </section>
    )
  const duplicate = rows.find(
    (p) =>
      p !== selected &&
      p.code === selected.code &&
      p.bins.every((b, i) => b.every((v, j) => selected.bins[i][j] === v)),
  )
  const note = revisions[selected.code + '-' + selected.from]
  const ballot = elections.find((election) => ballotProfile({ profiles: rows, election }) === selected)
  const mismatch = selected === atDate && compareVintage({ profile: selected, report }) === 'different'
  const fresh = rows[0]
  return (
    <section id="composition">
      <div className="rl-heading">
        <h3>{heading}</h3>
        <div className="rl-options">
          <label>
            IPU record
            <select
              value={selected.from}
              onChange={(e) => pick(rows.find((p) => p.from === e.target.value)!)}
              aria-label="Age profile effective date"
            >
              {rows.map((p) => (
                <option key={p.code + p.from} value={p.from}>
                  {dateLabel(p.from)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <p className="sub">
        <a href={links.age}>IPU Parline</a> · Ages at renewal or revision ·{' '}
        {house === 'UC' ? 'Upper chamber' : 'Lower or sole chamber'}
        {ballot && (
          <>
            {' '}
            ·{' '}
            <a href={'/societies/politics/?country=' + id + '&ballot=' + ballot.key + '#ballot'}>
              Election of {voteDate(ballot)} →
            </a>
          </>
        )}
      </p>
      {!atDate && (
        <p className="rl-smallsub rep-caveat">
          No matching record for {dateLabel(month + '-01')}. Showing the profile dated{' '}
          <a href={ageURL(selected)}>{dateLabel(selected.from)}</a>.
        </p>
      )}
      {mismatch && (
        <p className="rl-smallsub rep-caveat">
          The <a href={ageURL(selected)}>chamber history</a> and the <a href={links.ratio}>January submission</a>{' '}
          differ. The distribution below uses the chamber history.
        </p>
      )}
      <div className="rl-pair">
        <Distribution profile={selected} />
        <div>
          <ByTerm rows={rows} selected={selected} pick={pick} />
          {selected !== fresh && (
            <p className="rl-smallsub">
              <button type="button" className="rl-link" onClick={() => pick(fresh)}>
                Latest profile · {dateLabel(fresh.from)}
              </button>
            </p>
          )}
          {duplicate && (
            <p className="rl-smallsub">
              The <a href={ageURL(duplicate)}>{dateLabel(duplicate.from)}</a> record has the same age and sex counts.
            </p>
          )}
          {note && (
            <p className="rl-smallsub">
              <a href={ageURL(selected)}>{note}</a>
            </p>
          )}
          {selected.to && (
            <p className="rl-smallsub">
              Record ends <a href={ageURL(selected)}>{dateLabel(selected.to)}</a>.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

function Chairs({
  rows,
  house,
  numeric,
  year,
}: {
  rows: OfficeRow[]
  house: House | 'JC'
  numeric: string
  year: number
}) {
  const scoped = rows.filter((r) => r[1] === house)
  const topics = (Object.keys(portfolios) as Portfolio[]).filter((topic) => scoped.some((r) => r[2] === topic))
  if (!topics.length)
    return house === 'JC' ? null : <p className="rl-smallsub">No Speaker or committee records in this chamber.</p>
  const years = memberPeriods.slice().reverse()
  return (
    <>
      {house === 'JC' && <h4>Joint committees · both chambers</h4>}
      <div className="scroll rep-offices">
        <table className="rl-table">
          <thead>
            <tr>
              <th>{house === 'JC' ? 'Committee' : 'Office'}</th>
              {years.map((n) => (
                <th key={n} className={n === year ? 'rep-column' : ''}>
                  {n}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {topics.map((topic) => (
              <tr key={topic}>
                <th scope="row">{portfolios[topic]}</th>
                {years.map((n) => {
                  const offices = scoped.filter((r) => r[0] === n && r[2] === topic)
                  const href = sdgURL({ numeric, house, year: n, code: topic === 'SPEAKER' ? 'SP' : 'CC' })
                  return (
                    <td key={n} className={n === year ? 'rep-column' : ''}>
                      {offices.length
                        ? offices.map((r, i) => (
                            <a
                              key={i}
                              href={href}
                              title={portfolios[topic] + ' · 1 Jan ' + n + ' · ' + officeLabel(r)}
                              className={
                                r[3] === '-' || r[3] === '?' ? 'rep-quiet' : r[4] === '<=45Y' ? 'rep-younger' : ''
                              }
                            >
                              {officeLabel(r)}
                            </a>
                          ))
                        : '—'}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

export function Leadership({
  name,
  house,
  numeric,
  year,
  roles,
}: {
  name: string
  house: House
  numeric: string
  year: number
  roles: OfficeRow[]
}) {
  return (
    <section id="leadership">
      <h3>Speakers and committee chairs · {name}</h3>
      <p className="sub">
        <a href={links.agenda}>IPU</a> · 1 January · {house === 'UC' ? 'Upper chamber' : 'Lower or sole chamber'} ·{' '}
        <span className="rep-younger">Bold</span> = age 45 or younger
      </p>
      <Chairs rows={roles} house={house} numeric={numeric} year={year} />
      <Chairs rows={roles} house="JC" numeric={numeric} year={year} />
      {roles.length > 0 && (
        <p className="rl-smallsub">
          “Unknown” means a post is recorded without the details shown. A dash means no observation. A chair can cover
          several portfolios.
        </p>
      )}
    </section>
  )
}
