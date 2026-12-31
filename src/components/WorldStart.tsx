import { useEffect, useMemo, useState, type MouseEvent, type ReactNode } from 'react'
import { AtlasMap } from './AtlasMap.tsx'
import { amount, unitAfter } from '../model/atlas-present.ts'
import { countryScale } from '../model/earth/national.ts'
import { mapScale } from '../model/map-scale.ts'
import { quickLinks, type WorldMeasure } from '../model/world-start.ts'
import '../styles/world-start.css'

type Country = { id: string; name: string; numeric: string; point?: [number, number] }

/** A figure with its unit. The unit of an index goes without saying. */
function written({ value, unit }: { value?: number; unit: string }): string {
  const money = unit === 'US$' ? 'USD' : unit
  return amount({ value, unit: money }) + (value === undefined || unit.startsWith('index') ? '' : unitAfter({ unit: money }))
}

function WorldMeasureMap({ measure, whole, countries, choose }: { measure: WorldMeasure; whole: boolean; countries: Country[]; choose: (id: string) => void }) {
  const { title, when, words } = measure
  const [shown, beside] = whole && measure.amount ? [measure.amount, measure] : [measure, measure.amount]
  const { unit, values, ticks } = shown
  const scale = useMemo(
    () => (ticks ? countryScale({ name: title, unit, ticks }) : mapScale({ values: Object.values(values), unit })),
    [title, unit, ticks, values],
  )
  const marks = countries.map((country) => {
    const value = values[country.id], other = beside?.values[country.id]
    return {
      ...country,
      value,
      label: written({ value, unit }),
      // The share and what it amounts to go together.
      detail: [words?.[country.id], beside && other !== undefined ? written({ value: other, unit: beside.unit }) : undefined].filter(Boolean).join(' · ') || undefined,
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
  const [asked, ask] = useState(false)
  const amounts = measure?.amount, whole = asked && amounts !== undefined, source = (whole ? amounts : measure)?.source
  // The address keeps the amounts under the same words as the map of the world today.
  useEffect(() => {
    const read = () => ask(new URL(location.href).searchParams.get('units') === 'absolute')
    read()
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [])
  function turn(next: boolean) {
    const url = new URL(location.href)
    if (next) url.searchParams.set('units', 'absolute')
    else url.searchParams.delete('units')
    history.replaceState(history.state, '', url)
    ask(next)
  }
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
              {measure.title} ·{' '}
              {amounts ? (
                <span role="group" aria-label="Colour the map by">
                  {amounts.choice.map((word, at) => (
                    <span key={word}>
                      {at > 0 && ' · '}
                      <button type="button" aria-pressed={whole === (at > 0)} onClick={() => turn(at > 0)}>
                        {word}
                      </button>
                    </span>
                  ))}
                </span>
              ) : (
                measure.unit
              )}{' '}
              · {measure.when} · <a href={source!.href}>{source!.label}</a>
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
      {map ?? (measure && <WorldMeasureMap measure={measure} whole={whole} countries={countries} choose={choose} />)}
    </section>
  )
}
