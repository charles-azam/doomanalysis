import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Her, HerText } from './Her.tsx'
import { Globe, type GlobeArc, type GlobeMark, type GlobeNews, type GlobeSign } from './Globe.tsx'
import type { FilmKind } from './FutureFilm.tsx'
import { spreadWords, thingKinds, toneColors, wikiUrl, type CountryNewsFile, type ShownCatalogue, type ShownThing } from '../data/deep/display.ts'
import { living, type LivingKey } from '../data/living.ts'
import type { ChronicleEvent, CountryFate, DeepFutureFile } from '../model/chronicle.ts'
import { likeliest, todayScore, type CountryFigure, type Dressing } from '../model/dress.ts'
import { firstYear, lastYear } from '../model/futures.ts'

type Outcome = { name: string; color: string; ink: string; text: string; share: number }
type Place = { numeric: string; name: string; point: [number, number] }
type Props = {
  /** Deep futures are numbered 1 to `total`, each a file under /deep/futures/. */
  total: number
  /** The steps and causes of the skeleton: their names and colours. */
  kinds: Record<string, FilmKind>
  levels: string[]
  outcomes: Record<string, Outcome>
  seconds: number
  dressing: Dressing
  /** Every country by its ISO alpha-3 code. */
  places: Record<string, Place>
}

