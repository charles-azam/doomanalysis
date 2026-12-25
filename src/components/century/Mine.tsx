import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { moves, nameOf } from './changed.ts'
import { elsewhereOf } from './elsewhere.ts'
import { engineData, reader, remember, sameBirth, wordData, type Reader } from './runtime.ts'
import type { Cut } from './taking.ts'
import { useAsked, useChanges } from './useChanges.ts'
import { inTurn, killerOf, linesOf, nextCut, openIn, takeable, versionsOf, type Line, type Version } from './versions.ts'
import { missingIn } from '../../model/century/life-ask.ts'
import { isTelling } from '../../model/century/life.ts'
import { eventOf, isOpen } from '../../model/century/without.ts'
import { AndYou, Country, opens, strangeIn, Year } from './YouAsk.tsx'
import { Both, Send } from './YouCard.tsx'
import { YouPast } from './YouPast.tsx'
import { addressOf, besideOf, keepPast, pairOf, pastLives, tellingOf, twinOf, type Past } from './youPast.ts'
import { keepSeen, seenBefore } from './youSeen.ts'
import { countryHere, fromOutside } from './youWhere.ts'

/** What stands in the two blanks. */
export type Blanks = { born: number | null; iso3: string | null }
/** An event to take out, and the question that asks for it. */
export type Question = { cut: Cut; question: string }
/** How a life is to be told: in the words its address names, so that an address gives everyone the same life, or, for a birth typed on the page, in words that this reader has not read. */
function tellingNamed({ who, seed, typed }: { who: Reader; seed: number; typed: boolean }): string | null {
  const query = new URLSearchParams(window.location.search), names = query.get('telling'), future = query.get('future')
  if (Number(query.get('born')) !== who.born || query.get('in') !== who.iso3 || (future !== null && Number(future) !== seed)) return null
  return names !== null && isTelling(names) ? names : typed ? null : ''
}

/**
 * The birth line, and under it the first lines of that life in the future on the page. The event whose absence this person would feel most can be taken out with one press, and
 * then the next: the life is told again in its place, with what no longer holds struck out. Where this person would feel none, the button asks after the same birth in another country.
 * On the front page it is the first thing there is; at the head of a book it is one line.
 */
