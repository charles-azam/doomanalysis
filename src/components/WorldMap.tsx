import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AtlasMap } from './AtlasMap.tsx'
import { Trace } from './Trace.tsx'
import { YearSlider } from './YearSlider.tsx'
import { edges as chosenEdges, pastAndFuture, senses } from '../data/atlas/measures.ts'
import { indicators, metrics, sourceFor } from '../data/atlas/metrics.ts'
import type { MapPlace } from '../data/atlas/world-map.ts'
import { seriesPath, type SeriesFile } from '../model/atlas-history.ts'
import { amount } from '../model/atlas-present.ts'
import { amountSaid, isRate, rateSaid, sidesOf, wordsOf, type Side } from '../model/atlas-units.ts'
import { colorIn, edgesOf, noFigure, stepsOf } from '../model/map-steps.ts'
import { openingYear, pointIn, rankedIn, recentIn, sheetOfAhead, sheetOfSeries, type AheadFile, type Point, type Sheet } from '../model/world-map.ts'
import '../styles/world-map.css'

const groups = Object.entries(indicators).map(([group, list]) => ({ group: group, options: list.map(([code, name]) => ({ code: code as string, name: `${name}${group.startsWith('Goods') ? `, ${group.slice(6)}` : ''}` })) }))
const parity = ', for what a dollar buys in the United States', isListed = (code: string): boolean => metrics.some(([key]) => key === code)
/** A capital for a word, not for the sign of a unit: Births per woman, but km² and kWh. */
const capital = (words: string): string => words.replace(/^[a-z](?=[a-z]{2})/, (letter) => letter.toUpperCase())
type Told = { name: string; unit: string; /** What is measured, where there is one way to read it. */ says: string; ahead: boolean; /** A share or a figure per person, and the amount behind it. */ sides?: { rate: Side; amount: Side } }
const measureOf = ({ code }: { code: string }): Told => {
  const carried = pastAndFuture.find((measure) => measure.code === code)
  if (carried !== undefined) return { name: carried.name, unit: carried.unit, says: carried.says, ahead: true }
  const sides = sidesOf({ code: code }), [, name, unit] = metrics.find(([key]) => key === (isListed(code) ? code : sides?.rate.code))!
  return { name: name, unit: sides?.amount.code === code ? sides.amount.unit : unit, says: unit === 'USD' ? 'Current US dollars' : capital(wordsOf({ code: code, unit: unit })), ahead: false, sides: sides }
}
/** Dollars of any kind carry the same sign on the map: the line above it says which they are. */
const signOf = (unit: string): string => (unit === 'intl $' || unit === '2015 US$' ? 'USD' : unit)
/** An edge between two classes of colours: 60, $10,000, 50M. Where the largest is counted in thousands, 20,000 is 20K. */
const edge = ({ value, unit, top }: { value: number; unit: string; top: number }): string => amount({ value: value, unit: signOf(unit) }).replace(/,000$/, top >= 1e5 ? 'K' : ',000')
/** A figure as it is read aloud: 73.4 years, $8,200, 1.41B, 4.3 per 1,000 births. */
function figure({ value, code, unit, bare = false }: { value: number; code: string; unit: string; bare?: boolean }): string {
  if (unit === 'years') return `${value.toFixed(1)}${bare ? '' : ' years'}`
  if (bare || unit === 'people' || unit === 'passengers') return amountSaid({ value: value, unit: signOf(unit) === 'USD' || unit.startsWith('%') ? signOf(unit) : '' }).trim()
  return isRate({ code: code }) ? rateSaid({ value: value, code: code, unit: unit }) : amountSaid({ value: value, unit: signOf(unit) })
}
/** How an address names a statistic: an amount that is not in the list goes by its share. */
const addressOf = ({ code }: { code: string }): { metric: string; units: string } => (isListed(code) || pastAndFuture.some((measure) => measure.code === code) ? { metric: code, units: '' } : { metric: sidesOf({ code: code })!.rate.code, units: 'absolute' })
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
  /** The other way to read the statistic of the map, asked for with it: the amounts behind the shares, or the shares behind the amounts. */
  const [otherSheet, setOther] = useState<Sheet>()
  /** A reader who has asked for amounts keeps them from one share to the next. */
  const [inAmounts, setInAmounts] = useState(false)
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
    const absolute = asked.get('units') === 'absolute' ? sidesOf({ code: code })?.amount.code : undefined
    if (absolute !== undefined) setInAmounts(true)
    if (absolute !== undefined || pastAndFuture.some((measure) => measure.code === code) || isListed(code)) open({ code: absolute ?? code, at: at })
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

  const { code } = sheet, measure = measureOf({ code: code }), { unit, sides } = measure, next = sheet.years.find((other) => other > year)
  const inRate = sides?.rate.code === code, other = inRate ? sides?.amount : sides?.rate, otherCode = other?.code
  useEffect(() => {
    let gone = false
    setOther(undefined)
    if (otherCode !== undefined) sheetFor({ code: otherCode }).then((found) => { if (!gone) setOther(found) }, () => undefined)
    return () => { gone = true }
  }, [otherCode])
  const besideOf = (id: string): string | undefined => {
    const point = other === undefined || otherSheet?.code !== other.code ? undefined : pointIn({ sheet: otherSheet, id: id, year: year })
    return point === undefined ? undefined : inRate ? amountSaid({ value: point.value, unit: other!.unit }) : rateSaid({ value: point.value, ...other! })
  }
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => (next === undefined ? setPlaying(false) : setYear(next)), next !== undefined && next > sheet.until ? 420 : 150)
    return () => clearTimeout(timer)
  }, [playing, next, sheet])
  const go = (to: number): void => { setPlaying(false); setYear(to); write({ ...addressOf({ code: code }), year: String(to) }) }
  /** Another statistic, in the amounts or in the shares that the reader has asked for, unless both are in the list. */
  const choose = (listed: string): void => { const found = sidesOf({ code: listed }), to = inAmounts && found?.rate.code === listed && !isListed(found.amount.code) ? found.amount.code : listed; open({ code: to }); write({ ...addressOf({ code: to }), year: '' }) }
  const turn = (side: Side): void => { if (side.code === wanted) return; setInAmounts(side === sides?.amount); open({ code: side.code, at: year }); write(addressOf({ code: side.code })) }
  const keep = (id: string): void => { const now = id === kept ? '' : id; setKept(now); write({ country: now }) }

  const steps = useMemo(() => {
    const carried = pastAndFuture.find((entry) => entry.code === code), sense = carried?.sense ?? senses[code] ?? 'more'
    return stepsOf({ sense: sense, edges: carried?.edges ?? chosenEdges[code] ?? edgesOf({ values: recentIn({ sheet: sheet }), rate: isRate({ code: code }) }) })
  }, [sheet, code])
  const edgeOf = (at: number): string => edge({ value: steps[at].from, unit: unit, top: Math.max(...steps.slice(1).map(({ from }) => Math.abs(from))) })
  const ranks = useMemo(() => rankedIn({ sheet: sheet, year: year }), [sheet, year]), placed = useMemo(() => new Map(ranks.map(({ id }, at) => [id, at + 1])), [ranks])
  const marks = places.map((place) => { const point = pointIn({ sheet: sheet, id: place.id, year: year }); return { ...place, value: point?.value, label: point === undefined ? 'no figure' : figure({ value: point.value, code: code, unit: unit }) } })
  const simulated = year > sheet.until, most = Math.max(...ranks.map(({ value }) => Math.abs(value)))
  const said = (point: Point | undefined): string => (point === undefined ? 'no figure' : `${figure({ value: point.value, code: code, unit: unit })}${point.low === undefined || point.high === undefined ? '' : `, ${figure({ value: point.low, code: code, unit: unit, bare: true })} to ${figure({ value: point.high, code: code, unit: unit, bare: true })} in 8 futures of 10`}`)
  const reading = (id: string) => {
    const points = sheet.values.get(id) ?? [], rank = placed.get(id)
    return (
      <>
        <b>{byId.get(id)?.name}</b>
        <span>{said(pointIn({ sheet: sheet, id: id, year: year }))}{besideOf(id) !== undefined && <span className="amount"> · {besideOf(id)}</span>}</span>
        <small>{year}{simulated && ', simulated'}{rank !== undefined && ` · ${rank} of ${ranks.length}`}</small>
        {points.length > 1 && <Trace points={points} until={sheet.until} from={sheet.years[0]} to={sheet.years.at(-1)!} year={year} log={unit === 'USD' && measure.ahead} said={(value) => figure({ value: value, code: code, unit: unit, bare: true })} />}
      </>
    )
  }
  const from = sheet.years[0], to = sheet.years.at(-1)!, across = (at: number): string => `${((100 * (at - from)) / (to - from)).toFixed(2)}%`
  const every = to - from > 40 ? 20 : to - from > 15 ? 10 : 5
  const axis = [from, ...Array.from({ length: Math.ceil((to - from) / every) + 1 }, (_, at) => Math.ceil((from + 1) / every) * every + at * every).filter((at) => at < to - every / 3 && at > from + every / 3), to]
  const worked = sides?.amount.code === code && sides.amount.worked, publisher = code === 'WHR' ? 'World Happiness Report' : 'World Bank'
  const source = worked && sheet.sources.length > 1
    ? <>calculated from {publisher} series {sheet.sources.map((href, at) => <span key={href}>{at > 0 && ', '}<a href={href}>{at + 1}</a></span>)}</>
    : <>{worked && 'calculated from '}<a href={sheet.sources[0] ?? sourceFor({ code: code })}>{publisher}</a></>
  const own = kept === '' ? undefined : byId.get(kept)
  const row = ({ id, value }: { id: string; value: number }) => {
    const place = byId.get(id)!
    return (
      <li key={id} onPointerEnter={() => setPointed(id)} onPointerLeave={() => setPointed('')}>
        <span className="rank">{placed.get(id)}</span>
        {place.path === undefined ? <span>{place.name}</span> : <a href={place.path}>{place.name}</a>}
        <span className="bar"><i style={{ width: `${((100 * Math.abs(value)) / most).toFixed(2)}%`, background: colorIn({ steps: steps, value: value }) }} /></span>
        <b>{figure({ value: value, code: code, unit: unit, bare: true })}</b>
        {other !== undefined && <b className="amount">{besideOf(id) ?? ''}</b>}
      </li>
    )
  }
  return (
    <div className="world-map">
      <div className="choice">
        <label>
          <span className="sr-only">Statistic of the map</span>
          <select value={addressOf({ code: wanted }).metric} onChange={(event) => choose(event.target.value)}>
            <optgroup label="From 1960 to 2100">{pastAndFuture.map((entry) => <option key={entry.code} value={entry.code}>{entry.name}, to 2100</option>)}</optgroup>
            {groups.map(({ group, options }) => <optgroup key={group} label={`${group}, since 1960`}>{options.map((option) => <option key={option.code} value={option.code}>{option.name}</option>)}</optgroup>)}
          </select>
        </label>
        <p className="grey">
          {failed ? <button type="button" className="link" onClick={() => open({ code: wanted })}>These figures did not load. Try again</button> : <>
            {sides === undefined ? measure.says : (
              <span role="group" aria-label="Colour the map by" className="sides">
                <button type="button" className="link" aria-pressed={sides.rate.code === wanted} onClick={() => turn(sides.rate)}>{capital(wordsOf(sides.rate))}</button> · <button type="button" className="link" aria-pressed={sides.amount.code === wanted} onClick={() => turn(sides.amount)}>{wordsOf(sides.amount)}</button>
              </span>
            )}
            {unit === 'intl $' && parity} · {measure.ahead ? <><a href="/method/details/#data">on record to {sheet.until - 1}</a>, estimated for {sheet.until}, then the middle of {futures.toLocaleString('en-US')} futures</> : source}
          </>}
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
      <div className="key">
        <ol style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map((step, at) => (
            <li key={step.from}>
              <i style={{ background: step.color }} />
              <span className="sr-only">{at === 0 ? `under ${edgeOf(1)}` : at === steps.length - 1 ? `${edgeOf(at)} and over` : `${edgeOf(at)} to ${edgeOf(at + 1)}`}</span>
              {at > 0 && <b aria-hidden="true">{edgeOf(at).replace(steps[1].from < 0 ? '$' : '', '')}</b>}
            </li>
          ))}
        </ol>
        <span><i style={{ background: noFigure }} />no figure</span>
      </div>
      <div className="time">
        <button type="button" className="play" onClick={() => { if (playing) { setPlaying(false); write({ ...addressOf({ code: code }), year: String(year) }) } else { if (next === undefined) setYear(from); setPlaying(true) } }}>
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
      <div className={`ranking${all ? ' every' : ''}${other === undefined ? '' : ' paired'}`}>
        {all ? <ol>{ranks.map(row)}</ol> : <><div><h3>Highest in {year}</h3><ol>{ranks.slice(0, 8).map(row)}</ol></div><div><h3>Lowest in {year}</h3><ol>{ranks.slice(-8).reverse().map(row)}</ol></div></>}
        <button type="button" className="link" onClick={() => setAll(!all)}>{all ? 'Show the first and the last' : `Show all ${ranks.length} countries and territories`}</button>
      </div>
    </div>
  )
}
