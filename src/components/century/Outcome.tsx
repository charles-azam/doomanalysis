import { useEffect, useMemo, useState } from 'react'
import type { Spot } from './BookGlobe.tsx'
import { scoreIn } from './BookGlobe.tsx'
import type { Consequence, Consequences } from './consequences.ts'
import { few, type Last } from './ends.ts'
import { facing, type Spot as Place } from './facing.ts'
import { luckOf, luckSoFar, moves, type Entry, type Ledger } from './ledger.ts'
import { lucks as often } from './lucks.ts'
import type { Nearby } from './nearby.ts'
import { withOtherLuck } from './runtime.ts'
import type { Cut } from './taking.ts'
import { crowd, livesOf } from './tolls.ts'
import { namedIn } from './voices.ts'
import { TwinGlobes } from './TwinGlobes.tsx'
import { gradeOf } from '../../model/century/grades.ts'
import { people } from '../../model/century/measure.ts'
import type { BookData } from '../../model/century/telling.ts'

/** The year in which the two histories differ in the colour of the most countries, and the two worlds in it: a grade from 0 to 4 for each country, and by how much each has moved. */
export type Apart = { year: number; here: string; there: string; moved: number[]; count: number }
export function apartOf({ ids, base, other, from }: { ids: string[]; base: Uint8Array; other: Uint8Array; /** The first year to look at; 2100 where one of the two records has stopped, for all that is left is then its end. */ from: number }): Apart {
  const grade = (byte: number): number => (byte === 127 ? 4 : gradeOf({ share: scoreIn(byte) / 100 }))
  let best = from, most = -1
  for (let year = from; year <= 2100; year++) {
    let count = 0
    for (let at = (year - 2025) * ids.length, end = at + ids.length; at < end; at++) if ((base[at] === 127) !== (other[at] === 127) || grade(base[at]) !== grade(other[at])) count += 1
    if (count > most) { most = count; best = year }
  }
  const row = (best - 2025) * ids.length, here = base.subarray(row, row + ids.length), there = other.subarray(row, row + ids.length)
  return { year: best, here: Array.from(here, grade).join(''), there: Array.from(there, grade).join(''), moved: ids.map((_, i) => Math.abs(scoreIn(here[i]) - scoreIn(there[i]))), count: most }
}

/** How many people there are in two histories at their ends: in 2100, or in the year in which a record stops. Nothing where the number hardly moves. */
function Alive({ base, other }: { base: BookData; other: BookData }) {
  const at = (of: BookData): number => of.world.people[Math.min(75, of.stops === null ? 75 : of.stops - 2025)], here = at(base), there = at(other)
  if (Math.abs(there - here) < little && base.stops === other.stops) return null
  const billions = (value: number): string => `${value.toFixed(Math.abs(there - here) < 1 ? 2 : 1)} billion`, end = (of: BookData): string => (of.stops === null ? 'people alive in 2100' : `people left in ${of.stops}`)
  return <p className="end">{billions(there)} {end(other)} without it, {billions(here)}{base.stops === other.stops ? '' : ` ${end(base).replace('people ', '')}`} with it.</p>
}
/** Whether the sum is luck: the same years with other luck, known beforehand for what a written history offers, and else played beside the page while the reader reads on. */
function Chance({ fewer, seed, cuts, lucks }: { fewer: number; seed: number; cuts: Cut[]; lucks: Record<string, number[]> }) {
  const cut = cuts[cuts.length - 1], known = cuts.length === 1 ? lucks[cut.key] : undefined
  const [so, setSo] = useState<{ again: number[]; left: number } | null>(null)
  useEffect(() => { setSo(null); return known === undefined ? withOtherLuck({ seed: seed, removed: cuts.slice(0, -1).map((entry) => entry.key), cut: cut, onEach: setSo }) : undefined }, [seed, cuts, cut, known])
  const { again, left } = known !== undefined ? { again: known, left: 0 } : so ?? { again: [], left: often }
  const says = (left > 0 ? luckSoFar : luckOf)({ fewer: fewer, year: cut.year, again: again, left: left })
  return says && <p className="chance" role="status" aria-busy={left > 0}>{says}</p>
}
/** Who is no longer killed and who is killed instead: the event and the largest changes, which make up most of the sum above them. */
function Sum({ ledger, onTold }: { ledger: Ledger; onTold: (told: Entry & { at: string }) => void }) {
  const { itself, own, largest } = ledger
  if (largest.length === 0) return null
  const by = (fewer: number): string => `${people(Math.abs(fewer))} ${fewer > 0 ? 'fewer' : 'more'}`
  return (
    <ul className="sum">
      {own >= 1000 && <li><b>{by(own)}</b><span>{itself}</span></li>}
      {largest.map((entry) => { const { at, text, fewer } = entry; return <li key={text} className={fewer < 0 ? 'more' : ''}><b>{by(fewer)}</b>{at === null ? <span>{text}</span> : <button type="button" onClick={() => onTold({ ...entry, at: at })}>{text}</button>}</li> })}
    </ul>
  )
}
const Lines = ({ of, speakers }: { of: Last; speakers: Map<string, string> }) => { const names = namedIn({ lines: of, speakers: speakers }); return of.map(({ voice, text }, k) => <span key={k} className={of.length > 1 ? `line ${voice}` : undefined}>{names[k] && <span className="who">{names[k]}</span>}{text}</span>) }
/** Billions of people: with fewer, the world has hardly moved. */
const little = 0.05

