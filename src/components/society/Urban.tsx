import { useState, type ReactNode } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { AtlasMap, type Mark } from '../AtlasMap.tsx'
import {
  annual,
  areaIds,
  categories,
  isUrban,
  measure,
  units,
  urbanAreas,
  urbanCalculation,
  urbanFile,
  urbanScale,
  urbanSettings,
  urbanText,
  wup,
  type UrbanArea,
  type UrbanFrame,
  type UrbanProfile,
} from '../../model/society/urban.ts'
import { figure } from '../../model/society/figures.ts'
import { useData, useQuery, updateQuery } from './useData.ts'
import { Series, Waiting } from './Series.tsx'
import Ranking from './Ranking.tsx'

const setYear = (urbanYear: number) => updateQuery({ urbanYear })
type Settings = ReturnType<typeof urbanSettings>

function Controls({ settings, chart = false }: { settings: Settings; chart?: boolean }) {
  const { options, unit, year, dates } = settings
  const context = chart ? 'Settlement trend' : 'Settlement map'
  return (
    <>
      <select
        aria-label={context + ' measure'}
        value={unit}
        onChange={(e) => updateQuery({ urbanUnit: e.target.value })}
      >
        {options.map((key) => (
          <option key={key} value={key}>
            {units[key][0]}
          </option>
        ))}
      </select>
      <select aria-label={context + ' year'} value={year} onChange={(e) => setYear(Number(e.target.value))}>
        {dates
          .slice()
          .reverse()
          .map((yr) => (
            <option key={yr}>{yr}</option>
          ))}
      </select>
    </>
  )
}

export function UrbanMap({ desk, area, indicator }: { desk: DeskProps; area: UrbanArea; indicator: ReactNode }) {
  const query = useQuery()
  const settings = urbanSettings({ query, area })
  const { year, unit } = settings
  const [preview, show] = useState<string>()
  const scale = urbanScale({ unit })
  const data = useData<UrbanFrame>('urban/' + year)
  const [name, code] = urbanAreas[area]
  const [label, suffix] = units[unit]
  const source = urbanFile({ area })
  const current = data.data?.[desk.id]
  const calculation = urbanCalculation({ unit, reading: current?.[code], total: current?.[5][0] })
  const title = area === 'settlements' ? label : name
  const valueOf = (id: string) => {
    const frame = data.data?.[id]
    return measure({ reading: frame?.[code], unit, total: frame?.[5][0] })
  }
  const marks: Mark[] = desk.countries.map((country) => {
    const value = valueOf(country.id)
    return {
      ...country,
      value,
      label: urbanText({ unit, value }),
      detail: urbanText({ unit, value, full: true }) + ' · ' + suffix + ' · ' + year,
    }
  })
  return (
    <section>
      <div className="earth-field-title">
        <div>
          <h2>{title}</h2>
          <p className="sub">
            {area === 'settlements' ? 'All settlement types' : label} · {suffix} · {year} ·{' '}
            <a href={source}>UN WUP ↓</a>
          </p>
        </div>
        <div className="earth-field-tools">
          {indicator}
          <Controls settings={settings} />
        </div>
      </div>
      <div className="duo soc-map">
        <div>
          <AtlasMap
            title={name + ' · ' + label + ' in ' + year}
            marks={marks}
            scale={scale}
            interactive
            chosen={desk.id}
            onPick={desk.choose}
            preview={preview}
          />
          {data.data && (
            <p className="soc-caption">
              <a href={source}>World · {urbanText({ unit, value: valueOf('WLD'), full: true })}</a> · {suffix} ·{' '}
              {marks.filter((m) => m.value != null).length}/{marks.length} countries and areas
              {' · '}
              <a href="#urban">Settlement types & sources ↓</a>
            </p>
          )}
        </div>
        {data.data ? (
          <Ranking
            caption={year + ' · ' + (calculation ?? suffix)}
            heading="Value"
            href={source}
            scale={scale}
            rows={marks}
            chosen={desk.id}
            onPick={desk.choose}
            onPreview={show}
          />
        ) : (
          <Waiting {...data} label="settlement estimates" />
        )}
      </div>
      <p className="soc-caption">
        {area === 'nationalUrban'
          ? 'UN estimate using national definitions. Criteria vary by place and year.'
          : area === 'cities'
            ? 'Dense clusters from 50,000 people · 1 km² grid.'
            : area === 'towns'
              ? 'Clusters outside cities from 5,000 people · Includes suburban areas.'
              : 'UN Degree of Urbanization · Common thresholds on a 1 km² grid.'}
        {area !== 'nationalUrban' && year < 1975 && ' Reconstructed before 1975.'}
        {area !== 'nationalUrban' && year > 2020 && ' Spatial model after 2020.'}
        {year > 2023 && ' WPP projected country totals.'}
      </p>
    </section>
  )
}

