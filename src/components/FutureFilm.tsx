import { useEffect, useMemo, useRef, useState } from 'react'
import { Globe, type GlobeMark } from './Globe.tsx'
import { drawFuture, firstYear, lastYear, type FutureEvent, type Model } from '../model/futures.ts'

export type FilmKind = { name: string; color: string; marks: GlobeMark[] }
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

const eventLine = ({ event, kinds, levels }: { event: FutureEvent; kinds: Record<string, FilmKind>; levels: string[] }): string => `${kinds[event.kind]?.name ?? event.kind}${event.level === 0 ? '' : ` · level ${event.level} · ${levels[event.level]}`}`

/**
 * Plays one future, 2026 to 2100. The future is drawn from the model by its number, so the same number always
 * gives the same future; a new visit gets a number at random, which makes each outcome appear as often as its chance.
 */
export function FutureFilm({ model, total, kinds, levels, outcomes, causes, seconds }: Props) {
  const [seed, setSeed] = useState<number | null>(null)
  const [year, setYear] = useState(firstYear)
  const [playing, setPlaying] = useState(false)
  const list = useRef<HTMLOListElement>(null)

  // The number comes from the address when it carries one, otherwise at random.
  useEffect(() => {
    const asked = Number(new URLSearchParams(window.location.search).get('future'))
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setSeed(Number.isInteger(asked) && asked >= 1 && asked <= total ? asked : 1 + Math.floor(Math.random() * total))
    setYear(still ? lastYear : firstYear)
    setPlaying(!still)
  }, [total])

  const future = useMemo(() => (seed === null ? null : drawFuture({ model: model, seed: seed })), [model, seed])

  useEffect(() => {
    if (!playing) return
    const step = (seconds * 1000) / (lastYear - firstYear)
    const timer = window.setInterval(() => {
      if (document.hidden) return
      setYear((current) => {
        if (current >= lastYear) {
          setPlaying(false)
          return current
        }
        return current + 1
      })
    }, step)
    return () => window.clearInterval(timer)
  }, [playing, seconds])

  const shown = future === null ? [] : future.events.filter((event) => event.year <= year)
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' })
  }, [shown.length])

  const deal = (next: number): void => {
    setSeed(next)
    setYear(firstYear)
    setPlaying(true)
    window.history.replaceState(null, '', `?future=${next}`)
  }

  const latest = shown.at(-1)
  const kind = latest === undefined ? undefined : kinds[latest.kind]
  const recent = latest !== undefined && year - latest.year <= 6 && kind !== undefined && kind.marks.length > 0
  const ended = future !== null && year >= lastYear
  const outcome = future === null ? undefined : outcomes[future.outcome]

  return (
    <div className="card grid min-w-0 gap-x-6 gap-y-4 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="mx-auto w-full max-w-[520px]">
        <Globe marks={recent ? kind.marks : []} arcs={[]} color={recent ? kind.color : '#0b0b0b'} focus={recent ? kind.marks[0].point : null} spin onPick={undefined} />
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="tabular text-sm muted">{seed === null ? 'Drawing a future' : `Future ${seed.toLocaleString('en-US')} of ${total.toLocaleString('en-US')}`}</p>
          <div className="flex flex-wrap gap-1.5">
            {!ended && (
              <button type="button" className="pill pill-solo !px-2.5 !py-1 !text-xs" onClick={() => setYear(lastYear)}>
                Go to 2100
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
              <p className="serif text-3xl leading-tight">2100: {outcome.name}</p>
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
    </div>
  )
}
