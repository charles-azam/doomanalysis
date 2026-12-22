import { useState } from 'react'
import { figure } from '../../model/society/figures.ts'
import { ageFile, ageRows, firstYear, years, type PopulationProfile } from '../../model/society/population.ts'
import { useQuery, updateQuery } from './useData.ts'

export default function Pyramid({ profile, year }: { profile: PopulationProfile; year: number }) {
  const [hover, inspect] = useState<number>()
  const params = useQuery()
  const baseline = params.get('ages') ?? 'region'
  const regional = !years.includes(Number(baseline))
  const previous = regional ? year : Number(baseline)
  const table = regional ? profile.region : profile.local
  const label = regional ? table.name : String(previous)
  const rows = ageRows({ table: profile.local, year })
  const reference = ageRows({ table, year: previous })
  const max = Math.ceil(Math.max(...[...rows, ...reference].flatMap((r) => [r.maleShare, r.femaleShare])))
  const requested = params.has('age') ? Number(params.get('age')) : 14
  const fixed = Number.isInteger(requested) && requested >= 0 && requested < rows.length ? requested : 14
  const active = hover ?? fixed
  const selected = rows[active]
  const percent = (value: number) => figure({ value, decimals: 2, suffix: '%' })
  const percentOf = (value: number) => (value / max) * 100 + '%'
  return (
    <figure className="soc-age" id="age-profile">
      <figcaption className="soc-row">
        <h3>Age & sex</h3>
        <label>
          Compare{' '}
          <select
            aria-label="Compare age structure"
            value={regional ? 'region' : previous}
            onChange={(e) => updateQuery({ ages: e.target.value })}
          >
            <option value="region">{profile.region.name}</option>
            {years
              .slice()
              .reverse()
              .map((yr) => (
                <option key={yr}>{yr}</option>
              ))}
          </select>
        </label>
      </figcaption>
      <p className="soc-caption">
        Share of all residents on 1 July · <i className="soc-ref" /> {label}
      </p>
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
            year,
            figure({ value: row.male }) + ' male (' + percent(row.maleShare) + ')',
            figure({ value: row.female }) + ' female (' + percent(row.femaleShare) + ')',
            label,
            percent(other.maleShare) + ' male',
            percent(other.femaleShare) + ' female',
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
                <em style={{ right: percentOf(other.maleShare) }} />
              </span>
              <small>{row.label}</small>
              <span>
                <i style={{ width: percentOf(row.femaleShare) }} />
                <em style={{ left: percentOf(other.femaleShare) }} />
              </span>
            </button>
          )
        })}
      </div>
      <div className="soc-age-readout">
        <b>{selected.label} years</b>
        <span>
          Male{' '}
          <a href={ageFile}>
            {figure({ value: selected.male })} · {percent(selected.maleShare)}
          </a>
        </span>
        <span>
          Female{' '}
          <a href={ageFile}>
            {figure({ value: selected.female })} · {percent(selected.femaleShare)}
          </a>
        </span>
      </div>
      <p className="soc-caption">
        <i className="soc-ref" /> {label} · {percent(reference[active].maleShare)} male,{' '}
        {percent(reference[active].femaleShare)} female
        {' · '}
        <a href={ageFile} title="UN WPP · estimates by age and sex">
          Age table ↓
        </a>
      </p>
      <details className="soc-notes">
        <summary>Counts by age</summary>
        <table>
          <caption>
            {year} · {figure({ value: profile.local.stats.population[year - firstYear] })} residents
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
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>{figure({ value: row.male })}</td>
                <td>{figure({ value: row.female })}</td>
                <td>{percent(row.maleShare + row.femaleShare)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
