import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import type { Beat, Stop } from './film.ts'

export const still = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export type Reading = {
  year: number
  /** The places the globe faces. */
  places: string[]
  /** What the film is doing: running, held by the reader, run to its end, or left for the text. It starts when the reader asks for it. */
  film: 'on' | 'held' | 'over' | 'left'
  /** The event the film names now. */
  beat: Beat | null
  /** Starts the film, holds it, goes on, or plays it again. */
  toggle: () => void
  /** Leaves the film where it is. */
  leave: () => void
  /** Shows a year at once, under a hand that drags. The page stays where it is, and the year holds until the reader scrolls. */
  drag: (asked: { year: number; places?: string[] }) => void
  /** Turns the globe to a year and place, and holds them until the reader scrolls. */
  goTo: (asked: { year: number; places: string[] }) => void
  /** Goes to a passage of the text without letting the passages on the way change the year. */
  reveal: (asked: { element: HTMLElement; year: number; places: string[]; smooth?: boolean }) => void
  /** Keeps the year through a change of the page that is not the reader's scrolling. `wait` is how long the page may take to begin to move, in milliseconds. */
  hold: (asked?: { wait: number }) => void
}

/** Where the film is after so many seconds. Between two stops the globe already turns to the next. With `even` every year on the way takes as long, for a film with the events of each year beside it. */
export function sceneAt({ reel, clock, even = false }: { reel: Stop[]; clock: number; even?: boolean }): { year: number; places: string[]; beat: Beat | null; over: boolean } {
  const at = reel.findLastIndex((stop) => stop.at <= clock), now = reel[at], next = reel[at + 1]
  if (!next) return { year: now.year, places: now.places, beat: now.beat, over: true }
  const left = now.at + now.hold
  if (clock < left) return { year: now.year, places: now.places, beat: now.beat, over: false }
  const part = (clock - left) / (next.at - left), eased = even ? part : part * part * (3 - 2 * part), reached = now.year + (next.year - now.year) * eased
  return { year: Math.min(next.year - 1, even ? Math.floor(reached) : Math.round(reached)), places: next.places, beat: null, over: false }
}

/** The film by itself, on the first page: it runs while `on` holds and its picture is in the window, rests at its end, and begins again. */
export function useTour({ reel, on, picture }: { reel: Stop[]; on: boolean; picture: RefObject<HTMLElement | null> }): { year: number; places: string[]; beat: Beat | null } {
  const [scene, setScene] = useState<{ year: number; places: string[]; beat: Beat | null }>({ year: reel[0].year, places: reel[0].places, beat: null })
  const clock = useRef(0)
  useEffect(() => { clock.current = 0; setScene({ year: reel[0].year, places: reel[0].places, beat: null }) }, [reel])
  useEffect(() => {
    if (!on || picture.current === null) return
    let last = performance.now(), frame = 0, seen = true
    const end = reel[reel.length - 1], rest = 5
    const watch = new IntersectionObserver((entries) => { seen = entries[entries.length - 1].isIntersecting })
    watch.observe(picture.current)
    const step = (now: number): void => {
      if (seen) {
        clock.current += Math.min(0.1, Math.max(0, now - last) / 1000)
        if (clock.current > end.at + end.hold + rest) clock.current = 0
        const next = sceneAt({ reel: reel, clock: clock.current })
        setScene((was) => (was.year === next.year && was.beat === next.beat && was.places.join() === next.places.join() ? was : { year: next.year, places: was.places.join() === next.places.join() ? was.places : next.places, beat: next.beat }))
      }
      last = now
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(frame); watch.disconnect() }
  }, [on, reel, picture])
  return scene
}

const scrolling = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '])
/**
 * The year on the globe. It keeps to the paragraph being read, and plays the film of the century when it is asked to. A year the reader asked for by hand holds
 * until they scroll on: scrolling the page does itself is told from theirs by its end, 160 milliseconds without a step. The film, and its last picture, give way
 * only to a hand: when the question under the film comes in, the page moves by itself.
 */
