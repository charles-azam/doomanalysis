import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { blank, grades } from '../../model/century/grades.ts'
import { crowded, facing, regraded, type Spot } from './facing.ts'
import { chanceOf, digitsOf, lastOf, missingOf, pairOf, people, seldom, took, type Case, type Mark, type Pair, type Shown, type Step } from './hinges-case.ts'
import { engineData, play } from './runtime.ts'
import { ringed, smallest, TwinGlobes } from './TwinGlobes.tsx'

/** Milliseconds a year of the film lasts, and how long it rests on the year after the event. */
const pace = 110, rest = 2600
const bookLink = ({ entry, out }: { entry: Case; out: boolean }): string => `/century/?future=${entry.seed}${out ? `&without=${encodeURIComponent(entry.removed[0])}` : ''}`
const still = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** One of the two histories, a year a line: what happens, what it leads to, and how it ends. */
const Steps = ({ steps, side }: { steps: Step[]; side: 'with' | 'without' }) => <ol className={side} aria-label={side === 'with' ? 'With it' : 'Without it'}>{steps.map(({ year, text }) => <li key={year}><b className="figures">{year}</b><span>{text}</span></li>)}</ol>

/** A figure of a case as it is printed: people alive, or the years a life lasts. */
const written = ({ shown, value }: { shown: Shown; value: number }): string => (shown.measure === 'years' ? `${value.toFixed(1)} years` : people({ millions: value, digits: digitsOf(shown) }).join(' '))
/** Names and figures in a row: "523 million in India, 321 million in China and 221 million in Pakistan". */
const listed = (parts: string[]): string => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`)

/** The two figures of a case, with the event and then without it, each at the end of its bar. People share one scale over the list, and a life is drawn against a hundred years. */
function Bars({ shown, scale }: { shown: Shown; scale: number }) {
  const most = shown.measure === 'years' ? 100 : scale
  return <span className="both figures">{([['with', shown.here], ['without', shown.there]] as const).map(([side, value]) => <span key={side} className={side}><i style={{ '--part': value / most } as React.CSSProperties} />{written({ shown: shown, value: value })}<span className="sr-only"> {side} it</span></span>)}</span>
}

/** What an event does on average over the runs with other luck: "1.7 billion fewer". */
const usually = ({ average }: Case): string => (average === undefined ? '' : `${people({ millions: average.people.mean }).join(' ')} ${average.people.mean < 0 ? 'fewer' : 'more'}`)

type Label = Pick<Mark, 'side' | 'text'> & { years: number[]; left: number; row: number }
/** The great deaths of a chart as words above it. Those of one kind on one line, each within ten years of the last, share their words, and words that would touch others stand a row higher. `x` gives the place of a year from 0 to 100, and `wide` the width of the chart in pixels. */
function labelsOf({ marks, x, wide }: { marks: Mark[]; x: (year: number) => number; wide: number }): Label[] {
  const groups: Omit<Label, 'left' | 'row'>[] = []
  for (const { side, text, year } of [...marks].sort((a, b) => a.year - b.year)) {
    const same = groups.find((group) => group.side === side && group.text === text && year - group.years.at(-1)! <= 10)
    if (same === undefined) groups.push({ side: side, text: text, years: [year] })
    else if (!same.years.includes(year)) same.years.push(year)
  }
  const placed: Label[] = [], long = (label: Pick<Label, 'years' | 'text'>): number => (100 * 6.7 * worded(label).length) / wide
  for (const group of groups.reverse()) {
    const left = Math.max(0, Math.min(x(group.years[0]), 100 - long(group))), touches = (row: number): boolean => placed.some((other) => other.row === row && left < other.left + long(other) + 2 && other.left < left + long(group) + 2)
    let row = 0
    while (touches(row)) row++
    placed.push({ ...group, left: left, row: row })
  }
  return placed
}
const worded = ({ years, text }: Pick<Label, 'years' | 'text'>): string => `${listed(years.map(String))}, ${text}`

/** Everyone alive, or how long a life lasts: a line for each history. While the film runs, both are drawn up to its year. A line ends where its record stops. */
function Lines({ pair, entry, from, year, out, playing, onYear }: { pair: Pair; entry: Case; from: number; year: number; out: boolean; playing: boolean; onYear: (year: number) => void }) {
  const years = entry.shown.measure === 'years', values = years ? pair.life : { here: pair.alive.here.map((millions) => millions / 1000), there: pair.alive.there.map((millions) => millions / 1000) }
  const last = values.here.length - 1
  const all = [...values.here, ...values.there], step = years ? 5 : Math.max(...all) - (entry.marks.length === 0 ? Math.min(...all) : 0) > 6 ? 5 : 1
  // From zero, except where nothing great is lost: there the difference would not show.
  const round = years ? 5 : 1, top = round * Math.ceil(Math.max(...all) / round), floor = years || entry.marks.length === 0 ? round * Math.floor(Math.min(...all) / round) : 0
  const x = (at: number): number => (100 * at) / last
  const y = (value: number): number => 100 - (100 * (value - floor)) / (top - floor)
  const line = ({ side, stop }: { side: 'here' | 'there'; stop: number | null }): string => (stop === null ? values[side] : values[side].slice(0, stop - from + 1)).map((value, at) => `${x(at).toFixed(2)},${y(value).toFixed(2)}`).join(' ')
  const ticks = Array.from({ length: Math.floor((top - floor) / step) + 1 }, (_, at) => floor + at * step)
  const cut = playing ? { clipPath: `inset(-10% ${(100 - x(year - from)).toFixed(2)}% -10% 0)` } : undefined
  const pick = (pointer: React.PointerEvent<HTMLDivElement>): void => {
    const box = pointer.currentTarget.getBoundingClientRect()
    onYear(from + Math.round(last * Math.max(0, Math.min(1, (pointer.clientX - box.left) / box.width))))
  }
  const down = (pointer: React.PointerEvent<HTMLDivElement>): void => {
    pointer.preventDefault()
    pointer.currentTarget.setPointerCapture(pointer.pointerId)
    pick(pointer)
  }
  const plot = useRef<HTMLDivElement>(null), [wide, setWide] = useState(760)
  useEffect(() => {
    if (plot.current === null) return
    const watch = new ResizeObserver(([box]) => setWide(box.contentRect.width))
    watch.observe(plot.current)
    return () => watch.disconnect()
  }, [])
  const labels = useMemo(() => labelsOf({ marks: entry.marks, x: (when) => (100 * (when - from)) / last, wide: wide }), [entry, from, last, wide]), rows = Math.max(0, ...labels.map(({ row }) => row + 1))
  const near = (at: number): boolean => at - from < 12 || from + last - at < 12
  const ends = (['here', 'there'] as const).flatMap((side) => { const stop = pair.stops[side]; return stop === null || (side === 'there' && !out) || stop > year ? [] : [{ side: side, stop: stop, at: values[side][stop - from] }] })
  return (
    <figure className="hinge-lines">
      <figcaption>{years ? 'Years a life lasts, average of the world' : 'People alive, billions'}</figcaption>
      <div className="plot" ref={plot} style={{ marginTop: `${1.25 * rows}rem` }} onPointerMove={(pointer) => { if (pointer.buttons > 0) pick(pointer) }} onPointerDown={down}>
        {ticks.map((tick) => <span key={tick} className="tick" style={{ top: `${y(tick)}%` }}><i>{tick}</i></span>)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {out ? <g style={cut}><polyline className="without" points={line({ side: 'there', stop: pair.stops.there })} /></g> : null}
          <g style={cut}><polyline className="with" points={line({ side: 'here', stop: pair.stops.here })} /></g>
        </svg>
        <span className="event" style={{ left: `${x(entry.year - from)}%` }} />
        <span className="now" style={{ left: `${x(year - from)}%` }} />
        {ends.map(({ side, stop, at }) => <span key={side} className={`stop ${side}`} style={{ left: `${x(stop - from)}%`, top: `${y(at)}%` }} />)}
        {labels.filter((label) => out || label.side !== 'there').flatMap((label) => {
          const side = label.side === 'there' ? 'there' : 'here', years = label.years.filter((when) => when <= year)
          if (years.length === 0) return []
          const under = `${1.25 * label.row + 0.15}rem`
          return [
            ...years.map((when) => <span key={`${label.side} ${when}`} className={`fall ${label.side}`} style={{ left: `${x(when - from)}%`, top: `-${under}`, height: `calc(${under} + ${Math.max(0, y(values[side][Math.min(last, when - from)])).toFixed(2)}%)` }} />),
            <span key={`${label.side} ${label.years[0]} said`} className={`mark ${label.side}`} style={{ left: `${label.left}%`, bottom: `calc(100% + ${under})` }}>{worded({ years: years, text: label.text })}</span>,
          ]
        })}
      </div>
      <div className="years"><span>{from}</span><span style={{ left: `${x(entry.year - from)}%` }} className={near(entry.year) ? 'gone' : 'event-year'}>{entry.year}</span><span>{from + last}</span></div>
    </figure>
  )
}

/** One future twice, with an event and without it, and other events to take out. */
export function Hinges({ cases, spots, opening, first, from, children }: { cases: Case[]; spots: Spot[]; /** The case the page opens on, still in its century, and its two histories. */ opening: number; first: Pair; from: number; /** What stands under the histories, beside the list. */ children?: ReactNode }) {
  const [chosen, setChosen] = useState(opening)
  const [shown, setShown] = useState<{ pair: Pair; at: number }>({ pair: first, at: opening })
  const [out, setOut] = useState(false)
  const to = from + first.here.living.length - 1
  /** A case opens on the year in which its two histories differ most. */
  const [year, setYear] = useState(cases[opening].shown.year)
  /** The film runs while this is not null. Each start has a number of its own. */
  const [film, setFilm] = useState<number | null>(null)
  const starts = useRef(0)
  const request = useRef(0)
  const stage = useRef<HTMLDivElement>(null)
  const entry = cases[shown.at]
  const waiting = chosen !== shown.at
  /** Where this history is a rare one, the average comes first and its luck is said with it. */
  const rare = seldom(entry), chance = [entry.loose, rare ? '' : chanceOf(entry)].filter(Boolean).join(' ')
  /** The most people alive in any of these histories: the scale of the bars. */
  const scale = useMemo(() => Math.max(...cases.flatMap(({ shown: { measure, here, there } }) => (measure === 'lives' ? [here, there] : []))), [cases])
  const start = (): void => { if (still()) { setFilm(null); setYear(to) } else setFilm(++starts.current) }

  // The film: from just before the event to the year after it, where it rests, and on to the end.
  useEffect(() => {
    if (film === null) return
    const began = performance.now(), opening = Math.max(from, entry.year - 3), pause = Math.min(to, entry.year + 1)
    let frame = requestAnimationFrame(function step(now) {
      const spent = Math.max(0, now - began), there = (pause - opening) * pace
      const next = spent < there + rest ? Math.min(pause, opening + Math.floor(spent / pace)) : Math.min(to, pause + Math.floor((spent - there - rest) / pace))
      setYear(next)
      if (next < to) frame = requestAnimationFrame(step)
      else setFilm(null)
    })
    return () => cancelAnimationFrame(frame)
  }, [film, from, to, entry.year])
  const choose = async (at: number): Promise<void> => {
    const mine = ++request.current
    setChosen(at)
    if (at !== shown.at) {
      setFilm(null)
      const next = cases[at]
      const run = await play({ seed: next.seed }), without = await play({ seed: next.seed, removed: next.removed })
      // A later choice wins.
      if (mine !== request.current) return
      setShown({ pair: pairOf({ run: run, without: without }), at: at })
    }
    setOut(true)
    setFilm(null)
    setYear(cases[at].shown.year)
    // On a phone the list stands below the globes.
    if (stage.current !== null && stage.current.getBoundingClientRect().top < 0) stage.current.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' })
  }
  const back = (): void => { setOut(false); setFilm(null) }
  const { pair } = shown
  const at = year - from
  const turn = useMemo(() => facing({ spots: spots, weights: pair.apart.weights, places: entry.places }), [spots, pair, entry])
  /** A year after a record has stopped is not in it: the two histories are no longer set against each other, and only the one that goes on has a figure. */
  const ended = { here: pair.stops.here !== null && year > pair.stops.here, there: pair.stops.there !== null && year > pair.stops.there }
  /** From the year in which civilisation ends its globe is black. */
  const over = { here: pair.stops.here !== null && year >= pair.stops.here, there: out && pair.stops.there !== null && year >= pair.stops.there }
  const years = entry.shown.measure === 'years', figures = years ? pair.life : pair.alive
  const sides = { here: pair.here.grades[at], there: pair.there.grades[at] }, other = regraded(sides)
  const alone = out && ended.here !== ended.there, side = alone && ended.here ? 'there' : 'here'
  /** Only the colours that are on the globes now. */
  const seen = new Set([...(over.here ? '' : sides.here), ...(out && !over.there ? sides.there : '')])
  /** The countries whose people's lives differ most at the end. */
  const apart = useMemo(() => pair.apart.weights.map((weight, i) => ({ i: i, weight: weight })).filter(({ i }) => Math.abs(pair.apart.here[i] - pair.apart.there[i]) >= 1).sort((a, b) => b.weight - a.weight).slice(0, 3), [pair])
  /** The people that one history has and the other has not, this year: how many, on which side, and where most of them are. */
  const both = out && !ended.here && !ended.there, gap = pair.alive.there[at] - pair.alive.here[at]
  const missing = useMemo(() => missingOf({ pair: pair, at: at }), [pair, at]), gone = [...(over.here ? [] : missing.here), ...(over.there ? [] : missing.there)]
  /** Under a hundred million people, which countries they are missing from is a matter of chance. */
  const large = Math.abs(gap) >= 100
  const where = listed([...(gap > 0 ? missing.here : missing.there)].filter(([, millions]) => millions >= 0.05 * Math.abs(gap)).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([i, millions]) => `${people({ millions: millions }).join(' ')} in ${spots[i].name}`))
  /** The living do about as well in both histories. The colours then hide what was lost, so the words say it. */
  const rebuilt = !over.here && !over.there && year - entry.year >= 5 && gap > 0 && Math.abs(pair.here.living[at] - pair.there.living[at]) < 3
  const said = (value: number): string => written({ shown: entry.shown, value: value })
  /** The last year with a record, on the side whose count is shown. */
  const counted = Math.min(year, pair.stops[side] ?? year), last = lastOf({ pair: pair, from: from })
  const taken = out && year <= last ? took({ shown: entry.shown, here: figures.here[at], there: figures.there[at] }) : null
  const stop = (['here', 'there'] as const).find((side) => { const last = pair.stops[side]; return last !== null && year >= last && (side === 'here' || out) })
  return (
    <div className="hinges" aria-busy={waiting}>
      <div className="stage" ref={stage}>
        <header>
          <h2 className={out ? 'out' : undefined}><span>{entry.title}</span></h2>
          <p className="figures grey">{entry.year}</p>
          <div className="acts">
            <button type="button" className={out ? 'cut back' : 'cut'} onClick={() => { if (out) back(); else void choose(shown.at) }}>{out ? 'Put it back' : 'Take it out'}</button>
            <a className="act" href={bookLink({ entry: entry, out: out })}>Read this century{out ? ' without it' : ''}</a>
          </div>
        </header>
        {out && entry.turns ? <p className="reason">{entry.why}</p> : null}
        {out && rare ? <p className="hinge-alive figures"><b>{usually(entry).replace(/ \S+$/, '')}</b> <span>{usually(entry).split(' ').at(-1)} people in 2100 because of it, on average over {entry.average!.replays} runs</span></p>
          : <p className="hinge-alive figures"><b>{taken === null ? said(figures[side][counted - from]) : taken.figure}</b> <span>{taken === null ? (years ? 'an average life' : 'people alive') : taken.words} in {counted}{taken !== null ? ` ${taken.side}` : alone ? (side === 'there' ? ' without it' : ' with it') : out ? ', with it and without it' : ''}</span></p>}
        {out && rare ? <p className="stops">In this history {taken === null ? `as many are alive in ${counted}` : `it is ${taken.figure} ${taken.side === 'without it' ? 'more' : 'fewer'} in ${counted}`}. {entry.luck}</p> : null}
        {stop === undefined ? null : <p className="stops">{out ? (stop === 'here' ? 'With it, over half of humanity' : 'Without it, over half of humanity') : 'Over half of humanity'} dies in {pair.stops[stop]}.</p>}
        {out ? <p className="sides figures"><span className="with">With it <b>{ended.here ? `over half of humanity died in ${pair.stops.here}` : said(figures.here[at])}</b></span><span className="without">Without it <b>{ended.there ? `over half of humanity died in ${pair.stops.there}` : said(figures.there[at])}</b></span></p> : null}
        <div className={`globes ${out ? 'two' : 'one'}`}>
          <TwinGlobes spots={spots} here={sides.here} there={out ? sides.there : sides.here} ended={{ here: over.here, there: out ? over.there : over.here }} turn={turn} place={year >= entry.year ? entry.places[0] : undefined} one={!out} missing={both ? missing : undefined} />
        </div>
        <ul className="hinge-grades small" aria-label="How people live in a country">
          {grades.map((grade, k) => (seen.has(String(k)) ? <li key={grade.name}><i style={{ background: grade.color }} />{grade.name}</li> : null))}
          {over.here || over.there ? <li><i style={{ background: blank }} />the record has stopped</li> : null}
          {both && gone.some(([, millions]) => millions >= ringed) ? <li><i className="lost" style={{ '--of': smallest } as React.CSSProperties} />{ringed} million people missing</li> : null}
          {both && gone.some(([, millions]) => millions < ringed) ? <li><i className="few" />{gone.some(([, millions]) => millions >= ringed) ? 'fewer' : 'people missing'}</li> : null}
          {both && !over.here && !over.there && other > 0 && !crowded(sides) ? <li><i className="edge" />another colour than on the other globe</li> : null}
        </ul>
        <div className={out ? 'told two' : 'told'}>
          <Steps steps={entry.steps.here} side="with" />
          {out ? <Steps steps={entry.steps.there} side="without" /> : null}
        </div>
        {chance === '' ? null : <p className="shared">{chance}</p>}
        {entry.shared === '' ? null : <p className="shared">{entry.shared}</p>}
        <Lines pair={pair} entry={entry} from={from} year={year} out={out} playing={film !== null} onYear={(next) => { setFilm(null); setYear(next) }} />
        <p className="after small">{entry.shown.year < to ? <button type="button" className="act" aria-pressed={film === null && year === entry.shown.year} onClick={() => { setFilm(null); setYear(entry.shown.year) }}>See {entry.shown.year}, {entry.shown.year === last && last < to ? `when over half of humanity dies${pair.stops.here === null ? ' without it' : pair.stops.there === null ? ' with it' : ''}` : 'when they differ most'}</button> : null}<button type="button" className="act" aria-pressed={film === null && year === to} onClick={() => { setFilm(null); setYear(to) }}>See {to}{out && last < to ? (pair.stops.here === null ? ' with it' : ' without it') : ''}</button><button type="button" className="act" onClick={start}>Play the years</button></p>
        <p className="after small">
          {both && large ? <span className="grey">{rebuilt ? `The colours show how the living live, and they have had ${year - entry.year} years to rebuild. ` : ''}{people({ millions: gap, digits: digitsOf(entry.shown) }).join(' ')} people are missing{gap > 0 ? '' : ' without it'}{where === '' ? '' : `, ${where} among them`}.{year === to && !rebuilt && apart.length > 0 ? ` Life score: ${apart.map(({ i }) => `${spots[i].name} ${pair.apart.there[i]}, not ${pair.apart.here[i]}`).join('; ')}. It says how the living live, from 0 to 100. The dead are not counted.` : ''}</span> : null}
        </p>
      </div>
      <nav className="choices" aria-label="Other events to take out">
        <h3>Take out another event</h3>
        <p className="key small"><span className="with"><i />with it</span><span className="without"><i />without it</span></p>
        <ol>
          {cases.map((item, k) => (
            <li key={`${item.seed} ${item.removed[0]}`}>
              <button type="button" aria-pressed={out && k === chosen} onPointerEnter={() => void engineData()} onClick={() => void choose(k)}>
                <span className="figures grey">{item.year}</span><span><span className="label">{item.title}</span>{seldom(item) ? <span className="mean">{usually(item)} people in 2100, on average</span> : null}{item.why === '' ? null : <span className={item.turns ? 'gist turns' : 'gist'}>{item.why}</span>}{seldom(item) ? <span className="gist">{item.luck}</span> : null}<span className="gist">{seldom(item) ? 'In this history, ' : ''}{item.shown.measure === 'years' ? `${seldom(item) ? 'a' : 'A'}n average life` : `${seldom(item) ? 'a' : 'A'}live`} in {item.shown.year}</span><Bars shown={item.shown} scale={scale} /></span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div className="beside">{children}</div>
    </div>
  )
}
