import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Globe, type GlobeMark } from './Globe.tsx'
import { living, type LivingKey } from '../data/living.ts'
import { dressFuture, likeliest, todayScore, type CountryFigure, type CountryOdds, type DressedEvent, type Dressing, type Fate } from '../model/dress.ts'
import { drawFuture, firstYear, lastYear, type Model } from '../model/futures.ts'

/** A kind of event: its name and colour, the dots the globe shows when it happens, and what those dots are (the box's own line). */
export type FilmKind = { name: string; color: string; marks: GlobeMark[]; place: string }
type Outcome = { name: string; color: string; ink: string; text: string; share: number }
type Props = {
  model: Model
  /** Futures are numbered 1 to `total`; the odds on the page are counted over exactly these. */
  total: number
  kinds: Record<string, FilmKind>
  levels: string[]
  outcomes: Record<string, Outcome>
  causes: Record<string, string>
  seconds: number
  /** Places: where each catastrophe starts, and how a woman of the low or middle class lives in each country. Null when Jev has not been asked. */
  dressing: Dressing | null
}

/** The land of the globe by the worst level reached so far: grey, then redder; blue if the century ends in abundance. */
const landByLevel = ['#dfdfda', '#dfdfda', '#ecc5c0', '#e39c95', '#c9635d', '#4a0d0c']
const abundantLand = '#8db8ea'
/** A country struck by a catastrophe: bright red, whatever her life was. */
const struckColor = '#ff2d20'

