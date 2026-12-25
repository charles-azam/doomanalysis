import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { grades } from '../../../model/century/grades.ts'
import { codeIn } from '../told.ts'
import type { Answer, Asked } from './cinema.worker.ts'
import type { Land } from './land.ts'
import { clockOf, momentAt, reelOf, settledAt, type Moment, type Reel } from './reel.ts'
import type { Script } from './script.ts'
import { aliveAt, aliveSaid, deadSaid, knownOf, nightAt, roomOf, stage, type Room, type Spots } from './stage.ts'

/** The film that is on: a history, or the same without one event. */
type On = { script: Script; reel: Reel; known: ReturnType<typeof knownOf>; /** The film before, whose end this one runs back from. */ before: On | null }
const filmFrom = ({ script, spots }: { script: Script; spots: Spots }): On => ({ script: script, reel: reelOf({ script: script, spots: spots }), known: knownOf({ script: script, spots: spots }), before: null })
const bookOf = ({ script, cut }: { script: Script; cut: boolean }): string => {
  const query = new URLSearchParams({ ...(script.code === null ? {} : { future: String(script.seed), telling: script.code }), ...(cut && script.cut !== null ? { without: script.cut.key } : {}) }).toString()
  return `/century/${script.code === null ? `future/${script.seed}/` : ''}${query === '' ? '' : `?${query}`}`
}
const still = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function Cinema({ first, spots, written, today }: { /** The film of a history written in full, on its own page. */ first: Script | null; spots: Spots; written: number[]; /** The future of the day, for an address without a number. */ today: number }) {
  const [on, setOn] = useState<On | null>(() => (first === null ? null : filmFrom({ script: first, spots: spots }))), [plays, setPlays] = useState(true), [quiet, setQuiet] = useState(false), [other, setOther] = useState<Script | null>(null), [page, setPage] = useState(0), [atEnd, setAtEnd] = useState(false)
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), clock = useRef(0), dirty = useRef(true), worker = useRef<Worker | null>(null), press = useRef<{ x: number; y: number } | null>(null), draws = useRef(false)

  // The engine stands beside the page. For a history that nobody wrote out it makes the film; for every history, the film without one event.
  useEffect(() => {
    const own = new Worker(new URL('./cinema.worker.ts', import.meta.url), { type: 'module' }), ask = (asked: Asked): void => own.postMessage(asked)
    worker.current = own
    own.addEventListener('message', ({ data }: MessageEvent<Answer>) => {
      if (data.ask === 'without') { setOther(data.script); return }
      clock.current = 0
      setOn(filmFrom({ script: data.script, spots: spots }))
      document.title = `${data.script.title}: a film of the 21st century · Doom Analysis`
      ask({ ask: 'without', script: data.script, written: false })
    })
    const query = new URLSearchParams(location.search), seed = Number(query.get('future') ?? today)
    let late = 0
    if (first !== null) late = window.setTimeout(() => ask({ ask: 'without', script: first, written: true }), 6000)
    else if (written.includes(seed)) location.replace(`/century/film/${seed}/`)
    else ask({ ask: 'film', seed: seed, code: query.get('telling') ?? codeIn({ seed: seed }) })
    return () => { window.clearTimeout(late); own.terminate() }
  }, [first, spots, today, written])

  const go = useCallback((to: number): void => { clock.current = to; dirty.current = true }, [])
  /** To the next stop, or the one before. */
  const step = useCallback((by: 1 | -1): void => {
    if (on === null) return
    const { reel } = on, now = momentAt({ reel: reel, clock: clock.current, script: on.script }), cards = reel.legs.filter((leg) => leg.card !== null), here = cards.findLastIndex((leg) => leg.at <= clock.current)
    // Back from the way to a stop, or from well into it, leads to the last one that was seen.
    const next = by === 1 ? here + 1 : now.card === null ? here : here - 1, leg = cards[Math.max(0, Math.min(cards.length - 1, next))]
    if (leg) go(quiet || by === -1 ? settledAt({ reel: reel, card: leg.card! }) : leg.at)
  }, [go, on, quiet])
  /** The film again, from its end back to the event that is taken out, and on without it. */
  const strike = useCallback((): void => {
    if (on === null || other === null) return
    const end = on.script.stops ?? 2100, view = on.reel.legs.at(-1)!.views[1], next: On = { script: other, reel: reelOf({ script: other, spots: spots, back: { year: end, view: view } }), known: knownOf({ script: other, spots: spots }), before: on }
    go(quiet ? settledAt({ reel: next.reel, card: next.reel.legs.find((leg) => leg.card !== null)!.card! }) : 0)
    setAtEnd(false); setPlays(true); setOn(next)
  }, [go, on, other, quiet, spots])
  const again = useCallback((): void => { if (on === null) return; go(quiet ? settledAt({ reel: (on.before ?? on).reel, card: 0 }) : 0); setAtEnd(false); setPlays(true); setOn(on.before ?? on) }, [go, on, quiet])

  useEffect(() => {
    if (!still()) return
    setQuiet(true)
    if (on !== null && clock.current === 0) go(settledAt({ reel: on.reel, card: on.reel.legs.find((leg) => leg.card !== null)!.card! }))
  }, [go, on])

  // One clock drives everything: the globe, the year, the words and the line of the years.
  useEffect(() => {
    const box = root.current, sheet = canvas.current, context = sheet?.getContext('2d')
    if (!box || !sheet || !context) return
    let frame = 0, before = 0, room: Room = roomOf({ width: 1, height: 1 }), draw: ReturnType<typeof stage> | null = null, gone = false
    const size = (): void => {
      const width = box.clientWidth, height = box.clientHeight, sharp = Math.min(2, window.devicePixelRatio || 1)
      sheet.width = Math.round(width * sharp); sheet.height = Math.round(height * sharp)
      context.setTransform(sharp, 0, 0, sharp, 0, 0)
      room = roomOf({ width: width, height: height })
      dirty.current = true
    }
    const find = <T extends Element>(name: string): T => box.querySelector<T>(`[data-film="${name}"]`)!
    const year = find<HTMLElement>('year'), alive = find<HTMLElement>('alive'), knob = find<HTMLElement>('knob'), cards = [...box.querySelectorAll<HTMLElement>('[data-card]')]
    let shown = { year: '', alive: '', page: -2, end: false }
    const show = ({ on: { script, reel, known, before: whole }, moment }: { on: On; moment: Moment }): void => {
      const back = reel.legs[moment.leg].back === true && whole !== null, world = back ? whole.known : known
      const card = moment.card === null ? null : reel.cards[moment.card], town = card?.kind === 'title' ? 1 : card?.kind === 'last' ? moment.line : card?.kind === 'shot' && card.shot.places[0] === script.iso3 ? moment.label : 0
      draw?.({ known: world, moment: moment, room: room, town: town })
      const night = nightAt(moment), figures = String(moment.year), count = `${aliveSaid(aliveAt({ known: world, moment: moment }))} people`
      box.style.setProperty('--night', night.toFixed(3))
      box.style.setProperty('--fall', card?.kind === 'shot' && card.shot.great !== null ? '1' : '0')
      if (figures !== shown.year) year.textContent = figures
      if (count !== shown.alive) alive.textContent = count
      const opens = card?.kind === 'title', closes = card?.kind === 'last', figure = opens ? 1 - moment.label : closes ? 1 - moment.line : 1
      year.style.opacity = opens ? '0' : String(Math.max(0, figure))
      alive.style.opacity = year.style.opacity
      for (const [k, element] of cards.entries()) {
        const own = k === moment.card, line = own ? moment.line : 0, label = own ? moment.label : 0
        element.style.visibility = line > 0.01 || label > 0.01 ? 'visible' : 'hidden'
        element.style.setProperty('--line', line.toFixed(3)); element.style.setProperty('--label', label.toFixed(3))
        const dead = own && card?.kind === 'shot' && card.shot.great !== null && !card.shot.great.end ? element.querySelector<HTMLElement>('[data-dead]') : null
        if (dead) dead.textContent = `${deadSaid(Math.max(1e6, card!.kind === 'shot' ? card!.shot.great!.dead * moment.fallen : 0))} dead`
      }
      const span = (Math.min(moment.map + (moment.card === null ? 0 : 0), moment.year) - 2025) / 75
      knob.style.setProperty('--at', String(Math.max(0, Math.min(1, moment.card === null ? (reel.legs[moment.leg].back ? (moment.year - 2025) / 75 : span) : (moment.year - 2025) / 75))))
      const end = closes && moment.line > 0.9
      if (moment.card !== null && moment.card !== shown.page) setPage(moment.card)
      if (end !== shown.end) setAtEnd(end)
      shown = { year: figures, alive: count, page: moment.card ?? shown.page, end: end }
    }
    const tick = (time: number): void => {
      frame = requestAnimationFrame(tick)
      const past = before === 0 ? 0 : Math.min(0.1, (time - before) / 1000)
      before = time
      if (on === null) { if (dirty.current && draw) { dirty.current = false } return }
      const runs = plays && !quiet && draws.current && clock.current < on.reel.long
      if (runs) clock.current = Math.min(on.reel.long, clock.current + past)
      if (!runs && !dirty.current) return
      dirty.current = false
      show({ on: on, moment: momentAt({ reel: on.reel, clock: clock.current, script: on.script }) })
    }
    void fetch('/century/film/land.json').then((answer) => answer.json() as Promise<Land>).then((land) => { if (gone) return; draw = stage({ context: context, land: land, spots: spots }); draws.current = true; sheet.dataset.drawn = ''; dirty.current = true })
    size()
    const watch = new ResizeObserver(size)
    watch.observe(box)
    frame = requestAnimationFrame(tick)
    return () => { gone = true; watch.disconnect(); cancelAnimationFrame(frame) }
  }, [on, plays, quiet, spots])

  useEffect(() => {
    const key = (event: KeyboardEvent): void => {
      if (event.metaKey || event.ctrlKey || event.altKey || on === null) return
      const link = event.target instanceof HTMLElement && event.target.closest('a, button') !== null
      if (event.key === ' ' && !link) { event.preventDefault(); if (quiet) step(1); else setPlays((was) => !was) }
      else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); step(event.key === 'ArrowRight' ? 1 : -1) }
      else if (event.key === 'Escape') location.assign(bookOf({ script: on.script, cut: on.before !== null }))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [on, quiet, step])

  const release = (event: PointerEvent<HTMLElement>): void => {
    const from = press.current
    press.current = null
    if (from === null || (event.target instanceof Element && event.target.closest('a, button, [role=slider]') !== null)) return
    const x = event.clientX - from.x, y = event.clientY - from.y
    if (Math.abs(x) > 40 && Math.abs(x) > 1.5 * Math.abs(y)) step(x < 0 ? 1 : -1)
    else if (Math.hypot(x, y) < 12) { if (quiet) step(1); else setPlays((was) => !was) }
  }
  const seek = (event: PointerEvent<HTMLElement>): void => {
    if (on === null) return
    const box = event.currentTarget.getBoundingClientRect(), year = Math.round(2025 + 75 * Math.max(0, Math.min(1, (event.clientX - box.left - 8) / (box.width - 16))))
    const near = on.reel.legs.filter((leg) => leg.card !== null && !leg.back && reelYear(leg.years[0])).sort((a, b) => Math.abs(a.years[0] - year) - Math.abs(b.years[0] - year))[0]
    // Near a stop it goes to the stop.
    go(near && (quiet || Math.abs(near.years[0] - year) <= 1) ? (quiet || event.type === 'pointermove' ? settledAt({ reel: on.reel, card: near.card! }) : near.at) : clockOf({ reel: on.reel, year: Math.min(year, on.script.stops ?? 2100) }))
  }
  const script = on?.script ?? null, spoken = useMemo(() => { const card = on?.reel.cards[page]; return card?.kind === 'shot' ? `${card.shot.year}. ${card.shot.label}. ${card.shot.says}` : card?.kind === 'last' ? on!.script.last : '' }, [on, page])
  return (
    <div ref={root} className="cinema" data-plays={plays && !quiet} data-quiet={quiet} data-end={atEnd} data-page={page === 0 && on?.before === null ? 'title' : undefined} onPointerDown={(event) => { press.current = { x: event.clientX, y: event.clientY } }} onPointerUp={release}>
      <canvas ref={canvas} aria-hidden="true"/>
      <div className="cinema-mist"/>
      {script !== null && <a className="cinema-book" href={bookOf({ script: script, cut: on!.before !== null })}>{script.title}</a>}
      <div className="cinema-words" key={on?.before === null ? 'whole' : 'without'}>
        <p data-film="year" className="cinema-year" style={{ opacity: 0 }}>2025</p>
        <p data-film="alive" className="cinema-alive"/>
        {on === null && <div className="cinema-opening"><p className="cinema-kicker">One future of ten thousand</p></div>}
        {on?.reel.cards.map((card, k) => card.kind === 'title' ? (
          <div key="title" data-card={k} className="cinema-opening" style={on.before === null ? { visibility: 'visible', '--label': 1 } as CSSProperties : undefined}>
            <p className="cinema-kicker">One future of ten thousand</p>
            <h1>{on.script.title}</h1>
            <p className="cinema-says">{on.script.says}</p>
          </div>
        ) : card.kind === 'last' ? (
          <div key="last" data-card={k} className="cinema-closing"><p className="cinema-line">{on.script.last}</p></div>
        ) : (
          <div key={k} data-card={k} className="cinema-stop" data-struck={card.shot.struck}>
            <p className="cinema-label"><span>{card.shot.label}</span>{card.shot.dead !== '' && <b data-dead>{card.shot.great === null ? `${card.shot.dead} dead` : ''}{card.shot.great?.end ? `${card.shot.dead} dead` : ''}</b>}</p>
            {card.shot.says !== '' && <p className="cinema-line">{card.shot.says}</p>}
          </div>
        ))}
      </div>
      {script !== null && <div className="cinema-ways" data-seen={atEnd} inert={!atEnd}>
        <a href={bookOf({ script: script, cut: on!.before !== null })}>{on!.before === null ? 'Read this history' : 'Read it without it'}</a>
        {on!.before !== null ? <button type="button" onClick={again}>Play it as it was</button> : script.cut !== null && <button type="button" onClick={strike} disabled={other === null}>{script.cut.asks}</button>}
      </div>}
      <p className="cinema-key" aria-hidden="true">{grades.map(({ name, color }) => <span key={name}><i style={{ background: color }}/>{name}</span>)}</p>
      {on !== null && <div className="cinema-years" role="slider" tabIndex={0} aria-label="Year" aria-valuemin={2025} aria-valuemax={2100} aria-valuenow={on.reel.cards[page]?.kind === 'shot' ? (on.reel.cards[page] as { shot: { year: number } }).shot.year : page === 0 ? 2025 : 2100}
        onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); seek(event) }} onPointerMove={(event) => { if (event.buttons > 0) seek(event) }}>
        <div data-film="knob" className="cinema-track" style={{ '--stops': on.script.stops === null ? 1 : (on.script.stops - 2025) / 75 } as CSSProperties}>
          {on.script.shots.map((shot, k) => <i key={k} data-great={shot.great !== null || undefined} data-struck={shot.struck} style={{ left: `${(100 * (shot.year - 2025)) / 75}%` }}/>)}
          <em/>
          {[2025, 2050, 2075, 2100].map((mark) => <span key={mark} style={{ left: `${(100 * (mark - 2025)) / 75}%` }}>{mark}</span>)}
        </div>
      </div>}
      {quiet && !atEnd && on !== null && <button type="button" className="cinema-next" onClick={() => step(1)}>Next</button>}
      <p className="cinema-spoken" aria-live="polite">{spoken}</p>
    </div>
  )
}
const reelYear = (year: number): boolean => year > 2025