function Sources({ profile }: { profile: UrbanProfile }) {
  const { gridInput, urbanInput, criteria } = profile
  return (
    <details className="soc-notes">
      <summary>Definitions & local sources{gridInput && ' · ' + gridInput[0] + ' population input'}</summary>
      <p>
        {profile.name} · UN location {profile.location}
        {profile.note && (
          <>
            {' '}
            · <a href={wup.grid}>Geography note {profile.note} ↓</a>
          </>
        )}
        .{profile.location === 250 && ' France excludes its overseas territories and departments here.'}
      </p>
      <p>
        <a href={wup.methods + '#page=21'}>UN Degree of Urbanization</a> · City clusters start at 50,000 people and
        1,500 residents/km². Towns and semi-dense areas outside cities start at 5,000 and 300/km². The remaining cells
        are rural.
      </p>
      {gridInput && (
        <p>
          <a href={wup.grid}>
            Grid input · {gridInput[0]} · {gridInput[1]} · {figure({ value: gridInput[2] })} reporting units ↓
          </a>
          . The UN allocates population across the grid using built-up surface and rescales it to country totals.
        </p>
      )}
      {urbanInput && (
        <p>
          <a href={wup.definitions}>
            Latest national-series input · {Math.floor(urbanInput[0])} · {urbanInput[1]} · {urbanInput[4]} ·{' '}
            {urbanInput[3]} · {figure({ value: urbanInput[2], decimals: 3, suffix: '%' })} urban ↓
          </a>
          .
          {criteria && (
            <>
              {' '}
              Last coded criteria in {criteria[0]} · {criteria[2].map((i) => categories[i]).join(', ')}
              {!criteria[1] && ' · UN adjustment'}.
            </>
          )}
        </p>
      )}
      <p>
        The UN estimates the <a href={wup.methods + '#page=34'}>national urban share</a> separately. The common
        settlement classes use <a href={wup.methods + '#page=42'}>reconstructions before 1975</a> and the{' '}
        <a href={wup.methods + '#page=43'}>CRISP spatial model after 2020</a>. Surface measures stop in 2020. The 2024
        and 2025 estimates use projected national totals from WPP.
      </p>
      <p>
        <a href={wup.level1}>Broad classes ↓</a> · <a href={wup.level2}>Detailed classes ↓</a> ·{' '}
        <a href={wup.national}>National definitions ↓</a>. Each share uses the corresponding population total. Surface
        estimates differ between classification levels. Built-up surface includes non-residential buildings.
      </p>
    </details>
  )
}

