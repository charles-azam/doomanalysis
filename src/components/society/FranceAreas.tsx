import TableScroll from './TableScroll.tsx'
import { useState, useCallback, useMemo } from 'react'
import { useRanking } from '../useRanking.tsx'
import { regionalSources } from '../../data/atlas/society/regional.ts'
import { figure, share } from '../../model/society/figures.ts'
import {
  areaSettings,
  frActivities,
  frAges,
  frEmployed,
  frMapScale,
  frMeasures,
  frName,
  frObservation,
  frSex,
  frSources,
  type FranceArea,
  type FranceAreas as Census,
  type FrChoice,
} from '../../model/society/france.ts'
import type { LocalReading, RegionalSheet } from '../../model/society/regions.ts'
import { useData, useQuery, updateQuery } from './useData.ts'
import { Waiting } from './Series.tsx'
import RegionalMap from './RegionalMap.tsx'
import './regions.css'

type Values = ReturnType<typeof frObservation>
type Reading = LocalReading & Values
type View = {
  names: Map<string, string>
  archive: Census
  choice: FrChoice
  list: Reading[]
  selected: Reading
  national: Values
  source: string
  pick: (id: string) => void
}
const amount = (value?: number | null, abbreviated = false) => figure({ value, abbreviated })
const rate = (value?: number | null) => figure({ value, decimals: 2, suffix: '%' })
const label = (code: string, names: Map<string, string>) => (code === 'all' ? 'All countries' : frName({ code, names }))
const prior = (frResidence: string) => updateQuery({ frResidence })

function AreaControls({ view }: { view: View }) {
  const { choice, archive, names } = view
  const { group, metric, age, sex, count } = choice
  const groups = (arr: string[]) =>
    arr
      .filter((k) => k !== 'all')
      .sort((a, b) => label(a, names).localeCompare(label(b, names)))
      .map((k) => (
        <option key={k} value={k}>
          {label(k, names)}
        </option>
      ))
  return (
    <div className="migration-tools fr-area-tools">
      <select
        value={metric}
        aria-label="Department measure"
        onChange={(e) => updateQuery({ frMeasure: e.target.value })}
      >
        {Object.entries(frMeasures).map(([v, name]) => (
          <option key={v} value={v}>
            {name}
          </option>
        ))}
      </select>
      {metric === 'birth' ? (
        <>
          <select
            aria-label="Immigrant birthplace"
            value={group}
            onChange={(e) => updateQuery({ frBirth: e.target.value })}
          >
            <option value="all">All countries</option>
            <optgroup label="Grouped · 100 departments">{groups(archive.broad)}</optgroup>
            <optgroup label="Detail · 52 departments">{groups(archive.extra)}</optgroup>
          </select>
          <select
            aria-label="Department age range"
            value={age}
            onChange={(e) => updateQuery({ frAge: e.target.value })}
          >
            {frAges.map((title, i) => (
              <option key={title} value={i}>
                {title}
              </option>
            ))}
          </select>
        </>
      ) : metric === 'employment' ? (
        <select
          aria-label="Department employment group"
          value={group}
          onChange={(e) => updateQuery({ frWorker: e.target.value })}
        >
          {Object.entries(frEmployed).map(([v, title]) => (
            <option key={v} value={v}>
              {title}
            </option>
          ))}
        </select>
      ) : (
        <select aria-label="Previous residence abroad" value={group} onChange={(e) => prior(e.target.value)}>
          <option value="all">All countries</option>
          {groups(archive.previous)}
        </select>
      )}
      <select aria-label="Department sex" value={sex} onChange={(e) => updateQuery({ frSex: e.target.value })}>
        {frSex.map((title, i) => (
          <option key={title} value={i}>
            {title}
          </option>
        ))}
      </select>
      <select
        value={count ? 'people' : 'share'}
        aria-label="Department units"
        onChange={(e) => updateQuery({ frMapUnit: e.target.value })}
      >
        <option value="share">Share</option>
        <option value="people">People</option>
      </select>
    </div>
  )
}

