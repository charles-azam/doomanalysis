import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BookGlobe, scoreIn, type Spot } from './BookGlobe.tsx'
import { tourOf, type Volume } from './film.ts'
import { Sign } from './Sign.tsx'
import { darkIn } from './tolls.ts'
import { still, useTour } from './useReading.ts'
import { blank, gradeOf, grades } from '../../model/century/grades.ts'

/**
 * The first screen: the birth line, and a globe on which today's future goes by slowly. A hand on the globe holds the film at its year, and a country that is pressed says how it stands in it;
 * it goes into the blank only at a press of its own. Once a country stands in the blank by hand, the globe shows that one, until the film is asked for again.
 */
export function Cover({ day, volume, shades, spots, year, places, iso3, choosing, touring, onTour, onCountry, children }: {
  /** The date, where the globe shows the future of the day. */ day: string | null
  volume: Volume; shades: Uint8Array; spots: Record<string, Spot>; year: number; places: string[]
  /** The country in the blank. */ iso3: string | null
  /** Whether the reader has still to say whose life it is. */ choosing: boolean
  /** Whether the globe shows the film, and not a year and a place it was asked for. */ touring: boolean
  /** The reader asks for the film again. */ onTour: () => void
  /** Puts a country in the blank. */ onCountry: (iso3: string) => void
  children: ReactNode
}) {
  const { data, struck, cores, film } = volume
  const picture = useRef<HTMLElement>(null)
  /** Null until the page knows whether the reader asks for less motion. */
  const [plays, setPlays] = useState<boolean | null>(null)
  useEffect(() => { setPlays(!still()) }, [])
  /** On a phone, over a life, the globe is a strip: a touch brings it back until the reader scrolls on. */
  const [wide, setWide] = useState(false)
  useEffect(() => {
    if (!wide) return
    const from = window.scrollY, shrink = (): void => { if (Math.abs(window.scrollY - from) > 40) setWide(false) }
    window.addEventListener('scroll', shrink, { passive: true })
    return () => window.removeEventListener('scroll', shrink)
  }, [wide])
  const reel = useMemo(() => tourOf({ beats: film, stops: data.stops }), [film, data])
  const on = plays === true && touring, tour = useTour({ reel: reel, on: on, picture: picture })
  const now = touring && plays !== null ? tour : { year: year, places: places, beat: null }
  /** The country pressed on the globe while the reader has still to say where they were born. */
  const [looked, setLooked] = useState<string | null>(null)
  useEffect(() => { setLooked(null) }, [touring, choosing])
  const play = (): void => { setLooked(null); if (touring) setPlays(!plays); else { setPlays(true); onTour() } }
  const place = looked ?? (touring ? null : iso3), at = place === null ? -1 : data.ids.indexOf(place), over = data.stops !== null && now.year >= data.stops
  const byte = at < 0 || over ? 127 : shades[(now.year - 2025) * data.ids.length + at], grade = byte === 127 ? null : grades[gradeOf({ share: scoreIn(byte) / 100 })]
  const score = (value: number): ReactNode => <span className="held">{value} of 100</span>
  return (
    <div className={`century-cover${choosing ? '' : ' open'}`}>
      <div>{children}</div>
      <figure ref={picture} className={wide ? 'wide' : undefined}>
        {!choosing && !wide && <button type="button" className="widen" aria-label="Enlarge the globe" onClick={() => setWide(true)} />}
        {/* Over a life, the head of the life says it. */}
        {choosing && <p className="whose">{day === null ? `Future No. ${data.book.seed.toLocaleString('en-US')}` : <><b>Today’s future, No. {data.book.seed.toLocaleString('en-US')}</b> · {day.replace(/ \d{4}$/, '')}</>}</p>}
        {/* A finger that only scrolls past the globe takes nothing: the browser cancels its press. */}
        <div onPointerDown={(event) => { if (touring && event.pointerType === 'mouse') setPlays(false) }} onPointerUp={() => { if (touring) setPlays(false) }}>
          <BookGlobe data={data} shades={shades} struck={struck} cores={cores} year={now.year} spots={spots} home={null} turnTo={now.places} playing={on} beat={now.beat} picked={place} onPick={(pressed) => { if (choosing) setLooked(pressed) }} />
        </div>
        <figcaption>
          <b>{now.year}</b>
          <p>{over ? 'Civilisation has ended.'
            : grade !== null && place !== null ? <>{spots[place]?.name}{byte >= 128 && ', at war'}: {grade.name.toLowerCase()}, {score(scoreIn(byte))}{looked !== null && looked !== iso3 && <> <button type="button" className="act" onClick={() => onCountry(looked)}>I was born here</button></>}</>
            : now.beat ? now.beat.line
            : <>World life score: {score(Math.round(data.world.life[now.year - 2025]))}</>}</p>
          {choosing && plays !== null && <button type="button" className="film" onClick={play} aria-label={on ? 'Pause the globe' : 'Play the globe'}><Sign word={on ? 'Pause' : 'Play'} />{on ? 'Pause' : 'Play'}</button>}
        </figcaption>
        <ul className="scale" aria-label="The life score">{over ? <li><i style={{ background: blank }} />Civilisation has ended</li> : grades.map((entry) => <li key={entry.name}><i style={{ background: entry.color }} />{entry.name}</li>)}<li><i className="war" />At war</li><li><i className="ring" />10 million killed</li><li className={darkIn({ struck: struck, year: now.year, stops: data.stops }) ? 'dark' : 'dark not'}><i />Darker: many die</li></ul>
        <p className="counts">Life score, 0 to 100: long life, safety, income, bearable air. Freedom is not counted.</p>
      </figure>
    </div>
  )
}
