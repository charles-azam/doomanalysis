import { useState, type PointerEvent } from 'react'
import { useRanking } from '../useRanking.tsx'
import { figure } from '../../model/society/figures.ts'
import { frSources, type Family } from '../../model/society/france.ts'
import { updateQuery, useQuery } from './useData.ts'

const origins = [
  'Spain, Italy, Portugal',
  'Other Europe',
  'Algeria, Morocco, Tunisia',
  'Other Africa',
  'Türkiye, Middle East',
  'Other Asia',
  'Americas, Oceania',
  'All immigrants',
]
const status = [
  'Immigrant',
  'Arrived before age 15',
  'Arrived at 15 or later',
  'Born in France to immigrants',
  'Two immigrant parents',
  'One immigrant parent',
  'Neither immigrant nor child of immigrants',
  'All women',
]
const names = {
  parents: 'Parents & migration',
  cohorts: 'Birth cohort',
  origin: 'Birthplace',
  education: 'Education',
  arrivalAge: 'Age on arrival',
}
type Topic = keyof typeof names
const mean = (v: number) => v.toFixed(2)
const percent = (value: number) => figure({ value, decimals: 1, suffix: '%' })
const distance = (n: number) =>
  n === 0 ? 'Year of arrival' : Math.abs(n) + (Math.abs(n) === 1 ? ' year ' : ' years ') + (n < 0 ? 'before' : 'after')
const setYear = (timing: number) => updateQuery({ timing })

function AroundArrival({ data, timing }: { data: Family; timing: number }) {
  const [preview, show] = useState<number>()
  const selected = preview ?? timing
  const [home, away] = data.timing[selected + 35]
  const N = data.timing.length
  const pos = (n: number) => (100 * (n + 35 + 0.5)) / N + '%'
  const y = (n: number) => 100 * (1 - n / 6) + '%'
  const onBar = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return Math.max(-35, Math.min(40, Math.floor((N * (event.clientX - box.left)) / box.width) - 35))
  }
  return (
    <figure className="fr-timing">
      <h3>Births around the mother’s first arrival</h3>
      <div className="soc-readout">
        <b>{distance(selected)}</b>
        <a href={frSources.children}>
          In France <b>{percent(home)}</b>
        </a>
        <a href={frSources.children}>
          Abroad <b>{percent(away)}</b>
        </a>
      </div>
      <div
        className="fr-timing-chart"
        role="slider"
        tabIndex={0}
        aria-valuenow={timing}
        aria-valuemin={-35}
        aria-valuemax={40}
        aria-label="Birth year relative to the mother’s first arrival in France"
        aria-valuetext={
          distance(timing) +
          ' · in France ' +
          percent(data.timing[timing + 35][0]) +
          ' · abroad ' +
          percent(data.timing[timing + 35][1])
        }
        onPointerMove={(e) => show(onBar(e))}
        onPointerLeave={() => show(undefined)}
        onPointerCancel={() => show(undefined)}
        onPointerUp={(e) => {
          if (e.button === 0) {
            show(undefined)
            setYear(onBar(e))
          }
        }}
        onKeyDown={(e) => {
          const n = {
            ArrowLeft: timing - 1,
            ArrowRight: timing + 1,
            ArrowUp: timing + 1,
            ArrowDown: timing - 1,
            Home: -35,
            End: 40,
          }[e.key]
          if (n == null) return
          e.preventDefault()
          show(undefined)
          setYear(Math.max(-35, Math.min(40, n)))
        }}
      >
        {[0, 2, 4, 6].map((v) => (
          <span className="fr-grid" key={'grid' + v} style={{ top: y(v) }}>
            <span>{v}%</span>
          </span>
        ))}
        {[-30, -20, -10, 0, 10, 20, 30, 40].map((n) => (
          <span className="fr-year" key={'year' + n} style={{ left: pos(n) }}>
            {figure({ value: n, signed: true })}
          </span>
        ))}
        <svg width="100%" height="100%" aria-hidden="true">
          <line x1={pos(0)} x2={pos(0)} y1="0%" y2="100%" stroke="#76877d" strokeDasharray="3 2" />
          {data.timing.map(([a, b], i) => (
            <g key={i}>
              <rect
                x={(100 * (i + 0.08)) / N + '%'}
                width={84 / N + '%'}
                y={y(a)}
                height={(100 * a) / 6 + '%'}
                fill="var(--link)"
              />
              <rect
                x={(100 * (i + 0.08)) / N + '%'}
                width={84 / N + '%'}
                y={y(a + b)}
                height={(100 * b) / 6 + '%'}
                fill="var(--ocher)"
              />
            </g>
          ))}
          <line x1={pos(selected)} x2={pos(selected)} y1="0%" y2="100%" stroke="#202522" strokeWidth="1.25" />
        </svg>
      </div>
      <figcaption className="soc-caption">
        Years from first arrival · Share of all births to immigrant women in these cohorts, including births abroad.
      </figcaption>
    </figure>
  )
}