function FrRanking({ view, show }: { view: View; show: (key?: string) => void }) {
  const { selected, list, source, choice, national, pick } = view
  const rank = useRanking(choice.count ? 'count' : 'pct')
  const order = rank.sort(list, {
    name: (r) => r.area.name,
    count: (r) => r.count,
    total: (r) => r.total,
    pct: (r) => r.pct,
  })
  const active = selected.area.id
  const columns = (v: Values) => (
    <>
      <td>
        {v.count == null ? (
          '—'
        ) : (
          <a href={source} title={amount(v.count)}>
            {amount(v.count, true)}
          </a>
        )}
      </td>
      <td>
        {v.total == null ? (
          '—'
        ) : (
          <a href={source} title={amount(v.total)}>
            {amount(v.total, true)}
          </a>
        )}
      </td>
      <td>
        {v.pct == null ? (
          '—'
        ) : (
          <a href={source} title={amount(v.count) + ' ÷ ' + amount(v.total)}>
            {rate(v.pct)}
          </a>
        )}
      </td>
    </>
  )
  const what = choice.metric === 'employment' ? 'In work' : choice.metric === 'birth' ? 'Immigrants' : 'Abroad'
  return (
    <div>
      <div className="soc-row">
        <h3>{selected.area.name}</h3>
        <a href={'/societies/?country=FRA&area=FRA.' + active + '&areaYear=2023#regions'}>Local ages →</a>
      </div>
      <p className="soc-caption">
        {selected.pct == null ? (
          'No separate estimate above the display threshold.'
        ) : (
          <a href={source}>
            {amount(selected.count)} of {amount(selected.total)} · {rate(selected.pct)}
          </a>
        )}
      </p>
      <TableScroll
        label="French departments"
        className="scroll fr-list fr-places"
        resetOn={rank.key}
        onPointerLeave={() => show()}
      >
        <table>
          <thead>
            <tr>
              <th>{rank.heading('name', 'Department', true)}</th>
              <th>{rank.heading('count', what)}</th>
              <th>{rank.heading('total', 'Base')}</th>
              <th>{rank.heading('pct', 'Share')}</th>
            </tr>
          </thead>
          <tbody>
            <tr className="fr-national">
              <th scope="row">France¹</th>
              {columns(national)}
            </tr>
            {order.map((r) => (
              <tr
                key={r.area.id}
                onPointerEnter={() => show(r.area.id)}
                className={r.area.id === active ? 'selected' : ''}
              >
                <th scope="row">
                  <button
                    type="button"
                    className="migration-back"
                    onFocus={() => show(r.area.id)}
                    onBlur={() => show()}
                    onClick={() => pick(r.area.id)}
                  >
                    {r.area.name}
                  </button>
                </th>
                {columns(r)}
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="soc-caption">
        ¹ France excluding Mayotte. {list.filter((r) => r.value != null).length} of 100 departments shown.
      </p>
    </div>
  )
}

function FormerResidence({ view }: { view: View }) {
  const { archive, names, choice, source } = view
  const rank = useRanking('n')
  const list = ['all', ...archive.previous, 'France'].map((key) => {
    const values = archive.places.F.previous[key]
    const cell = (index: number) => values[choice.sex + index * 3]
    const adults = cell(3)
    return {
      key,
      name: key === 'all' ? 'All abroad' : label(key, names),
      n: cell(0),
      adults,
      working: cell(4),
      education: cell(5),
      citizens: cell(1),
      foreign: cell(2),
    }
  })
  const order = rank.sort(
    list.filter((r) => !['all', 'France'].includes(r.key)),
    {
      name: (r) => r.name,
      n: (r) => r.n,
      adults: (r) => r.adults,
      working: (r) => share({ count: r.working, total: r.adults }),
      education: (r) => share({ count: r.education, total: r.adults }),
      citizens: (r) => share({ count: r.citizens, total: r.n }),
      foreign: (r) => share({ count: r.foreign, total: r.n }),
    },
  )
  const percent = (count: number | null, total: number | null) => {
    const value = share({ count, total })
    return value == null ? (
      '—'
    ) : (
      <a href={source} title={amount(count) + ' ÷ ' + amount(total)}>
        {rate(value)}
      </a>
    )
  }
  return (
    <>
      <h3>France · Previous address on 1 January of the preceding year</h3>
      <p className="soc-caption">
        Each census wave asks residents about that date. People of any citizenship can move from abroad. Employment and
        education describe ages 25–54 at interview. Counts round to hundreds.
      </p>
      <TableScroll label="previous places of residence" className="scroll fr-list fr-prior">
        <table>
          <thead>
            <tr>
              <td />
              <th colSpan={3}>Eligible residents</th>
              <th colSpan={3}>Ages 25–54</th>
            </tr>
            <tr>
              <th>{rank.heading('name', 'Previous address', true)}</th>
              <th>{rank.heading('n', 'People')}</th>
              <th>{rank.heading('citizens', 'French citizens')}</th>
              <th>{rank.heading('foreign', 'Born abroad')}</th>
              <th>{rank.heading('adults', 'People')}</th>
              <th>{rank.heading('working', 'Employed')}</th>
              <th>{rank.heading('education', 'Higher education')}</th>
            </tr>
          </thead>
          <tbody>
            {[list[0], ...order, list.at(-1)!].map((r) => (
              <tr key={r.key} className={r.key === choice.group ? 'selected' : ''}>
                <th scope="row">
                  {r.key === 'France' ? (
                    r.name
                  ) : (
                    <button type="button" className="migration-back" onClick={() => prior(r.key)}>
                      {r.name}
                    </button>
                  )}
                </th>
                <td>
                  <a href={source}>{amount(r.n)}</a>
                </td>
                <td>{percent(r.citizens, r.n)}</td>
                <td>{percent(r.foreign, r.n)}</td>
                <td>
                  <a href={source}>{amount(r.adults)}</a>
                </td>
                <td>{percent(r.working, r.adults)}</td>
                <td>{percent(r.education, r.adults)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="soc-caption">
        These figures describe recent moves. They exclude people who stayed in France longer, unless they lived abroad
        on the reference date. The domestic comparison includes mainland and overseas France.
      </p>
    </>
  )
}

function Activity({ view }: { view: View }) {
  const { archive, choice, selected, names, source } = view
  if (choice.detailed)
    return (
      <p className="soc-caption">Employment by birthplace is only available in the broader 100-department table.</p>
    )
  const series = (area?: FranceArea) => area?.activity[choice.group]?.slice(7 * choice.sex, 7 * choice.sex + 7)
  const local = series(archive.places[selected.area.id]),
    country = series(archive.places.F)
  const stat = (values: (number | null)[] | undefined, i: number) => {
    const value = values?.[i]
    return (
      <>
        <td>
          <a href={source}>{amount(value)}</a>
        </td>
        <td>
          <a href={source}>{rate(share({ count: value, total: values?.[0] }))}</a>
        </td>
      </>
    )
  }
  return (
    <details className="soc-notes">
      <summary>Employment status · Immigrants aged 15+ · {label(choice.group, names)}</summary>
      <p>All ages from 15, including retirees. Use the employment map for ages 25–54 across all birthplaces.</p>
      <div className="scroll">
        <table className="fr-activity">
          <thead>
            <tr>
              <td />
              {[selected.area.name, 'France¹'].map((n) => (
                <th key={n} colSpan={2}>
                  {n}
                </th>
              ))}
            </tr>
            <tr>
              <th>{frSex[choice.sex]}</th>
              <th>People</th>
              <th>Share</th>
              <th>People</th>
              <th>Share</th>
            </tr>
          </thead>
          <tbody>
            {frActivities.map((a, i) => (
              <tr key={a}>
                <th scope="row">{a}</th>
                {stat(local, i)}
                {stat(country, i)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

function Content({ names, data, archive }: { names: Map<string, string>; data: RegionalSheet; archive: Census }) {
  const query = useQuery()
  const [hover, show] = useState<string>()
  const key = query.toString()
  const choice = useMemo(() => areaSettings({ query: new URLSearchParams(key), archive }), [key, archive])
  const pick = useCallback((frDept: string) => updateQuery({ frDept }), [])
  const list = useMemo(
    () =>
      data.areas
        .filter((area) => archive.places[area.id])
        .map((area) => ({
          area,
          ...frObservation({ area: archive.places[area.id], choice }),
        })),
    [choice, data, archive],
  )
  const selected =
    list.find((r) => r.area.id === query.get('frDept')) ??
    list.reduce((best, row) => ((best.value ?? -1) >= (row.value ?? -1) ? best : row))
  const national = frObservation({ area: archive.places.F, choice })
  const preview = list.find((r) => r.area.id === hover)
  const { group, metric, sex, age, count, detailed } = choice
  const source = metric === 'previous' ? frSources.flow : frSources.census
  const view: View = { names, archive, choice, list, selected, national, source, pick }
  const title = metric === 'employment' ? frEmployed[group as keyof typeof frEmployed] : label(group, names)
  const description =
    metric === 'birth'
      ? 'Born abroad without French citizenship at birth. Base includes all residents of the selected age and sex.'
      : metric === 'employment'
        ? 'Employed residents aged 25–54. Base includes everyone in the selected group aged 25–54.'
        : 'Previous address abroad, any birthplace. Base includes residents born before the reference date.'
  return (
    <div className="fr-departments">
      <AreaControls view={view} />
      <p className="soc-caption">
        {description} {detailed && 'Detailed birthplaces cover 52 departments with at least 500,000 residents. '}
        Unpublished cells and estimates of 500 or fewer before rounding are blank.
      </p>
      <div className="regional-panels fr-area-grid">
        <RegionalMap
          key={[metric, group, sex, age, count].join('-')}
          rows={list}
          settings={{ unit: count ? 'people' : 'share' }}
          scale={frMapScale({ choice })}
          labels={data.labels.filter((row) => row[2] !== '976')}
          {...{ source, pick, title, selected, preview }}
        />
        <FrRanking view={view} show={show} key={metric + group + count} />
      </div>
      {metric === 'previous' ? <FormerResidence view={view} /> : metric === 'birth' ? <Activity view={view} /> : null}
      <p className="soc-caption">
        <a href={frSources.census}>Source: Insee RP2023</a> · 20 Oct 2026 · <a href={frSources.coverage}>Geography</a> ·{' '}
        <a href={frSources.precision}>Precision</a> · <a href="/atlas/society/france-areas.json">Data ↓</a> ·{' '}
        <a href={regionalSources.ign}>IGN ADMIN EXPRESS COG CARTO PE 2026</a>, simplified ·{' '}
        <a href={regionalSources.open}>Licence Ouverte 2.0</a>. Regional census counts and the national population
        estimates cover different populations.
      </p>
      {metric === 'previous' && (
        <p className="soc-caption">
          <a href={frSources.flow}>Source: Insee RP2023 · Residential migration</a> · 25 Jun 2026 · 17,515,462
          observations weighted by IPONDI.
          <a href={frSources.dictionary}> PRAN12</a> gives the previous country, INATC citizenship and INAI birthplace.
          TACT 11 includes paid trainees. DIPL 108–111 covers qualifications from bac+2.{' '}
          <a href={frSources.previous}>Eligibility</a> · <a href={frSources.terms}>Reuse</a>.
        </p>
      )}
    </div>
  )
}

export default function FranceAreas({ names }: { names: Map<string, string> }) {
  const result = useData<Census>('france-areas')
  const shapes = useData<RegionalSheet>('regions/FRA')
  if (!result.data) return <Waiting {...result} label="French department data" />
  if (!shapes.data) return <Waiting {...shapes} label="department boundaries" />
  return <Content names={names} data={shapes.data} archive={result.data} />
}
