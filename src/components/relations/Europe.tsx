import { useState, type ReactNode } from 'react'
import { EuropeMap } from '../EuropeMap.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import {
  ages,
  allAges,
  allHouseholds,
  allPeople,
  allSexes,
  baseFor,
  byHome,
  cohorts,
  displayPoint,
  europeScale,
  eurostat,
  flagLabel,
  groupName,
  households,
  sexes,
  silc,
  sourceTable,
  type Age,
  type Cohort,
  type EuropeKey,
  type Point,
  type Sample,
  type Sex,
  type SilcData,
} from '../../model/relations/europe.ts'
import { Loading, RankedMap, YearPicker } from './Common.tsx'
import { param, stringChoice, update, useFile } from './hooks.ts'
import './europe.css'

type Selection = { measure: EuropeKey; year: number; group: Cohort }
type Comparison = Selection & {
  id: string
  peer?: string
  layer: SilcData['metrics'][EuropeKey]
  pickGroup: (group: Cohort) => void
  selectYear: (year: number) => void
}

function Cell({
  point,
  group,
  measure,
  chart = false,
}: {
  point?: Point
  group: Cohort
  measure: EuropeKey
  chart?: boolean
}) {
  return (
    <td className="rl-num">
      {point ? (
        <a
          href={sourceTable({ group, key: measure })}
          title={groupName(group) + (point[1] ? ' · ' + flagLabel(point) : '')}
        >
          {displayPoint({ key: measure, point })}
          {chart && (
            <span className="silc-line" aria-hidden="true">
              <i style={{ width: point[0] * (measure === 'socialTrust' ? 10 : 1) + '%' }} />
            </span>
          )}
        </a>
      ) : (
        '—'
      )}
    </td>
  )
}

