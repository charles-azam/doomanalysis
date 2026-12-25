import { useEffect, useMemo, useRef, useState } from 'react'
import { Globe, hatched, type GlobeNews } from '../../Globe.tsx'
import { Find } from '../Find.tsx'
import { cameBy, duel, named, type Guess as Test, type Place } from '../../../model/century/replay-guess.ts'

/** What came, everyone at peace, the visitor's own. Where there was fighting at the start the land is hatched. */
const colours = { came: '#a8322c', peace: '#e2e2da', yours: '#111111', unborn: '#f3f3ef' }
/** Milliseconds the film stays on a year with a new conflict, and on a quiet one. */
const [eventful, quiet] = [560, 130]
/** The side of the globe where most of it happens. */
const middle: [number, number] = [32, 22]
const still = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Told to the page when the years have run or the visitor passes: the results below it, which give the answers away, are then uncovered. */
const tell = (): void => { document.documentElement.classList.remove('unplayed') }
/** Told when the film starts: from then on the answers are on their way, and the line that promises them goes. */
const begin = (): void => { document.documentElement.classList.add('playing') }

/** Five countries named by the visitor, the engine and the formula, and the years that decide. Nothing of it is kept or sent. */
export function Guess({ test, all }: { test: Test; /** What the same test says over all countries, for the way on. */ all: string }) {
  const { from, to, places } = test
  const [picks, setPicks] = useState<string[]>([])
  /** The year the film has reached, null while countries are being named. */
  const [year, setYear] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [said, setSaid] = useState('')
  const [over, setOver] = useState<string | null>(null)
  const [focus, setFocus] = useState<[number, number]>(middle)
  const frame = useRef<HTMLDivElement>(null)
  const by = useMemo(() => new Map(places.map((place) => [place.iso3, place])), [places]), byCode = useMemo(() => new Map(places.map((place) => [place.numeric, place])), [places])
  /** Every country can be typed: one that is at war already gets an answer, not silence. */
  const typed = useMemo(() => places.map((place): [string, string] => [place.iso3, place.name]), [places])
  const now = year ?? from, done = year === to
  const cameIn = (at: number): Place[] => places.filter((place) => place.began === at)

  useEffect(() => {
    if (!playing || year === null) return
    if (year >= to) { setPlaying(false); return }
    const wait = setTimeout(() => setYear(year + 1), places.some((place) => place.began === year) ? eventful : year === from ? 2 * eventful : quiet)
    return () => clearTimeout(wait)
  }, [playing, year, to, from, places])

  useEffect(() => { if (done) tell() }, [done])

  const pick = ({ place, turn }: { place: Place | undefined; turn: boolean }): void => {
    if (place === undefined || year !== null) return
    if (place.state !== 'peace') { setSaid(place.state === 'fighting' ? `There was fighting in ${place.name} already. Name a country at peace.` : `${place.name} was not yet a state in ${from}.`); return }
    if (turn) setFocus(place.point)
    setSaid('')
    if (picks.includes(place.iso3)) setPicks(picks.filter((iso3) => iso3 !== place.iso3))
    else if (picks.length < named) setPicks([...picks, place.iso3])
    else setSaid('You have named five. Take one away to name another.')
  }
  const start = (): void => {
    begin()
    setSaid('')
    setFocus([...middle])
    if (still()) setYear(to)
    else { setYear(from); setPlaying(true) }
    // On a phone the globe, the year and the three lists fill one screen, without the question above them.
    if (window.matchMedia('(max-width: 900px)').matches) frame.current?.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' })
  }
  const again = (): void => { setPlaying(false); setYear(null); setPicks([]); setSaid('') }

  const fills = useMemo(() => Object.fromEntries(places.map((place) => [place.numeric, year !== null && place.began !== null && place.began <= year ? colours.came : place.state === 'fighting' ? hatched : place.state === 'unborn' ? colours.unborn : year === null && picks.includes(place.iso3) ? colours.yours : colours.peace])), [places, year, picks])
  /** Before the film the names of the visitor; while it runs, those of the year. */
  const news = useMemo((): GlobeNews[] => {
    const shown = year === null || year === to ? picks.map((iso3) => by.get(iso3)!) : places.filter((place) => place.began === year)
    return shown.map((place) => ({ point: place.point, label: place.name, color: year !== null && place.began !== null && place.began <= year ? colours.came : colours.yours }))
  }, [picks, year, to, places, by])
  const under = over === null ? undefined : byCode.get(over)
  const note = (place: Place): string => (place.state === 'fighting' ? `already fighting in ${from}` : place.state === 'unborn' ? 'not yet a state' : year !== null && place.began !== null && place.began <= year ? `conflict from ${place.began}` : place.last === null ? `no conflict since ${test.since}` : `last conflict in ${place.last}`)
  const sides = [{ name: 'You', countries: picks }, { name: 'The engine', countries: test.engine }, { name: 'The formula', countries: test.formula }]
  const scores = sides.map((side) => cameBy({ places: places, names: side.countries, year: now }))
  const left = named - picks.length

  return (
    <div className="guess" ref={frame}>
      <figure>
        <Globe serif near={14} still ease={0.08} marks={[]} arcs={[]} color={colours.came} focus={focus} spin={false} land={colours.unborn} fills={fills} news={news} gap={8} outlined={year === null ? [] : picks.map((iso3) => by.get(iso3)!.numeric)}
          tip={under === undefined ? null : { text: under.name, note: note(under), color: under.state === 'fighting' ? '#85857e' : fills[under.numeric] }}
          onHover={(hover) => setOver(hover === null ? null : hover.id)} onPick={(hit) => pick({ place: hit === null ? undefined : byCode.get(hit.id), turn: false })} />
        <figcaption className="small">
          {year === null ? null : <span><i className="box hit" />a conflict began</span>}
          <span><i className="box war" />fighting in {from}</span>
          {year === null ? null : <span><i className="box yours" />yours</span>}
        </figcaption>
      </figure>
      {year === null ? (
        <div className="naming">
          <ol>
            {Array.from({ length: named }, (_, k) => {
              const place = picks[k] === undefined ? undefined : by.get(picks[k])!
              return <li key={k}><em className="figures grey">{k + 1}</em>{place === undefined ? null : <><b>{place.name}</b><button type="button" aria-label={`Take ${place.name} away`} onClick={() => pick({ place: place, turn: false })}>×</button></>}</li>
            })}
          </ol>
          {left > 0 ? <div className="ask">Touch the globe, or <Find countries={typed} onPick={(iso3) => pick({ place: by.get(iso3), turn: true })} /></div> : null}
          <p className="said" role="status">{said}</p>
          <button type="button" className="go" disabled={left > 0} onClick={start}>{left > 0 ? `Name ${left === named ? 'five' : `${left} more`}` : 'See what came'}</button>
          <a className="act pass" href="#names" onClick={tell}>Skip to the answers</a>
        </div>
      ) : (
        <div className="deciding">
          <p className="year figures" aria-hidden={!done}><b>{now}</b> <span>{done ? '' : cameIn(now).map((place) => place.name).join(', ')}</span></p>
          <div className="sides">
            {sides.map((side, k) => (
              <section key={side.name}>
                <h2>{side.name}</h2>
                <p className="figures"><b>{scores[k]}</b> of {named}</p>
                <ol>{side.countries.map((iso3) => { const place = by.get(iso3)!, came = place.began !== null && place.began <= now; return <li key={iso3} className={came ? 'came' : done ? 'none' : undefined}>{place.name}<span className="figures">{came ? place.began : done ? 'nothing' : ''}</span></li> })}</ol>
              </section>
            ))}
          </div>
          {done
            ? <div className="end" role="status"><p>{duel({ you: scores[0], engine: scores[1], formula: scores[2], from: from })}</p><p className="on"><a className="act" href="#names">{all}</a> <button type="button" className="act" onClick={again}>Name five others</button></p></div>
            : <p className="on"><button type="button" className="act" onClick={() => { setPlaying(false); setYear(to) }}>Skip to {to}</button></p>}
        </div>
      )}
    </div>
  )
}