const mix = ({ from, to, part }: { from: string; to: string; part: number }): string => {
  const a = Number.parseInt(from.slice(1), 16)
  const b = Number.parseInt(to.slice(1), 16)
  const channel = (shift: number): number => Math.round(((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * Math.min(1, Math.max(0, part)))
  return `#${[16, 8, 0].map((shift) => channel(shift).toString(16).padStart(2, '0')).join('')}`
}
/** Her life today as a colour: the grades' colours, blended by Jev's chances (0 great … 4 unlivable). */
const scoreColor = ({ score, grades }: { score: number; grades: LivingKey[] }): string => {
  const low = Math.min(grades.length - 2, Math.floor(score))
  return mix({ from: living[grades[low]].color, to: living[grades[low + 1]].color, part: score - low })
}

const eventLine = ({ event, kinds, levels }: { event: DressedEvent; kinds: Record<string, FilmKind>; levels: string[] }): string =>
  `${kinds[event.kind]?.name ?? event.kind}${event.level === 0 ? '' : ` · level ${event.level} · ${levels[event.level]}`}${event.scene === null ? '' : ` · ${event.scene.name}`}`

const people = (count: number): string => (count >= 1e9 ? `${(count / 1e9).toFixed(1)} billion` : count >= 1e6 ? `${(count / 1e6).toFixed(count >= 1e8 ? 0 : 1)} million` : count.toLocaleString('en-US'))
const ordinal = (rank: number): string => `${rank}${rank % 100 >= 11 && rank % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][rank % 10] ?? 'th')}`
const figureText = ({ figure }: { figure: CountryFigure }): string => {
  const value = figure.value ?? 0
  const shown = Math.abs(value) >= 100 ? Math.round(value).toLocaleString('en-US') : value.toLocaleString('en-US', { maximumFractionDigits: 2 })
  return figure.unit === '%' ? `${shown}%` : figure.unit === '$' ? `$${shown}` : figure.unit === null ? shown : `${shown} ${figure.unit}`
}

/** The future this visit was dealt: the number in the address when it carries one, otherwise one at random, drawn once. */
let dealt: number | null = null
const dealtSeed = ({ total }: { total: number }): number => {
  if (dealt === null) {
    const asked = Number(new URLSearchParams(window.location.search).get('future'))
    dealt = Number.isInteger(asked) && asked >= 1 && asked <= total ? asked : 1 + Math.floor(Math.random() * total)
  }
  return dealt
}
const never = (): (() => void) => () => undefined
const prefersStill = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Plays one future, 2026 to 2100. The future is drawn from the model by its number, so the same number always
 * gives the same future; a new visit gets a number at random, which makes each outcome appear as often as its chance.
 * The globe starts as the world is today, every country coloured by how a woman of the low or middle class lives
 * there; it marks in red each country a catastrophe strikes, and ends with how she lives in each country in 2100.
 */
export function FutureFilm({ model, total, kinds, levels, outcomes, causes, seconds, dressing }: Props) {
  // On the server there is no future yet; the browser deals one as soon as it takes over.
  const first = useSyncExternalStore<number | null>(
    never,
    () => dealtSeed({ total: total }),
    () => null,
  )
  const still = useSyncExternalStore(never, prefersStill, () => false)
  const [chosen, setChosen] = useState<number | null>(null)
  const [reached, setReached] = useState(firstYear)
  const [picked, setPicked] = useState<{ id: string; name: string } | null>(null)
  const list = useRef<HTMLOListElement>(null)

  const seed = chosen ?? first
  const future = useMemo(() => (seed === null ? null : drawFuture({ model: model, seed: seed })), [model, seed])
  const dressed = useMemo(() => (future === null || dressing === null ? null : dressFuture({ future: future, dressing: dressing })), [future, dressing])
  // Doom ends the story the year it happens: nothing after it is told.
  const finalYear = future?.events.find((event) => event.level === 5)?.year ?? lastYear
  // A visitor who asked for no motion sees the end at once.
  const year = still ? finalYear : Math.min(reached, finalYear)
  const ended = seed !== null && year >= finalYear

  useEffect(() => {
    if (seed === null || ended) return
    const step = (seconds * 1000) / (lastYear - firstYear)
    const timer = window.setInterval(() => {
      if (!document.hidden) setReached((current) => Math.min(lastYear, current + 1))
    }, step)
    return () => window.clearInterval(timer)
  }, [seed, ended, seconds])

  const events: DressedEvent[] = dressed?.events ?? future?.events.map((event) => ({ ...event, scene: null })) ?? []
  const shown = events.filter((event) => event.year <= year)
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' })
  }, [shown.length])

  const deal = (next: number): void => {
    setChosen(next)
    setReached(firstYear)
    window.history.replaceState(null, '', `?future=${next}`)
  }

  const byNumber = useMemo(() => new Map((dressing?.countries ?? []).map((country) => [country.numeric, country])), [dressing])
  const fateOf = useMemo(() => new Map((dressed?.fates ?? []).map((fate) => [fate.numeric, fate])), [dressed])
  const doomed = future?.outcome === 'doom'

  const latest = shown.at(-1)
  const kind = latest === undefined ? undefined : kinds[latest.kind]
  const recent = latest !== undefined && year - latest.year <= 6 && kind !== undefined
  // The places of the latest event: where it starts, else the box its chain ranks first.
  const sceneMarks: GlobeMark[] =
    latest?.scene === null || latest?.scene === undefined
      ? []
      : latest.scene.places.flatMap((place) => {
          const country = byNumber.get(place)
          return country === undefined ? [] : [{ place: place, point: country.point, share: null, label: country.name, pulse: latest.level >= 2 }]
        })
  const marks = !recent ? [] : sceneMarks.length > 0 ? sceneMarks : (kind?.marks ?? [])
  const outcome = future === null ? undefined : outcomes[future.outcome]
  const worstSoFar = shown.reduce((worst, event) => Math.max(worst, event.level), 0)
  const land = ended && future?.outcome === 'abundance' ? abundantLand : landByLevel[worstSoFar]

  // Every country's colour: her life today, bright red once a catastrophe strikes it, and her life in 2100 at the end.
  const fills = useMemo(() => {
    if (dressing === null || dressed === null) return undefined
    const colours: Record<string, string> = {}
    for (const country of dressing.countries) if (country.today !== null) colours[country.numeric] = scoreColor({ score: todayScore({ today: country.today }), grades: dressing.grades })
    for (const fate of dressed.fates) {
      if (ended) {
        if (doomed) colours[fate.numeric] = outcomes.doom?.color ?? living.unlivable.color
        else if (fate.grade !== null) colours[fate.numeric] = living[fate.grade].color
      } else if (fate.struck !== null && fate.struck.year <= year) colours[fate.numeric] = struckColor
    }
    return colours
  }, [dressing, dressed, year, ended, doomed, outcomes])

  // Where life is best and worst in 2100, the most populous first, and how many countries moved up or down from today.
  const ranked = useMemo(() => {
    if (dressing === null || dressed === null || !ended || doomed) return null
    const order = dressing.grades
    const named = dressed.fates.flatMap((fate) => {
      const country = byNumber.get(fate.numeric)
      if (fate.grade === null || country === undefined || country.today === null) return []
      const now = order.indexOf(likeliest({ shares: country.today, grades: order }).grade)
      return [{ name: country.name, grade: fate.grade, population: country.population, rank: order.indexOf(fate.grade), moved: now - order.indexOf(fate.grade) }]
    })
    const best = named.filter((entry) => entry.rank <= 1).sort((a, b) => a.rank - b.rank || b.population - a.population)
    const worst = named.filter((entry) => entry.rank >= 3).sort((a, b) => b.rank - a.rank || b.population - a.population)
    const sum = (entries: { population: number }[]): number => entries.reduce((total, entry) => total + entry.population, 0)
    const up = named.filter((entry) => entry.moved > 0)
    const down = named.filter((entry) => entry.moved < 0)
    return { best: best.slice(0, 6), worst: worst.slice(0, 6), bestCount: best.length, worstCount: worst.length, bestPeople: sum(best), worstPeople: sum(worst), up: up.length, upPeople: sum(up), down: down.length, downPeople: sum(down) }
  }, [dressing, dressed, ended, doomed, byNumber])

  const card = picked === null ? undefined : byNumber.get(picked.id)

  return (
    <div className="card grid min-w-0 gap-x-6 gap-y-4 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="mx-auto flex w-full max-w-[520px] flex-col gap-2">
        <Globe marks={marks} arcs={[]} color={recent && kind !== undefined ? kind.color : '#0b0b0b'} focus={recent && marks.length > 0 ? marks[0].point : null} spin={picked === null} onPick={setPicked} land={land} fills={fills} picked={picked?.id ?? null} />
        {dressing !== null && (
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs muted">
            <span>{ended ? 'In 2100' : 'Today'}, how a woman of the low or middle class lives:</span>
            {dressing.grades.map((key) => (
              <span key={key}>
                <span className="square mr-1" style={{ background: living[key].color }} />
                {living[key].name}
              </span>
            ))}
            {!ended && (
              <span>
                <span className="square mr-1" style={{ background: struckColor }} />
                struck
              </span>
            )}
          </div>
        )}
        <CountryCard card={card} picked={picked} fate={card === undefined ? undefined : fateOf.get(card.numeric)} year={year} ended={ended} doomed={doomed} dressing={dressing} causes={causes} levels={levels} hint={recent && latest?.scene !== null && latest?.scene !== undefined ? `${latest.year}: ${latest.scene.name}` : null} />
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="tabular text-sm muted">
            {seed === null ? (
              'Drawing a future'
            ) : (
              <>
                <a className="underline" href={`?future=${seed}`} title="The address of this future: the same number always plays the same future">
                  Future {seed.toLocaleString('en-US')}
                </a>{' '}
                of {total.toLocaleString('en-US')}
              </>
            )}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {!ended && (
              <button type="button" className="pill pill-solo !px-2.5 !py-1 !text-xs" onClick={() => setReached(lastYear)}>
                Go to the end
              </button>
            )}
            <button type="button" className="pill pill-solo !px-2.5 !py-1 !text-xs" onClick={() => deal(1 + Math.floor(Math.random() * total))}>
              Another future
            </button>
          </div>
        </div>
        <p className="serif tabular text-7xl leading-none tracking-tight">{year}</p>
        <ol ref={list} className="flex h-64 flex-col gap-1.5 overflow-y-auto pr-1" aria-live="polite">
          {shown.length === 0 && <li className="text-sm muted">Nothing has happened yet.</li>}
          {shown.map((event, index) => (
            <li key={`${event.year}-${event.kind}-${event.level}`} className="grid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-2 text-sm" style={{ opacity: index === shown.length - 1 || ended ? 1 : 0.6 }}>
              <span className="tabular muted">{event.year}</span>
              <span className={event.level >= 3 ? 'font-semibold' : undefined}>
                <span className="square mr-1.5" style={{ background: kinds[event.kind]?.color ?? '#0b0b0b' }} />
                {eventLine({ event: event, kinds: kinds, levels: levels })}
              </span>
            </li>
          ))}
        </ol>
        <div className="min-h-24 rounded-md p-4" style={ended && outcome !== undefined ? { background: outcome.color, color: outcome.ink } : { background: 'var(--surface-2)' }}>
          {ended && future !== null && outcome !== undefined ? (
            <>
              <p className="serif text-3xl leading-tight">
                {year}: {outcome.name}
              </p>
              <p className="mt-1 text-sm">{outcome.text}</p>
              <p className="mt-2 text-xs">
                {future.root !== null && future.worst >= 2 ? `Started with ${causes[future.root]?.toLowerCase() ?? future.root} · ` : ''}
                {(outcome.share * 100).toFixed(outcome.share < 0.1 ? 1 : 0)} futures in 100 end this way
              </p>
            </>
          ) : (
            <p className="text-sm muted">The future ends in 2100.</p>
          )}
        </div>
        {ranked !== null && (
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <Places title={`Best for her in 2100 · ${ranked.bestCount} countries, ${people(ranked.bestPeople)} people`} entries={ranked.best} />
            <Places title={`Worst for her in 2100 · ${ranked.worstCount} countries, ${people(ranked.worstPeople)} people`} entries={ranked.worst} />
            <p className="text-xs muted sm:col-span-2">
              Against her likeliest life today: better in {ranked.up} countries ({people(ranked.upPeople)} people), worse in {ranked.down} ({people(ranked.downPeople)}).
            </p>
          </div>
        )}
      </div>
      <Century events={shown} year={year} kinds={kinds} siYear={future?.siYear ?? null} />
    </div>
  )
}

