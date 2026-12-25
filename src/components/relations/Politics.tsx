import { lazy, useMemo, useState, type ReactNode } from 'react'
import { AtlasPart } from '../AtlasPart.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import { Europe } from './Europe.tsx'
import { europeKeys, isEurope, silc, type EuropeKey } from '../../model/relations/europe.ts'
import { Opinion } from './Opinion.tsx'
import {
  actionNames,
  gapNames,
  isOpinion,
  opinionKeys,
  questionTitle,
  trustNames,
  waveChoices,
  type OpinionKey,
} from '../../model/relations/opinion.ts'
import { published } from '../../model/atlas-sections.ts'
import {
  asReturn,
  eligible,
  electionYear,
  expertKeys,
  expertSource,
  indicators,
  isElection,
  periods,
  politicalScale,
  politicalSources as links,
  returnsKeys,
  series,
  target,
  title,
  voteDate,
  type Elections,
  type Expert,
  type ExpertKey,
  type Government,
  type Measure,
  type ReturnKey,
} from '../../model/relations/politics.ts'
import {
  isMemberMeasure,
  memberKeys,
  memberMeasures,
  memberYears,
  hasDecember,
  type MemberMeasure,
  type Members,
} from '../../model/relations/representation.ts'
import { Ballot } from './Ballot.tsx'
import type { CoalitionBook } from '../../model/relations/coalitions.ts'
import { Civic } from './Civic.tsx'
import {
  groups,
  groupKeys,
  isValues,
  valueGroup,
  valueKeys,
  values,
  type ValueKey,
} from '../../model/relations/values.ts'
import { Institutions, PoliticalMethods } from './Institutions.tsx'
import { Loading, RankedMap, YearChart, YearPicker } from './Common.tsx'
import { compact, count, decimal, param, stringChoice, update, useFile } from './hooks.ts'
import './politics.css'

