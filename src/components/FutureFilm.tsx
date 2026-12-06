import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Globe, type GlobeMark } from './Globe.tsx'
import { drawFuture, firstYear, lastYear, type FutureEvent, type Model } from '../model/futures.ts'

/** A kind of event: its name and colour, the dots the globe shows when it happens, and what those dots are (the box's own line). */
export type FilmKind = { name: string; color: string; marks: GlobeMark[]; place: string }
type Props = {
  model: Model
  /** Futures are numbered 1 to `total`; the odds on the page are counted over exactly these. */
  total: number
  kinds: Record<string, FilmKind>
  levels: string[]
  outcomes: Record<string, { name: string; color: string; ink: string; text: string; share: number }>
  causes: Record<string, string>
  seconds: number
}

/** The land of the globe by the worst level reached so far: grey, then redder; blue if the century ends in abundance. */
const landByLevel = ['#dfdfda', '#dfdfda', '#ecc5c0', '#e39c95', '#c9635d', '#4a0d0c']
const abundantLand = '#8db8ea'

const eventLine = ({ event, kinds, levels }: { event: FutureEvent; kinds: Record<string, FilmKind>; levels: string[] }): string => `${kinds[event.kind]?.name ?? event.kind}${event.level === 0 ? '' : ` · level ${event.level} · ${levels[event.level]}`}`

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
 */
export function FutureFilm({ model, total, kinds, levels, outcomes, causes, seconds }: Props) {
  // On the server there is no future yet; the browser deals one as soon as it takes over.
  const first = useSyncExternalStore<number | null>(
    never,
    () => dealtSeed({ total: total }),
    () => null,
  )
  const still = useSyncExternalStore(never, prefersStill, () => false)
  const [chosen, setChosen] = useState<number | null>(null)
  const [reached, setReached] = useState(firstYear)
  const list = useRef<HTMLOListElement>(null)

  const seed = chosen ?? first
  const future = useMemo(() => (seed === null ? null : drawFuture({ model: model, seed: seed })), [model, seed])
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

  const shown = future === null ? [] : future.events.filter((event) => event.year <= year)
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' })
  }, [shown.length])

  const deal = (next: number): void => {
    setChosen(next)
    setReached(firstYear)
    window.history.replaceState(null, '', `?future=${next}`)
  }

  const latest = shown.at(-1)
  const kind = latest === undefined ? undefined : kinds[latest.kind]
  const recent = latest !== undefined && year - latest.year <= 6 && kind !== undefined && kind.marks.length > 0
  const outcome = future === null ? undefined : outcomes[future.outcome]
  const worstSoFar = shown.reduce((worst, event) => Math.max(worst, event.level), 0)
  const land = ended && future?.outcome === 'abundance' ? abundantLand : landByLevel[worstSoFar]

  return (
    <div className="card grid min-w-0 gap-x-6 gap-y-4 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="mx-auto w-full max-w-[520px]">
        <Globe marks={recent ? kind.marks : []} arcs={[]} color={recent ? kind.color : '#0b0b0b'} focus={recent ? kind.marks[0].point : null} spin onPick={undefined} land={land} />
        <p className="mx-auto h-8 max-w-sm text-center text-xs leading-4 muted">{recent && kind.place !== '' ? `On the globe: ${kind.place}` : ''}</p>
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
      </div>
      <Century events={shown} year={year} kinds={kinds} siYear={future?.siYear ?? null} />
    </div>
  )
}

const strip = { width: 1000, height: 58, left: 8, right: 8, line: 36 }
const stripX = (year: number): number => strip.left + ((year - firstYear) / (lastYear - firstYear)) * (strip.width - strip.left - strip.right)

/** The century as one line: a tick where each thing happened, taller the worse it was, and black from the year superintelligence exists. */
function Century({ events, year, kinds, siYear }: { events: FutureEvent[]; year: number; kinds: Record<string, FilmKind>; siYear: number | null }) {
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
