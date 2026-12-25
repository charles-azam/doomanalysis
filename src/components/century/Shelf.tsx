import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { visited } from './runtime.ts'
import { inWords } from '../../model/century/measure.ts'
import { clothOf, inkOn, letteringOf, onShelf, readingsOf, tallOf, type ShelfFile, type Spine, type Written } from './shelf.ts'
import { still } from './useReading.ts'

/** The free height of a spine for its title, in rem: above its foot, or above the black of a century that breaks off. */
const free = { whole: 7.1, shelf: 8.3 } as const
/**
 * Futures from the worst to the best, one spine each: the books written by hand are wide and carry their titles, the others are thin. A pointer over a
 * spine, or a first touch, says below what it is; a click, or a second touch, opens it. On a phone the shelf is a picture as wide as the page.
 * When an event is taken out of the open book, it moves to where its new century belongs, once somebody looks.
 */
export function Shelf({ shelf, book: asked, changed: altered, written, onOpen }: {
  shelf: ShelfFile; /** The open book, or null on the page of all the histories. */ book: Spine | null; /** Whether something was taken out of it. */ changed: boolean
  written: Written[]; onOpen: (seed: number) => void
}) {
  const [held, setHeld] = useState({ book: asked, changed: altered })
  const { book, changed } = held.book?.seed === asked?.seed ? held : { book: asked, changed: altered }
  const shown = useMemo(() => (book === null ? shelf.spines : onShelf({ spines: shelf.spines, open: book, changed: changed })), [shelf, book, changed]), open = book?.seed ?? null
  const [out, setOut] = useState<number | null>(null)
  const [read, setRead] = useState<Set<number>>(new Set())
  const row = useRef<HTMLElement>(null)
  const touched = useRef(false)
  const byHand = useMemo(() => new Map(written.map((entry) => [entry.seed, entry])), [written])
  const spine = out === null ? undefined : shown.find((entry) => entry.seed === out)
  useEffect(() => { setRead(new Set(visited())) }, [open])
  useEffect(() => { setOut(null) }, [open])
  const waits = held.book !== asked
  useEffect(() => {
    if (!waits || row.current === null) return
    if (held.book?.seed !== asked?.seed) { setHeld({ book: asked, changed: altered }); return }
    let soon = 0
    const watch = new IntersectionObserver((entries) => { if (entries[entries.length - 1].isIntersecting) soon = window.setTimeout(() => setHeld({ book: asked, changed: altered }), 450); else window.clearTimeout(soon) }, { threshold: 0.7 })
    watch.observe(row.current)
    return () => { watch.disconnect(); window.clearTimeout(soon) }
  }, [waits, held, asked, altered])
  // Every spine slides from where it stood; the open book is lifted over the others.
  const places = useRef<{ seed: number | null; at: Map<number, number> }>({ seed: open, at: new Map() })
  useLayoutEffect(() => {
    const shelf = row.current
    if (shelf === null) return
    const spines = [...shelf.querySelectorAll<HTMLElement>('a')], before = places.current
    places.current = { seed: open, at: new Map(spines.map((spine) => [Number(spine.dataset.seed), spine.offsetLeft])) }
    if (before.seed !== open || still()) return
    for (const spine of spines) {
      const seed = Number(spine.dataset.seed), by = (before.at.get(seed) ?? spine.offsetLeft) - spine.offsetLeft
      if (Math.abs(by) < 1) continue
      const own = seed === open
      spine.animate(own ? [{ transform: `translate(${by}px, 0)`, zIndex: 2 }, { transform: `translate(${by}px, -.7rem)`, zIndex: 2, offset: 0.15 }, { transform: 'translate(0, -.7rem)', zIndex: 2, offset: 0.85 }, { transform: 'none', zIndex: 2 }] : [{ transform: `translateX(${by}px)` }, { transform: 'none' }], { duration: 1500, easing: 'cubic-bezier(.45, 0, .2, 1)' })
    }
  }, [shown, open])
  const click = (event: MouseEvent<HTMLAnchorElement>, seed: number): void => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    if (touched.current && out !== seed) { setOut(seed); return }
    onOpen(seed)
  }
  const go = (event: MouseEvent, seed: number): void => { if (!event.metaKey && !event.ctrlKey && !event.shiftKey) { event.preventDefault(); onOpen(seed) } }
  const hand = spine && byHand.get(spine.seed)
  return (
    <div className="century-rack">
      <nav ref={row} className="century-shelf" aria-label="Futures, from the worst to the best" onPointerLeave={(event) => { if (event.pointerType === 'mouse') setOut(null) }}>
        {shown.map((entry) => {
          const named = byHand.get(entry.seed), tall = tallOf({ spine: entry }), cloth = clothOf({ spine: entry })
          const title = named && letteringOf({ title: named.title, high: entry.stops === null ? free.whole : (free.shelf * (100 - tall)) / 100 - 0.5 })
          return (
            <a key={entry.seed} data-seed={entry.seed} href={named ? readingsOf(named)[0].href : `/century/?future=${entry.seed}`} className={`${named ? 'titled' : ''}${entry.stops !== null ? ' cut-short' : ''}${out === entry.seed ? ' out' : ''}${read.has(entry.seed) ? ' read' : ''}`} aria-current={entry.seed === open ? 'page' : undefined}
              tabIndex={named || entry.seed === open ? 0 : -1} aria-label={named ? `${named.title}, ${named.town}, written in full` : `Future ${entry.seed}, told by the program: ${entry.line}`} style={{ '--cloth': cloth, '--ink': entry.stops === null ? inkOn({ cloth: cloth }) : '#111', '--tall': `${tall}%`, ...(title ? { '--wide': `${title.wide}rem` } : {}) } as React.CSSProperties}
              onPointerDown={(event: PointerEvent) => { touched.current = event.pointerType !== 'mouse' }}
              onPointerEnter={(event) => { if (event.pointerType === 'mouse') setOut(entry.seed) }}
              onFocus={() => { if (!touched.current) setOut(entry.seed) }} onBlur={() => { if (!touched.current) setOut(null) }}
              onClick={(event) => click(event, entry.seed)}><i />{title && <span>{title.lines.map((line) => <b key={line}>{line}</b>)}</span>}</a>
          )
        })}
      </nav>
      <p className="century-shelf-ends"><span>The worst century. Black and short: civilisation ends.</span><span>The best</span></p>
      <div className="century-shelf-note">
        {spine ? (
          <p className="says" role="status">{hand
            ? <><a href={readingsOf(hand)[0].href} onClick={(event) => go(event, hand.seed)}><b>{hand.title}</b></a> <span className="hook">{hand.promise}</span></>
            : <><a href={`/century/?future=${spine.seed}`} onClick={(event) => go(event, spine.seed)}><b>Future {spine.seed.toLocaleString('en-US')}</b></a> <span className="town">Told by the program</span> <span className="hook">{spine.line}.</span></>}</p>
        ) : changed ? <p role="status">Without what you took out, this future stands here.</p>
          : <p>The wide ones are written in full.{read.size > 0 && ' A green foot: opened.'}</p>}
        {book !== null && <a className="act" href="/century/books/">All {inWords(written.length)} histories</a>}
      </div>
    </div>
  )
}