const expertLabel = (n: number) => decimal(n, 3)
function Comparison({
  id,
  countries,
  measure,
  year,
  expert,
  government,
  selectYear,
}: Pick<DeskProps, 'id' | 'countries'> & {
  measure: ExpertKey
  year: number
  expert: Expert
  government?: Government
  selectYear: (year: number) => void
}) {
  const [pair, pick] = useState(() => ({ id, other: param('peer') }))
  const others = countries.filter((c) => c.id !== id && c.id !== 'PSE' && expert[c.id])
  const chosen = pair.id === id ? pair.other : ''
  const peer =
    others.find((c) => c.id === chosen) ??
    (id === 'LBN' && chosen !== 'none' ? others.find((c) => c.id === 'CHE') : undefined)
  const name = countries.find((c) => c.id === id)?.name ?? id
  const max = measure === 'polarization' ? 4 : 1
  const href = expertSource(measure)
  const format = (place: string) => {
    const d = expert[place]?.[year]
    return d ? '68% interval ' + expertLabel(d[1]) + '–' + expertLabel(d[2]) : 'No estimate'
  }
  const chart = (code: string, label: string, muted = false) => {
    const points = series({ expert, id: code, measure }).map((r) => ({
      ...r,
      note: r.value != null ? expertLabel(r.low) + '–' + expertLabel(r.high) : undefined,
    }))
    return (
      <div key={code}>
        <YearChart
          name={label}
          points={points}
          pick={selectYear}
          year={year}
          format={expertLabel}
          peak={max}
          muted={muted}
          href={href}
        />
        <p className="rl-smallsub">
          <a href={href}>{format(code)}</a>
          {government?.units[code]?.[year] && government.units[code][year] !== label && (
            <> · {government.units[code][year]}</>
          )}
        </p>
      </div>
    )
  }
  return (
    <section className="political-trends">
      <div className="rl-heading">
        <h3>{title(measure)} · 1946–2025</h3>
        {id !== 'PSE' && (
          <div className="rl-options">
            <label>
              Compare with
              <select
                value={peer?.id ?? 'none'}
                onChange={(e) => {
                  pick({ id, other: e.target.value })
                  update({ peer: e.target.value === 'none' && id !== 'LBN' ? null : e.target.value })
                }}
              >
                <option value="none">No comparison</option>
                {others.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>
      {id === 'PSE' ? (
        <div className="rl-pair">
          {chart('PSE', 'West Bank')}
          {chart('PSG', 'Gaza Strip', true)}
        </div>
      ) : (
        <div className={peer ? 'rl-pair' : ''}>
          {chart(id, name)}
          {peer && chart(peer.id, peer.name, true)}
        </div>
      )}
    </section>
  )
}

type PoliticalMeasure = Measure | ValueKey | OpinionKey | EuropeKey | MemberMeasure
function viewYears(key: PoliticalMeasure) {
  if (isValues(key)) return []
  if (isMemberMeasure(key)) return memberYears(key)
  if (isEurope(key)) return silc[key].years
  return isOpinion(key) ? waveChoices(key) : periods(key)
}
function politicalYear(key: PoliticalMeasure, requested: number) {
  const choices = viewYears(key)
  return choices.includes(requested) ? requested : (choices.at(-1) ?? 0)
}
function Measures({ measure, pick }: { measure: PoliticalMeasure; pick: (next: PoliticalMeasure) => void }) {
  return (
    <select value={measure} aria-label="Political measure" onChange={(e) => pick(e.target.value as PoliticalMeasure)}>
      {(
        [
          ['Election results', Object.keys(returnsKeys)],
          ['Institutional assessments', Object.keys(expertKeys)],
        ] as const
      ).map(([group, keys]) => (
        <optgroup key={group} label={group}>
          {keys.map((k) => (
            <option key={k} value={k}>
              {title(k as Measure)}
            </option>
          ))}
        </optgroup>
      ))}
      <optgroup label="IPU · Representation and eligibility">
        {memberKeys.map((k) => (
          <option key={k} value={k}>
            {memberMeasures[k]}
          </option>
        ))}
      </optgroup>
      {(
        [
          ['OECD · Trust and political voice', trustNames],
          ['OECD · Trust by group', gapNames],
          ['OECD · Civic participation', actionNames],
        ] as const
      ).map(([group, keys]) => (
        <optgroup key={group} label={group}>
          {keys.map((k) => (
            <option key={k} value={k}>
              {questionTitle(k)}
            </option>
          ))}
        </optgroup>
      ))}
      <optgroup label="Eurostat · Social ties in Europe">
        {europeKeys.map((k) => (
          <option key={k} value={k}>
            {silc[k].title}
          </option>
        ))}
      </optgroup>
      {groupKeys.map((group) => (
        <optgroup key={group} label={'EVS/WVS · ' + groups[group]}>
          {valueGroup(group).map((k) => (
            <option key={k} value={k}>
              {values[k][4]}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}

const Representation = lazy(() => import('./Representation.tsx'))
const Switzerland = lazy(() => import('./Switzerland.tsx'))
const Coalitions = lazy(() => import('./Coalitions.tsx'))

export default function Politics({ id, choose, countries, divides }: DeskProps) {
  const [measure, pick] = useState(() =>
    stringChoice<PoliticalMeasure>({
      key: 'measure',
      allowed: [...indicators, ...valueKeys, ...opinionKeys, ...europeKeys, ...memberKeys],
      initial: 'turnout',
    }),
  )
  const [year, setYear] = useState(() => politicalYear(measure, Number(param('year'))))
  const elections = useFile<Elections>('/atlas/relations/parline.json')
  const members = useFile<Members>('/atlas/relations/members/' + id + '.json')
  const coalitions = useFile<CoalitionBook>('/atlas/relations/coalitions/' + id + '.json')
  const institutions = useFile<Government>('/atlas/relations/governments/' + id + '.json')
  const selectYear = (next: number) => {
    setYear(next)
    update({ measure, year: next, ballot: null })
  }
  const setMeasure = (next: PoliticalMeasure) => {
    const period = politicalYear(next, viewYears(measure).at(-1) === year ? 0 : year)
    pick(next)
    setYear(period)
    update({
      measure: next,
      year: period || null,
      ballot: null,
      cohort: null,
      ...(!isMemberMeasure(next) ? { house: null } : {}),
      ...(!isMemberMeasure(next) || !hasDecember(next) || period !== 2026 ? { month: null } : {}),
      ...(!isEurope(next) ? { group: null } : {}),
      ...(!isValues(next) ? { study: null, peerStudy: null, region: null } : {}),
    })
  }
  const controls = <Measures measure={measure} pick={setMeasure} />
  const name = countries.find((c) => c.id === id)?.name ?? id
  const list = elections.data?.[id] ?? []
  const current =
    !isValues(measure) && !isOpinion(measure) && !isEurope(measure) && !isMemberMeasure(measure) && isElection(measure)
      ? eligible({ list, year })
      : undefined
  return (
    <div className="relations politics">
      {isMemberMeasure(measure) ? (
        <AtlasPart title="Political representation">
          <Representation
            key={measure}
            id={id}
            choose={choose}
            countries={countries}
            measure={measure}
            year={year}
            selectYear={selectYear}
            controls={controls}
            members={members}
            elections={list}
          />
        </AtlasPart>
      ) : isValues(measure) ? (
        <Civic id={id} choose={choose} countries={countries} measure={measure} pick={setMeasure} controls={controls} />
      ) : isEurope(measure) ? (
        <Europe
          id={id}
          choose={choose}
          countries={countries}
          measure={measure}
          year={year}
          selectYear={selectYear}
          controls={controls}
        />
      ) : isOpinion(measure) ? (
        <Opinion
          id={id}
          choose={choose}
          countries={countries}
          measure={measure}
          pick={setMeasure}
          controls={controls}
          selectYear={selectYear}
          year={year}
        />
      ) : elections.data ? (
        <PoliticalMap
          id={id}
          choose={choose}
          countries={countries}
          name={name}
          measure={measure}
          year={year}
          selectYear={selectYear}
          controls={controls}
          elections={elections.data}
          government={institutions.data}
        />
      ) : (
        <Loading what="election records" request={elections} />
      )}
      <nav className="political-switch" aria-label="Compare political measures">
        <span>Map</span>
        {(
          [
            'turnout',
            'largest',
            'women',
            'youngRatio',
            'polarization',
            'people',
            'members',
            'government',
            'formal',
          ] as const
        ).map((k) => (
          <button
            type="button"
            key={k}
            className="rl-link"
            onClick={() => setMeasure(k)}
            aria-pressed={k === 'youngRatio' ? isMemberMeasure(measure) : k === measure}
          >
            {k === 'youngRatio'
              ? 'Representation'
              : k === 'largest'
                ? 'Largest group'
                : k === 'people'
                  ? 'Social trust'
                  : k === 'members'
                    ? 'Party membership'
                    : k === 'government'
                      ? 'Trust in government'
                      : k === 'formal'
                        ? 'Volunteering in Europe'
                        : title(k)}
          </button>
        ))}
        {Boolean(coalitions.data?.polls.length) && <a href="#coalitions">Votes to office ↓</a>}
        {divides && <a href={divides}>{name} · Divides →</a>}
        <a href={id === 'CHE' ? '#swiss' : '/societies/politics/?country=CHE#swiss'}>Swiss federal votes →</a>
        {published.includes('lebanon') && (id === 'LBN' || id === 'CHE') && (
          <a href="/societies/lebanon/">Lebanon and Switzerland →</a>
        )}
      </nav>
      {elections.data && (
        <Ballot
          id={id}
          members={members.data}
          coalitions={coalitions.data}
          list={list}
          name={name}
          current={current}
          key={id + '-' + measure + '-' + year}
        />
      )}
      {coalitions.data ? (
        <AtlasPart title="Elections and cabinets">
          <Coalitions key={id} id={id} name={name} book={coalitions.data} elections={list} />
        </AtlasPart>
      ) : (
        <Loading what="elections and cabinet starts" request={coalitions} />
      )}
      {id === 'CHE' && (
        <AtlasPart title="Swiss referendums">
          <Switzerland />
        </AtlasPart>
      )}
      {institutions.data ? (
        <Institutions data={institutions.data} key={id} />
      ) : (
        <Loading what="earlier governments" request={institutions} />
      )}
      <PoliticalMethods />
    </div>
  )
}

function PoliticalMap({
  id,
  choose,
  countries,
  name,
  elections,
  government,
  measure,
  year,
  selectYear,
  controls,
}: DeskProps & {
  name: string
  elections: Elections
  government?: Government
  measure: ReturnKey | ExpertKey
  year: number
  selectYear: (next: number) => void
  controls: ReactNode
}) {
  const measured = isElection(measure)
  const expert = useFile<Expert>(!measured ? '/atlas/relations/expert/' + measure + '.json' : '')
  const scale = useMemo(() => politicalScale({ measure, elections }), [measure, elections])
  const list = elections[id] ?? []
  const current = measured ? eligible({ list, year }) : undefined
  const election = current ? asReturn(current) : undefined
  const yearColumn: Record<string, number> = {}
  const format = (v: number, short = true) =>
    measured
      ? returnsKeys[measure][2].startsWith('%')
        ? decimal(v, 2) + '%'
        : short
          ? compact(v)
          : count(v)
      : expertLabel(v)
  const marks = countries.map((c) => {
    const row = measured ? eligible({ list: elections[c.id], year }) : undefined
    if (row) yearColumn[c.id] = electionYear(row)
    const estimate = c.id !== 'PSE' ? expert.data?.[c.id]?.[year] : undefined
    const value = measured ? (row ? asReturn(row).values[measure] : undefined) : estimate?.[0]
    const detail = row
      ? voteDate(row)
      : estimate
        ? '68% interval ' + expertLabel(estimate[1]) + '–' + expertLabel(estimate[2])
        : ''
    return { ...c, value, detail, label: value != null ? format(value) : '—' }
  })
  const here = marks.find((c) => c.id === id)
  const source = measured ? (election ? target({ measure, election }) : links.ipu) : expertSource(measure)
  const body = measured ? 'Parliamentary elections' : 'Political institutions'
  const subtitle = measured ? (
    <>
      {returnsKeys[measure][1]} · Latest full renewal ending in {year - 4}–{year} · <a href={links.ipu}>IPU Parline</a>{' '}
      and linked returns
    </>
  ) : (
    <>
      {expertKeys[measure][1]} · <a href={source}>V-Dem v16</a> · {year} expert-based index
    </>
  )
  const label = measured ? (current ? voteDate(current) : 'No full renewal in this window') : year
  const caption = (
    <p className="rl-selected">
      <strong>{name}</strong> · {label}{' '}
      {here?.value != null ? (
        <a href={source}>
          <b>{format(here.value, false)}</b>
        </a>
      ) : !measured && id === 'PSE' ? (
        ' · Separate Gaza and West Bank estimates below'
      ) : measured && !current ? (
        ''
      ) : (
        ' · No observation'
      )}
    </p>
  )
  const loaded = measured || expert.data
  return (
    <>
      <div className="rl-heading">
        <h2>{body}</h2>
        <div className="rl-options">
          {controls}
          <YearPicker
            year={year}
            years={periods(measure)}
            pick={selectYear}
            label={measured ? 'Last year of election window' : 'Observation year'}
          />
        </div>
      </div>
      <p className="sub">{subtitle}</p>
      {loaded ? (
        <RankedMap
          marks={marks}
          id={id}
          choose={choose}
          title={title(measure) + ' · ' + year}
          scale={scale}
          caption={caption}
          secondary={measured ? { name: 'Year', values: yearColumn } : undefined}
          valueTitle={measured && measure === 'turnout' ? 'Turnout' : measured ? 'Value' : 'Index'}
        />
      ) : (
        <Loading what="institutional estimates" request={expert} />
      )}
      {!measured && expert.data && (
        <Comparison
          id={id}
          countries={countries}
          measure={measure}
          year={year}
          expert={expert.data}
          government={government}
          selectYear={selectYear}
        />
      )}
    </>
  )
}
