import { useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { AtlasMap, type Mark } from '../AtlasMap.tsx'
import {
  leavingScale,
  stepColor,
  steps,
  type LeavingView,
  type Source,
  type Survey,
} from '../../model/society/leaving.ts'
import { missingColor } from '../../model/map-scale.ts'
import { useData, updateQuery } from './useData.ts'
import { Waiting } from './Series.tsx'
import './leaving.css'

type Entry = LeavingView['countries'][string]
type Place = Mark & { entry?: Entry }

const publisher = (sources: Source[], url: string) =>
  sources.find((source) => source.url === url)?.name.split(' · ')[0] ?? 'Source'

function Asked({ survey }: { survey: Survey }) {
  const { share, year, where, wantSharia, amongThem, source } = survey
  const both =
    wantSharia != null && amongThem != null
      ? `${wantSharia}% want sharia as law, and ${amongThem}% of those favour this penalty: ${Math.round((wantSharia * amongThem) / 100)}% of all want both.`
      : undefined
  return (
    <p className="lv-asked" title={both}>
      <b>{share}%</b> of the Muslims asked{where ? ' in the ' + where : ''} favoured death for people who leave Islam ·{' '}
      <a href={source}>Pew, {year}</a>{year === 2013 && ', asked in 2008 to 2012'}
    </p>
  )
}

function Local({ place, view }: { place: Place; view: LeavingView }) {
  const { entry } = place
  if (!entry)
    return (
      <div className="census-country leaving-country">
        <h3>{place.name}</h3>
        <p role="status">
          <b>{view.unlisted.name}</b>
        </p>
        <p className="soc-caption">
          {view.unlisted.text} <a href={view.unlisted.source.url}>{view.unlisted.source.name.split(' · ')[0]}</a>
        </p>
      </div>
    )
  const step = view.steps.find(({ id }) => id === entry.law)!
  const events = [...entry.cases, ...(entry.change ? [entry.change] : [])].sort((a, b) => b.year - a.year)
  return (
    <div className="census-country leaving-country">
      <h3>{place.name}</h3>
      <p className="lv-step" title={step.meaning}>
        <i style={{ background: stepColor({ step: entry.law }) }} aria-hidden="true" />
        <b>{step.name}</b>
        {entry.since && <span> · since {entry.since}</span>}
      </p>
      <p className="soc-caption lv-meaning">{step.meaning}</p>
      <p role="status">{entry.penalty}</p>
      {entry.disputed && <p className="soc-caption">{entry.disputed}</p>}
      {events.length > 0 && (
        <ul className="lv-events">
          {events.map(({ year, text, source }) => (
            <li key={year + text}>
              <b>{year}</b>
              <span>
                {text} <a href={source}>{publisher(entry.sources, source)}</a>
              </span>
            </li>
          ))}
        </ul>
      )}
      {entry.protection && (
        <p>
          {entry.protection.text}{' '}
          <a href={entry.protection.source}>{publisher(entry.sources, entry.protection.source)}</a>
        </p>
      )}
      {entry.survey && <Asked survey={entry.survey} />}
      <ul className="lv-sources" aria-label="Sources">
        {entry.sources.map(({ name, url }) => (
          <li key={url}>
            <a href={url}>{name}</a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Leaving(desk: DeskProps) {
  const result = useData<LeavingView>('leaving')
  const [preview, hover] = useState<string>()
  if (!result.data)
    return (
      <section className="community-block" id="leaving">
        <Waiting {...result} label="laws on leaving a religion" />
      </section>
    )
  const view = result.data
  const places: Place[] = desk.countries.map((country) => {
    const entry = view.countries[country.id]
    return {
      ...country,
      entry,
      value: entry && steps.indexOf(entry.law),
      label: entry ? view.steps.find(({ id }) => id === entry.law)!.name : view.unlisted.name,
      detail: entry?.penalty,
    }
  })
  const current = places.find((place) => place.id === desk.id)
  const select = (id: string) => {
    hover(undefined)
    if (id === desk.id) return
    desk.choose(id)
    updateQuery({ first: 'leaving' })
  }
  return (
    <section id="leaving" className="community-block leaving">
      <h2>Can you leave your religion?</h2>
      <p className="sub">
        The harshest thing the law can do to a person who leaves a religion or changes it ·{' '}
        {Object.keys(view.countries).length} countries · December 2026
      </p>
      <div className="census-columns">
        <div>
          <AtlasMap
            marks={places}
            title="What the law can do to a person who leaves a religion"
            scale={leavingScale}
            interactive
            chosen={desk.id}
            onPick={select}
            preview={preview}
          />
          <ul className="lv-steps">
            {view.steps.map(({ id, name, meaning, count }) => (
              <li key={id} title={meaning}>
                <i style={{ background: stepColor({ step: id }) }} aria-hidden="true" />
                {name} <b>{count}</b>
              </li>
            ))}
            <li title={view.unlisted.text}>
              <i style={{ background: missingColor }} aria-hidden="true" />
              {view.unlisted.name}
            </li>
          </ul>
          <details className="soc-notes">
            <summary>Countries by step</summary>
            {view.steps.map(({ id, name, meaning }) => (
              <p key={id} className="lv-names">
                <span className="lv-meaning">
                  <b>{name}.</b> {meaning}
                </span>
                {places
                  .filter(({ entry }) => entry?.law === id)
                  .map((place) => (
                    <button
                      type="button"
                      className="census-term"
                      key={place.id}
                      aria-pressed={place.id === desk.id}
                      onClick={() => select(place.id)}
                      onFocus={() => hover(place.id)}
                      onBlur={() => hover(undefined)}
                      onPointerEnter={() => hover(place.id)}
                      onPointerLeave={() => hover(undefined)}
                    >
                      {place.name}
                    </button>
                  ))}
              </p>
            ))}
          </details>
          <details className="soc-notes">
            <summary>Where the death penalty comes from</summary>
            {view.text.map(({ text, sources }) => (
              <p key={text}>
                {text}{' '}
                {sources.map(({ name, url }, at) => (
                  <span key={url}>
                    {at > 0 && ' · '}
                    <a href={url}>{name}</a>
                  </span>
                ))}
              </p>
            ))}
          </details>
        </div>
        {current && <Local key={current.id} place={current} view={view} />}
      </div>
    </section>
  )
}
