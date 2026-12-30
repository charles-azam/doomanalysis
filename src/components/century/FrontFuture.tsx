import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BookGlobe, scoreIn, type Spot } from './BookGlobe.tsx'
import { Chronicle } from './Chronicle.tsx'
import type { Core } from './film.ts'
import { OldWars, sidesOf, type OldWar } from './OldWars.tsx'
import { beatOf, frontReel, nearestIn, type FrontFilm } from './front-film.ts'
import { Sign } from './Sign.tsx'
import { futureOf } from './today.ts'
import { sceneAt, still } from './useReading.ts'
import { Years } from './Years.tsx'
import { blank, gradeOf, grades } from '../../model/century/grades.ts'
import { countryPath } from '../../model/country-path.ts'
import { unpack } from '../../model/century/telling.ts'
import type { Entry } from '../../model/century/chronicle.ts'

/**
 * One of the futures, played on a globe year by year, with what happens in it under the globe as the years pass. A press on a country says how it stands in that year; "Another future" computes any of them in the browser.
 * With `whole`, on the page of one future, the list stands beside the globe and everything that happens is drawn on a timeline underneath.
 */
export function FrontFuture({ first, turns, spots, futures, whole = false, wars = {} }: { first: FrontFilm; /** The futures that take turns, one a day. */ turns: number[]; spots: Record<string, Spot>; futures: number; whole?: boolean; /** The wars of today over all the futures, for the page of one. */ wars?: Record<string, OldWar> }) {
  const [film, setFilm] = useState(first)
  /** The number of the future that is being computed. */
  const [coming, setComing] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  /** The film rests while the mouse is on the list, so that a line can be pressed. */
  const [held, setHeld] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  /** What the reader asked for: an event, or a year. It stays until the film goes on. */
  const [asked, setAsked] = useState<{ year: number; entry: Entry | null } | null>(null)
  const reel = useMemo(() => frontReel({ film: film }), [film]), shades = useMemo(() => unpack({ text: film.shades }), [film])
  const [scene, setScene] = useState(() => sceneAt({ reel: reel, clock: 0, even: true }))
  const clock = useRef(0), picture = useRef<HTMLDivElement>(null)
  const show = useCallback((at: number): void => {
    clock.current = at
    const next = sceneAt({ reel: reel, clock: at, even: true })
    setScene((was) => (was.year === next.year && was.beat === next.beat && was.places.join() === next.places.join() ? was : next))
  }, [reel])
  useEffect(() => { show(0) }, [show])
  const open = useCallback(async (seed: number): Promise<FrontFilm> => {
    setComing(seed)
    const next = turns.includes(seed) ? ((await (await fetch(`/century/front/${seed}.json`)).json()) as FrontFilm) : await (await import('./deal-front.ts')).dealFront({ seed: seed })
    setPicked(null)
    setAsked(null)
    setFilm(next)
    setPlaying(false)
    setComing(null)
    return next
  }, [turns])
  // The page was built on another day than the reader's: the future of their day, or the one in the address, comes in while the globe still shows today, which is the same in all of them. It plays by itself, but not for a reader who asked for less motion.
  useEffect(() => {
    const given = new URLSearchParams(whole ? location.search : ''), wanted = Number(given.get('future')), on = Number(given.get('year')), killed = Number(given.get('killed')), seed = Number.isInteger(wanted) && wanted >= 1 && wanted <= futures ? wanted : futureOf({ turns: turns, date: new Date() })
    // A catastrophe on the front page gives its year and its dead: the page opens on it and holds there.
    const begin = (next: FrontFilm): void => {
      if (on <= 2025 || on > (next.data.stops ?? 2100)) { setPlaying(!still()); return }
      setAsked({ year: on, entry: killed > 0 ? nearestIn({ entries: next.entries, year: on, killed: killed }) : null })
    }
    if (seed === first.seed) begin(first)
    else void open(seed).then(begin)
  }, [first, turns, futures, whole, open])
  const running = playing && !held && coming === null
  useEffect(() => {
    if (!running || picture.current === null) return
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
  }, [running, reel, show])
  const another = (): void => {
    const seed = 1 + Math.floor(Math.random() * futures)
    if (whole) history.replaceState(null, '', `?future=${seed}`)
    void open(seed).then(() => setPlaying(!still()))
  }

  const cores = useMemo(() => Object.fromEntries(film.entries.map((entry): [string, Core] => [String(entry.n), { says: entry.says, dead: entry.dead, long: entry.to > entry.year, ring: entry.dead }])), [film])
  const { year, beat, places } = asked === null ? scene : { year: asked.year, beat: asked.entry === null ? null : beatOf({ entry: asked.entry }), places: asked.entry?.places ?? [] }
  /** Goes to a year of the film without waiting for it, and on from there. */
  const reach = (to: number): void => {
    const at = reel.findLastIndex((stop) => stop.year <= to), stop = reel[at], next = reel[at + 1]
    show(next === undefined || stop.year === to ? stop.at : stop.at + stop.hold + ((next.at - stop.at - stop.hold) * (to - stop.year + 0.01)) / (next.year - stop.year))
  }
  const play = (): void => { if (asked !== null) reach(asked.year); setAsked(null); setHeld(false); setPlaying(!playing) }
  const ask = (next: { year: number; entry: Entry | null }): void => { setPlaying(false); setPicked(null); setAsked(next) }
  const until = film.data.stops ?? 2100, over = film.data.stops !== null && year >= film.data.stops, world = film.life[year - 2025], number = (coming ?? film.seed).toLocaleString('en-US')
  const at = picked === null ? -1 : film.data.ids.indexOf(picked), byte = at < 0 || over ? 127 : shades[(year - 2025) * film.data.ids.length + at], spot = picked === null ? undefined : spots[picked]
  const said = coming !== null ? 'Computing 75 years…' : over ? 'Over half of humanity dies within the year. The record stops.' : `${year === 2025 ? 'Today: the' : 'The'} average life scores ${world} of 100.`
  /** The event in words under the timeline: the one asked for, the heaviest of the country chosen on the globe, the one the film stops at, or the last that came before the year. */
  const owned = picked === null ? [] : film.entries.filter((entry) => entry.places.includes(picked)), chief = owned.length === 0 ? null : owned.reduce((best, now) => (now.weight > best.weight ? now : best))
  const shown = asked?.entry ?? (picked !== null ? chief : undefined) ?? film.entries.find((entry) => entry.n === beat?.n) ?? film.entries.findLast((entry) => entry.year < year && entry.weight > 45) ?? film.entries.find((entry) => entry.n === reel[1].beat?.n) ?? null
  return (
    <>
      <figure className={whole ? 'front-future whole' : 'front-future'} aria-label={`Future ${number}, year by year`}>
        <div className="head">
          <b>Future {number} <small>of {futures.toLocaleString('en-US')}</small></b>
          <button type="button" className="button" disabled={coming !== null} onClick={another}>Another future</button>
        </div>
        <div className="picture" ref={picture}>
          <BookGlobe data={film.data} shades={shades} struck={film.struck} cores={cores} year={year} spots={spots} home={null} turnTo={places} playing={playing} beat={beat} picked={picked} onPick={(iso3) => { setPicked(iso3); if (iso3 !== null) setPlaying(false); if (asked !== null) setAsked({ year: asked.year, entry: null }) }} />
        </div>
        <ul className="scale" aria-label="How people live">
          <li>How people live:</li>
          {grades.map((grade) => <li key={grade.name}><i style={{ background: grade.color }} />{grade.name}</li>)}
          <li><i className="war" />At war</li>
          <li><i className="struck" />Darker: many killed</li>
          {film.data.stops !== null && <li><i style={{ background: blank }} />The record stopped</li>}
        </ul>
        <div className="told-by">
          <figcaption>
            <b>{year}</b>
            <button type="button" className="play" disabled={coming !== null} onClick={play}><Sign word={playing ? 'Pause' : 'Play'} />{playing ? 'Pause' : 'Play'}</button>
            <input type="range" min={2025} max={until} value={year} aria-label="Year" disabled={coming !== null} onChange={(event) => ask({ year: Number(event.currentTarget.value), entry: null })} />
          </figcaption>
          <p className="state">
            {spot !== undefined && byte !== 127
              ? <>{spot.name}{byte >= 128 && ', at war'}: {grades[gradeOf({ share: scoreIn(byte) / 100 })].name.toLowerCase()}, {scoreIn(byte)} of 100. <a href={countryPath({ name: spot.name })}>Past and future</a></>
              : said}
          </p>
          {coming === null ? <Years key={film.seed} entries={film.entries} fought={film.ended.map(({ places }) => sidesOf({ places: places, spots: spots }))} year={year} chosen={asked?.entry ?? null} onChoose={(entry) => ask({ year: entry.year, entry: entry })} onHold={setHeld} /> : <ol className="years-list" />}
          {!whole && <a className="focus" href={`/century/focus/?future=${film.seed}`}>Focus on this future</a>}
        </div>
      </figure>
      {whole && coming === null && <Chronicle seed={film.seed} entries={film.entries} stops={film.data.stops} year={year} shown={shown} chosen={asked?.entry != null} place={picked} spots={spots} onChoose={(entry) => ask({ year: entry.year, entry: entry })} onYear={(when) => ask({ year: when, entry: null })} />}
      {whole && coming === null && <p className="as-book"><a href={`/century/?future=${film.seed}`}>Read this future as a history book, written in 2100</a></p>}
      {whole && coming === null && <OldWars ended={film.ended} wars={wars} spots={spots} />}
    </>
  )
}
