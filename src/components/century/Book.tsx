import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Behind } from './Behind.tsx'
import { BookGlobe, scoreIn, type Spot } from './BookGlobe.tsx'
import { ownEvents, whatIf, type Own } from './consequences.ts'
import { Course } from './Course.tsx'
import { Twice, Worlds, type End } from './Ends.tsx'
import { Cover } from './Cover.tsx'
import { alikeOf, few, glimpseOf, lastOf } from './ends.ts'
import { reelOf, volumeOf, type Opened, type Volume } from './film.ts'
import { Find } from './Find.tsx'
import { homes } from './homes.ts'
import { Mine, type Blanks, type Question } from './Mine.tsx'
import { offersOf } from './offers.ts'
import { apartOf, Outcome } from './Outcome.tsx'
import { handSaid, handsIn, inHands, inkOf, nightBook, saleList, type Ink } from './inks.ts'
import { One } from './One.tsx'
import type { Example } from './opened.ts'
import { bare, marksIn, passagesOf, tellingOf, touched, type Passage } from './passages.ts'
import { Place, type Mention } from './Place.tsx'
import { bookmarkIn, dealt, engineData, keepBookmark, keepOffered, offeredBefore, play, reader, remember, visit, visited, wordData, wordsFor, writtenVolume, type Bookmark, type Reader } from './runtime.ts'
import { Shelf } from './Shelf.tsx'
import { opensWhole, pageOf, readingsOf, spineOf, type ShelfFile, type Written } from './shelf.ts'
import { Sign } from './Sign.tsx'
import { takeOut, type Cut, type Taken } from './taking.ts'
import { anotherOf, beside as besideDay, dateSaid, futureOf, nextOf, waysOf } from './today.ts'
import { keepTold, toldHere, withTelling } from './told.ts'
import { crowd, darkIn, killedOf } from './tolls.ts'
import { still, useReading } from './useReading.ts'
import { namedIn, speakersOf } from './voices.ts'
import { Offer, Opening, Ways } from './Ways.tsx'
import { possible } from './YouAsk.tsx'
import { type Chapter } from '../../model/century/book.ts'
import { joining } from '../../model/century/joins.ts'
import { blank, gradeOf, grades } from '../../model/century/grades.ts'
import { fateFor } from '../../model/century/fate.ts'
import { diesSaid } from '../../model/century/life-death.ts'
import { linesOf } from '../../model/century/lines.ts'
import type { Century } from '../../model/century/setup.ts'
import { capital, inWords, people } from '../../model/century/measure.ts'
import { settled } from '../../model/century/revise.ts'
import { tell, unpack } from '../../model/century/telling.ts'

