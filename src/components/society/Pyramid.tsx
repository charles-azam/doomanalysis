import { useMemo, useState, type ReactNode } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { figure } from '../../model/society/figures.ts'
import {
  ageChoice,
  ageFile,
  ageRows,
  firstYear,
  populationFile,
  years,
  type comparisonTables,
  type PopulationProfile,
} from '../../model/society/population.ts'
import { useQuery, updateQuery } from './useData.ts'

export default function Pyramid({
  profile,
  year,
  id,
  name,
  countries,
  value,
  comparison,
  pending,
}: {
  profile: PopulationProfile
  year: number
  id: string
  name: string
  countries: DeskProps['countries']
  value: string
  comparison: ReturnType<typeof comparisonTables>['age']
  pending: ReactNode
}) {
  const [hover, inspect] = useState<number>()
  const params = useQuery()
  const options = useMemo(
    () => countries.filter((c) => c.id !== id).sort((a, b) => a.name.localeCompare(b.name, 'en')),
    [countries, id],
  )
  const rows = ageRows({ table: profile.local, year })
  const reference = comparison ? ageRows(comparison) : []
  const past = comparison?.table === profile.local
  const groups = [{ label: past ? String(year) : name, table: profile.local, year, rows }]
  if (comparison) groups.push({ ...comparison, rows: reference })
  const max = Math.ceil(Math.max(...[...rows, ...reference].flatMap((r) => [r.maleShare, r.femaleShare])))
  const requested = params.has('age') ? Number(params.get('age')) : 14
  const fixed = Number.isInteger(requested) && requested >= 0 && requested < rows.length ? requested : 14
  const active = hover ?? fixed
  const percent = (value: number) => figure({ value, decimals: 2, suffix: '%' })
  const percentOf = (value: number) => (value / max) * 100 + '%'
  return (
    <figure className="soc-age" id="age-profile">
      <figcaption className="soc-row">
        <h3>Age & sex</h3>
        <label className="soc-age-select">
          Compare{' '}
          <select
            aria-label="Compare age structure"
            value={value}
            onChange={(e) => updateQuery(ageChoice({ value: e.target.value }))}
          >
            <option value="region">{profile.region.name}</option>
            <optgroup label="Countries and areas">
              {options.map((country) => (
                <option key={country.id} value={country.id}>
                  {country.name}
                </option>
              ))}
            </optgroup>
            <optgroup label={name + ' by year'}>
              {years
                .slice()
                .reverse()
                .map((yr) => (
                  <option key={yr}>{yr}</option>
                ))}
            </optgroup>
          </select>
        </label>
      </figcaption>
      <p className="soc-caption">
        Share of all residents on 1 July {year}
        {comparison && (
          <>
            {' '}
            · <i className="soc-ref" /> {comparison.label}
          </>
        )}
      </p>
      {pending}
      <div className="soc-pyramid-legend">
        <span>{max}%</span>
        <strong>Male</strong>
        <small>Age</small>
        <strong>Female</strong>
        <span>{max}%</span>
      </div>
      <div className="soc-pyramid" onPointerLeave={() => inspect(undefined)}>
        {rows.map((row, i) => {
          const other = reference[i]
          const summary = [
            row.label + ' years',
            ...groups.flatMap((group) => {
              const sample = group.rows[i]
              return [
                (past ? name : group.label) + ' · 1 July ' + group.year,
                figure({ value: sample.male }) + ' male (' + percent(sample.maleShare) + ')',
                figure({ value: sample.female }) + ' female (' + percent(sample.femaleShare) + ')',
              ]
            }),
          ].join(' · ')
          return (
            <button
              type="button"
              className={i === active ? 'soc-active' : ''}
              key={row.label}
              aria-label={summary}
              aria-pressed={i === fixed}
              onPointerEnter={() => inspect(i)}
              onClick={() => updateQuery({ age: i })}
              onFocus={() => inspect(i)}
              onBlur={() => inspect(undefined)}
              tabIndex={active === i ? 0 : -1}
              onKeyDown={(e) => {
                if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
                e.preventDefault()
                const next = e.key === 'Home' ? 0 : e.key === 'End' ? 20 : i + (e.key === 'ArrowDown' ? 1 : -1)
                const target = e.currentTarget.parentElement?.children[next] as HTMLButtonElement | undefined
                target?.focus({ preventScroll: true })
              }}
            >
              <span>
                <i style={{ width: percentOf(row.maleShare) }} />
                {other && <em style={{ right: percentOf(other.maleShare) }} />}
              </span>
              <small>{row.label}</small>
              <span>
                <i style={{ width: percentOf(row.femaleShare) }} />
                {other && <em style={{ left: percentOf(other.femaleShare) }} />}
              </span>
            </button>
          )
        })}
      </div>
      <table className="soc-age-readout">
        <thead>
          <tr>
            <th scope="col">{rows[active].label} years</th>
            <th scope="col">Male</th>
            <th scope="col">Female</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((group, i) => {
            const row = group.rows[active]
            return (
              <tr key={i}>
                <th scope="row">
                  {i === 1 && <i className="soc-ref" />} {group.label}
                </th>
                <td>
                  <a href={ageFile}>
                    {figure({ value: row.male })} <small>{percent(row.maleShare)}</small>
                  </a>
                </td>
                <td>
                  <a href={ageFile}>
                    {figure({ value: row.female })} <small>{percent(row.femaleShare)}</small>
                  </a>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <details className="soc-notes">
        <summary>Counts by age</summary>
        {groups.map((group, i) => (
          <table key={i}>
            <caption>
              <a href={ageFile}>
                {past ? name : group.label} · 1 July {group.year}
              </a>{' '}
              ·{' '}
              <a href={populationFile}>
                {figure({ value: group.table.stats.population[group.year - firstYear] })} residents
              </a>
            </caption>
            <thead>
              <tr>
                <th>Age</th>
                <th>Male</th>
                <th>Female</th>
                <th>Share</th>
              </tr>
            </thead>
            <tbody>
              {group.rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>{figure({ value: row.male })}</td>
                  <td>{figure({ value: row.female })}</td>
                  <td>{percent(row.maleShare + row.femaleShare)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </details>
    </figure>
  )
}
