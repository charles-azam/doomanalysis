import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { missingIn } from '../../model/century/life-ask.ts'
import { soundOf } from '../../model/century/life-why.ts'
import { called, isRole, relativesOf, type Named, type Role } from '../../model/century/life-people.ts'
import { baseOf, type Base } from '../../model/century/life-figures.ts'
import { bornFrom, bornTo, figuresOf, isTelling, type Cause, type FactRef, type Figures, type Life, type Moment, type Relative } from '../../model/century/life.ts'
import { grades, gradesAlong } from '../../model/century/grades.ts'
import { breaksOff } from '../../model/century/lives-first.ts'
import { countedIn, ofHundred, readAt, type Odds } from '../../model/century/odds.ts'
import type { Fact, Facts } from '../../model/century/words.ts'
import { moves, type Change } from './changed.ts'
import { dealt as anotherFuture, factData, oddsData, play, reader, remember, sameBirth, wordData, type Reader } from './runtime.ts'
import type { Cut } from './taking.ts'
import { futureOf } from './today.ts'
import { useAsked, useChanges } from './useChanges.ts'
import { agesOf, cutsIn, endsAlike, inTurn, killerOf, nextCut, openIn, sinceDealt, unmoved, versionsOf, type Version } from './versions.ts'
import { AndYou, Country, possible, strangeIn, Who, Year } from './YouAsk.tsx'
import { dollars, named, said, useYear, YouBeside, type Places } from './YouBeside.tsx'
import { Both, YouCard } from './YouCard.tsx'
import { YouOdds } from './YouOdds.tsx'
import { YouPast } from './YouPast.tsx'
import { colourIn, markedIn, RoadAt, RoadBetween, roadOf, wideIn, type Road } from './YouRoad.tsx'
import { addressOf, besideAll, keepPast, kinIn, nameThem, pairIn, pairOf, pastLives, roleOf, without, type Past } from './youPast.ts'
import { keepSeen } from './youSeen.ts'
import { kinRead, tellOne } from './youTell.ts'
import { YouThree } from './YouThree.tsx'
import { YouTwo } from './YouTwo.tsx'
import { fromOutside } from './youWhere.ts'
import { eventOf, isOpen } from '../../model/century/without.ts'

type Props = { first: Life; firstOdds: Odds; countries: [string, string][]; places: Places; /** The futures that take turns, one a day, and all that are written in full. */ turns: number[]; written: number[] }
async function factBehind({ refs }: { refs: FactRef[] }): Promise<Fact | null> {
  for (const ref of refs) {
    const found = ref.kept === 'facts' ? await factData({ id: ref.id, file: ref.file }) : ref.file === 'world' ? (await oddsData<Facts>({ file: 'world' }))?.[ref.id] : (await oddsData<Odds>({ file: ref.file }))?.facts[ref.id]
    if (found) return found
  }
  return null
}
/** A life on the page: as it is told, how it came to be so, and what was taken out of its future, as keys and in words. The life that comes with the page has no versions until the engine is here. */
type Told = { life: Life; versions: Version[] | null; keys: string[]; events: string[]; /** Who this is to the reader, and whom the life was told with. */ role: Role | null; kin: Relative[] }
/** A life beside the one on the page, as it is now and as it was dealt. */
type Beside = { life: Life; dealt: Life; role: Role | null }
/** How many lives stand on one line of years. */
const most = 3
/** What stands in the two blanks. `given` is what a link had where a year of birth should be. */
type Blanks = { born: number | null; iso3: string | null; given: string }