/**
 * What taking an event out changed, against the history just before it went, opened where the reader took it out. First what a reader can see or read: the new last words where the author wrote some,
 * whether civilisation goes on, how long the same disaster waits, the countries it changed and what the text tells instead. The sum of the whole world comes after them, and only where it moved.
 */
export function Outcome({ seed, speakers, lucks, cuts, ledger, nearby, base, other, consequences, apart, spots, last, alike, first, onTold, onFirst, onEnding, onBack, onAll }: {
  seed: number; /** Who says each reply (voices.ts). */ speakers: Map<string, string>; /** What is known beforehand of luck (lucks.ts), by the event. */ lucks: Record<string, number[]>; /** The events taken out, the last one last. */ cuts: Cut[]; ledger: Ledger; nearby: Nearby[]
  base: BookData; other: BookData; consequences: Consequences; apart: Apart; spots: Record<string, Spot>
  /** What to see first of the two last pages, where the author wrote one for a century without this event and it does not stand beside the panel already. */ last: { was: Last; now: Last } | null; /** The world of 2100 in a line, where the event hardly changed it (ends.ts). */ alike: string | null
  /** The year of the first passage that reads differently. */
  first: number | null
  /** Goes to the passage that tells one of the consequences. */
  onTold: (told: Pick<Consequence, 'at' | 'year' | 'places'>) => void; onFirst: () => void; /** Null where a button beside the panel does it already. */ onBack: (() => void) | null
  /** Puts every event back, when more than one is out. */ onAll: (() => void) | null
  /** Goes to the closing page, when it reads differently. */
  onEnding: (() => void) | null
}) {
  const { spared, alive, own, returns } = consequences
  const goesOn = base.stops !== null && other.stops === null, ends = base.stops === null && other.stops !== null, stopped = base.stops !== null || other.stops !== null
  const lives = livesOf({ own: own, spared: spared, alive: alive })
  const places = useMemo(() => base.ids.map((iso3): Place => ({ iso3: iso3, numeric: spots[iso3]?.numeric ?? '', name: spots[iso3]?.name ?? iso3, point: spots[iso3]?.point ?? [0, 0] })), [base, spots])
  const turn = useMemo(() => facing({ spots: places, weights: apart.moved.map((moved, i) => (apart.here[i] !== apart.there[i] ? moved : 0)), places: consequences.named[0]?.places ?? [] }), [places, apart, consequences])
  const at = apart.year - 2025
  /** The sum of the two histories, where both have the same years and it moved. */
  const { fewer } = ledger, total = !stopped && Math.abs(fewer) >= moves, listed = total ? ledger.largest : []
  /** What the sum has said is not said again. */
  const named = consequences.named.filter((entry) => !listed.some(({ year, places: where }) => year === entry.year && where.join() === entry.places.join())).slice(0, Math.max(0, 3 - listed.length))
  const better = [...apart.here].filter((grade, i) => Number(apart.there[i]) < Number(grade)).length, worse = apart.count - better
  const countries = (count: number): string => `${count} ${count === 1 ? 'country' : 'countries'}`
  /** Where one of the two records stops, the people whom the event itself would have killed. */
  const saved = base.stops !== other.stops && lives?.text === 'fewer killed' ? crowd({ count: lives.count }) : null
  const quiet = last === null && !stopped && !total && returns === null && nearby.length === 0
  return (
    <aside className="outcome" role="status">
      {last !== null && (
        <div className="words">
          <h3>The last page, now</h3>
          <blockquote><Lines of={last.now} speakers={speakers} /></blockquote>
          <p><del><Lines of={last.was} speakers={speakers} /></del></p>
          {onEnding && <button type="button" className="act" onClick={onEnding}>Read both last pages</button>}
        </div>
      )}
      {alike !== null && !total && !stopped && <p className="still">{alike}</p>}
      {goesOn && <p className="lives good"><b>The world goes on</b> after {base.stops}</p>}
      {ends && <p className="lives bad"><b>Over half of humanity dies</b> in {other.stops}</p>}
      {base.stops !== null && other.stops !== null && <p className="lives"><b>Over half of humanity {base.stops === other.stops ? 'still dies' : 'dies'}</b> in {other.stops}{base.stops !== other.stops && `, not ${base.stops}`}</p>}
      {saved !== null && <p className="alive"><b>{saved}</b> <span>fewer killed</span></p>}
      {quiet && <p className="still">{first === null ? 'Nothing else in this century changes.' : 'The world hardly moves. The story does.'}</p>}
      {returns !== null && <p className="returns">{returns}</p>}
      {nearby.length > 0 && <ul className="nearby">{nearby.map(({ iso3, name, says }) => <li key={iso3}><b>{name}</b> {says}</li>)}</ul>}
      {named.length > 0 && <ul>{named.map((entry) => <li key={entry.text}><button type="button" className={entry.comes ? 'comes' : ''} onClick={() => onTold(entry)}>{entry.text}</button></li>)}</ul>}
      {total && <p className="alive"><b>{people(Math.abs(fewer))}</b> <span>{fewer > 0 ? 'fewer' : 'more'} people killed by 2100</span></p>}
      {total && <Sum ledger={ledger} onTold={onTold} />}
      {total && <Chance fewer={fewer} seed={seed} cuts={cuts} lucks={lucks} />}
      {(total || base.stops !== other.stops) && <Alive base={base} other={other} />}
      {/* Where nearly every country changed, an outline around each would say nothing more. Two globes that look the same say nothing. */}
      {(stopped || apart.count >= few) && apart.count > 0 && (
        <div className="twins">
          <TwinGlobes spots={places} here={apart.here} there={apart.there} ended={{ here: base.stops !== null && apart.year >= base.stops, there: other.stops !== null && apart.year >= other.stops }} turn={turn} place={undefined} one={false} outline={apart.count > base.ids.length * 0.6 ? 'both' : 'second'} />
          {stopped
            ? <><p><b>{apart.year}</b> as it was<span>{crowd({ count: base.world.people[at] * 1e9 })} people</span></p><p><b>{apart.year}</b> without it<span>{crowd({ count: other.world.people[at] * 1e9 })} people</span></p></>
            : <><p><b>{apart.year}</b> as it was</p><p><b>{apart.year}</b> without it<span>{[better > 0 ? `better in ${countries(better)}` : '', worse > 0 ? `worse in ${better > 0 ? worse : countries(worse)}` : ''].filter(Boolean).join(', ')}</span></p></>}
        </div>
      )}
      <p className="acts">{first !== null && <button type="button" className="act" onClick={onFirst}>Read on in {first}</button>} {onEnding && last === null && <button type="button" className="act" onClick={onEnding}>Read the new ending</button>} {onBack && <button type="button" className="act" onClick={onBack}>Put it back</button>}{onAll && <> <button type="button" className="act" onClick={onAll}>Put everything back</button></>}</p>
    </aside>
  )
}
