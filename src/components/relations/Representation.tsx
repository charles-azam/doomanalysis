import { useMemo, useState, type ReactNode } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import type { Election } from '../../model/relations/politics.ts'
import {
  ageURL,
  compareVintage,
  disclosure,
  hasDecember,
  ipuMemberSources as links,
  memberMeasures,
  memberScale,
  memberValue,
  memberYears,
  populationYears,
  profileAt,
  profileCounts,
  reportURL,
  type House,
  type MemberMeasure,
  type Members,
  type Report,
  type Reports,
  type RepresentationData,
} from '../../model/relations/representation.ts'
import { Composition, Leadership } from './Composition.tsx'
import { Loading, RankedMap } from './Common.tsx'
import { count, decimal, param, update, useFile } from './hooks.ts'
import './representation.css'

const cohortMeasures = [
  ['Aged ≤45', 'youngCount', 'youngShare', 'youngRatio'],
  ['Aged ≤40', 'earlyCount', 'earlyShare', 'earlyRatio'],
  ['Women', 'womenServingCount', 'womenShare', 'womenRatio'],
] as const
const monthLabel = (month: string) => '1 ' + (month.endsWith('-12') ? 'Dec ' : 'Jan ') + month.slice(0, 4)
function format(n: number, key: MemberMeasure) {
  if (key.endsWith('Ratio')) return decimal(n, 4) + '×'
  if (key.endsWith('Share')) return decimal(n, 2) + '%'
  return count(n)
}
function description(key: MemberMeasure) {
  if (key.endsWith('Ratio'))
    return (
      <>
        Share of MPs ÷ share of the population old enough for office ·{' '}
        <a href={links.method + '#page=13'}>1× is proportional</a>
      </>
    )
  if (key === 'womenShare') return 'Women ÷ serving members'
  if (key === 'womenServingCount') return 'Serving members'
  if (key === 'standAge' || key === 'voteAge') return 'Minimum age in years recorded by the IPU'
  return 'Age at renewal · Members with reported ages'
}
type Columns = { numeric: string; house: House; month: string; record?: Report }
function Figure({ columns, measure }: { columns: Columns; measure: MemberMeasure }) {
  const n = memberValue({ ...columns, measure })
  if (n == null) return <>—</>
  const href = reportURL({ ...columns, measure })
  const title =
    measure === 'womenShare'
      ? count(columns.record!.womenServingCount!) + ' ÷ ' + count(columns.record!.serving!) + ' × 100'
      : memberMeasures[measure] + ' · ' + monthLabel(columns.month)
  return (
    <a href={href} title={title}>
      {format(n, measure)}
    </a>
  )
}