export function Mine({ front, lead, start, blanks, who, countries, seed, futures, cuts, day = null, busy, onBlanks, onRead, onTake, onBack, onAnother, onBook, onShow, begins }: {
  front: boolean
  /** What this place is, above the line. */ lead?: ReactNode
  /** Where to go without a life, under the button. */ start?: ReactNode
  blanks: Blanks; /** Whose life is open. */ who: Reader | null
  countries: [string, string][]; seed: number; futures: number; cuts: Cut[]
  /** The date, where the life stands in the future of the day. */ day?: string | null
  busy: boolean;
  onBlanks: (blanks: Blanks) => void; onRead: (who: Reader) => void; onTake: (cut: Cut) => void; onBack: () => void; onAnother: () => void
  /** Goes to the history of this future. */ onBook: (() => void) | null
  onShow: (asked: { year: number; places: string[] }) => void
  /** The future in which the life of this reader is told first. */ begins: (who: Reader) => number
}) {
  const [told, setTold] = useState<{ seed: number; who: Reader; versions: Version[] } | null>(null)
  const row = useRef<HTMLDivElement>(null), life = useRef<HTMLDivElement>(null)
  /** Whether the life on the page was asked for here, and not by the address. */
  const typed = useRef(false)
  const { born, iso3 } = blanks
  /** Whose birth is the reader's own, and whether the one on the page came with somebody's link. */
  const [me, setMe] = useState<Reader | null>(null)
  const [guest, setGuest] = useState(false)
  useEffect(() => { const read = (): void => setMe(reader()); read(); window.addEventListener('century-reader', read); return () => window.removeEventListener('century-reader', read) }, [])
  const [strange, setStrange] = useState('')
  useEffect(() => { if (front) setStrange(strangeIn({ countries: countries })) }, [front, countries])
  // Somebody who has not said who they are starts in the country of their own clock.
  const place = useRef(onBlanks)
  useEffect(() => { const here = countryHere(); if (reader() === null && here !== null && countries.some(([id]) => id === here)) place.current({ born: null, iso3: here }) }, [countries])
  /** Fetches the engine as soon as somebody comes near, and runs the century as soon as both blanks are filled: the press is then answered at once. */
  const warm = (): void => { void engineData(); void wordData() }
  const early = who === null && born !== null && iso3 !== null ? begins({ born: born, iso3: iso3 }) : null
  useEffect(() => { if (early !== null) void versionsOf({ who: { born: born!, iso3: iso3! }, seed: early, cuts: cuts }) }, [early, born, iso3, cuts])
  const show = useRef(onShow)
  useEffect(() => { show.current = onShow })
  useEffect(() => {
    if (who === null) { setTold(null); return }
    let here = true
    // A life this reader has had is told in the same words. Another one says as little as it can of what they have read.
    const which = { ...who, seed: seed, keys: [] }, telling = tellingNamed({ who: who, seed: seed, typed: typed.current }) ?? tellingOf(which)
    void versionsOf({ who: who, seed: seed, cuts: cuts, seen: seenBefore(), telling: telling, twin: twinOf(which) }).then((versions) => {
      if (!here) return
      const wasTyped = typed.current
      typed.current = false
      const query = new URLSearchParams(window.location.search)
      if (query.has('born') && Number(query.get('born')) === who.born) { query.set('telling', versions[0].life.telling || '0'); window.history.replaceState(window.history.state, '', `${window.location.pathname}?${query.toString().replaceAll('%3A', ':')}`) }
      setGuest(!wasTyped && fromOutside() && !sameBirth(reader(), who) && !pastLives().some((past) => past.born === who.born && past.iso3 === who.iso3))
      setTold({ seed: seed, who: who, versions: versions })
      // The globe beside the life begins where the life does, and then follows the reader. After a change it stays on the year of the change.
      const { life: whole, cut } = versions[versions.length - 1]
      show.current({ year: Math.max(whole.first.year, cut?.year ?? 0), places: [who.iso3] })
    })
    return () => { here = false }
  }, [who, seed, cuts])
  // The globe beside the life shows the year of the entry that is being read.
  useEffect(() => {
    if (!front || told === null) return
    const home = told.who.iso3
    let waits = 0, now = -1
    const look = (): void => {
      waits = 0
      const passed = [...(life.current?.querySelectorAll<HTMLElement>('li[data-year]') ?? [])].filter((line) => line.getBoundingClientRect().top <= window.innerHeight * (phone() ? 0.4 : 0.5)), line = passed.at(-1)
      const year = Number(line?.dataset.year ?? told.versions[0].life.first.year)
      if (year === now) return
      now = year
      show.current({ year: year, places: [home] })
    }
    const ask = (): void => { if (waits === 0) waits = requestAnimationFrame(look) }
    window.addEventListener('scroll', ask, { passive: true })
    return () => { window.removeEventListener('scroll', ask); cancelAnimationFrame(waits) }
  }, [front, told])
  // The button that was pressed has gone: whoever moves by the keyboard goes on from the life.
  const opened = told !== null
  useEffect(() => { if (opened && document.activeElement === document.body) life.current?.focus({ preventScroll: true }) }, [opened])
  const read = (): void => {
    if (born !== null && iso3 !== null) { typed.current = true; setStrange(''); onRead({ born: born, iso3: iso3 }); return }
    row.current?.querySelector<HTMLElement>(born === null ? 'input' : 'select')?.focus()
  }
  const change = (next: Blanks): void => {
    onBlanks(next)
    setStrange('')
    typed.current = true
    if (who !== null && next.born !== null && next.iso3 !== null) onRead({ born: next.born, iso3: next.iso3 })
  }
  const enter = (event: KeyboardEvent): void => { if (event.key === 'Enter' && event.target instanceof HTMLInputElement && who === null && born !== null) { event.preventDefault(); read() } }

  const lines = useMemo(() => (told === null ? [] : linesOf({ versions: told.versions })), [told])
  const now = told?.versions[told.versions.length - 1], waits = who !== null && (busy || told === null || told.seed !== seed || told.versions.length !== cuts.length + 1)
  /** A life that ends before sixteen is one line, and all there is to do is to ask for another future. */
  const child = now?.life.last.why === 'dies a child'
  const outs = useMemo(() => { const found = now === undefined ? new Map<string, Cut>() : takeable({ lines: lines, version: now }), killer = now === undefined ? null : killerOf({ version: now }); return killer === null ? found : new Map([...found, ['last', killer]]) }, [lines, now])
  const turns = useMemo(() => (now === undefined ? [] : inTurn({ cuts: new Map([...outs.values(), ...openIn({ version: now })].map((cut) => [cut.key, cut])).values(), version: now })), [outs, now])
  const keys = told === null ? [] : told.versions.flatMap((version) => (version.cut === null ? [] : [version.cut.key]))
  const { id: asking, changes, done } = useChanges(now === undefined || told === null || waits ? null : { who: told.who, run: now.run, keys: keys, cuts: turns, setup: now.setup, words: now.words })
  const asked = useAsked({ id: asking, next: now === undefined ? null : nextCut({ cuts: turns, changes: changes, version: now, done: done }), done: done }), next = asked ?? null
  // The same birth in other countries, one at a press, for a life in which nothing weighs enough.
  const others = useMemo(() => (now === undefined || told === null || waits || asked !== null ? [] : elsewhereOf({ who: told.who, run: now.run, setup: now.setup, words: now.words })), [now, told, waits, asked === null])
  const [tried, setTried] = useState(0)
  useEffect(() => setTried(0), [told])
  const missing = told === null ? '' : goneIn({ versions: told.versions, cuts: cuts }).join(' and without '), address = told === null ? '' : addressOf({ life: told.versions[0].life, keys: keys })
  // Only a life that stayed on the page has been read.
  useEffect(() => {
    if (told === null || waits) return
    const { life: whole, run } = told.versions[told.versions.length - 1], gone = goneIn({ versions: told.versions, cuts: cuts }), shown = new Set(lines.map((line) => line.id)), all = cuts.map((cut) => cut.key)
    if (tellingOf({ ...told.who, seed: told.seed, keys: all }) === null) keepSeen({ life: whole, shown: new Set(whole.moments.filter((moment) => shown.has(nameOf(run.events[moment.n]))).map((moment) => moment.n)) })
    told.versions.forEach((version, k) => keepPast({ life: { ...version.life, telling: told.versions[0].life.telling }, keys: all.slice(0, k), gone: gone.slice(0, k) }))
  }, [told, waits, lines, cuts])
  /** Another birth read in this century, to be put beside this one. */
  const [offered, setOffered] = useState<Past | null>(null)
  useEffect(() => { setOffered(told === null || waits ? null : besideOf({ asked: { ...told.who, seed: told.seed, keys: cuts.map((cut) => cut.key) }, own: me })) }, [told, waits, cuts, me])
  /** Somebody who opened a link gives their own birth, and reads both lives of the same century side by side. */
  // A war that began before the record stands in no history: it is taken out on the page of the whole life.
  const takeOut = (cut: Cut): void => { if (isOpen(cut.key) && told !== null) window.location.assign(addressOf({ life: told.versions[0].life, keys: [...keys, cut.key] })); else onTake(cut) }
  const andYou = (birth: Reader): void => { remember(birth); window.location.assign(pairOf({ address: address, other: { ...birth, telling: '', role: 'me' } })) }
  const lastCut = lines.findLast((line) => line.kind === 'cut')
  return (
    <section className={`mine${front ? ' front' : ''}${who ? ' open' : ''}`} aria-label="Your life in this future" onPointerEnter={warm} onFocus={warm}>
      {lead}
      <div className="you-ask" ref={row} onKeyDown={enter}>
        <p>{opens({ born: born, own: born === null || (me === null ? !guest : sameBirth(me, { born: born, iso3: iso3 ?? '' })) })}<Year born={born} change={(year) => change({ born: year, iso3: iso3 })} /> in <Country iso3={iso3} countries={countries} quiet={born === null} change={(place) => change({ born: born, iso3: place })} /></p>
        {strange !== '' && who === null && <p className="you-strange" role="status">{strange}</p>}
        {(who === null || told === null) && <button type="button" className={front ? 'go' : 'act'} disabled={who !== null || busy} onClick={read}>{who === null && !busy ? 'Read my life' : 'Running the century…'}</button>}
      </div>
      {who === null && start}
      {told && now && (born !== null || waits) && (
        <div ref={life} tabIndex={-1} className={`life${waits ? ' waits' : ''}`} key={`${told.seed} ${told.who.born} ${told.who.iso3}`} aria-busy={waits}>
          <p className="grey">{day ? `Today’s future, No. ${told.seed.toLocaleString('en-US')} · ${day}. Everyone who comes today gets the same future.` : `Your life in future ${told.seed.toLocaleString('en-US')} of ${futures.toLocaleString('en-US')}.`} <button type="button" className="act" disabled={waits} onClick={() => { typed.current = true; onAnother() }}>Another future</button></p>
          {guest && (me === null ? <AndYou countries={countries} busy={waits} onRead={andYou} /> : <p><button type="button" className="go" disabled={waits} onClick={() => andYou(me)}>Read your own life beside this one</button></p>)}
          <ol>{lines.map((line, at) => (
            <li key={line.id} className={`${line.kind} ${line.fate}`} style={{ '--at': at } as CSSProperties} data-year={line.year} onPointerEnter={(event) => { if (front && event.pointerType === 'mouse' && !phone()) onShow({ year: line.year, places: line.places.length > 0 ? line.places : [told.who.iso3] }) }}>
              {line.kind === 'cut' || (line.kind === 'last' && line.year === lines[at - 1]?.year) ? <span className="age" /> : <Age line={line} onShow={() => onShow({ year: line.year, places: line.places.length > 0 ? line.places : [told.who.iso3] })} />}
              {line.kind === 'cut'
                ? <p role="status"><span className="grey">{line.label}.</span><b>{line.text}</b>{line.more} {line === lastCut && <button type="button" className="act" disabled={waits} onClick={onBack}>Put it back</button>}</p>
                : line.fate === 'struck' ? <p><del>{line.text}</del>{line.instead !== undefined && <ins> {line.instead}</ins>}</p>
                : <p>{line.was !== undefined && <del className="over">{line.was.text}</del>}{line.text} {line.was !== undefined && line.was.ages !== '' && <b className="ages">{line.was.ages}. </b>}{line.more && <span className="more">{line.more} </span>}{line.why && <span className="cause">{line.why} </span>}{outs.has(line.id) && (line.kind === 'last' || (outs.get(line.id)!.key !== next?.cut.key && moves(changes.get(outs.get(line.id)!.key)))) && <button type="button" className="act" disabled={waits} aria-label={`Take it out: ${outs.get(line.id)!.label}`} onClick={() => onTake(outs.get(line.id)!)}>Take it out</button>}</p>}
            </li>
          ))}</ol>
          {others.slice(0, tried).map((other) => (
            <p key={other.iso3} className="elsewhere" role="status"><span className="grey">{other.label}</span><b>{other.first}</b>{other.rest} <a className="act" href={`/century/you/?born=${told.who.born}&in=${other.iso3}&future=${told.seed}`}>Read that life</a></p>
          ))}
          {waits ? <button type="button" className="go" disabled>Running the century without it…</button>
            : child ? <button type="button" className={guest ? 'act' : 'go'} onClick={() => { typed.current = true; onAnother() }}>The same birth in another future</button>
            : asked === undefined ? <button type="button" className="go" disabled>Looking for what mattered most…</button>
            : next ? <button type="button" className={guest ? 'act' : 'go'} onClick={() => takeOut(next.cut)}>{next.question}</button>
            : others[tried] && <button type="button" className={guest ? 'act' : 'go'} onClick={() => setTried(tried + 1)}>{others[tried].question}</button>}
          <p className="ways">{!child && <a className="act" href={address}>My whole life</a>}{onBook && <> <button type="button" className="act" onClick={onBook}>The history of this future</button></>} {!child && lastCut === undefined && <Send lives={[{ life: now.life, role: null }]} missing={missing} address={address} run={now.run} setup={now.setup} />}</p>
          {!child && lastCut !== undefined && <p className="ways"><Both versions={told.versions} missing={missing} address={address} /></p>}
          {offered !== null && <p className="ways"><a className="act" href={pairOf({ address: address, other: offered })}>Both lives, side by side: {told.who.born} and {offered.born}{offered.iso3 === told.who.iso3 ? '' : ` in ${offered.place}`}</a></p>}
          {me !== null && !guest && !sameBirth(me, told.who) && <p className="ways"><button type="button" className="act" onClick={() => remember({ ...told.who, own: true })}>I am the one born in {told.who.born}</button></p>}
        </div>
      )}
      {address !== '' && <YouPast now={address} />}
    </section>
  )
}
const phone = (): boolean => window.matchMedia('(max-width: 899px)').matches
/** What was taken out, in words: "the war with Mali in 2052". Each is named by the century it was taken out of. */
const goneIn = ({ versions, cuts }: { versions: Version[]; cuts: Cut[] }): string[] => cuts.slice(0, versions.length - 1).flatMap((cut, k) => { const event = eventOf({ run: versions[k].run, key: cut.key }); return event === undefined ? [] : [missingIn({ event: event, words: versions[k].words })] })
/** The age, with the year under it. A press shows that year on the globe. A life that never begins has years and no ages. */
const Age = ({ line, onShow }: { line: Line; onShow: () => void }) => (
  <button type="button" className="age" aria-label={`${line.year}: show it on the globe`} onClick={onShow}>{line.age >= 0 && line.age < 130 ? <><b>{line.age}</b><span>{line.year}</span></> : <b>{line.year}</b>}</button>
)
