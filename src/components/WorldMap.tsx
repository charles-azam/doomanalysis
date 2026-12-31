import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AtlasMap } from './AtlasMap.tsx'
import { Trace } from './Trace.tsx'
import { YearSlider } from './YearSlider.tsx'
import { edges as chosenEdges, pastAndFuture, senses } from '../data/atlas/measures.ts'
import { indicators, metrics, sourceFor } from '../data/atlas/metrics.ts'
import type { MapPlace } from '../data/atlas/world-map.ts'
import { seriesPath, type SeriesFile } from '../model/atlas-history.ts'
import { amount, unitAfter } from '../model/atlas-present.ts'
import { amountOf, amountSaid } from '../model/atlas-units.ts'
import { colorIn, edgesOf, noFigure, stepsOf } from '../model/map-steps.ts'
import { openingYear, pointIn, rankedIn, sheetOfAhead, sheetOfSeries, type AheadFile, type Point, type Sheet } from '../model/world-map.ts'
import '../styles/world-map.css'

const groups = Object.entries(indicators).map(([group, list]) => ({ group: group, options: list.map(([code, name]) => ({ code: code as string, name: `${name}${group.startsWith('Goods') ? `, ${group.slice(6)}` : ''}` })) }))
const unitWords: Record<string, string> = { USD: 'Current US dollars', 'intl $': 'Dollars, for what a dollar buys in the United States', people: 'People', '/10': 'Out of 10', '/100': 'Out of 100' }
const measureOf = ({ code }: { code: string }): { name: string; unit: string; says: string; ahead: boolean } => {
  const carried = pastAndFuture.find((measure) => measure.code === code)
  if (carried !== undefined) return { name: carried.name, unit: carried.unit, says: carried.says, ahead: true }
  const [, name, unit] = metrics.find(([key]) => key === code)!
  return { name: name, unit: unit === 'intl $' ? 'USD' : unit, says: unitWords[unit] ?? unit.replace('% ', '% of ').replace(/^./, (letter) => letter.toUpperCase()), ahead: false }
}
/** The edge of a class of colours: 60, $10,000, 50M. */
const edge = ({ value, unit }: { value: number; unit: string }): string => amount({ value: value, unit: unit })
/** A figure as it is read aloud: 73.4 years, $8,200, 1.41B. */
function figure({ value, unit, bare = false }: { value: number; unit: string; bare?: boolean }): string {
  if (unit === 'years') return `${value.toFixed(1)}${bare ? '' : ' years'}`
  return amount({ value: Math.abs(value) >= 100_000 || value === 0 ? value : Number(value.toPrecision(3)), unit: unit }) + (bare || ['people', 'passengers'].includes(unit) ? '' : unitAfter({ unit: unit }))
}
const files = new Map<string, Promise<Sheet>>()
/** The figures of one statistic for every country and every year, asked for when it is chosen. */
function sheetFor({ code }: { code: string }): Promise<Sheet> {
  const known = files.get(code)
  if (known !== undefined) return known
  const asked = pastAndFuture.some((measure) => measure.code === code)
    ? fetch(`/atlas/ahead/${code}.json`).then((answer) => answer.json() as Promise<AheadFile>).then((file) => sheetOfAhead({ file: file }))
    : fetch(seriesPath({ code: code })).then((answer) => answer.json() as Promise<SeriesFile>).then((file) => sheetOfSeries({ file: file }))
  files.set(code, asked)
  asked.catch(() => files.delete(code))
  return asked
}