export function You({ first, firstOdds, countries, places, turns, written }: Props) {
  const [told, setTold] = useState<Told>({ life: first, versions: null, keys: [], events: [], role: 'me', kin: [] })
  const { life } = told
  const [odds, setOdds] = useState<Odds | null>(firstOdds)
  const [blanks, setBlanks] = useState<Blanks>({ born: first.born, iso3: first.iso3, given: '' })
  const [doubtful, setDoubtful] = useState(false)
  const [dealt, setDealt] = useState<Told[]>([])
  const [busy, setBusy] = useState(false)
  const [moved, setMoved] = useState(false)
  /** What is wrong with an address that names no life. */
  const [lack, setLack] = useState('')
  const asked = useRef(0)
  const next = useRef<number | null>(null)
  /** While the reader's own life is worked out, the one that came with the page is not shown as if it were theirs. */
  const [strange, setStrange] = useState(false)
  const top = useRef<HTMLElement>(null)
  /** Whose birth is the reader's own, as far as this browser knows, and whether the life on the page came with somebody's link. */
  const [me, setMe] = useState<Reader | null>(null)
  const [guest, setGuest] = useState(false)
  useEffect(() => { const read = (): void => setMe(reader()); read(); window.addEventListener('century-reader', read); return () => window.removeEventListener('century-reader', read) }, [])
  /** The lives beside it, where two or three are read side by side, and those that could be. */
  const [beside, setBeside] = useState<Beside[]>([])
  const [offered, setOffered] = useState<Past[]>([])
  const futures = odds?.futures ?? firstOdds.futures
  // The tab, a bookmark and what a browser shares are named after the lives on the page.
  useEffect(() => {
    if (told.versions === null || told.versions.length === 0) return
    const all = [life, ...beside.map((other) => other.life)], born = all.map((other) => `${other.born} in ${other.place}`)
    document.title = `${all.length === 1 && life.stopped !== null && life.born >= life.stopped ? 'To be born' : 'Born'} in ${born.length === 1 ? born[0] : `${born.slice(0, -1).join(', ')} and ${born[born.length - 1]}`} · Doom Analysis`
  }, [told.versions, life, beside])

  /** Deals a life. With a telling it is the one a link names, the same for everyone. Without one it says as little as it can of what this reader has already read. */
  const deal = useCallback(async ({ who, seed, telling, kin, theirs = false, again, keys = [], stays = null }: {
    who: Named; seed: number; /** How the life was told before anything was taken out of it. */ telling: string | null; /** Whom it is told with. Without it, those this reader has read of in the same future. */ kin?: Relative[]
    /** Whether somebody else's link says who this is. */ theirs?: boolean; again: boolean; /** The events taken out of the future. */ keys?: string[]
    /** The life on the page, where only an event goes or comes back or somebody is named: the reader stays where they are. */ stays?: Told | null
  }): Promise<void> => {
    const turn = ++asked.current
    setBusy(true)
    const [words, held] = await Promise.all([wordData(), oddsData<Odds>({ file: who.iso3 })])
    // Each event is named by the century it was taken out of: the second may only happen once the first is gone.
    const before = await Promise.all(keys.map((_, k) => play({ seed: seed, removed: keys.slice(0, k) })))
    const taken = before.flatMap((run, k) => eventOf({ run: run, key: keys[k] }) ?? []), cuts = taken.map((event): Cut => ({ key: event.key, label: '', year: event.year })), events = taken.map((event) => missingIn({ event: event, words: words }))
    if (turn !== asked.current) return
    const people = kin ?? kinRead({ who: who, seed: seed, keys: cuts.map((cut) => cut.key), pasts: pastLives() })
    const versions = await tellOne({ who: who, seed: seed, cuts: cuts, telling: telling, kin: people, now: stays?.versions?.[0] ? { life: stays.versions[0].life, kin: stays.kin } : null })
    if (turn !== asked.current) return
    const now: Told = { life: versions[versions.length - 1].life, versions: versions, keys: cuts.map((cut) => cut.key), events: events, role: who.role, kin: people }
    if (stays === null) keepSeen({ life: now.life })
    setBeside([])
    keepPast({ life: { ...now.life, telling: versions[0].life.telling }, keys: now.keys, gone: events, role: theirs ? null : who.role, kin: people })
    setTold(now)
    setOdds(held)
    setOffered(besideAll({ asked: { ...who, seed: seed, keys: now.keys }, own: reader() }))
    setDealt((before) => (stays !== null && before.some((entry) => entry.life.seed === seed) ? before.map((entry) => (entry.life.seed === seed ? now : entry)) : again ? [...before.filter((entry) => entry.life.seed !== seed), now] : [now]))
    setBusy(false)
    setStrange(false)
    setMoved(stays === null)
    history.replaceState(null, '', addressIn(now))
  }, [])
  /** Tells other lives in the same century, beside the one on the page. Those who are kin are born and die in each other's lives. */
  const pair = useCallback(async ({ now, others }: { now: Told; others: (Named & { telling: string | null })[] }): Promise<void> => {
    if (now.versions === null || now.versions.length === 0) return
    setBusy(true)
    const seed = now.life.seed, cuts = now.versions.flatMap((version) => (version.cut === null ? [] : [version.cut])), self: Named = { born: now.life.born, iso3: now.life.iso3, role: now.role }, page = [self, ...others]
    const kinOn = (who: Named): Relative[] => relativesOf({ who: who, others: page.filter((other) => other !== who) })
    const mine = await tellOne({ who: self, seed: seed, cuts: cuts, telling: null, kin: kinOn(self), now: { life: now.versions[0].life, kin: now.kin } })
    const told: Told = { ...now, life: mine[mine.length - 1].life, versions: mine, kin: kinOn(self) }, all: Beside[] = []
    // Each of them says what the ones before it on this page have not said.
    keepSeen({ life: told.life })
    for (const who of others) {
      const versions = await tellOne({ who: who, seed: seed, cuts: cuts, telling: who.telling, kin: kinOn(who), twin: who.iso3 === self.iso3 ? mine[0].life.telling : null })
      keepSeen({ life: versions[versions.length - 1].life })
      all.push({ life: versions[versions.length - 1].life, dealt: versions[0].life, role: who.role })
      keepPast({ life: { ...versions[versions.length - 1].life, telling: versions[0].life.telling }, keys: now.keys, gone: now.events, role: who.telling === null ? who.role : null, kin: kinOn(who) })
    }
    keepPast({ life: { ...told.life, telling: mine[0].life.telling }, keys: now.keys, gone: now.events, kin: told.kin })
    setTold(told)
    setBeside(all)
    setBusy(false)
    setOffered(besideAll({ asked: { ...told.life, keys: told.keys }, own: reader() }).filter((past) => !all.some(({ life }) => life.born === past.born && life.iso3 === past.iso3)))
    history.replaceState(null, '', allIn({ told: told, beside: all }))
  }, [])
  // An address can name two births, or three.
  const waiting = useRef<(Named & { telling: string | null })[]>([])
  useEffect(() => {
    const others = waiting.current
    if (others.length === 0 || told.versions === null || told.versions.length === 0) return
    waiting.current = []
    void pair({ now: told, others: others })
  }, [told, pair])
  // The life that came with the page: the century behind it is run once the page is at rest.
  useEffect(() => {
    if (told.versions !== null || strange || busy) return
    let here = true
    void versionsOf({ who: told.life, seed: told.life.seed, cuts: [], telling: told.life.telling || '0' }).then((versions) => { if (here) setTold((now) => (now === told ? { ...now, versions: versions } : now)) })
    return () => { here = false }
  }, [told, strange, busy])
  const standing = told.versions?.at(-1), cuts = useMemo(() => (standing === undefined ? new Map<number, Cut>() : cutsIn({ version: standing })), [standing]), openWars = useMemo(() => (standing === undefined ? [] : openIn({ version: standing })), [standing])
  const killer = useMemo(() => (standing === undefined ? null : killerOf({ version: standing })), [standing]), inOrder = useMemo(() => (standing === undefined ? [] : inTurn({ cuts: new Map([...openWars, ...cuts.values(), ...(killer === null ? [] : [killer])].map((cut) => [cut.key, cut])).values(), version: standing })), [standing, openWars, cuts, killer])
  const { id: asking, changes, done } = useChanges(standing === undefined || busy ? null : { who: { born: life.born, iso3: life.iso3 }, run: standing.run, keys: told.keys, cuts: inOrder, setup: standing.setup, words: standing.words })

  // An address names a life. Without a future it is told in the one of the day. Where its year or its country is not one of ours, the blank stays open. Without an address, the reader's last answer names a life. Somebody who has given none finds both blanks open: no country is guessed.
  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('you-waits')))
    const query = new URLSearchParams(location.search), born = Number(query.get('born')), iso3 = query.get('in') ?? ''
    const known = (id: string): boolean => countries.some(([other]) => other === id)
    const asks = Number(query.get('future')), seed = Number.isInteger(asks) && asks > 0 ? asks : futureOf({ turns: turns, date: new Date() })
    const kept = reader(), linked = query.has('born') || query.has('in'), named = possible(born) && known(iso3), keeps = kept !== null && possible(kept.born) && known(kept.iso3)
    if (linked ? !named : !keeps) {
      setBlanks({ born: possible(born) ? born : null, iso3: known(iso3) ? iso3 : null, given: possible(born) ? '' : (query.get('born') ?? '').slice(0, 12) })
      setLack(linked ? strangeIn({ countries: countries }) : `A year from ${bornFrom} to ${bornTo}, and a country. You then read what a person born there lives through, year by year, in one of the futures.`)
      setTold({ life: { ...first, seed: seed }, versions: [], keys: [], events: [], role: null, kin: [] })
      return
    }
    waiting.current = query.getAll('with').slice(0, most - 1).flatMap((text) => { const other = pairIn({ text: text }); return other !== null && possible(other.born) && known(other.iso3) ? [{ ...other, role: other.role ?? null }] : [] })
    const away = linked && !sameBirth(kept, { born: born, iso3: iso3 }) && !pastLives().some((past) => past.born === born && past.iso3 === iso3), as = query.get('as'), said = isRole(as) ? as : null
    const sent = away && fromOutside()
    setGuest(sent)
    // Whoever has read their own life here and opens somebody's link reads both at once.
    if (sent && waiting.current.length === 0 && kept !== null && possible(kept.born) && known(kept.iso3)) waiting.current = [{ born: kept.born, iso3: kept.iso3, role: 'me', telling: null }]
    // The “I” of a link is whoever sent it. Beside other lives the words stay as they were sent.
    const role: Role | null = !linked ? 'me' : away ? (said === 'me' && waiting.current.length === 0 ? null : said) : (said ?? roleOf({ born: born, iso3: iso3 }) ?? (sameBirth(kept, { born: born, iso3: iso3 }) ? 'me' : null))
    const who = linked ? { born: born, iso3: iso3 } : { born: kept!.born, iso3: kept!.iso3 }
    const keys = query.getAll('without'), names = query.get('telling') ?? '', telling = !linked ? null : isTelling(names) ? names : '0'
    if (who.born === first.born && who.iso3 === first.iso3 && seed === first.seed && (telling === null ? pastLives().length === 0 : telling === (first.telling || '0')) && keys.length === 0) { const now: Told = { life: first, versions: null, keys: [], events: [], role: role, kin: [] }; setTold(now); setDealt([now]); keepSeen({ life: first }); keepPast({ life: first, keys: [], gone: [], role: away ? null : role }); return }
    setBlanks({ ...who, given: '' })
    setStrange(true)
    const people = kinIn({ texts: query.getAll('kin') }).filter((other) => possible(other.born) && known(other.iso3))
    void deal({ who: { ...who, role: role }, seed: seed, telling: telling, ...(telling === null ? {} : { kin: waiting.current.length > 0 && said !== null ? relativesOf({ who: { ...who, role: role }, others: waiting.current }) : people }), theirs: away, again: false, keys: keys })
  }, [countries, deal, first, turns])

  /** Who the blanks speak of, where that is not yet the life on the page. */
  const [meant, setMeant] = useState<Role | null>('me')
  const role = blanks.born === null ? meant : told.role
  const change = ({ born, iso3 }: { born: number | null; iso3: string | null }): void => {
    setBlanks({ born: born, iso3: iso3, given: born === null ? blanks.given : '' })
    setLack('')
    setGuest(false)
    if (born === null || iso3 === null) return
    const birth = { born: born, iso3: iso3 }
    if (role === null || role === 'me') remember(birth)
    const own = reader()
    // The first birth typed is the reader's own. After it, “I” does not become somebody else by a change of year.
    void deal({ who: { ...birth, role: sameBirth(own, birth) ? 'me' : role !== null && role !== 'me' ? role : roleOf(birth) }, seed: life.seed, telling: null, again: false, keys: told.keys })
  }
  /** Says who the sentence is about. Whoever goes from “I” to somebody else is asked for that birth. */
  const mean = (now: Role | null): void => {
    setGuest(false)
    if (blanks.born === null || (told.role === 'me' && now !== 'me' && sameBirth(me ?? { born: life.born, iso3: life.iso3 }, life))) {
      setMeant(now)
      setBlanks({ born: null, iso3: blanks.iso3, given: '' })
      requestAnimationFrame(() => document.querySelector<HTMLInputElement>('.you-year')?.focus())
      return
    }
    if (now === 'me') remember({ born: life.born, iso3: life.iso3, own: true })
    nameThem({ who: life, role: now })
    if (beside.length > 0) { void pair({ now: { ...told, role: now }, others: besides() }); return }
    void deal({ who: { born: life.born, iso3: life.iso3, role: now }, seed: life.seed, telling: null, again: false, keys: told.keys, stays: told })
  }
  const besides = (): (Named & { telling: string | null })[] => beside.map(({ life, role }) => ({ born: life.born, iso3: life.iso3, role: role, telling: null }))
  /** Says who one of the lives beside it is, or gives that column another birth. */
  const other = (k: number, who: Partial<Named>): void => {
    const others = besides(), now = { ...others[k], ...who }
    if (who.role !== undefined) nameThem({ who: now, role: now.role })
    void pair({ now: told, others: others.map((entry, at) => (at === k ? { ...now, role: who.role === undefined ? (roleOf(now) ?? now.role) : who.role } : entry)) })
  }
  const add = (past: Past): void => void pair({ now: told, others: [...besides(), { born: past.born, iso3: past.iso3, role: past.role ?? null, telling: null }] })
  /** A number not dealt yet, run before it is asked for. */
  const ready = (): number => {
    if (next.current === null) {
      const seen = new Set([...dealt.map((entry) => entry.life.seed), life.seed])
      let seed = life.seed
      while (seen.has(seed) && seen.size < futures) seed = anotherFuture({ futures: futures, written: written })
      next.current = seed
      void play({ seed: seed })
    }
    return next.current
  }
  const another = (): void => {
    const seed = ready()
    next.current = null
    waiting.current = besides()
    const line = top.current
    if (line && line.getBoundingClientRect().top < 0) line.scrollIntoView({ block: 'start' })
    void deal({ who: { born: life.born, iso3: life.iso3, role: told.role }, seed: seed, telling: null, theirs: guest, again: true })
  }
  const back = (seed: number): void => {
    const known = dealt.find((entry) => entry.life.seed === seed)
    if (!known) return
    setTold(known)
    setMoved(true)
    history.replaceState(null, '', addressIn(known))
  }
  const missing = told.events.join(' and without '), here = addressIn(told)
  /** What the reader is asked over a life that somebody sent them: their own birth, to read both in the same century. */
  const andYou = (birth: Reader): void => {
    remember(birth)
    setGuest(false)
    if (sameBirth(birth, life)) { void deal({ who: { ...birth, role: 'me' }, seed: life.seed, telling: null, again: false, keys: told.keys, stays: told }); return }
    void pair({ now: told, others: [{ born: birth.born, iso3: birth.iso3, role: 'me', telling: null }] })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const alone = (): void => { setBeside([]); setOffered(besideAll({ asked: { ...life, keys: told.keys }, own: me })); history.replaceState(null, '', here) }
  const line = useRef<HTMLOListElement>(null), year = useYear({ line: line, first: life.first.year, last: life.last.year, of: told })
  const bases = useCallback((figure: keyof Figures | null): Base | null => (figure === null || standing === undefined ? null : baseOf({ figure: figure, iso3: life.iso3, setup: standing.setup, now: figuresOf({ century: standing.run, setup: standing.setup, iso3: life.iso3, year: standing.run.from })[figure] })), [standing, life.iso3])
  const figures = standing !== undefined && standing.life === life ? figuresOf({ century: standing.run, setup: standing.setup, iso3: life.iso3, year: year }) : year === life.first.year ? life.first.figures : null
  const keys = useMemo(() => keysOf(life), [life])
  /** Takes an event out of the century, or puts the last one back. The life is told again where it stands. */
  const retell = (keys: string[]): void => { if (told.versions !== null && told.versions.length > 0) void deal({ who: { born: life.born, iso3: life.iso3, role: told.role }, seed: life.seed, telling: null, kin: told.kin, theirs: guest, again: false, keys: keys, stays: told }) }
  const book = <a className="act you-again" href={`/century/?future=${life.seed}${without({ keys: told.keys.filter((key) => !isOpen(key)) })}`} onClick={() => remember({ born: life.born, iso3: life.iso3 })}>{told.keys.some(isOpen) ? 'The book, with that war in it' : 'The book of this future'}</a>
  const press = (text: string): ReactNode => <button type="button" className="act you-again" onClick={another} onPointerEnter={ready} onFocus={ready}>{text}</button>, again = press(life.last.why === 'dies' || life.last.why === 'dies a child' ? 'The same birth in another future' : 'Another future')

  // Without a year and a country there is nobody to tell of, and somebody else's life is not shown in their place.
  const open = blanks.born === null || blanks.iso3 === null || doubtful
  const several = beside.length > 0 && !open, page = [{ life: life, role: told.role }, ...beside]
  return (
    <Bases.Provider value={bases}>
    <div className={`${several ? 'pair ' : ''}${open || (!strange && blanks.born === life.born && blanks.iso3 === life.iso3) ? 'you' : 'you other'}`} aria-busy={busy}>
      <h1 className="you-ask">
        <Who role={role} born={blanks.born} change={mean} />
        <Year born={blanks.born} given={blanks.given} doubt={setDoubtful} change={(born) => change({ born: born, iso3: blanks.iso3 })} />
        {' in '}
        <Country iso3={blanks.iso3} countries={countries} needed={blanks.born !== null} change={(iso3) => change({ born: blanks.born, iso3: iso3 })} />
      </h1>
      {several && beside.map(({ life: second, role }, k) => (
        <h2 className="you-ask" key={`${second.born} ${second.iso3}`}>
          <Who role={role} born={second.born} change={(role) => other(k, { role: role })} />
          <Year born={second.born} change={(born) => other(k, { born: born })} />
          {' in '}
          <Country iso3={second.iso3} countries={countries} change={(iso3) => other(k, { iso3: iso3 })} />
        </h2>
      ))}
      {lack !== '' && open && <p className="you-strange" role="status">{lack}</p>}
      <p className="you-missing" hidden={lack !== ''} />
      {!open && <>
        <p className="you-gist">
          <span>In future <span className="you-number">No. {life.seed.toLocaleString('en-US')}</span> of {futures.toLocaleString('en-US')}: {life.gist[0].toLowerCase() + life.gist.slice(1)}{missing && `, without ${missing}`}.</span> {press('Another future')} {book}
          {page.length < most && offered.slice(0, 4).map((past) => <Fragment key={`${past.born} ${past.iso3}`}> <button type="button" className="act you-again" disabled={busy || told.versions === null} onClick={() => add(past)}>{several ? 'Add' : 'Side by side with'} {past.role && past.role !== 'me' ? `${called[past.role].toLowerCase()}, ` : past.role === 'me' ? 'me, ' : ''}{past.born}{past.iso3 === life.iso3 ? '' : ` in ${past.place}`}</button></Fragment>)}
        </p>
        {guest && !several && <AndYou countries={countries} busy={busy || told.versions === null} onRead={andYou} />}
        {several ? <>
          {beside.length === 1 ? <YouTwo lives={[page[0], page[1]]} /> : <YouThree lives={page} />}
          <p className="you-send"><button type="button" className="act" onClick={alone}>Only {told.role === 'me' ? 'my life' : `the life that begins in ${life.born}`}</button></p>
          <YouCard lives={page} missing={missing} address={allIn({ told: told, beside: beside })} run={standing?.run ?? null} setup={standing?.setup ?? null} />
        </> : <>
        <section className="you-life" ref={top} aria-label="Your life">
          <YouBeside life={life} run={standing?.run ?? null} places={places} year={year} figures={figures} keys={keys}>
            {dealt.length > 1 && <Dealt lives={dealt.map((entry) => entry.life)} shown={life.seed} back={back} />}
          </YouBeside>
          <Line key={`${life.seed} ${life.born} ${life.iso3}`} line={line} keys={keys} life={life} versions={told.versions ?? []} openWars={openWars} cuts={cuts} turns={inOrder} killer={killer} asking={asking} changes={changes} done={done} missing={missing} address={here} busy={busy} onTake={(cut) => retell([...told.keys, cut.key])} onBack={() => retell(told.keys.slice(0, -1))} odds={odds} moved={moved} again={again} book={book} />
        </section>
        {odds && odds.years.length > 1 && <YouOdds life={life} odds={odds} />}
        {life.last.why !== 'dies a child' && <YouCard lives={page} missing={missing} address={here} run={standing?.run ?? null} setup={standing?.setup ?? null} />}
        </>}
        <YouPast now={here} />
      </>}
    </div>
    </Bases.Provider>
  )
}

