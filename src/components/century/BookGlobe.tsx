import { useEffect, useMemo, useRef, useState } from 'react'
import { geoInterpolate } from 'd3-geo'
import { Globe, type GlobeArc, type GlobeMark, type GlobeSign } from '../Globe.tsx'
import type { Beat, Core } from './film.ts'
import type { Home } from './homes.ts'
import { coloursIn, reachOf, type Struck } from './tolls.ts'
import { still } from './useReading.ts'
import { blank, gradeOf, grades } from '../../model/century/grades.ts'
import type { BookData } from '../../model/century/telling.ts'

export type Spot = { numeric: string; name: string; point: [number, number] }
const mark = '#a8322c'
/** The life score of a country in a byte of the shades, out of 100. */
export const scoreIn = (byte: number): number => (byte === 127 ? 0 : byte & 127)
/**
 * The world of one history in one year: every country in the colour of its life score, darkened for as long as many of its people are killed; wars and the year's
 * events marked, by a ring as large as their dead, or by a small circle where nobody died. What happens is said beside the globe: a name on it would cover the
 * country it speaks of. It turns to what it is asked for and then holds still.
 */
export function BookGlobe({ data, shades, struck, cores, told = null, year, spots, home, turnTo, playing, beat, picked, onPick, outlined }: {
  data: Pick<BookData, 'ids' | 'scenes' | 'stops'>; shades: Uint8Array; struck: Struck[]; cores: Record<string, Core>; year: number;
  /** The event of the passage that is being read, by the number of its note, and where it happens. */ told?: { n: number; places: string[] } | null; spots: Record<string, Spot>; picked: string | null; onPick: (iso3: string | null) => void
  /** The town the book is written in: `home` in `turnTo`. */
  home: Home | null
  /** The places to face: one, or the two sides of a war. */
  turnTo: string[]
  /** Whether the film runs, which shows one event at a time. */
  playing: boolean; beat: Beat | null
  /** Countries to draw a border around: those that differ from the other history. */
  outlined?: string[]
}) {
  const n = data.ids.length
  const frame = useRef<HTMLDivElement>(null)
  const [over, setOver] = useState<string | null>(null)
  const [wide, setWide] = useState(400)
  const [reduced, setReduced] = useState(false)
  useEffect(() => setReduced(still()), [])
  const named = useMemo(() => new Map(Object.entries(spots).map(([iso3, spot]) => [spot.numeric, iso3])), [spots])
  useEffect(() => {
    if (!frame.current) return
    const watch = new ResizeObserver(([entry]) => setWide(entry.contentRect.width))
    watch.observe(frame.current)
    return () => watch.disconnect()
  }, [])
  const row = year - 2025, ended = data.stops !== null && year >= data.stops
  /** Too small for the marks of war, which would hide a continent, and for words beside the pointer. */
  const tiny = wide < 140, small = wide < 260
  const { fills, signs } = useMemo(() => {
    const colours: Record<string, string> = {}, wars: GlobeSign[] = []
    coloursIn({ shades: shades, struck: struck, count: n, year: year, stops: data.stops }).forEach(({ color, lost, war }, i) => {
      const spot = spots[data.ids[i]]
      if (!spot) return
      colours[spot.numeric] = color
      if (war) wars.push({ point: spot.point, label: '', color: '#111111', half: (lost > 0.2 ? 6 : 4) * (small ? 0.7 : 1) })
    })
    return { fills: colours, signs: wars }
  }, [data, shades, struck, year, spots, n, small])

  const now = useMemo(() => (playing || beat ? [] : data.scenes.filter((scene) => scene.year === year || scene.year === year - 1)), [data, year, playing, beat])
  const marks = useMemo((): GlobeMark[] => {
    const town: GlobeMark[] = home && turnTo[0] === 'home' ? [{ place: 'home', point: home.point, share: null, quiet: true, label: '' }] : []
    /** The ring of an event, or a small circle where the record holds no dead. */
    const markOf = ({ n: of, iso3, pulse = false }: { n: number; iso3: string; pulse?: boolean }): GlobeMark => {
      const dead = cores[of]?.ring ?? 0
      return { place: `mark-${of}`, point: spots[iso3].point, share: null, label: '', ...(dead < 1000 ? { quiet: true } : { reach: reachOf({ dead: dead }), pulse: pulse }) }
    }
    if (beat) return spots[beat.places[0]] ? [markOf({ n: beat.n, iso3: beat.places[0], pulse: true })] : []
    const read = new Map([...now.map((scene) => ({ n: scene.n, places: scene.places })), ...(told ? [told] : [])].flatMap((scene) => (spots[scene.places[0]] ? [[scene.places[0], scene.n] as const] : [])))
    // The small ones over the large.
    return [...town, ...[...read].map(([iso3, of]) => markOf({ n: of, iso3: iso3 })).sort((a, b) => (b.reach ?? 0) - (a.reach ?? 0))]
  }, [now, spots, beat, home, turnTo, cores, told])
  const arcs = useMemo((): GlobeArc[] => {
    const between = (places: string[]): GlobeArc[] => (places.length > 1 && spots[places[0]] && spots[places[1]] ? [{ from: spots[places[0]].point, to: spots[places[1]].point }] : [])
    return beat ? between(beat.places) : now.flatMap((scene) => (scene.type.startsWith('interstate') || scene.type === 'nuclear-use' ? between(scene.places) : []))
  }, [now, spots, beat])

  const [from, to] = turnTo.flatMap((place) => (place === 'home' ? (home ? [home.point] : []) : spots[place] ? [spots[place].point] : []))
  const focus = from === undefined ? null : to === undefined ? from : (geoInterpolate(from, to)(0.5) as [number, number])
  const at = over === null ? -1 : data.ids.indexOf(over), byte = at < 0 || ended ? 127 : shades[row * n + at]
  const grade = byte === 127 ? null : grades[gradeOf({ share: scoreIn(byte) / 100 })]
  // On a phone the country that is touched opens below, with its name.
  const tip = small || over === null || !spots[over] ? null : { text: spots[over].name, note: grade ? `${byte >= 128 ? 'at war, ' : ''}${grade.name.toLowerCase()} ${scoreIn(byte)}\u00a0of\u00a0100` : ended ? 'the record has stopped' : 'no record', color: grade?.color ?? blank }
  const outline = over ?? picked
  return (
    <div className="ball" ref={frame}>
      <Globe serif near={14} still={!playing} ease={reduced ? 1 : playing ? 0.11 : 0.07} marks={marks} arcs={arcs} color={mark} focus={focus} spin={false} land="#e4e4de" fills={fills} outlined={outlined} signs={tiny ? [] : signs.filter((sign) => !marks.some((mark) => mark.reach !== undefined && mark.point === sign.point))} picked={outline === null ? null : (spots[outline]?.numeric ?? null)} tip={tip}
        onHover={(hover) => setOver(hover === null ? null : (named.get(hover.id) ?? null))}
        onPick={(place) => onPick(place === null ? null : (named.get(place.id) ?? null))} />
    </div>
  )
}