function People({ columns, measure }: { columns: Columns; measure: MemberMeasure }) {
  const dec = columns.month.endsWith('-12')
  return (
    <div>
      <h4>Parliament · {monthLabel(columns.month)}</h4>
      <table className="rl-table rep-people">
        <thead>
          <tr>
            <th>Group</th>
            <th className="rl-num">MPs</th>
            <th className="rl-num">Share</th>
            {!dec && (
              <>
                <th className="rep-axis">
                  <span>0</span>
                  <span>1×</span>
                  <span>2×</span>
                </th>
                <th className="rl-num">Ratio</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {cohortMeasures.map(([label, number, part, ratio]) => {
            if (part === 'earlyShare' && columns.month < '2026-01') return null
            const n = columns.record?.[ratio]
            return (
              <tr key={label} className={measure === part || measure === number || measure === ratio ? 'selected' : ''}>
                <th scope="row">{label}</th>
                <td className="rl-num">
                  <Figure columns={columns} measure={number} />
                </td>
                <td className="rl-num">
                  <Figure columns={columns} measure={part} />
                </td>
                {!dec && (
                  <>
                    <td className="rep-axis">
                      {n != null && (
                        <a
                          className="rep-gauge"
                          href={reportURL({ ...columns, measure: ratio })}
                          aria-label={label + ' · ' + format(n, ratio)}
                        >
                          <i style={{ width: 50 * n + '%' }} />
                        </a>
                      )}
                    </td>
                    <td className="rl-num">
                      <Figure columns={columns} measure={ratio} />
                    </td>
                  </>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="rl-smallsub">
        Voting age <Figure columns={columns} measure="voteAge" /> · Eligible for office at{' '}
        <Figure columns={columns} measure="standAge" />
        {columns.record?.serving != null && (
          <>
            {' '}
            ·{' '}
            <a href={reportURL({ ...columns, measure: 'womenServingCount' })}>
              {count(columns.record.serving)} serving MPs
            </a>
          </>
        )}
      </p>
    </div>
  )
}

function Trend({
  columns,
  measure,
  records,
  select,
}: {
  columns: Columns
  measure: MemberMeasure
  records?: Reports
  select: (month: string) => void
}) {
  const group = cohortMeasures.find(([, n, p, r]) => measure === n || measure === p || measure === r)
  const periods = [...memberYears(measure).map((y) => y + '-01'), '2026-12'].reverse()
  return (
    <div>
      <h4>
        {group ? group[0] + ' in parliament' : 'Age thresholds'} ·{' '}
        {columns.house === 'UC' ? 'Upper chamber' : 'Lower or sole chamber'}
      </h4>
      <table className="rl-table rep-trend">
        <thead>
          <tr>
            <th>Date</th>
            {(group ? ['MPs', 'Share', 'Ratio'] : ['Vote', 'Stand']).map((label) => (
              <th key={label} className="rl-num">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {periods.map((month) => {
            const active = month === columns.month
            const valid = !month.endsWith('-12') || hasDecember(measure)
            return (
              <tr key={month} className={active ? 'selected' : ''}>
                <th scope="row">
                  {valid ? (
                    <button type="button" className="rl-link" aria-pressed={active} onClick={() => select(month)}>
                      {monthLabel(month)}
                    </button>
                  ) : (
                    monthLabel(month)
                  )}
                </th>
                {(group ? [group[1], group[2], group[3]] : (['voteAge', 'standAge'] as const)).map((key) => (
                  <td className="rl-num" key={key}>
                    <Figure columns={{ ...columns, month, record: records?.[month] }} measure={key} />
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
function Coverage({ month, data, report }: { month: string; data: Members; report: Report }) {
  const profile = profileAt({ profiles: data.profiles, month, report })
  if (!profile || report.youngShare == null) return null
  const calculated = profileCounts(profile)
  if (compareVintage({ profile, report }) === 'different')
    return (
      <p className="rl-smallsub rep-caveat">
        The January return and <a href="#composition">IPU chamber profile</a> differ. The profile gives{' '}
        <a href={ageURL(profile)}>
          {count(calculated.young)} of {count(calculated.members)} aged 45 or under
        </a>
        .
      </p>
    )
  if (profile.missing == null && !report.serving) return null
  if (!profile.missing && report.serving === calculated.members) return null
  return (
    <p className="rl-smallsub rep-caveat">
      <a href={ageURL(profile)}>
        {count(calculated.members)} recorded ages at renewal
        {profile.missing != null ? ' · ' + count(profile.missing) + ' missing' : ''}
      </a>
      {report.serving != null && (
        <>
          {' '}
          ·{' '}
          <a href="#composition">
            {count(report.serving)} members in office on {monthLabel(month)}
          </a>
        </>
      )}
    </p>
  )
}

function Methods({ year }: { year: number }) {
  const base = populationYears[year]
  return (
    <details className="rl-disclosure rep-method">
      <summary>Sources, eligibility and reporting dates</summary>
      <dl>
        <dt>Ratio</dt>
        <dd>
          <a href={links.ratio}>IPU · SDG 16.7.1(a)</a> compares a group’s share of MPs with its share of residents at
          or above the minimum age for that chamber. A ratio of 0.5× means half the proportional share. The population
          includes people who cannot vote.{' '}
          {base && (
            <>
              The {year} comparison uses <a href={links.method + '#page=13'}>UN population figures for {base}</a>.
            </>
          )}
        </dd>
        <dt>Ages</dt>
        <dd>
          <a href={links.age}>Parline</a> records age at renewal, with occasional revisions. Shares use MPs with known
          ages. The median shows the band containing the middle member, or both bands if the two central members differ.
        </dd>
        <dt>Women</dt>
        <dd>
          <a href={links.women}>Monthly IPU counts</a> give women in office and all serving members. The share uses
          these two counts. Changes in membership and vacancies can produce different totals from the election.
        </dd>
        <dt>Leadership</dt>
        <dd>
          <a href={links.method + '#page=10'}>IPU</a> checks age annually for chairs and speakers. The figures count
          positions. Several chairs can share a portfolio. January 2026 reports two overlapping age cutoffs. Only the
          45-year split appears here.
        </dd>
        <dt>Dates</dt>
        <dd>
          The <a href={links.method}>UN indicator</a> follows January returns. December 2026 is a separate IPU snapshot
          without population ratios. A dash means no value for that observation.
        </dd>
        <dt>Reuse</dt>
        <dd>
          Inter-Parliamentary Union, Parline · adapted under <a href={links.terms}>CC BY-NC-SA 4.0</a>. SDG series via
          the UN Statistics Division.
        </dd>
      </dl>
    </details>
  )
}

export default function Representation({
  id,
  choose,
  countries,
  measure,
  year,
  selectYear,
  controls,
  members,
  elections,
}: DeskProps & {
  measure: MemberMeasure
  year: number
  selectYear: (year: number) => void
  controls: ReactNode
  members: ReturnType<typeof useFile<Members>>
  elections: Election[]
}) {
  const world = useFile<RepresentationData>('/atlas/relations/representation.json')
  const [house, setHouse] = useState<House>(() => (param('house') === 'upper' ? 'UC' : 'LC'))
  const [dec, setDec] = useState(() => param('month') === '12')
  const december = hasDecember(measure) && year === 2026 && dec
  const month = december ? '2026-12' : year + '-01'
  const periods = memberYears(measure).map((y) => y + '-01')
  if (hasDecember(measure)) periods.push('2026-12')
  const select = (next: string) => {
    const end = next.endsWith('-12')
    setDec(end)
    selectYear(+next.slice(0, 4))
    update({ month: end ? '12' : null, cohort: null })
  }
  const chamber = (next: House) => {
    setHouse(next)
    update({ house: next === 'UC' ? 'upper' : null, cohort: null, ballot: null })
  }
  const scale = useMemo(() => memberScale({ data: world.data ?? {}, measure }), [world.data, measure])
  const place = countries.find((c) => c.id === id)
  const name = place?.name ?? id
  const numeric = place?.numeric ?? ''
  const records = world.data?.[id]?.[house]
  const record = records?.[month]
  const columns = { house, month, numeric, record }
  const marks = countries.map((c) => {
    const report = world.data?.[c.id]?.[house]?.[month]
    const value = memberValue({ measure, record: report })
    const detail = report?.suspended ? 'Chamber inactive' : report?.name
    return { ...c, value, detail, label: value == null ? '—' : format(value, measure) }
  })
  const note = disclosure({ id, house, year })
  const seen = record && !record.suspended
  const href = reportURL({ ...columns, measure })
  const title = memberMeasures[measure]
  const focus = memberValue({ measure, record })
  return (
    <section id="representation" className="rep-section">
      <div className="rl-heading rep-controls">
        <h2>Representation in parliament</h2>
        <div className="rl-options">
          {controls}
          <select value={house} aria-label="Parliamentary chamber" onChange={(e) => chamber(e.target.value as House)}>
            <option value="LC">Lower or sole</option>
            <option value="UC">Upper</option>
          </select>
          <select value={month} aria-label="Report date" onChange={(e) => select(e.target.value)}>
            {periods.reverse().map((p) => (
              <option key={p} value={p}>
                {monthLabel(p)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="sub">
        <a href={href}>{title}</a> · {description(measure)}
      </p>
      {world.data ? (
        <RankedMap
          marks={marks}
          id={id}
          choose={choose}
          title={title + ' · ' + monthLabel(month)}
          scale={scale}
          valueTitle={
            measure.endsWith('Ratio')
              ? 'Ratio'
              : measure.endsWith('Count')
                ? 'MPs'
                : measure.endsWith('Age')
                  ? 'Years'
                  : 'Share'
          }
          caption={
            <p className="rl-selected">
              <strong>{name}</strong>
              {record && <> · {record.name}</>} · {monthLabel(month)} ·{' '}
              {focus != null ? (
                <a href={href}>
                  <b>{format(focus, measure)}</b>
                </a>
              ) : record?.suspended ? (
                'Chamber inactive'
              ) : !records && house === 'UC' ? (
                'No upper chamber in this archive'
              ) : (
                'No observation'
              )}
              {!records && house === 'UC' && (
                <>
                  {' '}
                  ·{' '}
                  <button type="button" className="rl-link" onClick={() => chamber('LC')}>
                    Lower or sole
                  </button>
                </>
              )}
            </p>
          }
        />
      ) : (
        <Loading request={world} what="parliamentary representation" />
      )}
      {world.data && seen && (
        <>
          <div className="rl-pair rep-summary">
            <People columns={columns} measure={measure} />
            <Trend columns={columns} records={records} measure={measure} select={select} />
          </div>
          {!december && note && (
            <p className="rl-smallsub">
              <a href={reportURL({ ...columns, measure: id === 'TKM' ? 'youngRatio' : 'womenRatio' })}>{note}</a>
            </p>
          )}
          {members.data && <Coverage data={members.data} month={month} report={record} />}
        </>
      )}
      {world.data && members.data ? (
        <>
          <Composition
            key={id + house + month}
            data={members.data}
            month={month}
            name={name}
            id={id}
            house={house}
            report={record}
            elections={elections}
          />
          <Leadership
            numeric={numeric}
            name={name}
            roles={members.data.roles}
            house={house}
            year={december ? 0 : year}
          />
        </>
      ) : !members.data ? (
        <Loading request={members} what="members’ ages and committee roles" />
      ) : null}
      <Methods year={year} />
    </section>
  )
}