const addressIn = ({ life, versions, keys, role, kin }: Told): string => addressOf({ life: { ...life, telling: versions?.[0]?.life.telling ?? life.telling }, keys: keys, role: role, kin: kin })
/** The address of all the lives on the page. Who they are to each other follows from who each of them is. */
const allIn = ({ told, beside }: { told: Told; beside: Beside[] }): string => beside.reduce((address, { life, dealt, role }) => pairOf({ address: address, other: { born: life.born, iso3: life.iso3, telling: dealt.telling, role: role } }), addressIn({ ...told, kin: [] }))

/** The lives already dealt, each as the colours of its years. */
function Dealt({ lives, shown, back }: { lives: Life[]; shown: number; back: (seed: number) => void }) {
  const longest = Math.max(...lives.map((life) => life.course.well.length))
  return (
    <ol className="you-dealt" aria-label="Lives dealt">
      {lives.slice(-5).map((life) => (
        <li key={life.seed}>
          <button type="button" aria-current={life.seed === shown} onClick={() => back(life.seed)}>
            <span className="you-dealt-head"><span>No. {life.seed.toLocaleString('en-US')}</span><span>{life.stopped !== null && life.born >= life.stopped ? `stops in ${life.stopped}` : `to ${life.last.age}`}</span></span>
            <svg viewBox={`0 0 ${longest} 1`} aria-hidden="true" preserveAspectRatio="none">{gradesAlong({ shares: life.course.well }).map((grade, k) => <rect key={k} x={k} width="1.05" height="1" fill={grades[grade].color} />)}</svg>
            <span className="you-dealt-gist">{life.gist}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}
/** The figures that tell this life something. Air that nearly everyone can breathe from the first year to the last says nothing. */
const keysOf = (life: Life): (keyof Figures)[] => (['income', 'life', 'safe', 'air'] as const).filter((key) => key !== 'air' || [life.first.figures, ...life.moments.map((moment) => moment.figures)].some((figures) => figures.air < 0.9))
type Takes = { /** Those that have no entry, beside the first lines. */ openWars: Cut[]; cuts: Map<number, Cut>; /** All of them, the likeliest to matter first. */ turns: Cut[]; /** What kills the reader, where it can be taken out. */ killer: Cut | null
  /** What each would do, as far as it is known, and whether all of it is. */ asking: string; changes: Map<string, Change>; done: boolean; busy: boolean; /** What was taken out, in words, and the address of the life without it. */ missing: string; address: string; onTake: (cut: Cut) => void }
function Line({ line, keys, life, versions, odds, moved, again, book, onBack, ...takes }: Takes & { /** The way to the history of this future. */ book: ReactNode; line: RefObject<HTMLOListElement | null>; keys: (keyof Figures)[]; life: Life; versions: Version[]; odds: Odds | null; moved: boolean; again: ReactNode; onBack: () => void }) {
  const road = useMemo(() => roadOf({ life: life, dealt: versions[0]?.life ?? null }), [life, versions])
  const { struck, instead, fresh, own: renewed, said: results } = useMemo(() => (versions.length > 1 ? sinceDealt({ versions: versions }) : { struck: [], instead: new Map<Moment, string>(), fresh: new Set<number>(), own: new Set<number>(), said: [] }), [versions])
  // In one year what no longer happens comes first, then what its absence did, then what happens.
  const entries = [...struck.map((moment) => ({ kind: 'struck' as const, year: moment.year, moment: moment })), ...results.map((result) => ({ kind: 'cut' as const, year: Math.min(result.year, life.last.year), result: result })), ...life.moments.map((moment) => ({ kind: 'moment' as const, year: moment.year, moment: moment })), ...life.own.map((own) => ({ kind: 'own' as const, year: own.year, moment: own }))]
    .map((entry, at) => ({ entry: entry, at: at })).sort((a, b) => a.entry.year - b.entry.year || a.at - b.at).map(({ entry }) => entry)
  /** The event that cost this life most: asked for under its last line. */
  const last = versions.at(-1), dealt = versions.length > 1 ? versions[0].life : undefined, marked = markedIn({ road: road }), { killer } = takes
  const other = useAsked({ id: takes.asking, next: last === undefined ? null : nextCut({ cuts: takes.turns, changes: takes.changes, version: last, done: takes.done }), done: takes.done }) ?? null
  /** The entry before this one that has an age of its own. */
  const stepBefore = (k: number): { year: number; age: number } => { const found = entries.slice(0, k).findLast((entry) => entry.kind !== 'cut'); return found?.moment ?? life.first }
  // Somebody whose record stops before their birth has two years and no ages.
  if (life.stopped !== null && life.born >= life.stopped) return (
    <ol className="you-line you-unborn">
      <li className="you-at you-first">
        <div className="you-age"><b>{life.stopped}</b></div>
        <div className="you-said"><p>{life.first.text}</p></div>
      </li>
      {life.born > life.stopped && <li className="you-gap" style={{ '--years': life.born - life.stopped } as CSSProperties} />}
      <li className="you-at you-last">
        <div className="you-age"><b>{life.born > life.stopped ? life.born : ''}</b></div>
        <div className="you-said"><p>{life.last.text}</p>{life.stopped !== null && <p className="grey">{breaksOff}</p>}<p>{again} {book}</p></div>
      </li>
    </ol>
  )
  // Nobody dies as a child on this page: one line says so, and the next future is a press away.
  if (life.last.why === 'dies a child') return <div className="you-told you-short"><p>{life.last.text}</p><p>{again} {book}</p></div>
  const { after } = life
  return (
    <div className="you-told">
      <p className="you-key"><span>One stripe is one year.</span> <span>Its width is what the person in the middle of {life.place} lives on, {dollars(Math.min(...road.income))} to {dollars(road.most)} a day.</span> <span>Its colour is the life score: {grades.map(({ name, color }) => <span key={name} className="held"><i style={{ background: color }} />{name}</span>)}</span>{marked.lasts !== '' && <> <span className="held"><i className="thin" />{marked.lasts}</span></>}{marked.once !== '' && <> <span className="held"><i className="once" />{marked.once}</span></>}{road.was !== null && <> <span>The thin line is how wide it was before.</span></>}</p>
      <ol ref={line} className={moved ? 'you-line dealt' : 'you-line'}>
        <li className="you-at you-first" data-year={life.first.year}>
          <RoadAt road={road} year={life.first.year} />
          <Age age={life.first.age} year={life.first.year} />
          <Income road={road} year={life.first.year} />
          <div className="you-said"><p>{life.first.text}</p>{takes.openWars.length > 0 && <p>{takes.openWars.map((cut, k) => <Fragment key={cut.key}>{k > 0 && ' '}<button type="button" className="act" disabled={takes.busy} onClick={() => takes.onTake(cut)}>End {cut.label} in {cut.year}</button></Fragment>)}</p>}<Ledger figures={life.first.figures} keys={keys} /></div>
        </li>
        {entries.map((entry, k) => {
          if (entry.kind === 'cut') return (
            <li key={`cut ${entry.result.key}`} className="you-at you-without" data-year={entry.year}>
              <RoadAt road={road} year={entry.year} again />
              <div className="you-said" role="status"><span className="grey">{entry.result.label}.</span><b>{entry.result.change.first || unmoved}</b><p>{entry.result.change.rest} {entry.result === results.at(-1) && <button type="button" className="act" disabled={takes.busy} onClick={onBack}>Put it back</button>}</p>{entry.result === results.at(-1) && entry.result.change.first === unmoved && other !== null && <p><button type="button" className="act" disabled={takes.busy} onClick={() => takes.onTake(other.cut)}>{other.question}</button></p>}</div>
            </li>
          )
          if (entry.kind === 'own') return (
            <Fragment key={`own ${entry.year} ${entry.moment.kind}`}>
              <Gap road={road} from={stepBefore(k)} to={entry.moment} quiet="" />
              <li className={`you-at you-own${renewed.has(entry.year) ? ' you-fresh' : ''}`} data-year={entry.year}><RoadAt road={road} year={entry.year} again={entries[k - 1]?.year === entry.year} /><Age age={entry.moment.age} year={entry.year} /><div className="you-said"><p className="you-text">{entry.moment.text}{entry.moment.source !== undefined && <> <a className="act" href={entry.moment.source}>source</a></>}{renewed.has(entry.year) && fresher}</p></div></li>
            </Fragment>
          )
          const { moment } = entry, at = life.moments.indexOf(moment)
          if (entry.kind === 'struck') return (
            <Fragment key={`struck ${moment.year} ${moment.n}`}>
              <Gap road={road} from={stepBefore(k)} to={moment} quiet="" />
              <li className="you-at you-struck" data-year={moment.year}><RoadAt road={road} year={moment.year} again /><Age age={moment.age} year={moment.year} /><div className="you-said"><p><del>{moment.text}</del></p>{instead.has(moment) && <p><ins>{instead.get(moment)}</ins></p>}</div></li>
            </Fragment>
          )
          return <MomentLine key={moment.n} road={road} moment={moment} before={stepBefore(k)} at={at} again={entries.slice(0, k).some((other) => other.year === entry.year && other.kind !== 'cut' && other.kind !== 'struck')} keys={keys} odds={odds} place={life.place} fresh={fresh.has(moment.n)} takes={takes} quiet={at > 0 && life.quiet?.after === life.moments[at - 1].n ? life.quiet.text : ''} />
        })}
        <Gap road={road} from={stepBefore(entries.length)} to={life.last} quiet="" />
        <li className="you-at you-last" data-year={life.last.year}>
          <RoadAt road={road} year={life.last.year} again={entries.at(-1)?.year === life.last.year} />
          <Age age={life.last.age} year={life.last.year} />
          <Income road={road} year={life.last.year} />
          <div className="you-said">{dealt !== undefined && !endsAlike({ was: dealt, now: life }) && <p><del>{dealt.last.close}</del></p>}<p>{life.last.text}{killer !== null && <> <button type="button" className="act" disabled={takes.busy} aria-label={`Take it out: ${killer.label}`} onClick={() => takes.onTake(killer)}>Take it out</button></>}</p>{dealt !== undefined && <p className="you-ages">{agesOf({ was: dealt, now: life }) !== '' && <b>{agesOf({ was: dealt, now: life })}.</b>} <Both versions={versions} missing={takes.missing} address={takes.address} /></p>}{life.stopped !== null && life.last.why === 'the record breaks off' && <p className="grey">{breaksOff}</p>}{life.last.others !== '' && <p className="you-others">{life.last.others}</p>}{other !== null && <p><button type="button" className="go" disabled={takes.busy} onClick={() => takes.onTake(other.cut)}>{other.question}</button></p>}<p>{again}{after === null && <> {book}</>}</p>{after === null && <p className="grey">{credit}</p>}</div>
        </li>
      </ol>
      {after !== null && (
        <section className="you-after" aria-label="What came after">
          <p>{after.text}</p>
          <ol>
            {after.lines.map((entry) => <li key={entry.n}><b>{entry.year}</b><p>{entry.text}{entry.age !== null && <span className="grey"> {after.who === 'friend' ? 'Your friend' : `${after.name[0].toUpperCase()}${after.name.slice(1)}`} was {entry.age}.</span>}</p></li>)}
            <li><b>{after.close.year}</b><p>{after.close.text}</p></li>
          </ol>
          <p>{book}</p>
          <p className="grey">{credit}</p>
        </section>
      )}
    </div>
  )
}
/** Who decides and who tells, as at the foot of the book. */
const credit = 'A simulation decided what happens. A program tells it in sentences by Claude, an AI model.'
const Age = ({ age, year }: { age: number; year: number }) => <div className="you-age"><b>{age}</b><span>{year}</span></div>
const dark = new Set<string>([grades[0].color, grades[4].color])
/** What the band stands for beside an entry, written at its edge: within it where it is wide enough. */
const Income = ({ road, year }: { road: Road; year: number }) => {
  const wide = wideIn({ road: road, year: year })
  return <span className={`you-income${wide > 0.55 ? ' within' : ''}${dark.has(colourIn({ road: road, year: year })) ? ' on-dark' : ''}`} style={{ '--wide': wide } as CSSProperties} aria-hidden="true">{dollars(road.income[Math.min(road.income.length - 1, year - road.first)])}</span>
}
/** The figures that have moved since they were last given. */
function Ledger({ figures, keys }: { figures: Figures; keys: (keyof Figures)[] }) {
  const [asked, setAsked] = useState<keyof Figures | null>(null), base = useContext(Bases)(asked)
  if (keys.length === 0) return null
  return (
    <>
      <ul className="you-ledger">{keys.map((key) => <li key={key} className={key}><button type="button" aria-expanded={asked === key} onClick={() => setAsked(asked === key ? null : key)}><span>{named[key]}</span> {said[key](figures[key])}</button></li>)}</ul>
      {base && <p className="you-base">{base.text} <a className="source" href={base.source.url} rel="noreferrer">{base.source.title}</a></p>}
    </>
  )
}
/** Where a figure of the country on the page comes from, once the engine is here. */
const Bases = createContext<(figure: keyof Figures | null) => Base | null>(() => null)
/** The years between two moments, one tick each, with the round ages marked. */
function Gap({ road, from, to, quiet }: { road: Road; from: { year: number; age: number }; to: { year: number; age: number }; quiet: string }) {
  const years = to.age - from.age
  const tens = Array.from({ length: Math.max(0, years - 1) }, (_, k) => from.age + k + 1).filter((age) => age % 10 === 0)
  return (
    <li className="you-gap" style={{ '--years': years } as CSSProperties} data-since={from.year} data-year={to.year}>
      <RoadBetween road={road} from={from.year} to={to.year} />
      {tens.map((age) => <span key={age} className="you-ten" style={{ '--from': age - from.age } as CSSProperties} aria-hidden="true">{age}</span>)}
      {quiet && <em>{quiet}</em>}
    </li>
  )
}
/** Said beside what was not on the page before something was taken out. */
const fresher = <span className="you-new"> new</span>
function MomentLine({ road, moment, before, at, again, keys, odds, place, quiet, fresh, takes }: { /** Whether an entry of the same year stands above it. */ again: boolean; road: Road; fresh: boolean; takes: Takes; moment: Moment; before: { year: number; age: number }; at: number; keys: (keyof Figures)[]; odds: Odds | null; place: string; quiet: string }) {
  const [open, setOpen] = useState(false)
  const cut = takes.cuts.get(moment.n), change = cut && takes.changes.get(cut.key)
  return (
    <>
      <Gap road={road} from={before} to={moment} quiet={quiet} />
      <li className={`you-at size-${moment.size}${fresh ? ' you-fresh' : ''}`} style={{ '--at': at } as CSSProperties} data-year={moment.year}>
        <RoadAt road={road} year={moment.year} again={again} />
        <Age age={moment.age} year={moment.year} />
        {moment.moved.includes('income') && <Income road={road} year={moment.year} />}
        <div className="you-said">
          <p className="you-text">{moment.text}{fresh && fresher}</p>
          <p>{moment.how && <>{moment.how} </>}{moment.rare && <>{moment.rare} </>}{moment.you && <>{moment.you} </>}{moment.turn && <span className="you-turn">{moment.turn} </span>}<button type="button" className="act" aria-expanded={open} aria-label={`${open ? 'Close' : 'Why'}: ${moment.label}`} onClick={() => setOpen(!open)}>{open ? 'close' : 'why'}</button>{cut && moves(change) && <> <span aria-hidden="true">·</span> <button type="button" className="act" disabled={takes.busy} aria-label={`Take it out: ${moment.label}`} onClick={() => takes.onTake(cut)}>Take it out</button></>}</p>
          <Ledger figures={moment.figures} keys={keys.filter((key) => moment.moved.includes(key))} />
          {open && <Why moment={moment} odds={odds} place={place} idle={change !== undefined && !moves(change)} />}
        </div>
      </li>
    </>
  )
}
/** Why it happened: the earlier events that led to it, or the reason in words, then how often it happens, then the fact of today with its sums. */
function Why({ moment, odds, place, idle }: { moment: Moment; odds: Odds | null; place: string; /** Whether hardly anything changes without it. */ idle: boolean }) {
  const [fact, setFact] = useState<Fact | null>(null)
  useEffect(() => {
    let here = true
    void factBehind({ refs: moment.facts }).then((found) => { if (here) setFact(found) })
    return () => { here = false }
  }, [moment])
  const ever = moment.kind === null ? undefined : odds?.ever[moment.kind]
  const does = odds ? countedIn({ odds: odds }).find((entry) => entry.kind === moment.kind)?.does : null
  return (
    <div className="you-why">
      <h3>In this future</h3>
      {moment.because.length > 0 && <Causes causes={moment.because} />}
      {moment.ground !== '' && <p>{moment.ground}</p>}
      {idle && <p>Without it hardly anything else changes, in this century or in your life.</p>}
      {moment.rate && <p>{moment.rate}</p>}
      {odds && ever && does && <p>{place[0].toUpperCase() + place.slice(1)} {does} by {moment.year} in {ofHundred({ share: readAt({ years: odds.years, values: ever, year: moment.year }) })}.</p>}
      {fact && <>
        <h3>{moment.rate ? 'Where the figure comes from' : 'Today'}</h3>
        <p className={moment.rate ? 'grey' : ''}>{soundOf({ text: fact.today })}{fact.source && <> <a className="source" href={fact.source.url} rel="noreferrer">{fact.source.title}</a></>}</p>
        {fact.precedent && <p className="grey">{fact.precedent.year}. {fact.precedent.what}</p>}
      </>}
    </div>
  )
}
const Causes = ({ causes }: { causes: Cause[] }) => (
  <ul>{causes.map((cause) => <li key={cause.n}><span className="grey">{cause.year}</span> {cause.label}{cause.because.length > 0 && <Causes causes={cause.because} />}</li>)}</ul>
)