/** One map for every country and every year: pass over a country for its figure and its history, press it to keep them. */
export function WorldMap({ places, first, futures }: { places: MapPlace[]; first: AheadFile; futures: number }) {
  const opening = useMemo(() => sheetOfAhead({ file: first }), [first])
  const [sheet, setSheet] = useState(opening)
  const [wanted, setWanted] = useState(first.code as string)
  const [failed, setFailed] = useState(false)
  /** The amounts behind the shares on the map, asked for with them. */
  const [amounts, setAmounts] = useState<Sheet>()
  const [year, setYear] = useState(() => openingYear({ sheet: opening }))
  const [playing, setPlaying] = useState(false)
  const [kept, setKept] = useState('')
  const [pointed, setPointed] = useState('')
  const [all, setAll] = useState(false)
  const address = useRef<ReturnType<typeof setTimeout>>(undefined)
  const byId = useMemo(() => new Map(places.map((place) => [place.id, place])), [places])

  const open = useCallback(({ code, at }: { code: string; at?: number }): void => {
    setWanted(code)
    setPlaying(false)
    setFailed(false)
    const ready = (next: Sheet): void => { setSheet(next); setYear((now) => (at !== undefined && next.years.includes(at) ? at : at === undefined && next.years.includes(now) && now < openingYear({ sheet: next }) ? now : openingYear({ sheet: next }))) }
    if (code === opening.code) ready(opening)
    else sheetFor({ code: code }).then(ready, () => setFailed(true))
  }, [opening])
  // An address holds a statistic, a year and a country, as the search and the pages of the subjects write them.
  useEffect(() => {
    const asked = new URL(location.href).searchParams, code = asked.get('metric') ?? '', at = Number(asked.get('year')) || undefined, country = asked.get('country') ?? ''
    if (byId.has(country)) setKept(country)
    if (pastAndFuture.some((measure) => measure.code === code) || metrics.some(([key]) => key === code)) open({ code: code, at: at })
    else if (at !== undefined && opening.years.includes(at)) setYear(at)
  }, [byId, open, opening])
  const write = useCallback((entries: Record<string, string>): void => {
    clearTimeout(address.current)
    address.current = setTimeout(() => {
      const url = new URL(location.href)
      for (const [key, value] of Object.entries(entries)) if (value === '') url.searchParams.delete(key); else url.searchParams.set(key, value)
      history.replaceState(null, '', url)
    }, 200)
  }, [])

  const beside = amountOf({ code: sheet.code }), besideCode = beside?.code
  useEffect(() => {
    let gone = false
    setAmounts(undefined)
    if (besideCode !== undefined) sheetFor({ code: besideCode }).then((next) => { if (!gone) setAmounts(next) }, () => undefined)
    return () => { gone = true }
  }, [besideCode])
  const amountIn = (id: string): string | undefined => { const point = beside === undefined || amounts?.code !== beside.code ? undefined : pointIn({ sheet: amounts, id: id, year: year }); return point === undefined ? undefined : amountSaid({ value: point.value, unit: beside!.unit }) }
  const { code } = sheet, measure = measureOf({ code: code }), { unit } = measure, next = sheet.years.find((other) => other > year)
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => (next === undefined ? setPlaying(false) : setYear(next)), next !== undefined && next > sheet.until ? 420 : 150)
    return () => clearTimeout(timer)
  }, [playing, next, sheet])
  const go = (to: number): void => { setPlaying(false); setYear(to); write({ metric: code, year: String(to) }) }
  const keep = (id: string): void => { const now = id === kept ? '' : id; setKept(now); write({ country: now }) }

  const steps = useMemo(() => {
    const carried = pastAndFuture.find((entry) => entry.code === code), sense = carried?.sense ?? senses[code] ?? 'more'
    return stepsOf({ sense: sense, edges: carried?.edges ?? chosenEdges[code] ?? edgesOf({ values: [...sheet.values.values()].flatMap((points) => points.map(({ value }) => value)) }) })
  }, [sheet, code])
  const ranks = useMemo(() => rankedIn({ sheet: sheet, year: year }), [sheet, year]), placed = useMemo(() => new Map(ranks.map(({ id }, at) => [id, at + 1])), [ranks])
  const marks = places.map((place) => { const point = pointIn({ sheet: sheet, id: place.id, year: year }); return { ...place, value: point?.value, label: point === undefined ? 'no figure' : figure({ value: point.value, unit: unit }) } })
  const simulated = year > sheet.until, most = Math.max(...ranks.map(({ value }) => Math.abs(value)))
  const said = (point: Point | undefined): string => (point === undefined ? 'no figure' : `${figure({ value: point.value, unit: unit })}${point.low === undefined || point.high === undefined ? '' : `, ${figure({ value: point.low, unit: unit, bare: true })} to ${figure({ value: point.high, unit: unit, bare: true })} in 8 futures of 10`}`)
  const reading = (id: string) => {
    const points = sheet.values.get(id) ?? [], rank = placed.get(id)
    return (
      <>
        <b>{byId.get(id)?.name}</b>
        <span>{said(pointIn({ sheet: sheet, id: id, year: year }))}{amountIn(id) !== undefined && <span className="amount"> · {amountIn(id)}</span>}</span>
        <small>{year}{simulated && ', simulated'}{rank !== undefined && ` · ${rank} of ${ranks.length}`}</small>
        {points.length > 1 && <Trace points={points} until={sheet.until} from={sheet.years[0]} to={sheet.years.at(-1)!} year={year} log={unit === 'USD' && measure.ahead} said={(value) => figure({ value: value, unit: unit, bare: true })} />}
      </>
    )
  }
  const from = sheet.years[0], to = sheet.years.at(-1)!, across = (at: number): string => `${((100 * (at - from)) / (to - from)).toFixed(2)}%`
  const every = to - from > 40 ? 20 : to - from > 15 ? 10 : 5
  const axis = [from, ...Array.from({ length: Math.ceil((to - from) / every) + 1 }, (_, at) => Math.ceil((from + 1) / every) * every + at * every).filter((at) => at < to - every / 3 && at > from + every / 3), to]
  const own = kept === '' ? undefined : byId.get(kept)
  const row = ({ id, value }: { id: string; value: number }) => {
    const place = byId.get(id)!
    return (
      <li key={id} onPointerEnter={() => setPointed(id)} onPointerLeave={() => setPointed('')}>
        <span className="rank">{placed.get(id)}</span>
        {place.path === undefined ? <span>{place.name}</span> : <a href={place.path}>{place.name}</a>}
        <span className="bar"><i style={{ width: `${((100 * Math.abs(value)) / most).toFixed(2)}%`, background: colorIn({ steps: steps, value: value }) }} /></span>
        <b>{figure({ value: value, unit: unit, bare: true })}</b>
        {beside !== undefined && <b className="amount">{amountIn(id) ?? ''}</b>}
      </li>
    )
  }
  return (
    <div className="world-map">
      <div className="choice">
        <label>
          <span className="sr-only">Statistic of the map</span>
          <select value={wanted} onChange={(event) => { open({ code: event.target.value }); write({ metric: event.target.value, year: '' }) }}>
            <optgroup label="From 1960 to 2100">{pastAndFuture.map((entry) => <option key={entry.code} value={entry.code}>{entry.name}, to 2100</option>)}</optgroup>
            {groups.map(({ group, options }) => <optgroup key={group} label={`${group}, since 1960`}>{options.map((option) => <option key={option.code} value={option.code}>{option.name}</option>)}</optgroup>)}
          </select>
        </label>
        <p className="grey">
          {failed ? <button type="button" className="link" onClick={() => open({ code: wanted })}>These figures did not load. Try again</button> : <>{measure.says} · {measure.ahead ? <><a href="/method/details/#data">on record to {sheet.until - 1}</a>, estimated for {sheet.until}, then the middle of {futures.toLocaleString('en-US')} futures</> : <a href={sourceFor({ code: code })}>{code === 'WHR' ? 'World Happiness Report' : 'World Bank'}</a>}</>}
        </p>
      </div>
      <div className="field" aria-busy={wanted !== code}>
        <AtlasMap interactive marks={marks} chosen={kept} preview={pointed} onPick={keep} title={`${measure.name} in ${year}`} scale={{ shade: (value) => colorIn({ steps: steps, value: value }) }} tip={reading} />
        <div className={own === undefined ? 'kept none' : 'kept'}>
          {own === undefined ? <p>Point at a country for its history. Press it to keep it here.</p> : (
            <>
              <button type="button" className="close" aria-label={`Close ${own.name}`} onClick={() => keep(kept)}>×</button>
              {reading(kept)}
              <p>{own.path !== undefined && <a href={own.path}>{own.name}, past and future</a>}<a href={`/world/?country=${kept}`}>All {metrics.length} statistics</a></p>
            </>
          )}
        </div>
      </div>
      <p className="key">{steps.map((step, at) => <span key={step.from}><i style={{ background: step.color }} />{at === 0 ? `under ${edge({ value: steps[1].from, unit: unit })}` : at === steps.length - 1 ? `${edge({ value: step.from, unit: unit })} and over` : `${edge({ value: step.from, unit: unit })} to ${edge({ value: steps[at + 1].from, unit: unit })}`}</span>)}<span><i style={{ background: noFigure }} />no figure</span></p>
      <div className="time">
        <button type="button" className="play" onClick={() => { if (playing) { setPlaying(false); write({ metric: code, year: String(year) }) } else { if (next === undefined) setYear(from); setPlaying(true) } }}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d={playing ? 'M4 3h3v10h-3zM9 3h3v10h-3z' : 'M4.5 2.5L13 8L4.5 13.5Z'} fill="currentColor" /></svg>
          {playing ? 'Pause' : 'Play'}
        </button>
        <output className={simulated ? 'later' : undefined}>{year}</output>
        <div className="line">
          <span className="track" style={{ left: 0, right: `calc(100% - ${across(Math.min(sheet.until, to))})` }} />
          {to > sheet.until && <span className="track later" style={{ left: across(sheet.until), right: 0 }} />}
          <span className="knob" style={{ left: across(year) }} />
          <YearSlider label={`Year of the map, ${measure.name}`} years={sheet.years} from={from} to={to} year={year} text={`${year}${simulated ? ', simulated' : ''}`} inspect={() => undefined} drag={go} select={go} />
          {axis.map((at) => <span key={at} className="tick" style={{ left: across(at) }}>{at}</span>)}
          {to > sheet.until && <span className="part" style={{ left: across(sheet.until) }}>simulated</span>}
        </div>
      </div>
      <div className={`ranking${all ? ' every' : ''}${beside === undefined ? '' : ' paired'}`}>
        {all ? <ol>{ranks.map(row)}</ol> : <><div><h3>Highest in {year}</h3><ol>{ranks.slice(0, 8).map(row)}</ol></div><div><h3>Lowest in {year}</h3><ol>{ranks.slice(-8).reverse().map(row)}</ol></div></>}
        <button type="button" className="link" onClick={() => setAll(!all)}>{all ? 'Show the first and the last' : `Show all ${ranks.length} countries and territories`}</button>
      </div>
    </div>
  )
}