function ByAge({ view }: { view: Comparison }) {
  const { id, group, measure, year, pickGroup, layer } = view
  const rank = useRanking('default')
  const wave: Sample = layer[id]?.[year] ?? {}
  const sex = byHome(group) ? 'T' : (group[0] as Sex)
  const value = (age: Age, gender: Sex) => wave[`${gender}${age}`]?.[0]
  const order = rank.sort(allAges, {
    age: (a) => allAges.indexOf(a),
    T: (a) => value(a, 'T'),
    F: (a) => value(a, 'F'),
    M: (a) => value(a, 'M'),
  })
  return (
    <div>
      <h4>Age and sex · {id}</h4>
      <table className="rl-table">
        <thead>
          <tr>
            <th>{rank.heading('age', 'Age', true)}</th>
            {allSexes.map((s) => (
              <th className="rl-num" key={s}>
                {rank.heading(s, s === 'T' ? 'All' : sexes[s])}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {order.map((age) => {
            const next: Cohort = `${sex}${age}`
            return (
              <tr key={age} className={next === group ? 'selected' : ''}>
                <th scope="row">
                  <button
                    type="button"
                    className="rl-link"
                    title={'Map ' + groupName(next)}
                    aria-pressed={next === group}
                    onClick={() => pickGroup(next)}
                  >
                    {ages[age]}
                  </button>
                </th>
                {allSexes.map((s) => (
                  <Cell key={s} group={`${s}${age}`} measure={measure} point={wave[`${s}${age}`]} chart />
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

type PairRow = {
  key: string
  label: string
  position: number
  group: Cohort
  first?: Point
  second?: Point
  selected: boolean
  activate: () => void
}
function PairTable({ view, mode }: { view: Comparison; mode: 'households' | 'years' }) {
  const { id, peer, layer, group, measure, year, pickGroup, selectYear } = view
  const rank = useRanking('default')
  const at = (code: string | undefined, when: number, who: Cohort) => (code ? layer[code]?.[when]?.[who] : undefined)
  const isTime = mode === 'years'
  const rows: PairRow[] = isTime
    ? silc[measure].years.toReversed().map((when) => ({
        key: String(when),
        position: when,
        label: String(when),
        group,
        first: at(id, when, group),
        second: at(peer, when, group),
        selected: year === when,
        activate: () => selectYear(when),
      }))
    : allHouseholds.map((who, i) => ({
        key: who,
        position: i,
        label: households[who],
        group: who,
        first: at(id, year, who),
        second: at(peer, year, who),
        selected: group === who,
        activate: () => pickGroup(who),
      }))
  const order = rank.sort(rows, {
    name: (row) => row.position,
    first: (row) => row.first?.[0],
    second: (row) => row.second?.[0],
  })
  const width = (v: number) => v * (measure === 'socialTrust' ? 10 : 1) + '%'
  const title = isTime ? 'Year' : 'Household'
  return (
    <div>
      <h4>{isTime ? groupName(group) : 'Income and household'}</h4>
      <table className="rl-table">
        <thead>
          <tr>
            <th>{rank.heading('name', title, !isTime)}</th>
            <th className="silc-size">
              <span>0</span>
              <span>{measure === 'socialTrust' ? '10' : '100%'}</span>
            </th>
            <th className="rl-num">{rank.heading('first', id)}</th>
            {peer && <th className="rl-num">{rank.heading('second', peer)}</th>}
          </tr>
        </thead>
        <tbody>
          {order.map((row) => (
            <tr
              key={row.key}
              className={
                (row.selected ? 'selected ' : '') + (['QU1', 'DEG1', 'DCH'].includes(row.key) ? 'silc-divider' : '')
              }
            >
              <th scope="row">
                <button className="rl-link" type="button" aria-pressed={row.selected} onClick={row.activate}>
                  {row.label}
                </button>
              </th>
              <td>
                <span className={'silc-bars' + (peer ? ' double' : '')} aria-hidden="true">
                  {row.first && <b style={{ width: width(row.first[0]) }} />}
                  {peer && row.second && <i style={{ width: width(row.second[0]) }} />}
                </span>
              </td>
              <Cell group={row.group} measure={measure} point={row.first} />
              {peer && <Cell group={row.group} measure={measure} point={row.second} />}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Profiles({
  countries,
  name,
  ...view
}: Pick<DeskProps, 'countries'> & Omit<Comparison, 'peer'> & { name: string }) {
  const [partner, compare] = useState(() => param('peer'))
  const { layer, id, year, measure, group } = view
  const others = countries.filter((c) => c.id !== id && layer[c.id])
  const peer = others.find((c) => c.id === partner)
  const selected = { ...view, peer: peer?.id }
  const wave = layer[id]?.[year]
  const time = silc[measure].years.length > 1
  const flags =
    wave &&
    new Set(
      Object.values(wave)
        .flatMap((p) => flagLabel(p).split(' · '))
        .filter(Boolean),
    )
  const partnerPoint = peer && layer[peer.id]?.[year]?.[group]
  const standard = wave?.[allPeople]
  const household = wave?.households
  const discrepancy = standard && household && standard[0] !== household[0]
  return (
    <section className="silc-profiles">
      <div className="rl-heading">
        <h3>
          {name} · {year}
        </h3>
        <div className="rl-options">
          <label>
            Compare with
            <select
              value={peer?.id ?? ''}
              onChange={(e) => {
                compare(e.target.value)
                update({ peer: e.target.value || null })
              }}
            >
              <option value="">No comparison</option>
              {others.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <p className="sub">
        {silc[measure].title} · {groupName(group)}
        {peer && (
          <>
            {' '}
            · <span className="civic-note">{id}</span>{' '}
            <span className="civic-note second">
              {peer.name}{' '}
              {partnerPoint ? (
                <a href={sourceTable({ group, key: measure })}>{displayPoint({ key: measure, point: partnerPoint })}</a>
              ) : (
                '· No observation'
              )}
            </span>
          </>
        )}
        {flags && flags.size > 0 && <> · {[...flags].join(' · ')}</>}
      </p>
      <div
        className={
          'silc-tables' + (!wave || (!household && !time) ? ' history-only' : !time || !household ? ' single-year' : '')
        }
      >
        {time && <PairTable view={selected} mode="years" />}
        {wave && <ByAge view={selected} />}
        {household && <PairTable view={selected} mode="households" />}
      </div>
      {wave && !household && (
        <p className="sub">
          No income or household breakdown for {name} in {year}.
        </p>
      )}
      {discrepancy && (
        <p className="sub">
          Eurostat’s totals differ in the{' '}
          <a href={sourceTable({ group: allPeople, key: measure })}>
            age table ({displayPoint({ point: standard, key: measure })})
          </a>{' '}
          and the{' '}
          <a href={sourceTable({ group: 'households', key: measure })}>
            household table ({displayPoint({ point: household, key: measure })})
          </a>
          . Each keeps its own total.
        </p>
      )}
    </section>
  )
}

function Notes({ measure }: { measure: EuropeKey }) {
  return (
    <details className="civic-method">
      <summary>Survey questions, coverage and sources</summary>
      <p>
        <a href={sourceTable({ group: allPeople, key: measure })}>Age and sex</a> and{' '}
        <a href={sourceTable({ group: 'households', key: measure })}>household tables</a> · People aged 16+ in private
        households. Income fifths rank people within their country by{' '}
        <a href={eurostat.income}>household disposable income adjusted for household size</a>. Each table reports
        separate groups. A household’s location or income cannot be combined here with a person’s age.
      </p>
      <p>
        <a href={eurostat.trust2013}>Trust in 2013</a> used different response anchors from the{' '}
        <a href={eurostat.trust}>later questionnaire</a>. Eurostat flags a break in 2018. The 0–10 rating and the
        EVS/WVS share choosing “most people can be trusted” use different scales.
      </p>
      <p>
        <a href={eurostat.modules + '#page=13'}>Support</a> includes emotional, material and financial help whether
        needed or not.
        <a href={eurostat.modules + '#page=32'}> Feeling left out</a> records agreement with a statement about one’s own
        experience.
      </p>
      <p>
        <a href={eurostat.first}>2015</a> and <a href={eurostat.modules + '#page=14'}>2022</a> cover the preceding 12
        months. Informal volunteering includes helping relatives in another household.
        <a href={eurostat.participation}> Civic action</a> includes online participation and excludes voting. The same
        person can report several kinds of activity.
      </p>
      <p>
        Blank cells mark missing observations. Samples and collection methods vary across countries and years. Small
        differences can reflect sampling error.
        <a href={eurostat.reuse}> Eurostat EU-SILC · © European Union 2026</a> · Extract dated 16 Dec 2026.
        Non-commercial use for the UK and Kosovo. The atlas selected and reformatted the data. Eurostat bears no
        responsibility for this presentation or its conclusions.
      </p>
    </details>
  )
}

export function Europe({
  id,
  choose,
  countries,
  measure,
  year,
  selectYear,
  controls,
}: DeskProps & {
  measure: EuropeKey
  year: number
  selectYear: (year: number) => void
  controls: ReactNode
}) {
  const [group, pick] = useState(() => stringChoice<Cohort>({ key: 'group', allowed: cohorts, initial: allPeople }))
  const pickGroup = (next: Cohort) => {
    pick(next)
    update({ group: next === allPeople ? null : next })
  }
  const request = useFile<SilcData>('/atlas/relations/europe.json')
  const item = silc[measure]
  const title = item.title + ' · ' + groupName(group) + ' · ' + year
  const head = (
    <div className="rl-heading">
      <h2>Social ties in Europe</h2>
      <div className="rl-options silc-controls">
        {controls}
        <select aria-label="Population group" value={group} onChange={(e) => pickGroup(e.target.value as Cohort)}>
          {allSexes.map((sex) => (
            <optgroup key={sex} label={sexes[sex]}>
              {allAges.map((age) => {
                const value: Cohort = `${sex}${age}`
                return (
                  <option key={age} value={value}>
                    {groupName(value)}
                  </option>
                )
              })}
            </optgroup>
          ))}
          <optgroup label="Household">
            {allHouseholds.map((code) => (
              <option key={code} value={code}>
                {groupName(code)}
              </option>
            ))}
          </optgroup>
        </select>
        {item.years.length > 1 ? <YearPicker years={item.years} year={year} pick={selectYear} /> : <span>{year}</span>}
      </div>
    </div>
  )
  if (!request.data)
    return (
      <>
        {head}
        <Loading what="Eurostat profiles" request={request} />
      </>
    )
  const { codes, shapes, metrics } = request.data
  const layer = metrics[measure]
  const marks = countries
    .filter((c) => codes[c.id])
    .map((c) => {
      const row = layer[c.id]?.[year]?.[group]
      return { ...c, value: row?.[0], label: displayPoint({ key: measure, point: row }), detail: flagLabel(row) }
    })
  const name = countries.find((c) => c.id === id)?.name ?? id
  const scale = europeScale(measure)
  const sample = layer[id]?.[year]
  const point = sample?.[group]
  const reference = baseFor(group)
  const total = sample?.[reference]
  const recent = item.years.findLast((y) => layer[id]?.[y]?.[group])
  const url = sourceTable({ group, key: measure })
  return (
    <>
      {head}
      <p className="sub">
        <strong className="civic-title-mobile">{title}</strong>
        {item.note} · Age 16+ · <a href={url}>Eurostat EU-SILC</a>
      </p>
      <RankedMap
        id={id}
        choose={choose}
        marks={marks}
        title={title}
        scale={scale}
        valueTitle={measure === 'socialTrust' ? 'Mean' : 'Share'}
        regionalMap={(preview) => (
          <EuropeMap
            id={id}
            choose={choose}
            preview={preview}
            marks={marks}
            scale={scale}
            title={title}
            shapes={shapes}
          />
        )}
        caption={
          <>
            <p className="rl-selected">
              <strong>{name}</strong> · {year} · {groupName(group)}{' '}
              {point ? (
                <>
                  <a href={url}>
                    <strong>{displayPoint({ key: measure, point })}</strong>
                  </a>
                  {point[1] && ' · ' + flagLabel(point)}
                </>
              ) : (
                <>
                  {' '}
                  · {codes[id] ? 'No observation' : 'Outside this survey'}
                  {recent && (
                    <>
                      {' '}
                      ·{' '}
                      <button type="button" className="rl-link" onClick={() => selectYear(recent)}>
                        View {recent}
                      </button>
                    </>
                  )}
                </>
              )}
              {reference !== group && total && (
                <>
                  {' '}
                  · Full sample <a href={url}>{displayPoint({ key: measure, point: total })}</a>
                </>
              )}
            </p>
            <p className="sub">† Low reliability · ‡ Break in series · * Provisional</p>
          </>
        }
      />
      {layer[id] && (
        <Profiles
          key={id}
          layer={layer}
          year={year}
          countries={countries}
          name={name}
          id={id}
          measure={measure}
          group={group}
          pickGroup={pickGroup}
          selectYear={selectYear}
        />
      )}
      <Notes measure={measure} />
    </>
  )
}