export function useReading({ text, reel, onPassage }: { text: RefObject<HTMLElement | null>; reel: Stop[]; /** Told which part of the text the reader has come to. */ onPassage: (element: HTMLElement) => void }): Reading {
  const [year, setYear] = useState(reel[0].year)
  const [places, setPlaces] = useState<string[]>(reel[0].places)
  const [film, setFilm] = useState<Reading['film']>('left')
  const [beat, setBeat] = useState<Beat | null>(null)
  const target = useRef(reel[0].year), exact = useRef(reel[0].year)
  const status = useRef<Reading['film']>('left'), clock = useRef(0)
  const held = useRef<'no' | 'moving' | 'still'>('no')
  const settling = useRef(0), from = useRef(0)
  /** Until when the page moves under the reader's hand. */
  const hand = useRef(0)
  const passed = useRef(onPassage)
  useEffect(() => { passed.current = onPassage })
  const stops = useRef(reel)
  const face = useCallback((next: string[]): void => setPlaces((now) => (now.join() === next.join() ? now : next)), [])
  const turn = useCallback((next: Reading['film']): void => { status.current = next; setFilm(next) }, [])
  // The film of another history has not run yet.
  useEffect(() => { stops.current = reel; if (status.current !== 'left') { turn('left'); setBeat(null) } }, [reel, turn])
  const hold = useCallback(({ wait }: { wait: number } = { wait: 160 }): void => {
    held.current = 'moving'
    window.clearTimeout(settling.current)
    settling.current = window.setTimeout(() => { held.current = 'still'; from.current = window.scrollY }, wait)
  }, [])
  const leave = useCallback((): void => {
    if (status.current === 'on' || status.current === 'held') turn('left')
    target.current = exact.current
    setBeat(null)
  }, [turn])
  const drag = useCallback(({ year: asked, places: at }: { year: number; places?: string[] }): void => {
    leave()
    target.current = exact.current = asked
    setYear(asked)
    if (at !== undefined) face(at)
    hold()
  }, [face, hold, leave])
  const goTo = useCallback(({ year: asked, places: at }: { year: number; places: string[] }): void => {
    leave()
    target.current = asked
    face(at)
    hold()
  }, [face, hold, leave])
  const reveal = useCallback(({ element, year: asked, places: at, smooth = true }: { element: HTMLElement; year: number; places: string[]; smooth?: boolean }): void => {
    goTo({ year: asked, places: at })
    hold({ wait: 1000 })
    // On a phone the globe stands over the top of the text.
    const top = window.innerWidth < 900 ? window.innerHeight * 0.34 : window.innerHeight * 0.3
    window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - top, behavior: smooth && !still() ? 'smooth' : 'instant' })
  }, [goTo, hold])
  const start = useCallback((): void => {
    clock.current = 0
    exact.current = target.current = stops.current[0].year
    setYear(stops.current[0].year)
    face(stops.current[0].places)
    setBeat(null)
    turn('on')
    from.current = window.scrollY
    hold()
  }, [face, turn, hold])
  /** The last picture of the film, for a reader who wants nothing to move. */
  const end = useCallback((): void => {
    const last = stops.current[stops.current.length - 1]
    from.current = window.scrollY
    clock.current = last.at
    exact.current = target.current = last.year
    setYear(last.year)
    face(last.places)
    setBeat(last.beat)
    turn('over')
  }, [face, turn])
  const toggle = useCallback((): void => {
    if (status.current === 'on') turn('held')
    else if (status.current === 'held') turn('on')
    else if (still()) end()
    else start()
  }, [start, end, turn])

  useEffect(() => {
    let last = performance.now(), frame = 0
    const step = (now: number): void => {
      const spent = Math.min(0.1, Math.max(0, now - last) / 1000)
      last = now
      if (status.current === 'on') {
        clock.current += spent
        const scene = sceneAt({ reel: stops.current, clock: clock.current })
        exact.current = target.current = scene.year
        setYear(scene.year)
        face(scene.places)
        setBeat(scene.beat)
        if (scene.over) turn('over')
      } else if (status.current !== 'held') {
        const distance = target.current - exact.current, speed = Math.max(14, Math.abs(distance) * 4)
        exact.current = Math.abs(distance) <= speed * spent ? target.current : exact.current + Math.sign(distance) * speed * spent
        setYear(Math.round(exact.current))
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)

    const follow = (): void => {
      const now = performance.now(), mine = now < hand.current
      // What the finger or the wheel began goes on by itself for a while.
      if (mine) hand.current = Math.max(hand.current, now + 250)
      if (held.current === 'moving') { hold(); return }
      // A bar dragged at the edge of the window gives no sign of itself but the way it goes.
      if (status.current !== 'left' && !mine && Math.abs(window.scrollY - from.current) < 160) return
      if (held.current === 'still') {
        if (Math.abs(window.scrollY - from.current) < 6) return
        held.current = 'no'
      }
      const first = text.current?.querySelector<HTMLElement>('[data-year]')
      // The film goes on until the text is what the reader looks at. Above the text the globe stands where it began.
      if (window.scrollY < 80 || (first && first.getBoundingClientRect().top > window.innerHeight * 0.6)) {
        if (status.current !== 'left' || !mine) return
        target.current = stops.current[0].year
        face(stops.current[0].places)
        return
      }
      // The line the eye is on. Near the end of the page it sinks to the bottom of the window, so that the last lines are reached too.
      const left = document.documentElement.scrollHeight - window.scrollY - window.innerHeight
      const usual = window.innerWidth < 900 ? 0.55 : 0.42
      const line = window.innerHeight * (usual + (1 - usual) * Math.max(0, 1 - left / (window.innerHeight * 0.6)))
      let found: HTMLElement | null = null
      for (const element of text.current?.querySelectorAll<HTMLElement>('[data-year]') ?? []) if (element.getBoundingClientRect().top <= line) found = element
      if (!found) return
      if (status.current !== 'left') turn('left')
      setBeat(null)
      target.current = Number(found.dataset.year)
      face(found.dataset.places ? found.dataset.places.split(' ') : [])
      passed.current(found)
    }
    // A page opened again in the middle of its text begins at the year of that place.
    follow()
    exact.current = target.current
    /** A wheel or a finger takes over at once, even while the page is still moving by itself. */
    const take = (): void => { hand.current = performance.now() + 400; if (held.current === 'moving') { window.clearTimeout(settling.current); held.current = 'no' } }
    const press = (event: KeyboardEvent): void => { if (scrolling.has(event.key) && !event.defaultPrevented) hand.current = performance.now() + 400 }
    window.addEventListener('scroll', follow, { passive: true })
    window.addEventListener('wheel', take, { passive: true })
    window.addEventListener('touchmove', take, { passive: true })
    window.addEventListener('keydown', press)
    return () => { cancelAnimationFrame(frame); window.clearTimeout(settling.current); window.removeEventListener('scroll', follow); window.removeEventListener('wheel', take); window.removeEventListener('touchmove', take); window.removeEventListener('keydown', press) }
  }, [text, hold, face, turn])

  return { year: year, places: places, film: film, beat: beat, toggle: toggle, leave: leave, drag: drag, goTo: goTo, reveal: reveal, hold: hold }
}