function Composition({
  profile,
  active,
  select,
  year,
}: {
  profile: UrbanProfile
  active: UrbanArea
  select: (area: UrbanArea) => void
  year: number
}) {
  const row = (area: UrbanArea) => {
    const [label, code] = urbanAreas[area]
    const reading = annual({ profile, code, year })
    const total = profile.series[code > 10 && code !== 90 ? 50 : 5].p[year - 1950]
    const fraction = measure({ unit: 'share', reading, total })
    const href = urbanFile({ area })
    return (
      <tr key={area} className={area === active ? 'selected' : ''}>
        <th scope="row">
          <button type="button" aria-pressed={area === active} onClick={() => select(area)}>
            {label}
          </button>
        </th>
        <td>
          <a href={href} title={figure({ value: reading[0] })}>
            {figure({ value: reading[0], abbreviated: true })}
          </a>
        </td>
        <td className="urban-share">
          <span aria-hidden="true" style={{ width: (fraction ?? 0) + '%' }} />
          <a href={href}>{urbanText({ unit: 'share', value: fraction })}</a>
        </td>
      </tr>
    )
  }
  const header = (
    <thead>
      <tr>
        <th>Settlement</th>
        <th>People</th>
        <th>Share</th>
      </tr>
    </thead>
  )
  return (
    <div>
      <table className="urban-share-table">
        {header}
        <tbody>{(['cities', 'towns', 'rural'] as const).map(row)}</tbody>
        <tbody>{(['combined', 'nationalUrban'] as const).map(row)}</tbody>
      </table>
      <p className="soc-caption">
        <a href={wup.level1}>{figure({ value: profile.series[5].p[year - 1950] })} residents</a> · Last two rows compare
        definitions.
      </p>
      <details
        className="soc-notes"
        key={urbanAreas[active][1] > 10 && active !== 'nationalUrban' ? 'detailed' : 'broad'}
        open={urbanAreas[active][1] > 10 && active !== 'nationalUrban'}
      >
        <summary>Within towns & rural areas</summary>
        <table className="urban-share-table">
          {header}
          <tbody>{(['denseTowns', 'semiDense', 'suburban'] as const).map(row)}</tbody>
          <tbody>{(['villages', 'dispersed', 'veryDispersed'] as const).map(row)}</tbody>
        </table>
      </details>
    </div>
  )
}

export function UrbanTrends({ profile, world, name }: { profile: UrbanProfile; world: UrbanProfile; name: string }) {
  const query = useQuery()
  const map = query.get('metric')
  const requested = query.get('urbanTopic')
  const area = isUrban(map) ? map : isUrban(requested) ? requested : 'cities'
  const settings = urbanSettings({ query, area })
  const { dates, year, unit } = settings
  const [label, code] = urbanAreas[area]
  const calculation = urbanCalculation({
    unit,
    reading: annual({ profile, code, year }),
    total: profile.series[5].p[year - 1950],
  })
  const select = (next: UrbanArea) => updateQuery({ ...(isUrban(map) ? { metric: next } : {}), urbanTopic: next })
  const line = (record: UrbanProfile, title: string) => ({
    label: title,
    href: urbanFile({ area }),
    values: dates.map((yr) =>
      measure({
        reading: annual({ profile: record, code, year: yr }),
        unit,
        total: record.series[code > 10 && code !== 90 ? 50 : 5].p[yr - 1950],
      }),
    ),
  })
  const lines = [line(profile, name)]
  if (unit === 'share' || unit === 'density' || unit === 'footprint') lines.push(line(world, 'World'))
  const showMap = () => {
    updateQuery({ metric: area, trend: null })
    location.hash = 'settlement'
  }
  return (
    <>
      <div className="chapter">
        <h2>{name} · Settlement types</h2>
        <div className="regional-options">
          <Controls settings={settings} chart />
        </div>
      </div>
      <p className="sub">
        <a href={wup.root}>UN World Urbanization Prospects 2025</a> · {year}
        {area === 'nationalUrban'
          ? ' · National definition'
          : year < 1975
            ? ' · Reconstructed'
            : year > 2020 && ' · Modelled grid'}
        {year > 2023 && ' · WPP projected national total'}
      </p>
      <div className="soc-columns urban-comparison">
        <Composition {...{ profile, select, year }} active={area} />
        <div>
          <div className="soc-row">
            <select
              className="soc-measure"
              aria-label="Settlement trend category"
              value={area}
              onChange={(e) => select(e.target.value as UrbanArea)}
            >
              {areaIds.map((id) => (
                <option key={id} value={id}>
                  {urbanAreas[id][0]}
                </option>
              ))}
            </select>
            <button type="button" className="urban-open" onClick={showMap}>
              Map ↑
            </button>
          </div>
          <Series
            years={dates}
            year={year}
            select={setYear}
            lines={lines}
            title={label}
            unit={units[unit][1]}
            format={(value, full) => urbanText({ unit, value, full })}
            zero={unit === 'share'}
          />
          <p className="soc-caption">
            <a href={urbanFile({ area })}>
              {calculation ? calculation + ' = ' : label + ' · ' + units[unit][0] + ' · '}
              {urbanText({ unit, value: lines[0].values[dates.indexOf(year)], full: true })}{' '}
              {unit === 'share' ? '' : units[unit][1]}
            </a>
          </p>
        </div>
      </div>
      <Sources profile={profile} />
    </>
  )
}
