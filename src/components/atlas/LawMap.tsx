import { useEffect, useMemo, useState } from 'react'
import {
  allGroups,
  lawAnswer,
  lawMapLink,
  lawView,
  majorityGroup,
  readLawMap,
  type LawMapData,
  type LawPlace,
  type LegalRecord,
} from '../../atlas/law-map.ts'
import { lawURL } from '../../atlas/perspective.ts'
import { grid, land, markersFor } from '../../atlas/surface.ts'
import '../../styles/law-map.css'

const mappedIDs = new Set(land.map((s) => s.id))
const states = ['Yes', 'No', 'No data'] as const
const colours = { Yes: '#167c75', No: '#cc614b', 'No data': '#b5c3c4' }

function Citation({ data, place, index }: { data: LawMapData; place: LawPlace; index: number }) {
  const [record, setRecord] = useState<LegalRecord | null>(place.iso === data.initial.iso ? data.initial : null)
  const [failed, setFailed] = useState(false)
  const question = data.questions[index]
  useEffect(() => {
    if (place.iso === data.initial.iso || !place.results) return
    const controller = new AbortController()
    async function read() {
      const result = await fetch('/women/' + place.iso + '.json', { signal: controller.signal })
      if (!result.ok) throw Error('No profile')
      const row = (await result.json()) as LegalRecord
      if (row.iso !== place.iso || data.questions.some(({ id }, i) => row.laws?.[id]?.value !== place.results?.[i])) {
        throw Error('Profile and map disagree')
      }
      if (!controller.signal.aborted) setRecord(row)
    }
    read().catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [place, data])
  const answer = record?.laws[question.id]
  if (!place.results) return <p>Outside the World Bank legal sample.</p>
  if (failed)
    return (
      <p>
        Couldn’t load the citation. <a href={data.workbook}>Check the workbook ↓</a>
      </p>
    )
  if (!answer) return <p>Loading source…</p>
  return (
    <div>
      <p>{answer.basis || 'No legal basis reported.'}</p>
      <a href={data.workbook}>
        WBL · {question.sheet} · {answer.cell} / {answer.basisCell} ↓
      </a>
    </div>
  )
}

export function LawMap({ data }: { data: LawMapData }) {
  const [test, setTest] = useState('inheritance')
  const [group, setGroup] = useState(allGroups)
  const [iso, setISO] = useState(data.initial.iso)
  const [hover, setHover] = useState<LawPlace>()
  const [shared, setShared] = useState('')
  const { choices, filter, included, selected, question, index, counts } = lawView({ data, iso, test, group })
  const link = lawMapLink({ selected, question, filter })
  async function share() {
    try {
      await navigator.clipboard.writeText(new URL(link, location.origin).href)
      setShared(link)
    } catch {
      setShared('manual')
    }
  }
  const byID = useMemo(() => new Map(data.places.filter((p) => p.numeric).map((p) => [p.numeric, p])), [data])
  const markers = useMemo(() => markersFor({ places: data.places, mappedIDs }), [data])
  useEffect(() => {
    let active = true
    let previous: string | undefined
    function sync() {
      if (previous === location.search) return
      previous = location.search
      const state = readLawMap({ data, search: location.search })
      setGroup(state.filter)
      setTest(state.question.id)
      setISO(state.selected.iso)
      setHover(undefined)
    }
    queueMicrotask(() => {
      if (active) sync()
    })
    window.addEventListener('popstate', sync)
    window.addEventListener('comparisonchange', sync)
    return () => {
      active = false
      window.removeEventListener('popstate', sync)
      window.removeEventListener('comparisonchange', sync)
    }
  }, [data])
  function choose(code: string) {
    setISO(code)
    setHover(undefined)
  }
  function changeGroup(next: string) {
    const view = lawView({ data, iso: selected.iso, test, group: next })
    setGroup(view.filter)
    choose(view.selected.iso)
  }
  const answer = (place: LawPlace) => lawAnswer({ results: place.results, index })
  function paint(place?: LawPlace) {
    if (!place || (filter !== allGroups && majorityGroup(place) !== filter)) return { fill: '#eef1ee', stroke: '#d1dad6', strokeWidth: 0.6 }
    return {
      fill: colours[answer(place)],
      'data-place': place.iso,
      'data-current': place.iso === selected.iso,
      onPointerEnter: () => setHover(place),
      onPointerLeave: () => setHover(undefined),
      onClick: () => choose(place.iso),
    }
  }
  const focus = hover ?? selected
  const affiliation = selected.affiliation
  return (
    <div className="law-map">
      <h2>Women’s legal rights around the world</h2>
      <p className="note">World Bank · Women, Business and the Law 2026 · Law as of 1 October 2025</p>
      <div className="law-map-tools">
        <label>
          Legal test
          <select value={question.id} onChange={(e) => setTest(e.target.value)}>
            {data.questions.map((q) => (
              <option key={q.id} value={q.id}>
                {q.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Majority affiliation · 2020
          <select value={filter} onChange={(e) => changeGroup(e.target.value)}>
            {choices.map(({ group, count }) => (
              <option key={group} value={group}>
                {group} ({count})
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="law-map-body">
        <div className="law-map-figure">
          <div className="law-map-legend" aria-live="polite">
            {states.map((s) => (
              <span key={s}>
                <i style={{ background: colours[s] }} />
                {s} <b>{counts[s]}</b>
              </span>
            ))}
            <small>
              {counts.Yes + counts.No} of {included.length} places covered
            </small>
          </div>
          <svg
            viewBox="0 0 920 410"
            role="img"
            aria-label={question.label + ' · Use the country selector for the same data'}
            onPointerLeave={() => setHover(undefined)}
          >
            <path d={grid} stroke="#dde6e3" strokeWidth="0.8" fill="none" />
            {land.map((s) => (
              <path key={s.id} d={s.d} stroke="#fcfdfb" strokeWidth="0.85" {...paint(byID.get(s.id))} />
            ))}
            {markers.map(({ place, x, y, cx, cy }) => (
              <g key={place.iso}>
                <line x1={x} y1={y} x2={cx} y2={cy} stroke="#95aaa8" strokeWidth="0.65" pointerEvents="none" />
                <circle cx={x} cy={y} r={place.iso === selected.iso ? 5 : 3.3} stroke="#394e4c" strokeWidth="0.8" {...paint(place)} />
              </g>
            ))}
          </svg>
          <div className="law-map-readout">
            <b>
              {focus.name} · {answer(focus)}
            </b>
            <span>Select a place for its source</span>
          </div>
        </div>
        <aside className="law-map-card">
          <label>
            Country or territory
            <select value={selected.iso} onChange={(e) => choose(e.target.value)}>
              {included.map((p) => (
                <option key={p.iso} value={p.iso}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <div aria-live="polite">
            <p>{question.question}</p>
            <strong data-answer={answer(selected)}>{answer(selected)}</strong>
            <Citation key={selected.iso} data={data} place={selected} index={index} />
          </div>
          <div className="law-map-meta">
            {affiliation ? (
              <a href={data.report + '#page=' + affiliation.page}>
                {affiliation.label} · {affiliation.percent.toFixed(1)}% · {affiliation.percent > 50 ? 'Majority' : 'Largest group'} · Pew
                2020 ↗
              </a>
            ) : (
              <span>No Pew affiliation estimate</span>
            )}
            <a href={lawURL({ iso: selected.iso, test: question.id })}>Compare {selected.name} ↗</a>
            {shared === 'manual' ? (
              <a href={link}>Open this map link ↗</a>
            ) : (
              <button className="link" onClick={share}>
                {shared === link ? 'Link copied' : 'Copy map link'}
              </button>
            )}
          </div>
        </aside>
      </div>
      <p className="note">
        <a href={data.method + '#page=12'}>World Bank assumptions ↗</a> · One place, one count. The test covers the law in the main business
        city for the most populous group. Enforcement can differ.
      </p>
      <p className="note">
        <a href={data.report + '#page=181'}>Pew Research Center ↗</a> · Majority means over 50% of residents in 2020. Pale outlines fall
        outside the selection or atlas. Affiliation alone cannot explain a law.
      </p>
    </div>
  )
}