function breakdown({ data, topic }: { data: Family; topic: Topic }): {
  head: string[]
  rows: [string, number[]][]
  note: string
} {
  if (topic === 'cohorts')
    return {
      head: ['Born', 'Immigrant', 'Non-immigrant'],
      rows: data.cohorts.map((r, i) => [1950 + 5 * i + '–' + (1954 + 5 * i), r]),
      note: 'Women born in 1950–59 were surveyed in 2008–09, later cohorts in 2019–20.',
    }
  if (topic === 'education')
    return {
      head: ['Women', 'Below bac', 'Bac', 'Higher'],
      rows: data.education.map((r, i) => [['Immigrant', 'Child of immigrants', 'Neither'][i], r]),
      note: 'Children per woman by highest qualification. Bac refers to the French baccalauréat or equivalent.',
    }
  if (topic === 'origin')
    return {
      head: ['Birthplace', 'Mean', 'None', 'Five or more'],
      rows: data.origin.map(([v], i) => {
        const distribution = data.distribution[i === 7 ? 0 : i + 1]
        return [origins[i], [v, distribution[0], distribution[5]]]
      }),
      note: 'Immigrant women · Mean children and shares with no children or at least five.',
    }
  if (topic === 'arrivalAge')
    return {
      head: ['Age', 'Lifetime', 'At entry', 'First birth'],
      rows: data.arrivalAge.map(([mean, prior, , age], i) => [
        i === 10 ? 'All' : 5 * i + '–' + (5 * i + 4),
        [mean, prior, age],
      ]),
      note: 'Immigrant women · Children per woman over their lifetime and at entry. Last column gives mean age at first birth.',
    }
  return {
    head: ['Women', 'Children per woman'],
    rows: data.parents.map((r, i) => [status[i], r]),
    note: 'Arrival ages refer to immigrants. The two parent rows refer to their children born in France.',
  }
}

function FamilyTable({ data, topic }: { data: Family; topic: Topic }) {
  const { head, rows, note } = breakdown({ data, topic })
  const rank = useRanking('default')
  const order = rank.sort(
    rows,
    Object.fromEntries(head.map((k, i) => [k, (r: [string, number[]]) => (i ? r[1][i - 1] : r[0])])),
  )
  return (
    <div>
      <div className="soc-row">
        <h3>Children per woman</h3>
        <select
          aria-label="Compare lifetime births by"
          value={topic}
          onChange={(e) => updateQuery({ familyBy: e.target.value })}
        >
          {Object.entries(names).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <table className="fr-family-table">
        <thead>
          <tr>
            {head.map((label, i) => (
              <th key={label}>{rank.heading(label, label, i === 0)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {order.map(([label, values], i) => (
            <tr
              key={label}
              className={
                topic === 'parents' && rank.key === 'defaultfalse' && [1, 2, 4, 5].includes(i) ? 'subgroup' : ''
              }
            >
              <th scope="row">{label}</th>
              {values.map((v, index) => (
                <td key={index}>
                  <a href={frSources.children}>
                    {topic === 'origin' && index > 0
                      ? percent(v)
                      : topic === 'arrivalAge' && index === 2
                        ? v.toFixed(1)
                        : mean(v)}
                  </a>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="soc-caption">{note}</p>
    </div>
  )
}

export default function FranceFamily({ data, timing }: { data: Family; timing: number }) {
  const query = useQuery()
  const topic = (Object.keys(names) as Topic[]).find((k) => query.get('familyBy') === k) ?? 'parents'
  return (
    <details className="soc-notes fr-family" id="fr-family">
      <summary>Family size & birth timing · Women born in 1960–74</summary>
      <p>
        Metropolitan France · Ordinary housing · <a href={frSources.children}>Ined & Insee, TeO2, 2019–20</a>. Lifetime
        births reported by respondents. The youngest women were 45–46 and could still have children.
      </p>
      <div className="soc-columns">
        <FamilyTable key={topic} {...{ data, topic }} />
        <AroundArrival {...{ data, timing }} />
      </div>
      <p>
        <a href={frSources.familyFile}>Source: Insee ↓</a> · 21 Feb 2023 · Insee Première 1939 · Figures 1–5 and
        supplementary tables 1–2. The timing chart uses the full 1960–74 immigrant cohort for every comparison.
      </p>
    </details>
  )
}