function Places({ title, entries }: { title: string; entries: { name: string; grade: LivingKey }[] }) {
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

/** What the globe says of one country, and more: her life today and in 2100 in this future, what struck it, and Wikipedia's figures. */
function CountryCard({
  card,
  picked,
  fate,
  year,
  ended,
  doomed,
  dressing,
  causes,
  levels,
  hint,
}: {
  card: CountryOdds | undefined
  picked: { id: string; name: string } | null
  fate: Fate | undefined
  year: number
  ended: boolean
  doomed: boolean
  dressing: Dressing | null
  causes: Record<string, string>
  levels: string[]
  hint: string | null
}) {
  if (card === undefined || dressing === null)
    return (
      <div className="min-h-20 rounded-md p-3 text-sm" style={{ background: 'var(--surface-2)' }}>
        <p className="muted">{picked !== null ? `${picked.name}: no figures` : (hint ?? 'Pick a country on the globe')}</p>
      </div>
    )
  const now = card.today === null ? null : likeliest({ shares: card.today, grades: dressing.grades })
  const struck = fate?.struck !== null && fate?.struck !== undefined && fate.struck.year <= year ? fate.struck : null
  const later = ended && fate !== undefined && fate.grade !== null ? fate.grade : null
  // Figures and the words of laws, in the order of Wikipedia's lists, in two groups: hers, then her household's and country's.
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
            <span className="text-xs muted">Her life today</span>
            <span className="rounded px-1.5 py-0.5 text-xs font-semibold" style={{ background: living[now.grade].color, color: living[now.grade].ink }}>
              {living[now.grade].name} {Math.round(now.share * 100)}%
            </span>
            {later !== null && (
              <>
                <span className="text-xs muted">→ in 2100, in this future</span>
                <span className="rounded px-1.5 py-0.5 text-xs font-semibold" style={{ background: living[later].color, color: living[later].ink }}>
                  {doomed ? 'Doom' : living[later].name}
                </span>
              </>
            )}
          </>
        )}
      </div>
      {struck !== null && (
        <p className="mt-1 text-xs font-semibold" style={{ color: struckColor }}>
          {struck.year}: struck by {causes[struck.kind]?.toLowerCase() ?? struck.kind}
          {struck.scene === null ? '' : `, ${struck.scene.name}`}, level {struck.level} · {levels[struck.level]}
        </p>
      )}
      {[
        { title: 'Her rights and health', rows: numbers.filter((figure) => figure.her) },
        { title: 'Her household and country', rows: numbers.filter((figure) => !figure.her) },
      ].map(
        (group) =>
          group.rows.length > 0 && (
            <div key={group.title} className="mt-2">
              <p className="text-xs font-semibold">{group.title}</p>
              <dl className="mt-0.5 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 text-xs">
                {group.rows.map((figure, index) => (
                  <div key={`${figure.label}-${index}`} className="contents">
                    <dt className="muted">{figure.label}</dt>
                    <dd className={figure.text === null ? 'tabular text-right' : 'max-w-28 text-right sm:max-w-48'}>{figure.text ?? figureText({ figure: figure })}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ),
      )}
      {sentences.map((figure) => (
        <p key={figure.label} className="mt-2 text-xs">
          <span className="muted">{figure.label}: </span>“{figure.quote}”
        </p>
      ))}
    </div>
  )
}

const strip = { width: 1000, height: 58, left: 8, right: 8, line: 36 }
const stripX = (year: number): number => strip.left + ((year - firstYear) / (lastYear - firstYear)) * (strip.width - strip.left - strip.right)

/** The century as one line: a tick where each thing happened, taller the worse it was, and black from the year superintelligence exists. */
function Century({ events, year, kinds, siYear }: { events: DressedEvent[]; year: number; kinds: Record<string, FilmKind>; siYear: number | null }) {
  const withSi = siYear !== null && siYear <= year
  return (
    <svg viewBox={`0 0 ${strip.width} ${strip.height}`} className="col-span-full w-full" role="img" aria-label={`The century so far, ${firstYear} to ${year}`}>
      <line x1={stripX(firstYear)} x2={stripX(lastYear)} y1={strip.line} y2={strip.line} stroke="var(--line)" strokeWidth="2" />
      <line x1={stripX(firstYear)} x2={stripX(year)} y1={strip.line} y2={strip.line} stroke="var(--ink-muted)" strokeWidth="2" />
      {withSi && <line x1={stripX(siYear)} x2={stripX(year)} y1={strip.line} y2={strip.line} stroke="#0b0b0b" strokeWidth="4" />}
      {events.map((event) => {
        const tall = 8 + event.level * 5
        return <rect key={`${event.year}-${event.kind}-${event.level}`} x={stripX(event.year) - 2} y={strip.line - tall} width="4" height={tall} fill={kinds[event.kind]?.color ?? '#0b0b0b'} />
      })}
      <circle cx={stripX(year)} cy={strip.line} r="4.5" fill="#0b0b0b" />
      {[2030, 2040, 2050, 2060, 2070, 2080, 2090, 2100].map((decade) => (
        <text key={decade} x={stripX(decade)} y={strip.height - 4} textAnchor={decade === lastYear ? 'end' : 'middle'} fontSize="11" fill="var(--ink-muted)">
          {decade}
        </text>
      ))}
    </svg>
  )
}
