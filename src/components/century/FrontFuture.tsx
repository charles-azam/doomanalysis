import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BookGlobe, scoreIn, type Spot } from './BookGlobe.tsx'
import { Chronicle } from './Chronicle.tsx'
import type { Core } from './film.ts'
import { beatOf, frontReel, type FrontFilm } from './front-film.ts'
import { Sign } from './Sign.tsx'
import { futureOf } from './today.ts'
import { sceneAt, still } from './useReading.ts'
import { blank, gradeOf, grades } from '../../model/century/grades.ts'
import { countryPath } from '../../model/country-path.ts'
import { unpack } from '../../model/century/telling.ts'
import type { Entry } from '../../model/century/chronicle.ts'

/** One of the futures, played on a globe year by year, with everything that happens in it on a timeline underneath. A press on a country says how it stands in that year; "Play another" computes any other future in the browser. */
export function FrontFuture({ first, turns, spots, futures, written }: { first: FrontFilm; /** The futures that take turns, one a day. */ turns: number[]; spots: Record<string, Spot>; futures: number; /** The futures with a page of their own. */ written: number[] }) {
  const [film, setFilm] = useState(first)
  const [busy, setBusy] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  /** What the reader asked for on the timeline: an event, or a year. It stays until the film goes on. */
  const [asked, setAsked] = useState<{ year: number; entry: Entry | null } | null>(null)
  const reel = useMemo(() => frontReel({ film: film }), [film]), shades = useMemo(() => unpack({ text: film.shades }), [film])
  const [scene, setScene] = useState(() => sceneAt({ reel: reel, clock: 0 }))
  const clock = useRef(0), picture = useRef<HTMLDivElement>(null)
  const show = useCallback((at: number): void => {
    clock.current = at
    const next = sceneAt({ reel: reel, clock: at })
    setScene((was) => (was.year === next.year && was.beat === next.beat && was.places.join() === next.places.join() ? was : next))
  }, [reel])
  useEffect(() => { show(0) }, [show])
  // The page was built on another day than the reader's: the future of their day comes in while the globe still shows today, which is the same in all of them. It plays by itself, but not for a reader who asked for less motion.
  useEffect(() => {
    const seed = futureOf({ turns: turns, date: new Date() }), start = (): void => setPlaying(!still())
    if (seed === first.seed) start()
    else void fetch(`/century/front/${seed}.json`).then((answer) => answer.json() as Promise<FrontFilm>).then((next) => { setFilm(next); start() })
  }, [first, turns])
  useEffect(() => {
    if (!playing || picture.current === null) return
    const end = reel[reel.length - 1]
    let last = performance.now(), frame = 0, seen = true
    const watch = new IntersectionObserver((entries) => { seen = entries[entries.length - 1].isIntersecting })
    watch.observe(picture.current)
    const step = (now: number): void => {
      if (seen) show(clock.current > end.at + end.hold ? 0 : clock.current + Math.min(0.1, Math.max(0, now - last) / 1000))
      last = now
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(frame); watch.disconnect() }
  }, [playing, reel, show])
  const another = async (): Promise<void> => {
    setBusy(true)
    const { dealFront } = await import('./deal-front.ts')
    const next = await dealFront({ seed: 1 + Math.floor(Math.random() * futures) })
    setPicked(null)
    setAsked(null)
    setFilm(next)
    setPlaying(!still())
    setBusy(false)
  }

  const cores = useMemo(() => Object.fromEntries(film.entries.map((entry): [string, Core] => [String(entry.n), { says: entry.says, dead: entry.dead, long: entry.to > entry.year, ring: entry.dead }])), [film])
  const { year, beat, places } = asked === null ? scene : { year: asked.year, beat: asked.entry === null ? null : beatOf({ entry: asked.entry }), places: asked.entry?.places ?? [] }
  /** A film that goes on after a question goes on from the next stop after the year that was asked for. */
  const play = (): void => {
    if (asked !== null) show((reel.find((entry) => entry.year >= asked.year) ?? reel[0]).at)
    setAsked(null)
    setPlaying(!playing)
  }
  const ask = (next: { year: number; entry: Entry | null }): void => { setPlaying(false); setPicked(null); setAsked(next) }
  /** The event in words under the timeline: the one asked for, the heaviest of the country chosen on the globe, the one the film stops at, or the last that came before the year. */
  const owned = picked === null ? [] : film.entries.filter((entry) => entry.places.includes(picked)), chief = owned.length === 0 ? null : owned.reduce((best, now) => (now.weight > best.weight ? now : best))
  const shown = asked?.entry ?? (picked !== null ? chief : undefined) ?? film.entries.find((entry) => entry.n === beat?.n) ?? film.entries.findLast((entry) => entry.year < year && entry.weight > 45) ?? film.entries.find((entry) => entry.n === reel[1].beat?.n) ?? null
  const over = film.data.stops !== null && year >= film.data.stops, world = film.life[year - 2025], stop = asked === null ? reel.findLastIndex((entry) => entry.at <= clock.current) : reel.findLastIndex((entry) => entry.year <= asked.year)
  const at = picked === null ? -1 : film.data.ids.indexOf(picked), byte = at < 0 || over ? 127 : shades[(year - 2025) * film.data.ids.length + at], spot = picked === null ? undefined : spots[picked]
  const said = over ? 'Over half of humanity dies within the year. The record stops.' : year === 2100 && beat === null ? `The end of the record. The average life scores ${world} of 100.` : year === 2025 ? `Today. The average life scores ${world} of 100.` : beat?.line ?? `The average life scores ${world} of 100.`
  const page = written.includes(film.seed) ? `/century/future/${film.seed}/` : `/century/?future=${film.seed}`
  return (
    <>
    <figure className="front-future" aria-label={`Future ${film.seed}, year by year`}>
      <div className="head">
        <b>One of them: future {film.seed.toLocaleString('en-US')}</b>
        <button type="button" onClick={play}><Sign word={playing ? 'Pause' : 'Play'} />{playing ? 'Pause' : 'Play'}</button>
      </div>
      <div className="picture" ref={picture}>
        <BookGlobe data={film.data} shades={shades} struck={film.struck} cores={cores} year={year} spots={spots} home={null} turnTo={places} playing={playing} beat={beat} picked={picked} onPick={(iso3) => { setPicked(iso3); if (iso3 === null) return; setPlaying(false); if (asked !== null) setAsked({ year: asked.year, entry: null }) }} />
      </div>
      <figcaption>
        <b>{year}</b>
        {spot !== undefined && byte !== 127
          ? <p>{spot.name}{byte >= 128 && ', at war'}: {grades[gradeOf({ share: scoreIn(byte) / 100 })].name.toLowerCase()}, {scoreIn(byte)} of 100. <a href={countryPath({ name: spot.name })}>Past and future</a></p>
          : <p>{said}{over && beat !== null && ` ${beat.line}`}</p>}
      </figcaption>
      <div className="stops">
        {reel.map((entry, k) => (
          <button key={k} type="button" aria-label={`${entry.year}${entry.beat === null ? '' : `: ${entry.beat.line}`}`} aria-current={k === stop ? 'step' : undefined} onClick={() => { setPlaying(false); setPicked(null); setAsked(null); show(entry.at) }}><i className={k <= stop ? 'past' : undefined} /></button>
        ))}
      </div>
      <ul className="scale" aria-label="How people live">
        <li>How people live:</li>
        {grades.map((grade) => <li key={grade.name}><i style={{ background: grade.color }} />{grade.name}</li>)}
        <li><i className="war" />At war</li>
        {film.data.stops !== null && <li><i style={{ background: blank }} />The record stopped</li>}
      </ul>
      <div className="ways">
        <a href={page}>Read this century</a>
        <button type="button" disabled={busy} onClick={() => void another()}>{busy ? 'Computing 75 years…' : 'Play another'}</button>
      </div>
    </figure>
    <Chronicle seed={film.seed} entries={film.entries} stops={film.data.stops} year={year} shown={shown} chosen={asked?.entry != null} place={picked} spots={spots} onChoose={(entry) => ask({ year: entry.year, entry: entry })} onYear={(when) => ask({ year: when, entry: null })} />
    </>
  )
}
