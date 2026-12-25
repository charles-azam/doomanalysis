import { useMemo, type MouseEvent, type ReactNode } from 'react'
import { AtlasMap } from './AtlasMap.tsx'
import { amount, unitAfter } from '../model/atlas-present.ts'
import { countryScale } from '../model/earth/national.ts'
import { mapScale } from '../model/map-scale.ts'
import { quickLinks, type WorldMeasure } from '../model/world-start.ts'
import '../styles/world-start.css'

type Country = { id: string; name: string; numeric: string; point?: [number, number] }

function WorldMeasureMap({ measure, countries, choose }: { measure: WorldMeasure; countries: Country[]; choose: (id: string) => void }) {
  const { title, unit, when, values, words, ticks } = measure
  const money = unit === 'US$' ? 'USD' : unit
  const scale = useMemo(
    () => (ticks ? countryScale({ name: title, unit, ticks }) : mapScale({ values: Object.values(values), unit })),
    [title, unit, ticks, values],
  )
  const marks = countries.map((country) => {
    const value = values[country.id]
    return {
      ...country,
      value,
      label: amount({ value, unit: money }) + (value === undefined || unit.startsWith('index') ? '' : unitAfter({ unit: money })),
      detail: words?.[country.id],
    }
  })
  return <AtlasMap interactive marks={marks} scale={scale} chosen="" onPick={choose} title={title + ' · ' + unit + ' · ' + when} />
}

/** What a page shows until a country is chosen: the world, shaded by one measure of its subject, and the ways to choose. */
export function WorldStart({
  title,
  measure,
  line,
  map,
  countries,
  choose,
}: {
  title: string
  measure?: WorldMeasure
  /** The grey line and the map of a page that opens on something other than national figures. */
  line?: ReactNode
  map?: ReactNode
  countries: Country[]
  choose: (id: string) => void
}) {
  const links = quickLinks({ countries })
  function follow(event: MouseEvent, id: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    choose(id)
  }
  return (
    <section className="world-start">
      <h1>{title}</h1>
      <p className="sub">
        {line ??
          (measure && (
            <>
              {measure.title} · {measure.unit} · {measure.when} · <a href={measure.source.href}>{measure.source.label}</a>
            </>
          ))}
      </p>
      <div className="start-choice">
        <select aria-label="Choose a country" value="" onChange={(event) => choose(event.target.value)}>
          <option value="" disabled>
            Choose a country
          </option>
          {countries.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        {links.map(({ id, name }) => (
          <a key={id} href={'?country=' + id} onClick={(event) => follow(event, id)}>
            {name}
          </a>
        ))}
      </div>
      {map ?? (measure && <WorldMeasureMap measure={measure} countries={countries} choose={choose} />)}
    </section>
  )
}