type Props = {
  /** Whether the page is the front of the section: it then opens on the birth line, above the shelf and the book. */
  front: boolean
  first: Opened
  spots: Record<string, Spot>
  /** Every country and its name as a sentence says it. */
  countries: [string, string][]
  shelf: ShelfFile
  /** The books written by hand. */
  written: Written[]
  /** The histories that take turns as today's future. */
  turns: number[]
  /** One event taken out of one history, on the front page. */
  example: Example | null
}
/** Where the reader stood when an event was taken out: the result opens there. */
type Where = 'top' | 'end' | 'text' | 'life'
type Other = Taken & { where: Where }
type Asked = { seed: number; keys: string[]; who: Reader | null; cover: boolean }
const lifeLink = ({ born, iso3, seed, keys }: { born: number | null; iso3: string; seed: number; keys: string[] }): string => `/century/you/?born=${born ?? 1990}&in=${iso3}&future=${seed}${keys.map((key) => `&without=${encodeURIComponent(key)}`).join('')}`
const phone = (): boolean => window.innerWidth < 900
/** The height of the bar of the site, and of the strip under it into which the globe shrinks on a phone. */
const bar = 48, strip = 60
/** How many passages of its first chapter the folded book of the day shows. */
const foldAfter = 3
export function Book({ front, first, spots, countries, shelf, written, turns, example }: Props) {
  const [{ volume: base, hinges, lucks }, setOpened] = useState<Opened>(first)
  const [other, setOther] = useState<Other | null>(null)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState<{ mark: number; at: string } | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  /** The line that is open in the panel of a country. */
  const [unfolded, setUnfolded] = useState<number | null>(null)
  /** Whether a written history shows only its short reading. Null on the front page until the reader chooses: the book then opens as its length asks (shelf.ts). */
  const [brief, setBrief] = useState<boolean | null>(front ? null : false)
  const [you, setYou] = useState<Reader | null>(null)
  /** Whether the page opens on the birth line, and the globe beside it. */
  const [cover, setCover] = useState(front)
  const [view, setView] = useState<{ year: number; places: string[] }>({ year: 2025, places: [] })
  const [blanks, setBlanks] = useState<Blanks>({ born: null, iso3: null })
  /** Whose life is open on this page. */
  const [who, setWho] = useState<Reader | null>(null)
  /** The century behind the text, run in this browser once a country is picked or the reader has said who they are. */
  const [run, setRun] = useState<Century | null>(null)
  /** What that century holds for the country picked. */
  const [own, setOwn] = useState<Own[] | null>(null)
  /** The last year the tables give the reader, and their age in it. */
  const [until, setUntil] = useState<{ year: number; age: number } | null>(null)
  const [found, setFound] = useState<string | null>(null)
  /** Where the reader was in this history the last time. */
  const [bookmark, setBookmark] = useState<Bookmark | null>(null)
  /** Today's future on the first page, once the page knows the reader's calendar. */
  const [today, setToday] = useState<{ seed: number; date: string } | null>(null)
  /** Whether the globe of the first screen shows the film, and not the year and the country it was asked for. */
  const [touring, setTouring] = useState(true)
  /** On the first page the book of the day stands folded after its first pages, with the other books under it, until somebody reads on. */
  const [whole, setWhole] = useState(!front)
  /** On a phone: whether the globe has gone out of the window, and whether the strip that stands for it has been touched. */
  const [away, setAway] = useState(false)
  const [grown, setGrown] = useState(false)
  const text = useRef<HTMLDivElement>(null), beside = useRef<HTMLElement>(null), room = useRef<HTMLDivElement>(null)
  const turn = useRef(0)
  /** What to do with the window once the text has changed. */
  const after = useRef<(() => void) | null>(null)
  /** The same, for a change that the way back in the browser brings. */
  const back = useRef<(() => void) | null>(null)
  const folded = cover && !whole
  /** The same for what waits until the text has changed. */
  const closed = useRef(folded)
  useLayoutEffect(() => { closed.current = folded }, [folded])
  const shown = (other ?? base).data, { tolls, film, cores, struck } = other ?? base
  /** The passage under the reader's eye, or null while the year is one they asked for by hand. */
  const [reading, setReading] = useState<string | null>(null)
  const seed = base.data.book.seed, home = homes[seed] ?? null
  const reel = useMemo(() => {
    const start = home ? ['home'] : (film.find((beat) => beat.heavy) ?? film[0])?.places.slice(0, 1) ?? []
    return reelOf({ beats: film, home: start, stops: shown.stops })
  }, [film, home, shown])
  // The passage the reader stays at for a while is kept, for the next visit.
  const staying = useRef(0)
  const onPassage = (element: HTMLElement): void => {
    window.clearTimeout(staying.current)
    // Whoever scrolls past the folded book has not read it.
    if (folded) return
    if (cover) { visit({ seed: seed }); keepTold({ book: base.data.book }) }
    setReading(element.dataset.id ?? '')
    const id = element.dataset.id, ended = element.classList.contains('last') || element.tagName === 'FOOTER'
    if (other !== null || (id === undefined && !ended)) return
    staying.current = window.setTimeout(() => {
      const at = ended ? null : { id: id!, year: Number(element.dataset.year) }
      keepBookmark({ seed: seed, at: at })
      setBookmark(at)
    }, 1500)
  }
  const { year, places, film: playing, beat, toggle, leave, drag: pull, goTo: turnTo, reveal, hold } = useReading({ text: text, reel: reel, onPassage: onPassage })
  const drag = useCallback((asked: Parameters<typeof pull>[0]): void => { setReading(null); pull(asked) }, [pull]), goTo = useCallback((asked: Parameters<typeof turnTo>[0]): void => { setReading(null); turnTo(asked) }, [turnTo])
  const shades = useMemo(() => ({ base: unpack({ text: base.data.shades }), other: other ? { was: unpack({ text: other.before.shades }), now: unpack({ text: other.data.shades }) } : null }), [base, other])
  const names = useMemo(() => Object.fromEntries(countries.map(([iso3, name]) => [iso3, name])), [countries])
  const chapters = useMemo(() => shown.book.chapters.map((chapter) => ({ chapter: chapter, passages: passagesOf({ chapter: chapter, notes: shown.notes }) })), [shown])
  const passages = useMemo(() => chapters.flatMap((entry) => entry.passages), [chapters])
  /** What a history told by the program has no passage for, a line to each place and kind (rest.ts). */
  const besides = useMemo(() => shown.book.chapters.flatMap((chapter) => (chapter.set ? chapter.elsewhere : [])), [shown])
  /** The passages of the short reading, or null while the whole history is on the page. */
  const about = written.find((entry) => entry.seed === seed), cropped = brief ?? (about !== undefined && !opensWhole(about))
  const kept = useMemo(() => (cropped && other === null && shown.book.short ? new Set(shown.book.short) : null), [cropped, other, shown])
  const cited = useMemo(() => {
    const { title, opening, closing } = shown.book, stands = (id: string): boolean => kept === null || kept.has(id)
    const read = (all: boolean): number[] => [title, opening, ...chapters.flatMap(({ chapter, passages: own }) => [chapter.title, chapter.inWhich, ...own.filter((passage) => all || stands(passage.id)).map((passage) => passage.content)]), ...closing.filter((_, k) => all || stands(`end-${k}`)), ...besides].flatMap(marksIn)
    return { all: new Set(read(true)), here: [...new Set(read(false))] }
  }, [shown, chapters, kept, besides])
  /** The numbers of the notes, in the order in which they are read. */
  const numbers = useMemo(() => new Map(cited.here.filter((mark) => shown.notes[mark] !== undefined).map((mark, at) => [mark, at + 1])), [cited, shown])
  const cuts = useMemo(() => other?.cuts ?? [], [other]), keys = useMemo(() => cuts.map((cut) => cut.key), [cuts]), last = cuts.at(-1)
  const spine = useMemo(() => ({ ...spineOf(other ?? base), title: base.data.book.title }), [base, other])
  const byHand = base.data.book.author === 'claude'

  /** The address of a history, less what was taken out of it. On the front page it also names the life that is open. */
  const addressOf = useCallback(({ seed: asked, keys: gone, who: person, cover: covers }: Asked): string => {
    const own = person === null || !covers ? [] : [['born', String(person.born)], ['in', person.iso3]]
    const page = !covers && written.some((entry) => entry.seed === asked) ? pageOf(asked) : '/century/'
    const query = new URLSearchParams([...own, ...(page === '/century/' && (!covers || own.length > 0) ? [['future', String(asked)]] : []), ...gone.map((key) => ['without', key])]).toString()
    return withTelling({ address: query === '' ? page : `${page}?${query}`, seed: asked })
  }, [written])
  /** Another history, or this one without some of its events. */
  const deal = useCallback(async ({ seed: asked, keys: gone, where, at, ready, address: plain, step = false, code = null }: {
    /** How the program tells it, where an address says so (told.ts). */ code?: string | null
    seed: number; keys: string[]; where: Where
    /** The passage the reader took the last event out of. */ at?: string
    /** Called just before the text changes. */ ready?: () => void
    /** The address it is found at from now on, and whether that is a new step in the browser's history. */ address?: string; step?: boolean
  }): Promise<void> => {
    const mine = ++turn.current
    setBusy(true)
    const found: Opened = asked === first.volume.data.book.seed ? first : written.some((entry) => entry.seed === asked) ? await writtenVolume({ seed: asked }) : await (async () => {
      const century = await play({ seed: asked }), { book, words } = await toldHere({ century: century, words: await wordData(), wordsFor: wordsFor, code: code })
      const data = tell({ century: century, words: words, book: book })
      return { volume: volumeOf({ run: century, data: data, words: words }), hinges: [], lucks: {} }
    })()
    const whole = found.volume
    const next = gone.length === 0 ? null : await takeOut({ whole: whole, keys: gone, at: at })
    if (mine !== turn.current) return
    ready?.()
    setOpened(found)
    setOther(next && { ...next, where: where })
    if (next !== null) setBrief(false)
    setOpen(null)
    setBusy(false)
    document.documentElement.classList.remove('century-waits')
    const here = `${window.location.pathname}${window.location.search}`, address = withTelling({ address: plain ?? here, seed: asked })
    if (plain === undefined && address === here) return
    // The step that is left keeps the place on its page, for the way back.
    if (step) { window.history.replaceState({ ...(window.history.state as object | null), scroll: window.scrollY }, ''); window.history.pushState({ cut: next !== null }, '', address) } else window.history.replaceState(plain === undefined ? window.history.state : null, '', `${address}${plain === undefined ? window.location.hash : ''}`)
  }, [first, written])

  // The address can ask for any future, with or without some events, and for a life in it. The way back in the browser returns to the one before.
  useEffect(() => {
    const read = ({ scroll }: { scroll: number | null }): void => {
      const date = new Date(), own = front ? futureOf({ turns: turns, date: date }) : first.volume.data.book.seed
      if (front) setToday({ seed: own, date: dateSaid({ date: date }) })
      const asked = new URLSearchParams(window.location.search), born = Number(asked.get('born')), iso3 = asked.get('in') ?? ''
      const place = countries.some(([id]) => id === iso3) ? iso3 : null, names = asked.has('born') || asked.has('in'), person = possible(born) && place !== null ? { born: born, iso3: place } : null
      const wanted = Number(asked.get('future') ?? own), gone = asked.getAll('without'), ready = back.current
      if (!front) setBrief(asked.has('short') && gone.length === 0)
      /** The link of the example opens on the passage that is struck out. */
      const struck = gone.length > 0 && person === null && window.location.hash === '#struck'
      /** The link of the two last pages opens on them. */
      const twice = gone.length > 0 && person === null && window.location.hash === '#twice'
      back.current = null
      // A shared history without one of its events opens on the change, not on the cover.
      const covers = front && window.location.pathname.replace(/\/$/, '') === '/century' && (names || (!asked.has('future') && (gone.length === 0 || scroll !== null)))
      setCover(covers)
      setWho(covers ? person : null)
      if (names) setBlanks({ born: possible(born) ? born : null, iso3: place })
      document.documentElement.classList.toggle('century-direct', front && !covers)
      if (!Number.isInteger(wanted) || wanted < 1) { document.documentElement.classList.remove('century-waits'); return }
      if (asked.has('future') && !names && written.some((entry) => entry.seed === wanted) && window.location.pathname !== pageOf(wanted)) { window.location.replace(addressOf({ seed: wanted, keys: gone, who: null, cover: false })); return }
      if (scroll === null && wanted === first.volume.data.book.seed && gone.length === 0) return
      void deal({ seed: wanted, keys: gone, code: asked.get('telling'), where: person !== null ? 'life' : struck ? 'text' : twice ? 'end' : 'top', ready: () => {
        if (ready) ready()
        else if (twice && !scroll) after.current = () => { (text.current?.querySelector('.twice') ?? text.current?.querySelector('.outcome'))?.scrollIntoView({ block: 'start', behavior: 'instant' }); hold() }
        else if (struck && !scroll) after.current = () => { const told = text.current?.querySelector('.outcome')?.closest('.left')?.previousElementSibling; if (told) window.scrollBy({ top: told.getBoundingClientRect().top - (phone() ? covered() + 14 : window.innerHeight * 0.2), behavior: 'instant' }); hold() }
        else if (scroll !== null) after.current = () => { window.scrollTo({ top: scroll, behavior: 'instant' }) }
      } })
    }
    read({ scroll: null })
    const turned = (event: PopStateEvent): void => read({ scroll: Number((event.state as { scroll?: number } | null)?.scroll ?? 0) })
    window.addEventListener('popstate', turned)
    return () => window.removeEventListener('popstate', turned)
  }, [addressOf, countries, deal, first, front, hold, turns, written])
  useEffect(() => {
    // On the first page a history counts as opened once somebody comes to its text, or to a life in it.
    if (!cover || who !== null) { visit({ seed: seed }); keepTold({ book: base.data.book }) }
    setBookmark(bookmarkIn({ seed: seed }))
    return () => window.clearTimeout(staying.current)
  }, [seed, cover, who])

  // Who is reading, kept in this browser.
  useEffect(() => {
    const read = (): void => {
      const known = reader()
      setYou(known)
      if (known !== null) { setBlanks((now) => (now.born === null && now.iso3 === null ? known : now)); setView((now) => (now.places.length === 0 ? { ...now, places: [known.iso3] } : now)) }
    }
    read()
    window.addEventListener('century-reader', read)
    return () => window.removeEventListener('century-reader', read)
  }, [])
  const wanted = you !== null || picked !== null
  useEffect(() => {
    setRun(null)
    if (!wanted) return
    let here = true
    void play({ seed: seed, removed: keys }).then((century) => { if (here) setRun(century) })
    return () => { here = false }
  }, [wanted, seed, keys])
  useEffect(() => {
    if (you === null || run === null) return
    let here = true
    void engineData().then((setup) => {
      const { age } = fateFor({ who: you, century: run, setup: setup })
      if (here) setUntil({ year: you.born + age, age: age })
    })
    return () => { here = false }
  }, [you, run])
  useEffect(() => {
    setOwn(null)
    setUnfolded(null)
    if (picked === null || run === null) return
    let here = true
    void wordData().then((words) => { if (here) setOwn(ownEvents({ run: run, iso3: picked, words: words })) })
    return () => { here = false }
  }, [picked, run])

  // Once the text has changed, the window goes where the reader is.
  useLayoutEffect(() => {
    const settle = after.current
    after.current = null
    settle?.()
  }, [base, other, brief, whole])
  // Another history begins where it is told, in the first year.
  const begun = useRef(seed)
  useEffect(() => {
    if (begun.current === seed) return
    begun.current = seed
    if (other === null) goTo({ year: reel[0].year, places: reel[0].places })
  }, [seed, other, reel, goTo])
  const elementOf = (id: string): HTMLElement | null => text.current?.querySelector<HTMLElement>(`[data-id="${id}"]`) ?? null
  /** What stands where an event was taken out: the passage that told it, struck or not, above the result. */
  const leftOf = (id: string): HTMLElement | null => elementOf(`was-${id}`) ?? elementOf(id)
  /** The lower edge of what covers the text: on a phone the globe stands over it. */
  const covered = (): number => (phone() ? bar + (beside.current?.classList.contains('tiny') ? strip : (beside.current?.offsetHeight ?? strip)) : 64)

  /** Whether civilisation ends in one of the two histories. Beside an empty world every country has changed, and only the ends of the two say anything. */
  const ends = other !== null && (other.before.stops !== null || other.data.stops !== null)
  const apart = useMemo(() => (shades.other && other ? apartOf({ ids: base.data.ids, base: shades.other.was, other: shades.other.now, from: ends ? 2100 : other.cuts[other.cuts.length - 1].year }) : null), [shades, base, other, ends])
  // The globe turns to the year in which the two histories lie furthest apart, and to the country that changed the most. Where hardly any did, it turns to the first thing that the text tells otherwise.
  useEffect(() => {
    if (other === null || apart === null) return
    if (ends) { const cut = other.cuts[other.cuts.length - 1]; goTo({ year: cut.year, places: Object.values(other.before.notes).find((note) => note.key === cut.key)?.places.slice(0, 2) ?? [] }); return }
    const most = apart.moved.reduce((best, moved, i) => (apart.here[i] !== apart.there[i] && (best < 0 || moved > apart.moved[best]) ? i : best), -1)
    const told = other.consequences.named[0]
    if (apart.count < few) { const cut = other.cuts[other.cuts.length - 1]; goTo(told ? { year: told.year, places: told.places } : { year: cut.year, places: Object.values(other.before.notes).find((note) => note.key === cut.key)?.places.slice(0, 2) ?? [] }); return }
    goTo({ year: apart.year, places: most < 0 ? [] : [base.data.ids[most]] })
  }, [other, apart, ends, base, goTo])
  const outlined = useMemo(() => {
    if (!shades.other) return undefined
    const row = (year - 2025) * base.data.ids.length, there = shades.other.now
    const changed = base.data.ids.filter((_, i) => gradeOf({ share: scoreIn(shades.base[row + i]) / 100 }) !== gradeOf({ share: scoreIn(there[row + i]) / 100 }))
    return changed.length > base.data.ids.length / 3 ? undefined : changed.flatMap((iso3) => (spots[iso3] ? [spots[iso3].numeric] : []))
  }, [shades, year, base, spots])

  const take = ({ cut, where, at }: { cut: Cut; where: Where; at?: string }): void => {
    const next = [...keys, cut.key]
    if (where !== 'life') setWhole(true)
    void deal({ seed: seed, keys: next, where: where, at: at, step: true, address: addressOf({ seed: seed, keys: next, who: who, cover: cover }), ready: () => {
      const from = at === undefined ? undefined : elementOf(at)?.querySelector('p')?.getBoundingClientRect().bottom
      setPicked(null)
      // In a life the result stands in the place of the button: nothing has to move.
      after.current = where === 'life' ? null : () => {
        // At the end of a book the two last pages come before the panel.
        const panel = (where === 'end' ? text.current?.querySelector('.twice') : null) ?? text.current?.querySelector('.outcome')
        if (!panel) return
        const wish = phone() ? covered() + 14 : Math.min(window.innerHeight * 0.3, Math.max(120, from ?? 120))
        window.scrollBy({ top: panel.getBoundingClientRect().top - wish, behavior: 'instant' })
        hold()
      }
    } })
  }
  /** Puts the last event back, or all of them. */
  const putBack = ({ all = false, still: stays = false }: { all?: boolean; /** Whether the window stays where it is. */ still?: boolean } = {}): void => {
    const id = other?.where === 'text' ? other.from : null
    const ready = (): void => {
      if (stays) { after.current = null; return }
      const top = (id === null ? text.current?.querySelector(other?.where === 'end' ? '.twice, .outcome' : '.outcome') : leftOf(id))?.getBoundingClientRect().top ?? 0
      after.current = () => {
        const element = id === null ? (other?.where === 'end' ? text.current?.querySelector('.finale') : null) : elementOf(id)
        if (element) window.scrollBy({ top: element.getBoundingClientRect().top - top, behavior: 'instant' })
        if (element instanceof HTMLElement) goTo({ year: Number(element.dataset.year ?? base.data.stops ?? 2100), places: element.dataset.places?.split(' ').filter(Boolean) ?? [] })
      }
    }
    const left = all ? [] : keys.slice(0, -1)
    if (!all && (window.history.state as { cut?: boolean } | null)?.cut) { back.current = ready; window.history.back() } else void deal({ seed: seed, keys: left, where: other?.where === 'life' ? 'life' : 'top', address: addressOf({ seed: seed, keys: left, who: who, cover: cover }), ready: ready })
  }
  /** The start of the book, below the shelf on the front page. */
  const toBook = (): void => { const top = document.querySelector('.century-book')?.getBoundingClientRect().top ?? 0; window.scrollBy({ top: top - (phone() ? 0 : 72), behavior: still() ? 'instant' : 'smooth' }) }
  const openBook = (next: number): void => {
    if (next === seed && other === null) { if (cover) toBook(); else window.scrollTo({ top: 0, behavior: still() ? 'instant' : 'smooth' }); return }
    const hand = written.find((entry) => entry.seed === next)
    if (hand) { window.location.assign(readingsOf(hand)[0].href); return }
    void deal({ seed: next, keys: [], where: 'top', step: true, address: addressOf({ seed: next, keys: [], who: null, cover: false }), ready: () => { setPicked(null); setCover(false); setWho(null); after.current = () => { window.scrollTo({ top: 0, behavior: 'instant' }) } } })
  }
  /** Another future: a history written in full that this browser has not opened, as long as there is one, and then one at random. */
  const another = (): void => { const all = written.map((entry) => entry.seed); openBook(anotherOf({ written: all, seed: seed, opened: visited(), deal: () => dealt({ futures: shelf.futures, written: all }) })) }

  const readLife = (person: Reader): void => {
    remember(person)
    setWho(person)
    window.history.replaceState(window.history.state, '', addressOf({ seed: seed, keys: keys, who: person, cover: cover }))
  }
  /** The same life in another future. The book on the page goes with it. */
  const anotherLife = (): void => {
    const next = dealt({ futures: shelf.futures, written: written.map((entry) => entry.seed) })
    void deal({ seed: next, keys: [], where: 'life', step: true, address: addressOf({ seed: next, keys: [], who: who, cover: cover }), ready: () => setPicked(null) })
  }
  const show = ({ mark, at }: { mark: number; at: string }): void => {
    const note = shown.notes[mark]
    if (!note) return
    setOpen(open?.mark === mark && open.at === at ? null : { mark: mark, at: at })
    // The globe turns to where the note happens. The card of a country that has no part in it closes.
    if (note.places.length > 0) setPicked((now) => (now !== null && note.places.includes(now) ? now : null))
    goTo({ year: note.year, places: note.places.slice(0, 2) })
  }
  // An opened note is brought wholly into the window, also when the fact in it arrives a moment later.
  useEffect(() => {
    const note = open === null ? null : text.current?.querySelector('.behind')
    if (!note) return
    const lift = (): void => {
      const box = note.getBoundingClientRect(), by = Math.min(box.bottom - window.innerHeight + 20, box.top - covered() - 90)
      if (by > 0) { hold(); window.scrollBy({ top: by, behavior: still() ? 'instant' : 'smooth' }) }
    }
    const watch = new ResizeObserver(lift)
    watch.observe(note)
    const end = window.setTimeout(() => watch.disconnect(), 1500)
    return () => { watch.disconnect(); window.clearTimeout(end) }
  }, [open, hold])
  /** Unfolds the book of the day on the first page. */
  const unfold = (then: (() => void) | null = null): void => { after.current = then; setWhole(true) }
  /** The short reading or the whole history. The page of a written history keeps the choice in its address. */
  const readIn = ({ short, then = null }: { short: boolean; then?: (() => void) | null }): void => {
    after.current = then
    setWhole(true)
    setBrief(short)
    setOpen(null)
    if (!front && about) window.history.replaceState(window.history.state, '', readingsOf(about).find((entry) => entry.short === short)!.href)
  }
  const toPassage = ({ id, year: asked, places: at }: { id: string; year: number; places: string[] }): void => {
    const element = elementOf(id)
    if (!element) {
      if (closed.current) { unfold(() => toPassage({ id: id, year: asked, places: at })); return }
      // The short reading leaves it out: the whole history opens there.
      if (kept !== null && passages.some((passage) => passage.id === id)) readIn({ short: false, then: () => toPassage({ id: id, year: asked, places: at }) })
      return
    }
    reveal({ element: element, year: asked, places: at })
    setReading(id)
    setFound(id)
    window.setTimeout(() => setFound((now) => (now === id ? null : now)), 2600)
  }
  /** The events to take out, at the end of the book. */
  const toOffers = (): void => { if (closed.current) { unfold(toOffers); return } const list = text.current?.querySelector<HTMLElement>('.finale'); if (list) reveal({ element: list, year: shown.stops ?? 2100, places: [] }) }
  /** The places the text speaks of in a year. */
  const scenesIn = (asked: number): string[] => shown.scenes.find((scene) => scene.year === asked)?.places.slice(0, 2) ?? []
  const readYear = (asked: number): void => {
    // The folded book has nothing to go to: the globe alone shows the year.
    if (folded) return
    const nearest = passages.filter((passage) => passage.kind !== 'decade' && (kept === null || kept.has(passage.id))).reduce<Passage | null>((best, passage) => (best === null || Math.abs(passage.year - asked) < Math.abs(best.year - asked) ? passage : best), null)
    if (nearest) toPassage({ id: nearest.id, year: asked, places: nearest.places.length > 0 ? nearest.places : scenesIn(asked) })
  }
  // The arrows move through the years from anywhere on the page, except where they mean something else.
  useEffect(() => {
    const key = (event: globalThis.KeyboardEvent): void => {
      if (event.key === 'Escape') { setPicked(null); setOpen(null) }
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
      if (event.target instanceof HTMLElement && event.target.closest('input, select, textarea, [role="slider"], [contenteditable]')) return
      drag({ year: Math.min(2100, Math.max(2025, year + (event.key === 'ArrowRight' ? 1 : -1))) })
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [drag, year])
  // On a phone the globe scrolls away with the page, and a strip under the bar of the site stands for it while one reads. The room it leaves keeps its height.
  useEffect(() => {
    const look = (): void => {
      // On the first page other things follow the book: the strip goes with it.
      const box = room.current, gone = phone() && box !== null && box.getBoundingClientRect().bottom < bar + strip && (box.parentElement?.getBoundingClientRect().bottom ?? 0) > bar + strip
      if (gone && box.style.minHeight === '') box.style.minHeight = `${beside.current?.offsetHeight ?? 0}px`
      setAway(gone)
    }
    const resized = (): void => { if (room.current) room.current.style.minHeight = ''; look() }
    /** Whoever scrolls the text goes on reading. */
    const reads = (event: Event): void => { if (!(event.target instanceof Node && beside.current?.contains(event.target))) setGrown(false) }
    look()
    window.addEventListener('scroll', look, { passive: true })
    window.addEventListener('resize', resized)
    window.addEventListener('touchmove', reads, { passive: true })
    window.addEventListener('wheel', reads, { passive: true })
    return () => { window.removeEventListener('scroll', look); window.removeEventListener('resize', resized); window.removeEventListener('touchmove', reads); window.removeEventListener('wheel', reads) }
  }, [])

  /** The passage that tells the event on the globe while the film runs. The text stays where it is: a press on the line under the globe goes there. */
  const filmed = useMemo(() => (beat === null ? undefined : tellingOf({ passages: passages, n: beat.n, year: beat.year })), [beat, passages])
  useEffect(() => {
    if (filmed === undefined) return
    setFound(filmed.id)
    return () => setFound((now) => (now === filmed.id ? null : now))
  }, [filmed])

  /** The number of a note, and the last word before it: the two stay on one line. */
  const numbered = ({ part, at }: { part: string; at: string }): ReactNode => part.split(/(\{\d+\})/).map((piece, k) => {
    const mark = /^\{(\d+)\}$/.exec(piece)
    if (!mark) return <Fragment key={k}>{piece}</Fragment>
    const id = Number(mark[1]), note = shown.notes[id]
    return note ? <button key={k} type="button" className="mark" aria-expanded={open?.mark === id && open.at === at} aria-label={`Behind this: ${note.label}, ${note.year}`} onClick={() => show({ mark: id, at: at })}>{numbers.get(id)}</button> : null
  })
  // The other notes after the same word may go on to the next line: thirteen of them are wider than a phone.
  const line = ({ content, at }: { content: string; at: string }): ReactNode => content.split(/(\S*?\{\d+\})/).map((part, k, all) => <Fragment key={k}>{k % 2 === 1 ? <span className={`held${all[k + 1] === '' && all[k + 2]?.startsWith('{') ? ' more' : ''}`}>{numbered({ part: part, at: at })}</span> : part.replace(/([”’]) (?=[“‘])/g, '$1\u2002')}</Fragment>)
  /** A text with its notes, what no longer holds struck out and what stands in its place. */
  const rich = ({ content, at }: { content: string; at: string }): ReactNode => content.replace(/\{~\d+\}/g, '').split(/(\[-[^]*?-\]|\[\+[^]*?\+\])/).map((part, k) => (part.startsWith('[-') ? <del key={k}>{part.slice(2, -2)}</del> : part.startsWith('[+') ? <ins key={k}>{part.slice(2, -2)}</ins> : <Fragment key={k}>{line({ content: part, at: at })}</Fragment>))
  /** A book in several hands (inks.ts): each entry in the ink of its hand, and another where another hand breaks in. */
  const inked = inHands({ seed: seed }), speakers = useMemo(() => speakersOf({ book: base.data.book }), [base])
  const penned = ({ content, at }: { content: string; at: string }): ReactNode => {
    let hand: Ink | null = null
    const lines = linesOf({ content: content }), names = namedIn({ lines: lines, speakers: speakers })
    const all = lines.map(({ voice, text: words }) => {
      if (!inked) return { voice: voice, said: rich({ content: words, at: at }) }
      const parts = handsIn({ seed: seed, content: words, from: seed === nightBook ? hand : voice === 'other' ? 'blue' : null })
      hand = parts[parts.length - 1]?.ink ?? null
      return { voice: voice, said: parts.map(({ ink, text: own }, k) => (ink === null ? <Fragment key={k}>{rich({ content: own, at: at })}</Fragment> : <span key={k} className={`ink ${ink}`}>{rich({ content: own, at: at })}</span>)) }
    })
    // A passage of one line is a paragraph. Of several, each stands by itself: the head of a letter, its lines, and whoever answers.
    return all.length < 2 ? all[0]?.said : all.map(({ voice, said }, k) => <span key={k} className={`line ${voice}`}>{names[k] && <span className="who">{names[k]}</span>}{said}</span>)
  }
  const alive = (asked: number): boolean => you !== null && until !== null && asked >= you.born && asked <= until.year
  const inkIn = (passage: Passage): Ink | null => (inked && passage.fate !== 'added' ? inkOf({ seed: seed, content: passage.content, year: passage.year }) : null)
  /** The margin of a passage: the year, the event with its number and where it happens, how old the reader is, and in a book of several hands whose words they are. A machine is at work everywhere, whichever country came first. */
  const margin = (passage: Passage): ReactNode => {
    const ink = inkIn(passage), signed = inked && passage.fate !== 'added', year = passage.dated || seed === nightBook, mark = marksIn(passage.content)[0], note = shown.notes[mark], number = numbers.get(mark)
    const where = note === undefined || note.type === 'ai' || note.type === 'ruin' ? [] : passage.places.filter((iso3) => spots[iso3])
    return (year || signed) && <span className="when">{year && passage.shown}{year && where.map((iso3, k) => <span key={iso3} title={note?.label}>{k === 0 && number !== undefined && <i>{number}</i>}{spots[iso3].name}</span>)}{year && you && alive(passage.shown) && <span className="aged">at {passage.shown - you.born}</span>}{signed && <span className={`ink ${ink ?? ''}`}>{handSaid({ seed: seed, ink: ink })}</span>}</span>
  }
  const touches = (content: string): boolean => you !== null && marksIn(content).some((mark) => shown.notes[mark]?.places.includes(you.iso3))
  /** The sentences of the history before an event was taken out, to show which are new. */
  const known = useMemo(() => (other && !byHand ? new Set(base.data.book.chapters.flatMap((chapter) => [...chapter.paragraphs, ...chapter.elsewhere]).map(bare)) : null), [base, other, byHand])
  /** Whether a passage reads differently now. One from before the event only fills the room it left in the book. */
  const since = Math.min(...cuts.map((cut) => cut.year))
  const isNew = (passage: Passage): boolean => other !== null && passage.year >= since && (known !== null
    ? passage.kind !== 'decade' && !known.has(bare(passage.content))
    : passage.fate === 'added' || passage.fate === 'written' || (passage.fate === 'gone' ? !cuts.some((cut) => cut.year === passage.year) : touched(passage.content)))
  /** The events to take out of this history, those that change it most first. */
  const offered = useMemo(() => (other !== null ? [] : offersOf({ volume: base, hinges: hinges, passages: passages })), [other, base, hinges, passages])
  const marked = offered.filter((entry) => entry.first || entry.ending)
  const firstNew = passages.slice(other?.where === 'text' ? passages.findIndex((passage) => passage.id === other.from) + 1 : 0).find((passage) => passage.year >= (last?.year ?? 0) && isNew(passage))
  const behind = (id: string): ReactNode => {
    const note = open?.at === id ? shown.notes[open.mark] : undefined
    // The result opens under the passage. A title, the opening and the closing page have none of their own: it opens where the text tells the event, or at the end.
    const own = passages.some((passage) => passage.id === id)
    return note && <Behind note={note} notes={shown.notes} names={names} cores={(other ?? base).cores} busy={busy} ending={other === null && shown.book.endings?.[note.n] !== undefined} onCut={(cut) => take({ cut: { key: cut.key, label: cut.label, year: cut.year }, where: /^(end|else)-/.test(id) ? 'end' : 'text', at: own ? id : undefined })} />
  }
  /** Whether the program tells a part of a book that is written in full, since an event was taken out. */
  const mixed = byHand && (passages.some((passage) => passage.fate === 'added') || shown.book.ends?.includes('added') === true)
  const closes = bare(base.data.book.closing.join()) !== bare(shown.book.closing.join())
  /** Who decides and who writes, the same at the head and at the foot. */
  const credit = byHand ? 'A simulation decided what happens. Claude, an AI model, wrote it down.' : 'A simulation decided what happens. A program tells it in sentences by Claude, an AI model.'
  /** The last page its author wrote for a century without the one event that is out. It stands beside the old one, and both are read whole. */
  const alone = other !== null && cuts.length === 1 && closes && byHand && (shown.book.ends ?? []).every((fate) => fate === null) && Object.keys(base.data.book.endings ?? {}).some((n) => base.data.notes[n]?.key === cuts[0].key)
  /** The world at the two ends of this history, or in 2100 as it was and without what was taken out. */
  const atEnds = useMemo((): [End, End] => (other !== null && shades.other !== null
    ? [{ volume: base, shades: shades.base, year: 2100, head: '2100 as it was' }, { volume: other, shades: shades.other.now, year: 2100, head: '2100 without it' }]
    : [{ volume: base, shades: shades.base, year: 2025, head: '2025' }, { volume: base, shades: shades.base, year: 2100, head: '2100' }]), [base, other, shades])
  /** The world of 2100 in a line, where the event hardly changed it. */
  const alike = useMemo(() => (alone ? alikeOf({ was: atEnds[0], now: atEnds[1] }) : null), [alone, atEnds])
  const twice = !alone ? null : (
    <Twice speakers={speakers} alike={alike} ends={atEnds} spots={spots} was={base.data.book.closing} now={shown.book.closing} label={cuts[0].label} year={cuts[0].year} tint={(content) => (inked ? `ink ${inkOf({ seed: seed, content: content, year: shown.stops ?? 2100 }) ?? ''}` : '')}>
      <CopyLink text="Copy the link to this page" address={`${addressOf({ seed: seed, keys: keys, who: null, cover: false })}#twice`} />
      <button type="button" className="act" onClick={() => putBack()}>Put it back</button>
    </Twice>
  )
  /** At the end of the book the two last pages stand above the panel, which does not say their last words again. */
  const above = alone && other.where === 'end'
  /** What the first glance shows of the two pages: the stretches their author chose, and else their last words. */
  const glimpsed = useMemo(() => {
    if (!alone) return null
    const cues = base.data.book.glimpses ?? {}, n = Object.keys(base.data.book.endings ?? {}).find((mark) => base.data.notes[Number(mark)]?.key === cuts[0].key) ?? ''
    const was = glimpseOf({ page: base.data.book.closing, cues: cues.own ?? [] }), now = glimpseOf({ page: shown.book.closing, cues: cues[n] ?? [] })
    return was?.length && now?.length ? { was: was, now: now } : lastOf({ was: base.data.book.closing, now: shown.book.closing })
  }, [alone, base, shown, cuts])
  const outcome = other && apart && <Outcome seed={seed} speakers={speakers} lucks={lucks} cuts={other.cuts} ledger={other.ledger} nearby={other.nearby} last={alone && !above ? glimpsed : null} alike={above ? null : alike} base={other.before} other={other.data} consequences={other.consequences} apart={apart} spots={spots} first={firstNew?.year ?? null} onTold={(told) => toPassage({ id: told.at, year: told.year, places: told.places })}
    onFirst={() => { if (firstNew) toPassage({ id: firstNew.id, year: firstNew.year, places: firstNew.places }) }} onEnding={closes && !above ? () => { const end = text.current?.querySelector<HTMLElement>('.twice, .last .anew'); if (end) reveal({ element: end, year: shown.stops ?? 2100, places: [] }) } : null} onBack={above ? null : () => putBack()} onAll={cuts.length > 1 ? () => putBack({ all: true }) : null} />
  const without = (title: boolean): ReactNode => <div className="left">{title && <p className="without">Without {cuts.map((cut, k) => <Fragment key={cut.key}>{k > 0 && (k === cuts.length - 1 ? ' and ' : ', ')}“{cut.label}”, {cut.year}</Fragment>)}</p>}{outcome}</div>
  const told = (passage: Passage): ReactNode => (
    <Fragment key={passage.id}>
      <div data-id={passage.id} data-year={passage.shown} data-places={passage.places.join(' ')} className={`told ${passage.kind}${touches(passage.content) ? ' home' : ''}${isNew(passage) && passage.fate !== 'gone' ? ' anew' : ''}${passage.fate === 'gone' ? ' struck' : ''}${passage.fate === 'added' ? ' hand' : ''}${found === passage.id ? ' found' : ''}`}>
        {margin(passage)}
        <p className={`${passage.fate === 'gone' && passage.id !== other?.from ? 'short' : ''}${inked ? ` ink ${inkIn(passage) ?? ''}` : ''}`}>{penned({ content: joined({ content: passage.content, id: passage.id }), at: passage.id })}</p>
        {marked.filter((entry) => entry.at === passage.id).map(({ cut, type, ending }) => <button key={cut.key} type="button" className="act otherwise" disabled={busy} onClick={() => take({ cut: cut, where: 'text', at: passage.id })}>{ending ? 'This history has another ending without it' : whatIf({ type: type, year: cut.year, label: cut.label })}</button>)}
        {behind(passage.id)}
      </div>
      {byHand && other?.where === 'text' && passage.id === other.from && without(false)}
    </Fragment>
  )
  /** What an event taken out leaves in a book told by the program: its own passages, struck out, and what its absence changed. */
  const left = (gone: Passage[]): ReactNode => other && (
    <div key="left" className="left" data-year={other.told[0]?.year ?? last?.year}>
      {gone.map((passage) => <Fragment key={passage.id}><div data-id={`was-${passage.id}`} className={`told struck ${passage.kind}`}>{margin(passage)}<p className={passage.id === other.from ? undefined : 'short'}><del>{bare(passage.content)}</del></p></div>{passage.id === other.from && other.where === 'text' && outcome}</Fragment>)}
      {other.where === 'text' && !gone.some((passage) => passage.id === other.from) && outcome}
    </div>
  )
  /** While the book is folded, only the beginning of its first chapter. */
  const folds = (all: typeof chapters): typeof chapters => (folded ? all.slice(0, 1).map((entry) => ({ ...entry, passages: entry.passages.slice(0, foldAfter) })) : all)
  /** The chapters of the short reading: a rule, the title where the passages that are kept bear it out and else the years alone, and those passages. */
  const shortened = (): ReactNode => (kept === null ? null : <div className="shortened">{folds(chapters.map(({ chapter, passages: all }) => ({ chapter: chapter, passages: all.filter((passage) => kept.has(passage.id)) })).filter((entry) => entry.passages.length > 0)).map(({ chapter, passages: here }) => {
    const titled = shown.book.titled?.includes(chapter.from) === true
    return <section key={chapter.from}><h2 data-year={chapter.from} className={titled ? undefined : 'span'}><span className="grey">{chapter.from}–{chapter.to}</span>{titled && rich({ content: chapter.title, at: `title-${chapter.from}` })}</h2>{behind(`title-${chapter.from}`)}{here.map(told)}</section>
  })}</div>)
  /** A line of the short reading as it stands there: a head that counts from a passage left out says its own date instead. */
  const joined = ({ content, id }: { content: string; id: string }): string => joining({ content: content, join: kept === null ? undefined : shown.book.joins?.[id] })
  const body = ({ chapter, passages: all }: { chapter: Chapter; passages: Passage[] }): ReactNode => {
    if (byHand || other === null || other.told.length === 0 || other.chapter !== chapter.from) return all.map(told)
    const stays = all.findLastIndex((passage) => other.told.some((entry) => bare(entry.content) === bare(passage.content)))
    const gone = other.told.filter((entry) => !all.some((passage) => bare(entry.content) === bare(passage.content)))
    // A passage that only spoke of the event stays, and the result opens under it. One that told it is struck out in its own place.
    const later = all.findIndex((passage) => passage.kind !== 'decade' && passage.year > other.told[0].year)
    const at = stays >= 0 ? stays + 1 : later < 0 ? all.length : later
    return [...all.slice(0, at).map(told), left(gone), ...all.slice(at).map(told)]
  }

  /** What the record holds of the country picked, and what the book tells of it, by year. */
  const mentions = useMemo((): Mention[] | null => {
    if (picked === null || own === null) return null
    const where = (n: number): string | null => passages.find((passage) => marksIn(passage.content).includes(n))?.id ?? null
    const spoken = passages.flatMap((passage) => marksIn(passage.content).flatMap((mark) => { const note = shown.notes[mark]; return note?.places.includes(picked) && !own.some((entry) => entry.n === mark) ? [{ key: String(mark), n: mark, year: note.year, label: note.label, id: passage.id }] : [] }))
    const all = [...own.map((entry): Mention => ({ key: String(entry.n), n: entry.n, year: entry.year, label: entry.label, id: where(entry.n) })), ...spoken]
    return [...new Map(all.map((entry) => [entry.key, entry])).values()].slice(0, 6).sort((a, b) => a.year - b.year)
  }, [picked, own, passages, shown])
  /** What stands behind the line that is open in the panel of a country, told in the book or not. */
  const unfoldedNote = ((): ReactNode => {
    const mention = mentions?.find((entry) => entry.n === unfolded), all = own?.find((entry) => entry.n === unfolded)?.notes ?? shown.notes, note = mention && all[mention.n]
    if (mention === undefined || note === undefined) return null
    const { id, n, year: when } = mention
    return <Behind note={note} notes={all} names={names} cores={(other ?? base).cores} busy={busy} ending={other === null && shown.book.endings?.[n] !== undefined} telling={id === null ? null : () => { setPicked(null); toPassage({ id: id, year: when, places: note.places.slice(0, 2) }) }} onClose={() => setUnfolded(null)}
      onCut={(cut) => take({ cut: { key: cut.key, label: cut.label, year: cut.year }, where: id === null || cut.n !== n ? 'top' : 'text', at: id === null || cut.n !== n ? undefined : id })} />
  })()
  const country = useMemo(() => {
    const i = picked === null ? -1 : shown.ids.indexOf(picked), from = shades.other?.now ?? shades.base, n = shown.ids.length
    return i < 0 ? null : Array.from({ length: 76 }, (_, k) => from[k * n + i])
  }, [picked, shown, shades])
  const pick = (iso3: string | null): void => { leave(); hold(); setPicked((now) => (now === iso3 ? null : iso3)) }

  /** While the card of a country is open the globe stays with it. */
  const facing = useMemo(() => (picked === null ? places : [picked]), [picked, places])
  const at = year - 2025, running = shown.stops === null || year < shown.stops
  const toll = tolls.find((entry) => entry.year === year)
  const rolling = playing === 'on' || playing === 'held', spoken = film.some((entry) => entry.told !== null)
  /** Whether the film has been started here. */
  const [played, setPlayed] = useState(false)
  useEffect(() => { if (playing !== 'left') setPlayed(true) }, [playing])
  const read = reading === null ? undefined : passages.find((passage) => passage.id === reading)
  /** The event beside the year: that of the open note until the reader goes on to another passage, or of the passage being read. In a year asked for by hand it is the one of the text that killed most. A passage without one has none. */
  const event = beat !== null || rolling ? undefined : ((reading === null || reading === open?.at ? open?.mark : undefined) ?? (reading !== null ? marksIn(read?.content ?? '').find((mark) => cores[mark]) : shown.scenes.filter((entry) => entry.year === year).sort((a, b) => (cores[b.n]?.dead ?? 0) - (cores[a.n]?.dead ?? 0))[0]?.n))
  const core = event === undefined ? undefined : cores[event], when = event === undefined ? undefined : shown.notes[event]?.year
  const scene = useMemo(() => (event === undefined || shown.notes[event] === undefined ? null : { n: event, places: shown.notes[event].places }), [event, shown])
  /** Its own dead. Those of the year stand under "killed that year". */
  const dead = core === undefined || core.dead < 1000 ? null : core.dead >= 1e9 ? `${killedOf({ dead: core.dead, left: shown.world.people[(when ?? year) - 2025] * 1e9 })} dead` : `${people(core.dead)} dead${core.long ? ' in all' : ''}`
  // The film ends on a question: this century without its heaviest event.
  const heaviest = useMemo((): Question | null => {
    const beat = film.filter((entry) => shown.notes[entry.n]?.cut).sort((a, b) => a.rank - b.rank)[0], note = beat && shown.notes[beat.n]
    return note ? { cut: { key: note.key, label: note.label, year: note.year }, question: whatIf({ type: note.type, year: note.year, label: note.label }) } : null
  }, [film, shown])
  const question = playing === 'over' && picked === null ? heaviest : null
  // While the reader looks at a note, or at the question of the film, the century is run without that event: taking it out is then at once.
  const looked = open === null ? undefined : shown.notes[open.mark], ahead = open === null ? (question?.cut.key ?? null) : looked?.cut ? looked.key : null
  useEffect(() => {
    if (ahead === null) return
    const wait = window.setTimeout(() => { void takeOut({ whole: base, keys: [...keys, ahead] }) }, 350)
    return () => window.clearTimeout(wait)
  }, [ahead, keys, base])
  const ask = question && <button type="button" className="act" disabled={busy} onClick={() => take({ cut: question.cut, where: 'top' })}>{busy ? 'Running the century without it…' : question.question}</button>
  const offers = useOffers({ written: written, seed: seed }), [opening, ...ways] = useWays({ written: written, today: today?.seed ?? null })
  /** The passage of the last visit, unless it is one of the first. */
  const goOn = other !== null || bookmark === null || passages.findIndex((passage) => passage.id === bookmark.id) < 3 ? null : bookmark
  const toChapter = (from: number): void => { if (closed.current) { unfold(() => toChapter(from)); return } const head = text.current?.querySelector<HTMLElement>(`h2[data-year="${from}"]`); if (head) reveal({ element: head, year: from, places: [] }); else if (kept !== null) readIn({ short: false, then: () => toChapter(from) }) }
  const contents = <ol>{chapters.map(({ chapter }) => <li key={chapter.from}><button type="button" aria-current={year >= chapter.from && year <= chapter.to ? 'true' : undefined} onClick={() => toChapter(chapter.from)}><span>{chapter.from}</span> {bare(settled(chapter.title)).trim() || <del>{bare(chapter.title).replace(/\[-|-\]/g, '')}</del>}</button></li>)}</ol>
  const word = playing === 'on' ? 'Pause' : playing === 'over' && !still() ? 'Again' : 'Play'

  /** The books of the day before and the day after today's, for whoever comes back. */
  const days = today === null ? null : besideDay({ turns: turns, date: new Date() }), titleOf = (asked: number): string => written.find((entry) => entry.seed === asked)?.title ?? ''
  const mine = (
    <Mine front={cover} blanks={blanks} who={who} countries={countries} seed={seed} futures={shelf.futures} cuts={cuts} busy={busy}
      day={today?.seed === seed && keys.length === 0 ? today.date : null}
      lead={cover && <h1>The world to 2100, simulated {shelf.futures.toLocaleString('en-US')} times. Read your life in one of these futures.</h1>}
      start={cover && opening && <Opening entry={opening.entry} />}
      onBlanks={(next) => { setBlanks(next); if (who === null && next.iso3 !== null) { setView({ year: 2025, places: [next.iso3] }); if (navigator.userActivation.hasBeenActive) setTouring(false) } }} onRead={readLife} onTake={(cut) => take({ cut: cut, where: 'life' })} onBack={() => putBack({ still: true })} onAnother={anotherLife} onBook={cover ? toBook : null}
      onShow={cover ? setView : goTo} begins={() => seed} />
  )
  const Title = cover ? 'h2' : 'h1'
  /** On a phone, scrolled past: a strip, or the whole globe again while the film runs and after a touch. */
  const tiny = away && !grown && playing === 'left'
  const rack = <Shelf shelf={shelf} book={spine} changed={other !== null} written={written} onOpen={openBook} />
  return (
    <div className={`century-page${cover ? '' : ' own'}`}>
      {cover && <Cover day={today?.seed === seed && keys.length === 0 ? today.date : null} volume={other ?? base} shades={shades.other?.now ?? shades.base} spots={spots} year={view.year} places={view.places} iso3={blanks.iso3} choosing={who === null} touring={who === null && touring} onTour={() => setTouring(true)} onCountry={(iso3) => setBlanks({ ...blanks, iso3: iso3 })}>{mine}</Cover>}
      {cover && example !== null && <One example={example} ids={base.data.ids} spots={spots} />}
      {!cover && rack}
      <p className="century-wait grey" role="status">Running the century…</p>
      <div className={`century-book${busy ? ' busy' : ''}`} >
        <div ref={room} className="room">
          <aside ref={beside} className={`beside${picked ? ' picked' : ''}${away ? ' away' : ''}${tiny ? ' tiny' : ''}`} aria-label="The world of this history">
            <div className="sky">
              <Find countries={countries} onPick={(iso3) => { hold(); setPicked(iso3); goTo({ year: year, places: [iso3] }) }} />
              <figure>
                <BookGlobe data={shown} shades={shades.other?.now ?? shades.base} struck={struck} cores={cores} told={scene} year={year} spots={spots} home={home} turnTo={facing} playing={rolling} beat={beat} picked={picked ?? you?.iso3 ?? null} onPick={pick} outlined={outlined} />
              </figure>
              {picked && country && <Place run={run} iso3={picked} bytes={country} year={year} countries={countries} mentions={mentions} lifeLink={lifeLink({ born: you?.born ?? null, iso3: picked, seed: seed, keys: keys })} onPick={(iso3) => { setPicked(iso3); goTo({ year: year, places: [iso3] }) }} onClose={() => setPicked(null)}
                open={unfolded} note={unfoldedNote} onMention={(mention) => { goTo({ year: mention.year, places: [picked] }); setUnfolded(unfolded === mention.n ? null : mention.n) }} />}
            </div>
            <div className="year"><b>{year}</b>
              <p className="said">{ask ? ask : beat ? (filmed ? <button type="button" title="Read it in the text" onClick={() => { leave(); toPassage({ id: filmed.id, year: beat.year, places: beat.places }) }}>{beat.line}</button> : beat.line) : core ? <>{core.says}{when !== undefined && when !== year && `, ${when}`}{dead && <span>{dead}</span>}</> : home && (places[0] === 'home' || read !== undefined) ? home.name : null}</p>
              <button type="button" className="film" onClick={toggle} aria-label={{ Pause: 'Pause the film of this century', Play: 'Play the film of this century', Again: 'Play the film again' }[word]}><Sign word={word} />{word}</button>
            </div>
            {tiny && <button type="button" className="widen" aria-label={`Show the globe in ${year}`} onClick={() => setGrown(true)} />}
            {/* While the film speaks in the words of the book, they stand in the place of the figures: nothing around them moves. On a phone they stand last. */}
            <div className="figures">
            {spoken && played && <p className="quoted">{beat !== null && beat.told !== null && (/[“”]/.test(beat.told) ? beat.told : `“${beat.told}”`)}</p>}
            <dl>
              <div><dt>people</dt><dd>{shown.world.people[at].toFixed(1)} billion</dd></div>
              {running && <>
                <div title="Out of 100: the people who reach seventy, feel safe, have over $20 a day, and breathe bearable air"><dt>life score</dt><dd>{Math.round(shown.world.life[at])}</dd></div>
                <div><dt>warming</dt><dd>{shown.world.warming[at].toFixed(1)} °C</dd></div>
                {toll ? <div className="killed" title="Killed that year"><dt>killed</dt><dd>{crowd({ count: toll.dead })}</dd></div> : <div title="Countries at war with themselves, with over 1,000 killed in battle that year"><dt>civil wars</dt><dd>{shown.world.wars[at]}</dd></div>}
                <div><dt>output each</dt><dd>${Math.round((shown.world.income[at] / 365)).toLocaleString('en-US')} a day</dd></div>
              </>}
            </dl>
            </div>
            <Course volume={other ?? base} before={other?.before ?? null} year={year} onDrag={(asked) => { const spoken = scenesIn(asked); drag({ year: asked, places: spoken.length > 0 && picked === null ? spoken : undefined }) }} onRead={readYear} />
            <ul className="scale" aria-label="The life score">{shown.stops !== null && year >= shown.stops ? <li><i style={{ background: blank }} />Civilisation has ended</li> : grades.map((grade) => <li key={grade.name}><i style={{ background: grade.color }} />{grade.name}</li>)}<li title="Over 1,000 killed in battle that year"><i className="war" />At war</li><li title="The larger the ring, the more an event killed. A small black circle: nobody"><i className="ring" />10 million killed</li><li className={darkIn({ struck: struck, year: year, stops: shown.stops }) ? 'dark' : 'dark not'}><i />Darker: many die</li></ul>
            <nav className="chapters" aria-label="Chapters">{contents}</nav>
          </aside>
        </div>

        <div ref={text} className="text" lang="en">
        <article>
          <header>
            <p className="grey">{cover && today?.seed === seed && <>Today’s future for everybody, {today.date.replace(/ \d{4}$/, "")}<br /></>}A history of the 21st century, {shown.stops === null ? 'written in 2100' : 'as far as the record goes'}{shown.book.by ? <><br />{shown.book.by}</> : null}</p>
            <Title className="title">{rich({ content: shown.book.title, at: 'title' })}</Title>
            {behind('title')}
            {about && !other && <p className="lead">{about.promise}</p>}
            {shown.book.people && <p className="people">{shown.book.people.map(({ who, is }, k, all) => <Fragment key={who}><b>{k === 0 ? capital(who) : who}</b>, {is}{k === all.length - 1 ? '.' : '; '}</Fragment>)}{shown.book.voices && ` ${shown.book.voices}`}</p>}
            {shown.book.subject && <p className="grey subject">{shown.book.subject.text} {shown.book.subject.odds}</p>}
          </header>
          <div className="tools">
            {about && !other && <p className="plain">{readingsOf(about).map(({ short, minutes }, k) => <Fragment key={String(short)}>{k > 0 && ' · '}<button type="button" className="act" aria-pressed={!folded && (kept !== null) === short} onClick={() => readIn({ short: short })}>{k === 0 ? `Read it${short ? '' : ' in full'} in ${minutes} minutes` : `${short ? 'a short reading' : 'in full'}, ${minutes} minutes`}</button></Fragment>)}</p>}
            <p className="grey small">Future {seed.toLocaleString('en-US')} of {shelf.futures.toLocaleString('en-US')}. {credit}<br /><button type="button" className="act" disabled={busy} onClick={another}>Another future</button>{' '}
              {/* The film is a page of its own, about a hundred seconds long. It has the history as it is, without the reader's changes. */}
              {!other && <a className="act" href={about ? `/century/film/${seed}/` : `/century/film/?future=${seed}${shown.book.telling ? `&telling=${encodeURIComponent(shown.book.telling)}` : ''}`}>Watch it as a film</a>}{' '}
              <CopyLink text="Copy link" address={addressOf({ seed: seed, keys: keys, who: null, cover: false })} />{' '}
              {offered.length > 0 && <button type="button" className="act" onClick={toOffers}>Take an event out</button>}{' '}
              {goOn && <button type="button" className="act go-on" onClick={() => { const passage = passages.find((entry) => entry.id === goOn.id); if (passage) toPassage({ id: passage.id, year: passage.year, places: passage.places }) }}>Go on from {goOn.year}</button>}
            </p>
            <details className="chapters"><summary className="act">Chapters</summary>{contents}</details>
          </div>
          {!cover && (other === null || other.where === 'life') && mine}
          {other && (other.where === 'top' || other.where === 'life' || (other.where === 'text' && other.from === null)) && without(cover || other.where !== 'life')}
          {!cover && other !== null && other.where !== 'life' && mine}
          <p className={`opening${seed === saleList ? ' ink blue' : ''}`} data-year={2025} data-places={home ? 'home' : ''}>{penned({ content: shown.book.opening, at: 'opening' })}</p>
          {behind('opening')}
          {kept !== null ? shortened() : folds(chapters).map(({ chapter, passages: all }) => (
            <section key={chapter.from}>
              <h2 data-year={chapter.from}><span className="grey">{chapter.from}–{chapter.to}</span>{rich({ content: chapter.title, at: `title-${chapter.from}` })}</h2>
              {behind(`title-${chapter.from}`)}
              {chapter.inWhich !== '' && <p className="in-which">{rich({ content: chapter.inWhich, at: `which-${chapter.from}` })}</p>}
              {behind(`which-${chapter.from}`)}
              {you && <Aged you={you} until={until} run={run} name={names[you.iso3]} chapter={chapter} />}
              {body({ chapter: chapter, passages: all })}
            </section>
          ))}
          {folded && <p className="read-on"><button type="button" className="go" onClick={() => unfold()}>Read on</button>{about && <span>{kept === null ? about.minutes : about.short} minutes in all{kept !== null && <>, or <button type="button" className="act" onClick={() => readIn({ short: false })}>in full, {about.minutes}</button></>}</span>}</p>}
          {!folded && twice === null && <div className="last" data-year={shown.stops ?? 2100} data-places={home ? 'home' : ''}>
            {other?.where === 'end' && without(true)}
            {shown.book.closing.map((content, k) => {
              if (kept !== null && !kept.has(`end-${k}`)) return null
              const fate = shown.book.ends?.[k] ?? null
              return (
                <Fragment key={`${k}${content}`}>
                  <p className={`${fate === 'gone' ? 'struck short' : fate === 'added' ? 'hand' : ''}${other && fate !== 'gone' && !base.data.book.closing.includes(content) ? ' anew' : ''}${inked && fate !== 'added' ? ` ink ${inkOf({ seed: seed, content: content, year: shown.stops ?? 2100 }) ?? ''}` : ''}`}>{penned({ content: joined({ content: content, id: `end-${k}` }), at: `end-${k}` })}</p>{behind(`end-${k}`)}
                </Fragment>
              )
            })}
            {kept !== null && about && <p className="whole">This is {about.short} of its {about.minutes} minutes. <button type="button" className="act" onClick={() => readIn({ short: false, then: () => { window.scrollTo({ top: Math.max(0, (text.current?.querySelector('.opening')?.getBoundingClientRect().top ?? 0) + window.scrollY - covered() - 90), behavior: 'instant' }) } })}>Read it all</button></p>}
          </div>}
        </article>
          {!folded && <footer>
            {twice ?? <Worlds ends={atEnds} spots={spots} />}
            {above && without(false)}
            {offered.length > 0 && (
              <section className="finale">
                <h2>Take one event out</h2>
                {([true, false] as const).map((first) => ({ first: first, all: offered.filter((entry) => entry.first === first) })).filter(({ all }) => all.length > 0).map(({ first, all }) => (
                  <Fragment key={String(first)}>
                    <p>{!first ? 'These change it too.' : all.every((entry) => entry.known) ? `${all.length === 1 ? 'This one changes' : `These ${inWords(all.length)} change`} this history most.` : `Start with ${all.length === 1 ? 'this one' : `one of these ${inWords(all.length)}`}.`}</p>
                    <ul className={first ? 'first' : undefined}>{all.map(({ cut, ending, who, says }) => <li key={cut.key}><span>{cut.year}</span><button type="button" disabled={busy} onClick={() => take({ cut: cut, where: 'end' })}>{cut.label}</button><b>{capital([who, ending ? 'another last page' : null, says].filter((part) => part !== null).join('; '))}</b></li>)}</ul>
                  </Fragment>
                ))}
              </section>
            )}
            {besides.length > 0 && (
              <section className="besides">
                <h2>What else happened</h2>
                <ul>{besides.map((content, k) => <li key={`${k}${content}`}>{rich({ content: content, at: `else-${k}` })}{behind(`else-${k}`)}</li>)}</ul>
              </section>
            )}
            <div className="next">
              {/* On the first page three histories follow the book anyway. */}
              {!cover && <ul ref={offers.row}>{offers.all.map((entry) => <li key={entry.seed}><Offer entry={entry} /></li>)}</ul>}
              <p><button type="button" className="act" disabled={busy} onClick={another}>Another future</button> <a className="act" href={you ? lifeLink({ born: you.born, iso3: you.iso3, seed: seed, keys: keys }) : `/century/you/?future=${seed}`}>My life in this one</a></p>
            </div>
            <p className="grey small">{credit}{mixed && ' The program tells the passages with a line beside them.'} <a className="source" href="/century/method/">Method</a></p>
          </footer>}
        </div>
      </div>
      {cover && days && <p className="century-days">Tomorrow’s future is “{titleOf(days.after)}”. Yesterday’s was <a className="act" href={readingsOf(written.find((entry) => entry.seed === days.before)!)[0].href}>“{titleOf(days.before)}”</a>{you ? <>, with <a className="act" href={lifeLink({ born: you.born, iso3: you.iso3, seed: days.before, keys: [] })}>your life in it</a></> : null}.</p>}
      {cover && <Ways ways={ways} count={inWords(written.length)} />}
    </div>
  )
}

/** Puts an address of this site where the reader can paste it. */
function CopyLink({ text, address }: { text: string; address: string }) {
  const [copied, setCopied] = useState(false)
  return <button type="button" className="act" onClick={() => { void navigator.clipboard.writeText(new URL(address, window.location.href).href); setCopied(true); window.setTimeout(() => setCopied(false), 1600) }}>{copied ? 'Copied' : text}</button>
}
/** The histories for somebody who has still to choose one (today.ts), without those that this browser has opened. */
function useWays({ written, today }: { written: Written[]; today: number | null }): { kind: string; entry: Written }[] {
  const [opened, setOpened] = useState<number[]>([])
  useEffect(() => { setOpened(visited()) }, [])
  return useMemo(() => waysOf({ written: written.map((entry) => entry.seed), opened: opened, today: today }).map(({ kind, seed }) => ({ kind: kind, entry: written.find((entry) => entry.seed === seed)! })), [written, opened, today])
}
/** Two written books for the end of this one (today.ts). Those that came into the window are remembered: under the next last page stand others. */
function useOffers({ written, seed }: { written: Written[]; seed: number }): { all: Written[]; row: (list: HTMLUListElement | null) => void } {
  const [before, setBefore] = useState<{ opened: number[]; offered: number[] }>({ opened: [], offered: [] })
  useEffect(() => { setBefore({ opened: visited(), offered: offeredBefore() }) }, [seed])
  const all = useMemo(() => nextOf({ written: written.map((entry) => entry.seed), seed: seed, ...before }).flatMap((next) => written.filter((entry) => entry.seed === next)), [written, seed, before])
  const watch = useRef<IntersectionObserver | null>(null)
  const row = useCallback((list: HTMLUListElement | null): void => {
    watch.current?.disconnect()
    if (list === null) return
    watch.current = new IntersectionObserver((entries) => { if (entries[entries.length - 1].isIntersecting) keepOffered({ seeds: all.map((entry) => entry.seed) }) }, { threshold: 0.5 })
    watch.current.observe(list)
  }, [all])
  return { all: all, row: row }
}

/** The reader at the head of a chapter: their ages, as long as they live in this future, and how that country stands at its end. */
function Aged({ you, until, run, name, chapter }: { you: Reader; until: { year: number; age: number } | null; run: Century | null; name: string; chapter: Chapter }) {
  const from = Math.max(chapter.from, you.born)
  const ages = until === null || until.year < chapter.from ? '' : you.born >= chapter.from ? `You are born in ${you.born}.` : until.year > chapter.to ? `You are ${from - you.born} to ${chapter.to - you.born}.` : diesSaid(until)
  const said = you.born > chapter.to ? 'You are not born yet.' : ages
  if (until !== null && until.year < chapter.from) return null
  if (run === null) return said === '' ? null : <p className="reader">{said}</p>
  const at = (chapter.to - 2025) * run.ids.length + run.ids.indexOf(you.iso3), s = run.series
  const grade = grades[gradeOf({ share: Math.round(25 * (s.health[at] + s.safety[at] + s.comfort[at] + s.surroundings[at])) / 100 })]
  if (run.stopped !== null && chapter.to >= run.stopped) return <p className="reader">{said}</p>
  return <p className="reader">{said} <i style={{ background: grade.color }} /> {name[0].toUpperCase() + name.slice(1)} in {chapter.to}: {s.civil[at] === 2 ? 'at war, ' : ''}{grade.name.toLowerCase()}. People live {Math.round(s.life[at])} years, on ${Math.round(s.gdp[at] / 365).toLocaleString('en-US')} a day each.</p>
}