const struckColor = '#ff2d20'
const warColor = '#ff8a3d'
const mix = ({ from, to, part }: { from: string; to: string; part: number }): string => {
  const a = Number.parseInt(from.slice(1), 16)
  const b = Number.parseInt(to.slice(1), 16)
  const channel = (shift: number): number => Math.round(((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * Math.min(1, Math.max(0, part)))
  return `#${[16, 8, 0].map((shift) => channel(shift).toString(16).padStart(2, '0')).join('')}`
}
const scoreColor = ({ score, grades }: { score: number; grades: LivingKey[] }): string => {
  const low = Math.min(grades.length - 2, Math.floor(score))
  return mix({ from: living[grades[low]].color, to: living[grades[low + 1]].color, part: score - low })
}
const percent = (share: number): string => `${Math.round(share * 100)}%`
const people = (count: number): string => (count >= 1e9 ? `${(count / 1e9).toFixed(1)} billion` : count >= 1e6 ? `${(count / 1e6).toFixed(count >= 1e8 ? 0 : 1)} million` : count.toLocaleString('en-US'))
const ordinal = (rank: number): string => `${rank}${rank % 100 >= 11 && rank % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][rank % 10] ?? 'th')}`
const figureText = ({ figure }: { figure: CountryFigure }): string => {
  const value = figure.value ?? 0
  const shown = Math.abs(value) >= 100 ? Math.round(value).toLocaleString('en-US') : value.toLocaleString('en-US', { maximumFractionDigits: 2 })
  return figure.unit === '$' ? `$${shown}` : figure.unit === null ? shown : figure.unit.startsWith('%') ? `${shown}${figure.unit}` : `${shown} ${figure.unit}`
}
const listed = (names: string[]): string => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

/** The future this visit was dealt: the number in the address when it carries one, otherwise one at random. */
let dealt: number | null = null
const dealtNumber = ({ total }: { total: number }): number => {
  if (dealt === null) {
    const asked = Number(new URLSearchParams(window.location.search).get('future'))
    dealt = Number.isInteger(asked) && asked >= 1 && asked <= total ? asked : 1 + Math.floor(Math.random() * total)
  }
  return dealt
}
const never = (): (() => void) => () => undefined
const prefersStill = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** One line for an event: what happened, in plain words, with its places. */
function titleOf({ event, thing, kinds, levels, nameOf }: { event: ChronicleEvent; thing: ShownThing | undefined; kinds: Record<string, FilmKind>; levels: string[]; nameOf: (iso3: string) => string }): string {
  if (thing === undefined) {
    const kind = kinds[event.id]?.name ?? event.id
    if (event.level === 0) return kind
    const where = event.places.length > 0 ? ` · ${listed(event.places.map(nameOf))}` : event.scene !== null ? ` · ${event.scene}` : ''
    return `${kind}: ${event.level === 5 ? 'no recovery' : `${levels[event.level]} killed or ruined`}${where}`
  }
  const place = listed(event.places.map(nameOf))
  switch (thing.kind) {
    case 'technology':
      return `${thing.name} comes into use, first in ${event.first === null ? 'another country' : nameOf(event.first)}${event.spread === null ? '' : `, ${spreadWords[event.spread]}`}`
    case 'disease':
      return `${thing.name}: deaths fall tenfold`
    case 'eradication':
      return `${thing.name} eradicated`
    case 'war':
      return event.ends ? `Peace between ${place}` : `War between ${place}`
    case 'collapse':
      return event.ends ? `${place} holds together again` : `Civil war or state collapse in ${place}`
    case 'tipping':
      return `${thing.name.replace(/\s*\(.*\)$/, '')} passes its tipping point`
    case 'cut':
      return `${place} stops selling ${thing.name.toLowerCase()}`
    case 'local':
      return thing.name
  }
}

/** Why a country suffers, in a few words: the event that struck it or drew it in. */
function reasonOf({ event, iso3, thing, kinds, nameOf }: { event: ChronicleEvent; iso3: string; thing: ShownThing | undefined; kinds: Record<string, FilmKind>; nameOf: (iso3: string) => string }): string {
  if (thing === undefined) return `${kinds[event.id]?.name ?? event.id}, ${event.year}`
  const sides = event.places.map(nameOf)
  switch (thing.kind) {
    case 'war':
      return event.places.includes(iso3) ? `war with ${listed(event.places.filter((place) => place !== iso3).map(nameOf))}, ${event.year}` : `war between ${listed(sides)}, ${event.year}`
    case 'collapse':
      return event.places.includes(iso3) ? `civil war or state collapse, ${event.year}` : `collapse of ${listed(sides)}, ${event.year}`
    case 'cut':
      return `${listed(sides)} stops selling ${thing.name.toLowerCase()}, ${event.year}`
    case 'tipping':
      return `${thing.name.replace(/\s*\(.*\)$/, '')} tips, ${event.year}`
    default:
      return `${thing.name}, ${event.year}`
  }
}

/** The event that weighs most on a country: its worst catastrophe, else the latest war, breakdown or cut that reached it. */
const worstOf = ({ indices, events, year }: { indices: number[]; events: ChronicleEvent[]; year: number }): ChronicleEvent | undefined =>
  indices
    .map((index) => events[index])
    .filter((event): event is ChronicleEvent => event !== undefined && event.year <= year && !event.ends)
    .sort((a, b) => b.level - a.level || b.year - a.year)[0]

const colorOf = ({ event, thing, kinds }: { event: ChronicleEvent; thing: ShownThing | undefined; kinds: Record<string, FilmKind> }): string =>
  thing === undefined ? (kinds[event.id]?.color ?? '#0b0b0b') : thing.tone !== undefined ? toneColors[thing.tone] : thingKinds[thing.kind].color

/** One piece of local news of a future: the year, the thing, and the events (by index) that made it likelier. */
type LocalNews = { key: number; year: number; thing: ShownThing; after: number[] }
/** One year of the chronicle: its events of the world, weightiest first, and its local news by country, most populous first. */
type YearBlock = { year: number; mains: number[]; news: { iso3: string; name: string; entries: LocalNews[] }[]; newsCount: number }

/** How much an event weighs in its year: catastrophes, then the steps of the century, wars, breakdowns, cuts, tipping points, cures, technologies. */
const weightOf = ({ event, thing }: { event: ChronicleEvent; thing: ShownThing | undefined }): number => {
  if (thing === undefined) return event.level > 0 ? 1000 + event.level * 100 : 900
  if (event.ends) return 300
  return { war: 600, collapse: 500, cut: 450, tipping: 400, eradication: 250, disease: 200, local: 150, technology: 100 }[thing.kind]
}
/** Events of the world shown for a year that is folded, and countries whose local news is shown for the year being played. */
const foldedEvents = 3
const playedEvents = 5
const playedCountries = 5

/**
 * Plays one deep future, 2026 to 2100: every technology, cure, war, breakdown, tipping point, supply cut and
 * catastrophe in the year it happens, each with the opening of its Wikipedia article. The globe starts as the world
 * is today (how a woman of the low or middle class lives in each country), marks the countries a war or catastrophe
 * strikes, draws arcs to the countries an event reaches, and ends with her life in each country in 2100.
 */
export function DeepFilm({ total, kinds, levels, outcomes, seconds, dressing, places }: Props) {
  const first = useSyncExternalStore<number | null>(
    never,
    () => dealtNumber({ total: total }),
    () => null,
  )
  const still = useSyncExternalStore(never, prefersStill, () => false)
  const [chosen, setChosen] = useState<number | null>(null)
  const [reached, setReached] = useState(firstYear)
  const [picked, setPicked] = useState<{ id: string; name: string } | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const [file, setFile] = useState<DeepFutureFile | null>(null)
  const [catalogue, setCatalogue] = useState<ShownCatalogue | null>(null)
  const [playing, setPlaying] = useState(true)
  const [hover, setHover] = useState<{ id: string; name: string; x: number; y: number } | null>(null)
  const [typed, setTyped] = useState<string | null>(null)
  const [openNews, setOpenNews] = useState<number | null>(null)
  const list = useRef<HTMLOListElement>(null)
  const number = chosen ?? first

  useEffect(() => {
    void fetch('/deep/catalogue.json')
      .then((response) => response.json() as Promise<ShownCatalogue>)
      .then(setCatalogue)
  }, [])
  useEffect(() => {
    if (number === null) return
    let live = true
    void fetch(`/deep/futures/${number}.json`)
      .then((response) => response.json() as Promise<DeepFutureFile>)
      .then((loaded) => {
        if (live) setFile(loaded)
      })
    return () => {
      live = false
    }
  }, [number])

  const things = useMemo(() => new Map((catalogue?.items ?? []).map((thing) => [thing.id, thing])), [catalogue])
  const nameOf = useCallback((iso3: string): string => places[iso3]?.name ?? iso3, [places])
  const ready = file !== null && file.number === number && catalogue !== null
  const events = useMemo(() => (ready ? file.events : []), [ready, file])
  const finalYear = events.find((event) => event.level === 5)?.year ?? lastYear
  // Visitors who ask for less motion start at the end, paused, until they move through the years themselves.
  const [moved, setMoved] = useState(false)
  const atEnd = still && !moved
  const year = Math.min(atEnd ? lastYear : reached, finalYear)
  const ended = ready && year >= finalYear
  // The film holds still while the pointer is over its list, so that a line can be clicked.
  const [hovering, setHovering] = useState(false)
  const running = playing && !atEnd && !hovering

  useEffect(() => {
    if (!ready || ended || !running) return
    const step = (seconds * 1000) / (lastYear - firstYear)
    const timer = window.setInterval(() => {
      if (!document.hidden) setReached((current) => Math.min(lastYear, current + 1))
    }, step)
    return () => window.clearInterval(timer)
  }, [ready, ended, running, seconds])
  /** Moving through the years by hand stops the film. */
  const scrub = useCallback((to: number): void => {
    setMoved(true)
    setReached(to)
    setPlaying(false)
    setOpen(null)
    setOpenNews(null)
  }, [])

  const shown = events.map((event, index) => ({ event: event, index: index })).filter(({ event }) => event.year <= year)
  const news = useMemo(
    (): LocalNews[] =>
      ready
        ? (file.local ?? []).flatMap(([at, index, ...after], key) => {
            const thing = catalogue.items[index]
            return thing === undefined ? [] : [{ key: key, year: at, thing: thing, after: after }]
          })
        : [],
    [ready, file, catalogue],
  )
  const newsSoFar = news.filter((entry) => entry.year <= year)

  const byNumber = useMemo(() => new Map(dressing.countries.map((country) => [country.numeric, country])), [dressing])
  const iso3Of = useMemo(() => new Map(Object.entries(places).map(([iso3, place]) => [place.numeric, iso3])), [places])
  const blocks = useMemo((): YearBlock[] => {
    const population = (iso3: string): number => byNumber.get(places[iso3]?.numeric ?? '')?.population ?? 0
    const byYear = new Map<number, YearBlock>()
    const blockOf = (at: number): YearBlock => {
      const found = byYear.get(at)
      if (found !== undefined) return found
      const made: YearBlock = { year: at, mains: [], news: [], newsCount: 0 }
      byYear.set(at, made)
      return made
    }
    events.forEach((event, index) => blockOf(event.year).mains.push(index))
    for (const entry of news) {
      const block = blockOf(entry.year)
      const iso3 = entry.thing.places[0] ?? ''
      const group = block.news.find((candidate) => candidate.iso3 === iso3)
      if (group === undefined) block.news.push({ iso3: iso3, name: nameOf(iso3), entries: [entry] })
      else group.entries.push(entry)
      block.newsCount += 1
    }
    const weight = (index: number): number => weightOf({ event: events[index], thing: things.get(events[index].id) })
    const people = (index: number): number => events[index].places.reduce((sum, iso3) => sum + population(iso3), 0)
    for (const block of byYear.values()) {
      block.mains.sort((a, b) => weight(b) - weight(a) || events[b].reach.length - events[a].reach.length || people(b) - people(a) || a - b)
      block.news.sort((a, b) => population(b.iso3) - population(a.iso3))
    }
    return [...byYear.values()].sort((a, b) => a.year - b.year)
  }, [events, news, things, byNumber, places, nameOf])
  const blocksSoFar = blocks.filter((block) => block.year <= year)
  // Years opened in full by the visitor; the year being played shows more than the years before it.
  const [unfolded, setUnfolded] = useState<ReadonlySet<number>>(new Set())
  /** Reading the list stops the film. */
  const hold = (): void => setPlaying(false)
  const unfold = (at: number, wanted: boolean): void => {
    hold()
    setUnfolded((current) => {
      const next = new Set(current)
      if (wanted) next.add(at)
      else next.delete(at)
      return next
    })
  }
  // The list keeps the year being played at its top, until the visitor scrolls it; scrolling back to the end follows again.
  const follow = useRef(true)
  useEffect(() => {
    const box = list.current
    const last = box?.lastElementChild
    if (running && follow.current && box !== null && last instanceof HTMLElement) box.scrollTo({ top: last.offsetTop, behavior: 'smooth' })
  }, [year, running, blocksSoFar.length])

  const deal = (next: number): void => {
    setMoved(true)
    setChosen(next)
    setReached(firstYear)
    setPlaying(true)
    setOpen(null)
    setOpenNews(null)
    setTyped(null)
    setUnfolded(new Set())
    follow.current = true
    window.history.replaceState(null, '', `?future=${next}`)
  }
  const randomFuture = (): number => 1 + Math.floor(Math.random() * total)
  const pickTyped = (): void => {
    const wanted = Number((typed ?? '').replace(/[^0-9]/g, ''))
    if (Number.isInteger(wanted) && wanted >= 1 && wanted <= total && wanted !== number) deal(wanted)
    else setTyped(null)
  }

  const fates = useMemo(() => new Map((ready ? file.countries : []).map((fate) => [fate.iso3, fate])), [ready, file])
  const doomed = ready && file.outcome === 'doom'

  // The event in view: the one opened, else the weightiest of the latest year with places. Local news opened shows its country.
  const latestPlaced = [...blocksSoFar]
    .reverse()
    .filter((block) => year - block.year <= 4)
    .flatMap((block) => block.mains)
    .map((index) => ({ event: events[index], index: index }))
    .find(({ event }) => event.places.length > 0)
  const focusNews = openNews === null ? undefined : newsSoFar.find((entry) => entry.key === openNews)
  const focus = focusNews !== undefined ? undefined : open !== null ? shown.find(({ index }) => index === open) : latestPlaced
  const focusPlaces = (focusNews?.thing.places ?? focus?.event.places ?? []).flatMap((iso3) => (places[iso3] === undefined ? [] : [places[iso3]]))
  const marks: GlobeMark[] = focusPlaces.map((place) => ({ place: place.numeric, point: place.point, share: null, label: place.name, pulse: (focus?.event.level ?? 0) >= 2 || focus?.event.id.startsWith('war:') === true }))
  const arcs: GlobeArc[] =
    focusPlaces.length === 0 ? [] : (focus?.event.reach ?? []).flatMap((entry) => (places[entry.iso3] === undefined ? [] : [{ from: focusPlaces[0].point, to: places[entry.iso3].point }]))
  const focusColor = focusNews?.thing.tone !== undefined ? toneColors[focusNews.thing.tone] : focus === undefined ? '#0b0b0b' : colorOf({ event: focus.event, thing: things.get(focus.event.id), kinds: kinds })
  // This year's local news, a dot on each country.
  const newsDots: GlobeNews[] = news
    .filter((entry) => entry.year === year && entry.thing.tone !== undefined)
    .flatMap((entry) => {
      const place = places[entry.thing.places[0] ?? '']
      return place === undefined ? [] : [{ point: place.point, label: entry.thing.name, color: toneColors[entry.thing.tone ?? 'bad'] }]
    })

  // Her life today, then each country struck (red) or at war (orange) as the years pass, and her life in 2100 at the end.
  const fills = useMemo(() => {
    const colours: Record<string, string> = {}
    for (const country of dressing.countries) if (country.today !== null) colours[country.numeric] = scoreColor({ score: todayScore({ today: country.today }), grades: dressing.grades })
    if (!ready) return colours
    for (const fate of file.countries) {
      const place = places[fate.iso3]
      if (place === undefined) continue
      if (ended) {
        colours[place.numeric] = doomed ? (outcomes.doom?.color ?? living.unlivable.color) : living[fate.grade].color
        continue
      }
      const hitAt = fate.by.map((index) => file.events[index]).find((event) => event !== undefined && event.year <= year)
      if (hitAt !== undefined && (fate.hit === 'ruined' || fate.hit === 'war')) colours[place.numeric] = fate.hit === 'ruined' ? struckColor : warColor
    }
    return colours
  }, [dressing, ready, file, places, ended, doomed, outcomes, year])

  // Warning signs on the countries where she cannot live: why, today (a war or breakdown under way), as the years pass
  // (the catastrophe that struck it) and in 2100 (what brought it there). The most populous first.
  const signs = useMemo((): GlobeSign[] => {
    if (!ready) return []
    const over = new Set(file.events.filter((event) => event.ends && event.year <= year).map((event) => event.id))
    const underWay = (iso3: string): string[] =>
      [...things.values()]
        .filter((thing) => thing.ongoing && (thing.today ?? 0) >= 0.5 && (thing.kind === 'war' || thing.kind === 'collapse') && thing.places.includes(iso3) && !over.has(thing.id))
        .map((thing) => (thing.kind === 'war' ? `war with ${listed(thing.places.filter((place) => place !== iso3).map(nameOf))}` : 'civil war, the state broken down'))
    const entries = dressing.countries.flatMap((country) => {
      const iso3 = iso3Of.get(country.numeric)
      if (iso3 === undefined) return []
      const fate = fates.get(iso3)
      const place = places[iso3]
      const point = place?.point
      if (point === undefined) return []
      const name = place.name
      const worst = fate === undefined ? undefined : worstOf({ indices: fate.by, events: file.events, year: year })
      const why = (event: ChronicleEvent | undefined): string | undefined => (event === undefined ? undefined : reasonOf({ event: event, iso3: iso3, thing: things.get(event.id), kinds: kinds, nameOf: nameOf }))
      const todayUnlivable = country.today !== null && likeliest({ shares: country.today, grades: dressing.grades }).grade === 'unlivable'
      if (ended) {
        if (!doomed && fate?.grade !== 'unlivable') return []
        const reason = why(worst) ?? (doomed ? (kinds[file.root ?? '']?.name ?? 'doom') : (underWay(iso3)[0] ?? (todayUnlivable ? 'as in 2025' : undefined)))
        return reason === undefined ? [] : [{ point: point, label: `${name}: ${reason}`, color: living.unlivable.color, population: country.population }]
      }
      if (worst !== undefined && fate?.hit === 'ruined') return [{ point: point, label: `${name}: ${why(worst)}`, color: struckColor, population: country.population }]
      const reasons = todayUnlivable ? underWay(iso3) : []
      return reasons.length === 0 ? [] : [{ point: point, label: `${name}: ${reasons.slice(0, 2).join('; ')}`, color: living.unlivable.color, population: country.population }]
    })
    return entries
      .sort((a, b) => b.population - a.population)
      .slice(0, 10)
      .map((entry) => ({ point: entry.point, label: entry.label, color: entry.color }))
  }, [ready, file, year, things, dressing, iso3Of, fates, places, ended, doomed, kinds, nameOf])

  // Six labels at most: the event in view, then the warnings on the most populous countries, then the local news. The others keep their sign or dot.
  const signRoom = Math.max(0, 6 - marks.length), newsRoom = Math.max(0, signRoom - signs.length)
  const labelled = <T extends { label: string }>({ entries, room }: { entries: T[]; room: number }): T[] => entries.map((entry, k) => (k < room ? entry : { ...entry, label: '' }))

  const ranked = useMemo(() => {
    if (!ready || !ended || doomed) return null
    const order = dressing.grades
    const named = file.countries.flatMap((fate) => {
      const place = places[fate.iso3]
      const country = place === undefined ? undefined : byNumber.get(place.numeric)
      return country === undefined ? [] : [{ name: country.name, grade: fate.grade, population: country.population, rank: order.indexOf(fate.grade) }]
    })
    const best = named.filter((entry) => entry.rank <= 1).sort((a, b) => a.rank - b.rank || b.population - a.population)
    const worst = named.filter((entry) => entry.rank >= 3).sort((a, b) => b.rank - a.rank || b.population - a.population)
    const sum = (entries: { population: number }[]): number => entries.reduce((count, entry) => count + entry.population, 0)
    return { best: best.slice(0, 8), worst: worst.slice(0, 8), bestCount: best.length, worstCount: worst.length, bestPeople: sum(best), worstPeople: sum(worst) }
  }, [ready, ended, doomed, dressing, file, places, byNumber])

  const outcome = ready ? outcomes[file.outcome] : undefined
  /** What the pointer shows over a country: what has struck it so far, else her life there today or in 2100. */
  const statusOf = (numeric: string): string => {
    const iso3 = iso3Of.get(numeric)
    const country = byNumber.get(numeric)
    const fate = iso3 === undefined ? undefined : fates.get(iso3)
    const worst = ready && fate !== undefined ? worstOf({ indices: fate.by, events: file.events, year: year }) : undefined
    const reason = worst === undefined || iso3 === undefined ? undefined : reasonOf({ event: worst, iso3: iso3, thing: things.get(worst.id), kinds: kinds, nameOf: nameOf })
    const latest = iso3 === undefined ? [] : newsSoFar.filter((entry) => entry.thing.places[0] === iso3).slice(-2).reverse()
    const told = latest.length === 0 ? '' : ` · ${latest.map((entry) => `${entry.year}: ${entry.thing.name}`).join(' · ')}`
    if (ended && fate !== undefined) return `In 2100 her life is ${living[doomed ? 'unlivable' : fate.grade].name.toLowerCase()}${reason === undefined ? '' : ` · ${reason}`}${told}`
    if (reason !== undefined) return `${reason}${told}`
    if (country?.today === null || country === undefined) return 'Not followed'
    const today = living[likeliest({ shares: country.today, grades: dressing.grades }).grade].name.toLowerCase()
    return `${year > firstYear ? `Spared so far · in ${firstYear} her life was ${today}` : `Her life today is ${today}`}${told}`
  }
  const card = picked === null ? undefined : byNumber.get(picked.id)
  const pickedIso3 = picked === null ? undefined : iso3Of.get(picked.id)

  return (
    <div className="card grid min-w-0 gap-x-6 gap-y-4 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="mx-auto flex w-full max-w-[520px] flex-col gap-2">
        <div className="relative">
          <Globe serif marks={marks} arcs={arcs} color={focusColor} focus={marks.length > 0 ? marks[0].point : null} spin={picked === null && hover === null} onPick={setPicked} onHover={setHover} fills={fills} picked={picked?.id ?? null} signs={labelled({ entries: signs, room: signRoom })} news={labelled({ entries: newsDots, room: newsRoom })} />
          {hover !== null && (
            <div className="pointer-events-none absolute z-10 max-w-64 rounded-md px-2.5 py-1.5 text-xs" style={{ left: Math.min(hover.x + 14, 300), top: hover.y + 14, background: 'rgb(11 11 11 / 0.88)', color: '#fff' }}>
              <span className="font-semibold">{hover.name}</span>
              <br />
              {statusOf(hover.id)}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs muted">
          <span style={{ color: 'var(--ink)' }}>
            {ended ? 'In 2100' : 'Today'}, how{' '}
            <button type="button" popoverTarget="why-her" className="why">
              a woman of the low or middle class
            </button>{' '}
            lives:
          </span>
          {dressing.grades.map((key) => (
            <span key={key} title={living[key].text} className="cursor-help">
              <span className="square mr-1" style={{ background: living[key].color }} />
              {living[key].name}
            </span>
          ))}
          {!ended && (
            <>
              <span>
                <span className="square mr-1" style={{ background: warColor }} />
                at war or broken down
              </span>
              <span>
                <span className="square mr-1" style={{ background: struckColor }} />
                struck by a catastrophe
              </span>
            </>
          )}
          {arcs.length > 0 && focus !== undefined && (
            <span>
              <svg width="18" height="6" className="mr-1 inline-block align-middle" aria-hidden="true">
                <line x1="0" y1="3" x2="18" y2="3" stroke={focusColor} strokeWidth="1.5" strokeDasharray="4 3" />
              </svg>
              countries reached by: {titleOf({ event: focus.event, thing: things.get(focus.event.id), kinds: kinds, levels: levels, nameOf: nameOf })}
            </span>
          )}
        </div>
        <CountryCard
          card={card}
          picked={picked}
          fate={pickedIso3 === undefined ? undefined : fates.get(pickedIso3)}
          ended={ended}
          doomed={doomed}
          dressing={dressing}
          outcome={outcome}
          eventTitle={(index) => {
            const event = events[index]
            return event === undefined ? '' : `${event.year}: ${titleOf({ event: event, thing: things.get(event.id), kinds: kinds, levels: levels, nameOf: nameOf })}`
          }}
          news={pickedIso3 === undefined ? [] : newsSoFar.filter((entry) => entry.thing.places[0] === pickedIso3)}
          struggles={pickedIso3 === undefined ? [] : [...things.values()].filter((thing) => thing.kind === 'local' && thing.group === 'own' && thing.places[0] === pickedIso3)}
          withSi={ready && file.siYear !== null && file.siYear < year}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          {number === null ? (
            <p className="text-sm muted">Dealing a future</p>
          ) : (
            <div className="flex items-center gap-1 text-sm">
              <button type="button" className="pill pill-solo !px-2 !py-0.5 !text-xs" aria-label="Previous future" onClick={() => deal(number <= 1 ? total : number - 1)}>
                ‹
              </button>
              <label className="flex items-center gap-1">
                <span className="muted">Future</span>
                <input
                  className="tabular w-16 rounded border px-1.5 py-0.5 text-sm"
                  style={{ borderColor: 'var(--line)' }}
                  inputMode="numeric"
                  value={typed ?? number.toLocaleString('en-US')}
                  onFocus={(event) => event.currentTarget.select()}
                  onChange={(event) => setTyped(event.currentTarget.value)}
                  onBlur={pickTyped}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.currentTarget.blur()
                  }}
                  aria-label={`Future number, 1 to ${total}`}
                />
                <span className="tabular muted">of {total.toLocaleString('en-US')}</span>
              </label>
              <button type="button" className="pill pill-solo !px-2 !py-0.5 !text-xs" aria-label="Next future" onClick={() => deal(number >= total ? 1 : number + 1)}>
                ›
              </button>
            </div>
          )}
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className="pill pill-solo !px-2.5 !py-1 !text-xs" onClick={() => deal(randomFuture())}>
              Random future
            </button>
          </div>
        </div>
        <p className="serif tabular text-7xl leading-none tracking-tight">{year}</p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="pill pill-solo shrink-0 !px-3 !py-1 !text-xs"
            onClick={() => {
              if (ended) deal(number ?? randomFuture())
              else {
                setMoved(true)
                setPlaying(!running)
                follow.current = true
              }
            }}
          >
            {ended ? 'Replay' : running ? 'Pause' : 'Play'}
          </button>
          <Century events={events.filter((event) => event.year <= year)} year={year} things={things} kinds={kinds} siYear={ready ? file.siYear : null} finalYear={finalYear} onScrub={scrub} />
        </div>
        <ol
          ref={list}
          className="relative flex h-[26rem] flex-col gap-2 overflow-y-auto pr-1"
          onWheel={() => {
            follow.current = false
          }}
          onTouchMove={() => {
            follow.current = false
          }}
          onTouchStart={hold}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') setHovering(true)
          }}
          onPointerLeave={() => setHovering(false)}
          onScroll={(event) => {
            const box = event.currentTarget
            if (box.scrollHeight - box.scrollTop - box.clientHeight < 8) follow.current = true
          }}
        >
          {!ready && <li className="text-sm muted">Dealing a future…</li>}
          {ready && blocksSoFar.length === 0 && <li className="text-sm muted">Nothing has happened yet.</li>}
          {blocksSoFar.map((block) => {
            const full = unfolded.has(block.year)
            const played = block.year === year && !ended
            const mains = full ? block.mains : block.mains.slice(0, played ? playedEvents : foldedEvents)
            const countries = full ? block.news : played ? block.news.slice(0, playedCountries) : block.news.slice(0, Math.max(0, foldedEvents - mains.length))
            const hiddenEvents = block.mains.length - mains.length
            const hiddenNews = block.newsCount - countries.reduce((sum, group) => sum + group.entries.length, 0)
            const more = [
              hiddenEvents > 0 ? `${hiddenEvents} more ${hiddenEvents === 1 ? 'event' : 'events'}` : '',
              hiddenNews > 0 ? `${hiddenNews} ${countries.length > 0 ? 'more ' : ''}local news in ${block.news.length - countries.length} ${block.news.length - countries.length === 1 ? 'country' : 'countries'}` : '',
            ].filter((part) => part !== '')
            return (
              <li key={block.year} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-2">
                <button
                  type="button"
                  className="tabular sticky top-0 self-start text-left text-sm font-semibold"
                  style={{ color: played ? 'var(--ink)' : 'var(--muted)' }}
                  aria-expanded={full}
                  onClick={() => unfold(block.year, !full)}
                >
                  {block.year}
                </button>
                <div className="flex min-w-0 flex-col gap-0.5">
                  {mains.map((index, rank) => {
                    const event = events[index]
                    const thing = things.get(event.id)
                    const isOpen = open === index || (open === null && openNews === null && played && rank === 0)
                    return (
                      <div key={index} className="text-sm">
                        <button
                          type="button"
                          className={`text-left ${event.level >= 3 || rank === 0 ? 'font-semibold' : ''}`}
                          onClick={() => {
                            hold()
                            setOpen(open === index ? null : index)
                            setOpenNews(null)
                          }}
                        >
                          <span className="square mr-1.5" style={{ background: colorOf({ event: event, thing: thing, kinds: kinds }) }} />
                          {titleOf({ event: event, thing: thing, kinds: kinds, levels: levels, nameOf: nameOf })}
                        </button>
                        {isOpen && <EventDetail event={event} thing={thing} events={events} things={things} kinds={kinds} levels={levels} nameOf={nameOf} withSi={ready && file.siYear !== null && file.siYear < event.year} />}
                      </div>
                    )
                  })}
                  {countries.map((group) => {
                    const opened = group.entries.find((entry) => entry.key === openNews)
                    return (
                      <div key={group.iso3} className="text-xs">
                        <span className="mr-1.5 font-semibold">{group.name}</span>
                        {group.entries.map((entry, at) => (
                          <span key={entry.key}>
                            {at > 0 && <span className="muted"> · </span>}
                            <button
                              type="button"
                              className={`text-left ${openNews === entry.key ? 'underline' : ''}`}
                              onClick={() => {
                                hold()
                                setOpenNews(openNews === entry.key ? null : entry.key)
                                setOpen(null)
                              }}
                            >
                              <span className="square mr-1" style={{ background: toneColors[entry.thing.tone ?? 'bad'], width: '0.45rem', height: '0.45rem' }} />
                              {entry.thing.name}
                            </button>
                          </span>
                        ))}
                        {opened !== undefined && <NewsDetail entry={opened} events={events} things={things} kinds={kinds} levels={levels} nameOf={nameOf} withSi={ready && file.siYear !== null && file.siYear < opened.year} />}
                      </div>
                    )
                  })}
                  {more.length > 0 && (
                    <button type="button" className="self-start text-left text-xs muted underline decoration-dotted underline-offset-2" onClick={() => unfold(block.year, true)}>
                      + {more.join(' · ')}
                    </button>
                  )}
                  {full && (block.mains.length > foldedEvents || block.news.length > 0) && (
                    <button type="button" className="self-start text-xs muted underline decoration-dotted underline-offset-2" onClick={() => unfold(block.year, false)}>
                      Fold {block.year}
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
        <div className="min-h-24 rounded-md p-4" style={ended && outcome !== undefined ? { background: outcome.color, color: outcome.ink } : { background: 'var(--surface-2)' }}>
          {ended && outcome !== undefined ? (
            <>
              <p className="serif text-3xl leading-tight">
                {year}: {outcome.name}
              </p>
              <p className="mt-1 text-sm">{outcome.text}</p>
              <p className="mt-2 text-xs">{(outcome.share * 100).toFixed(outcome.share < 0.1 ? 1 : 0)} futures in 100 end this way</p>
              <button type="button" className="mt-3 rounded-full px-3 py-1.5 text-sm font-semibold" style={{ background: outcome.ink, color: outcome.color }} onClick={() => deal(randomFuture())}>
                Watch another future
              </button>
            </>
          ) : (
            <p className="text-sm muted">The future ends in 2100.</p>
          )}
        </div>
        {ranked !== null && (
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <Places title={<>Best for <Her>her</Her> in 2100 · {ranked.bestCount} countries, {people(ranked.bestPeople)} people</>} entries={ranked.best} />
            <Places title={<>Worst for <Her>her</Her> in 2100 · {ranked.worstCount} countries, {people(ranked.worstPeople)} people</>} entries={ranked.worst} />
          </div>
        )}
      </div>
    </div>
  )
}

/** What Wikipedia says of the thing, the chance Jev gave it, what made it likelier and which countries it reached. */
function EventDetail({ event, thing, events, things, kinds, levels, nameOf, withSi }: { event: ChronicleEvent; thing: ShownThing | undefined; events: ChronicleEvent[]; things: Map<string, ShownThing>; kinds: Record<string, FilmKind>; levels: string[]; nameOf: (iso3: string) => string; withSi: boolean }) {
  const occasion = event.occasion === null ? undefined : things.get(event.occasion)
  const quoted = thing ?? occasion
  const groups = (['ruined', 'war', 'touched'] as const).map((hit) => ({ hit: hit, names: event.reach.filter((entry) => entry.hit === hit).map((entry) => nameOf(entry.iso3)) })).filter((group) => group.names.length > 0)
  const hitWords = { ruined: 'Struck among the hardest', war: 'Drawn in', touched: 'Suffer the consequences' }
  // The war or breakdown a catastrophe grows out of is said once, as its occasion.
  const likelier = event.after.map((index) => events[index]).filter((earlier): earlier is ChronicleEvent => earlier !== undefined && earlier.id !== event.occasion)
  if ((quoted?.lead ?? null) === null && event.chance === null && occasion === undefined && likelier.length === 0 && groups.length === 0) return null
  return (
    <div className="mb-2 mt-1 flex flex-col gap-1 border-l-2 pl-3 text-xs" style={{ borderColor: 'var(--line)' }}>
      {quoted?.lead !== null && quoted?.lead !== undefined && quoted.article !== null && (
        <p>
          “{quoted.lead}”{' '}
          <a className="muted underline" href={wikiUrl({ source: quoted.article })} target="_blank" rel="noreferrer">
            Wikipedia, {quoted.article.article}
          </a>
        </p>
      )}
      {event.chance !== null && (
        <p className="muted">
          Jev: {percent(event.chance)} that it {event.ends ? 'ends' : 'happens'} by 2100, {withSi ? 'with' : 'without'} superintelligence
        </p>
      )}
      {event.occasion !== null && occasion !== undefined && <p className="muted">It happens through {occasion.kind === 'war' ? `the war between ${occasion.name}` : `the breakdown of ${occasion.name}`}.</p>}
      {likelier.length > 0 && (
        <p className="muted">
          Made likelier by:{' '}
          {likelier
            .map((earlier) => `${titleOf({ event: earlier, thing: things.get(earlier.id), kinds: kinds, levels: levels, nameOf: nameOf })} (${earlier.year})`)
            .join('; ')}
        </p>
      )}
      {groups.map((group) => (
        <p key={group.hit}>
          <span className="font-semibold">{hitWords[group.hit]}:</span> {group.names.join(', ')}
        </p>
      ))}
    </div>
  )
}

/** Local news: the lines of Wikipedia Jev judged it on (from its country's file), Jev's chance and what made it likelier. */
function NewsDetail({ entry, events, things, kinds, levels, nameOf, withSi }: { entry: LocalNews; events: ChronicleEvent[]; things: Map<string, ShownThing>; kinds: Record<string, FilmKind>; levels: string[]; nameOf: (iso3: string) => string; withSi: boolean }) {
  const { thing } = entry
  const iso3 = thing.places[0] ?? ''
  const [file, setFile] = useState<CountryNewsFile | null>(null)
  useEffect(() => {
    let live = true
    void fetch(`/deep/countries/${iso3}.json`)
      .then((response) => (response.ok ? (response.json() as Promise<CountryNewsFile>) : null))
      .then((loaded) => {
        if (live) setFile(loaded)
      })
    return () => {
      live = false
    }
  }, [iso3])
  // Sentences before table rows, a few of each.
  const quotes = (file?.news.find((news) => news.id === thing.id)?.quotes ?? []).sort((a, b) => Number(a.row) - Number(b.row)).slice(0, 3)
  const chance = thing.by2100 === null ? null : withSi ? thing.by2100.with : thing.by2100.without
  const likelier = entry.after.map((index) => events[index]).filter((earlier): earlier is ChronicleEvent => earlier !== undefined)
  return (
    <div className="mb-2 mt-1 flex flex-col gap-1 border-l-2 pl-3 text-xs" style={{ borderColor: 'var(--line)', color: 'var(--ink)' }}>
      {quotes.map((quote) => (
        <p key={quote.text}>
          {quote.row ? quote.text : `“${quote.text}”`}{' '}
          <a className="muted underline" href={quote.url} target="_blank" rel="noreferrer">
            Wikipedia, {quote.article}
          </a>
        </p>
      ))}
      {chance !== null && (
        <p className="muted">
          Jev: {percent(chance)} that it happens by 2100, {withSi ? 'with' : 'without'} superintelligence
          {thing.proposedBy !== null ? ` · named by ${thing.proposedBy} from Wikipedia` : ''}
        </p>
      )}
      {likelier.length > 0 && <p className="muted">Made likelier by: {likelier.map((earlier) => `${titleOf({ event: earlier, thing: things.get(earlier.id), kinds: kinds, levels: levels, nameOf: nameOf })} (${earlier.year})`).join('; ')}</p>}
    </div>
  )
}

function Places({ title, entries }: { title: ReactNode; entries: { name: string; grade: LivingKey }[] }) {
  return (
    <div>
      <p className="text-xs muted">{title}</p>
      <p>
        {entries.length === 0
          ? 'None'
          : entries.map((entry, index) => (
              <span key={entry.name}>
                {index > 0 ? ', ' : ''}
                <span className="square mr-1" style={{ background: living[entry.grade].color }} />
                {entry.name}
              </span>
            ))}
      </p>
    </div>
  )
}

const hitText: Record<CountryFate['hit'], string> = {
  ruined: 'struck among the hardest by a catastrophe',
  war: 'at war, or its state broke down',
  touched: 'suffered the consequences of wars and catastrophes elsewhere',
  spared: 'barely reached by the wars and catastrophes elsewhere',
}

/** One country: her life today and in 2100 in this future, why, Jev's chances, and Wikipedia's figures. */
function CountryCard({
  card,
  picked,
  fate,
  ended,
  doomed,
  dressing,
  outcome,
  eventTitle,
  news,
  struggles,
  withSi,
}: {
  card: Dressing['countries'][number] | undefined
  picked: { id: string; name: string } | null
  fate: CountryFate | undefined
  ended: boolean
  doomed: boolean
  dressing: Dressing
  outcome: Outcome | undefined
  eventTitle: (index: number) => string
  /** Its local news in this future so far, and its own struggles with Jev's chances. */
  news: LocalNews[]
  struggles: ShownThing[]
  withSi: boolean
}) {
  if (card === undefined)
    return (
      <div className="min-h-20 rounded-md p-3 text-sm" style={{ background: 'var(--surface-2)' }}>
        <p className="muted">{picked !== null ? `${picked.name}: no figures` : 'Pick a country on the globe'}</p>
      </div>
    )
  const now = card.today === null ? null : likeliest({ shares: card.today, grades: dressing.grades })
  const numbers = card.figures.filter((figure) => figure.value !== null || figure.text !== null)
  const sentences = card.figures.filter((figure) => figure.quote !== null)
  return (
    <div className="rounded-md p-3 text-sm" style={{ background: 'var(--surface-2)' }}>
      <p className="font-semibold">{card.name}</p>
      <p className="tabular text-xs muted">
        {people(card.population)} people
        {card.happiness === null ? '' : ` · rate their lives ${card.happiness.toFixed(1)} out of 10, ${ordinal(card.happinessRank ?? 0)} of ${dressing.happinessCount}`}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
        {now === null ? (
          <span className="text-xs muted">Not asked: fewer than a million people</span>
        ) : (
          <>
            <span className="text-xs muted">
              <Her>Her</Her> life today
            </span>
            <span className="rounded px-1.5 py-0.5 text-xs font-semibold" style={{ background: living[now.grade].color, color: living[now.grade].ink }}>
              {living[now.grade].name}
            </span>
            {ended && fate !== undefined && (
              <>
                <span className="text-xs muted">in 2100, in this future</span>
                <span className="rounded px-1.5 py-0.5 text-xs font-semibold" style={{ background: living[fate.grade].color, color: living[fate.grade].ink }}>
                  {doomed ? 'Doom' : living[fate.grade].name}
                </span>
              </>
            )}
          </>
        )}
      </div>
      {ended && fate !== undefined && !doomed && (
        <div className="mt-2 text-xs">
          <p>
            The world: {outcome?.name.toLowerCase() ?? ''}. {card.name}: {hitText[fate.hit]}
            {fate.by.length > 0 ? ` (${eventTitle(fate.by[0])})` : ''}; it got the century's new technologies {fate.access === 'early' ? 'within ten years' : 'late or never'}.
          </p>
          <div className="mt-1 flex h-3 w-full overflow-hidden rounded" title="Jev's chances for her life in this case">
            {fate.odds.map((share, index) => (
              <div key={dressing.grades[index]} style={{ width: `${share * 100}%`, background: living[dressing.grades[index]].color }} />
            ))}
          </div>
          <p className="mt-0.5 muted">
            Jev for this case: {fate.odds.map((share, index) => `${living[dressing.grades[index]].name} ${percent(share)}`).join(' · ')}. The page shows the likeliest.
          </p>
        </div>
      )}
      {news.length > 0 && (
        <div className="mt-2">
          <p className="text-xs font-semibold">In this future so far</p>
          <ul className="mt-0.5 flex flex-col gap-0.5 text-xs">
            {news.slice(-8).map((entry) => (
              <li key={entry.key}>
                <span className="tabular muted">{entry.year}</span> <span className="square mx-1" style={{ background: toneColors[entry.thing.tone ?? 'bad'], width: '0.45rem', height: '0.45rem' }} />
                {entry.thing.name}
              </li>
            ))}
          </ul>
        </div>
      )}
      {struggles.length > 0 && (
        <div className="mt-2">
          <p className="text-xs font-semibold">What it is going through · Jev's chance by 2100</p>
          <dl className="mt-0.5 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 text-xs">
            {struggles.map((thing) => (
              <div key={thing.id} className="contents">
                <dt title={thing.lead ?? undefined}>
                  <span className="square mr-1" style={{ background: toneColors[thing.tone ?? 'bad'], width: '0.45rem', height: '0.45rem' }} />
                  {thing.name}
                </dt>
                <dd className="tabular text-right">{thing.by2100 === null ? '' : percent(withSi ? thing.by2100.with : thing.by2100.without)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {[
        { title: 'Her rights and health', rows: numbers.filter((figure) => figure.her), folded: false },
        { title: 'Her household and country', rows: numbers.filter((figure) => !figure.her && !figure.local), folded: false },
        { title: 'Its economy, food, power and migration', rows: numbers.filter((figure) => figure.local), folded: true },
      ].map((group) => {
        if (group.rows.length === 0) return null
        const list = (
          <dl className="mt-0.5 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 text-xs">
            {group.rows.map((figure, index) => (
              <div key={`${figure.label}-${index}`} className="contents">
                <dt className="muted">{figure.label}</dt>
                <dd className={figure.text === null ? 'tabular text-right' : 'max-w-28 text-right sm:max-w-48'}>{figure.text ?? figureText({ figure: figure })}</dd>
              </div>
            ))}
          </dl>
        )
        return group.folded ? (
          <details key={group.title} className="mt-2">
            <summary className="cursor-pointer text-xs font-semibold"><HerText text={group.title} /></summary>
            {list}
          </details>
        ) : (
          <div key={group.title} className="mt-2">
            <p className="text-xs font-semibold"><HerText text={group.title} /></p>
            {list}
          </div>
        )
      })}
      {sentences.map((figure) => (
        <p key={figure.label} className="mt-2 text-xs">
          <span className="muted">{figure.label}: </span>“{figure.quote}”
        </p>
      ))}
    </div>
  )
}

const strip = { width: 1000, height: 76, left: 14, right: 14, line: 40 }
const stripX = (year: number): number => strip.left + ((year - firstYear) / (lastYear - firstYear)) * (strip.width - strip.left - strip.right)

/**
 * The century as one line, and the slider through it: a tick for each event so far, taller for catastrophes, black from
 * the year superintelligence exists. Click or drag anywhere on it, or use the arrow keys, to go to a year.
 */
function Century({ events, year, things, kinds, siYear, finalYear, onScrub }: { events: ChronicleEvent[]; year: number; things: Map<string, ShownThing>; kinds: Record<string, FilmKind>; siYear: number | null; finalYear: number; onScrub: (year: number) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const withSi = siYear !== null && siYear <= year
  const yearAt = (clientX: number): number => {
    const box = svg.current?.getBoundingClientRect()
    if (box === undefined || box.width === 0) return year
    const x = ((clientX - box.left) / box.width) * strip.width
    const raw = firstYear + ((x - strip.left) / (strip.width - strip.left - strip.right)) * (lastYear - firstYear)
    return Math.max(firstYear, Math.min(finalYear, Math.round(raw)))
  }
  const keys: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${strip.width} ${strip.height}`}
      className="min-w-0 flex-1 cursor-pointer touch-none select-none"
      role="slider"
      tabIndex={0}
      aria-label="Year"
      aria-valuemin={firstYear}
      aria-valuemax={finalYear}
      aria-valuenow={year}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        onScrub(yearAt(event.clientX))
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) onScrub(yearAt(event.clientX))
      }}
      onKeyDown={(event) => {
        const to = event.key === 'Home' ? firstYear : event.key === 'End' ? finalYear : keys[event.key] === undefined ? null : year + keys[event.key]
        if (to === null) return
        event.preventDefault()
        onScrub(Math.max(firstYear, Math.min(finalYear, to)))
      }}
    >
      <rect x="0" y="0" width={strip.width} height={strip.height} fill="transparent" />
      <line x1={stripX(firstYear)} x2={stripX(finalYear)} y1={strip.line} y2={strip.line} stroke="var(--line)" strokeWidth="8" strokeLinecap="round" />
      <line x1={stripX(firstYear)} x2={stripX(year)} y1={strip.line} y2={strip.line} stroke="var(--ink-muted)" strokeWidth="8" strokeLinecap="round" />
      {withSi && <line x1={stripX(siYear)} x2={stripX(year)} y1={strip.line} y2={strip.line} stroke="#0b0b0b" strokeWidth="6" />}
      {events.map((event, index) => {
        const tall = 6 + event.level * 5
        return <rect key={index} x={stripX(event.year) - 1.5} y={strip.line - 3 - tall} width="3" height={tall} fill={colorOf({ event: event, thing: things.get(event.id), kinds: kinds })} />
      })}
      <circle cx={stripX(year)} cy={strip.line} r="12" fill="#0b0b0b" stroke="#fff" strokeWidth="3" />
      {[firstYear, 2050, 2075, lastYear].map((mark) => (
        <text key={mark} x={stripX(mark)} y={strip.height - 2} textAnchor={mark === lastYear ? 'end' : mark === firstYear ? 'start' : 'middle'} fontSize="22" fill="var(--ink-muted)">
          {mark}
        </text>
      ))}
    </svg>
  )
}
