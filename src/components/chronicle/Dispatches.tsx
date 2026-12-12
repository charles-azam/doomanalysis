import { useEffect, useMemo, useRef, useState } from 'react'
import { alternate, count, first, type Bookmark, type Edition, type EventLine } from '../../chronicle/story.ts'
import { deal, fresh, opening } from '../../chronicle/deal.ts'
import { contextPlace, countryFilms, end, initialScene, leadStory, programme, sceneURL } from '../../chronicle/near.ts'
import type { LocalContext } from '../../chronicle/context.ts'
import { Life } from './Life.tsx'
import type { snapshots } from '../../atlas/women.ts'
import { womenURL } from '../../atlas/perspective.ts'
import { DispatchGlobe } from './DispatchGlobe.tsx'
import '../../styles/dispatches.css'

type Risk = { median: number | null; threshold: number; values: (number | null)[] }
type Props = { edition: Edition; context: LocalContext; risks: Record<string, Risk>; today: typeof snapshots }
const colours = {
  fuel: '#d16831',
  compute: '#6854be',
  harvest: '#609345',
  exile: '#c74947',
  care: '#b94e80',
  labour: '#3b77b0',
  water: '#268a94',
  grid: '#c49320',
  world: '#222',
}
const percentage = (value: number | null) => (value === null ? 'No estimate' : value + '%')
const probabilityURL = (iso: string) => '/p-doom/nations/?country=' + iso
const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32
const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches
const resumeKey = 'doomanalysis.last-film'
function stored() {
  try {
    return Number(sessionStorage.getItem(resumeKey))
  } catch {
    return 0
  }
}
function move(scene: Bookmark, year: number) {
  if (year < first || year > end || year === scene.year) return scene
  return { ...scene, year, thread: leadStory({ film: scene.film, year }) }
}
export function Dispatches({ edition, context, risks, today }: Props) {
  const { locations, background } = edition
  const [scene, setScene] = useState(opening({ film: 1 }))
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(5)
  const [ready, setReady] = useState(false)
  const [shared, setShared] = useState('')
  const [expanded, setExpanded] = useState(true)
  const [switching, setSwitching] = useState(false)
  const stage = useRef<HTMLElement>(null)
  const { film, country, year, thread } = scene
  const { frames, news, byPlace, byArc } = useMemo(() => programme({ edition, film }), [edition, film])
  const frame = frames[year - first],
    issue = news[year - first]
  const lead = frame.find((l) => l.thread === thread) ?? frame.find((l) => l.thread === leadStory(scene))!
  const selected = country || lead.origin
  const distribution = risks[selected]
  const estimates = useMemo(() => Object.fromEntries(Object.entries(risks).map(([iso, r]) => [iso, r.median])), [risks])
  const stops = byPlace.get(selected) ?? []
  const alternatives = useMemo(() => (country ? countryFilms({ edition, country }) : []), [edition, country])
  const ordered = [lead, ...frame.filter((l) => l !== lead)]
  const altFilm = alternate({ film, thread: lead.thread })
  const other = edition.stories[lead.thread][1 - lead.variant][year - first]
  const name = (iso: string) => locations[iso].name
  const pause = () => setPlaying(false)
  useEffect(() => {
    let active = true
    function restore(freshVisit: boolean) {
      const draw = freshVisit && fresh(location)
      setScene(draw ? deal({ previous: stored(), random: random() }) : initialScene({ edition, search: location.search, random: random() }))
      setPlaying(draw && motion())
      setReady(true)
    }
    queueMicrotask(() => {
      if (active) restore(true)
    })
    const back = () => {
      if (!location.hash && location.search) restore(false)
      setPlaying(false)
    }
    window.addEventListener('popstate', back)
    return () => {
      active = false
      window.removeEventListener('popstate', back)
    }
  }, [edition])
  useEffect(() => {
    if (!ready) return
    try {
      sessionStorage.setItem(resumeKey, String(film))
    } catch {
      /* Storage is optional. */
    }
    if (!fresh({ search: location.search, hash: '' })) window.history.replaceState(null, '', sceneURL(scene) + location.hash)
  }, [ready, film, scene])
  useEffect(() => {
    if (!playing) return
    const timeout = setTimeout(() => {
      setScene((s) => move(s, s.year + 1))
      if (year >= end - 1) setPlaying(false)
    }, speed * 1000)
    const hold = () => setPlaying(false)
    const visibility = () => {
      if (document.hidden) hold()
    }
    const selection = () => {
      if (!document.getSelection()?.isCollapsed) hold()
    }
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.2) hold()
      },
      { threshold: 0.2 },
    )
    if (stage.current) observer.observe(stage.current)
    query.addEventListener('change', hold)
    document.addEventListener('visibilitychange', visibility)
    document.addEventListener('selectionchange', selection)
    return () => {
      clearTimeout(timeout)
      observer.disconnect()
      query.removeEventListener('change', hold)
      document.removeEventListener('visibilitychange', visibility)
      document.removeEventListener('selectionchange', selection)
    }
  }, [year, film, speed, playing])
  function show(next: Bookmark, autoplay = false) {
    setPlaying(autoplay)
    setShared('')
    setExpanded(true)
    setSwitching(false)
    if (location.hash) window.history.replaceState(null, '', location.pathname + location.search)
    setScene(next)
  }
  function play() {
    if (playing) pause()
    else show(year === end ? opening({ film }) : scene, true)
  }
  function shuffle() {
    show(deal({ previous: film, random: random() }), motion())
  }
  function playLine(line: EventLine, iso = '') {
    show({ ...scene, country: iso, year: line.year, thread: line.thread })
  }
  function select(iso: string) {
    if (!iso) {
      show({ ...scene, country: '' })
      return
    }
    const rows = byPlace.get(iso) ?? []
    const local = rows.find((l) => l.year >= year) ?? rows.at(-1)
    if (local) playLine(local, iso)
    else show({ ...scene, country: iso })
  }
  function findFilm() {
    const match = alternatives[Math.floor(random() * alternatives.length)]
    if (match) show(initialScene({ edition, search: '?film=' + match + '&country=' + selected, random: 0 }))
  }
  async function share() {
    pause()
    const url = new URL(sceneURL(scene), location.origin).href
    try {
      await navigator.clipboard.writeText(url)
      setShared('Copied')
    } catch {
      setShared(url)
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !ready ||
        e.defaultPrevented ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        e.shiftKey ||
        (stage.current?.getBoundingClientRect().bottom ?? 0) < 85
      )
        return
      if (e.target instanceof Element && e.target.closest('input,textarea,button,select,a,summary,dialog,[contenteditable]')) return
      if (e.code === 'Space') {
        e.preventDefault()
        play()
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        show(move(scene, year + (e.key === 'ArrowRight' ? 1 : -1)))
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  function fact(line: EventLine) {
    const area = contextPlace({ line, country })
    const m = context[area]?.[line.thread]
    return m ? (
      <div className="measured">
        <a href={m.url}>
          {name(area)} · {m.year} · {m.label} <b>{m.value}</b>
        </a>
        {' · '}
        <a href={m.sourceURL} title={m.source}>
          World Bank ↗
        </a>
      </div>
    ) : (
      <div className="measured">{name(area)} · No recent local figure</div>
    )
  }
  function detail(line: EventLine) {
    const arc = byArc.get(line.thread + '/' + line.arc)!
    const prev = arc.filter((l) => l.year < year).at(-1),
      next = arc.find((l) => l.year > year)
    const src = background[line.thread].context
    return (
      <div className="event-detail">
        <p>{line.dispatch}</p>
        {line.other && (
          <p>
            <button onClick={() => playLine(line, line.other)}>{name(line.other)}</button> · {line.response}
          </p>
        )}
        {fact(line)}
        <div className="branch-line">
          {prev && <button onClick={() => playLine(prev)}>← {prev.year}</button>}
          {next && <button onClick={() => playLine(next)}>Follow to {next.year} →</button>}
          <button aria-expanded={switching} onClick={() => setSwitching((x) => !x)}>
            Change history
          </button>
          <a href={'https://en.wikipedia.org/w/index.php?oldid=' + src.source.revision} title={'Topic background · ' + src.source.article}>
            Wikipedia ↗
          </a>
        </div>
        {switching && (
          <button className="alternate-scene" onClick={() => show({ ...scene, country: '', film: altFilm })}>
            Future {altFilm} · {name(other.origin)} · {other.headline} →
          </button>
        )}
      </div>
    )
  }
  function chooseYear(t: number) {
    show(move(scene, t))
  }
  const activeWorld = thread === 'world'
  const lineItem = (line: EventLine) => {
    const open = thread === line.thread && expanded
    return (
      <li key={line.id}>
        <button
          className="event-title"
          aria-expanded={open}
          onClick={() => {
            if (thread === line.thread) {
              pause()
              setExpanded(!expanded)
            } else playLine(line)
          }}
        >
          <i style={{ background: colours[line.thread] }} />
          <span>
            <b>{name(line.origin)}</b> · {line.headline}
          </span>
        </button>
        {open && detail(line)}
      </li>
    )
  }
  return (
    <article className="dispatches" aria-busy={!ready}>
      <section className="dispatch-player" ref={stage} aria-label="Fictional future">
        {!ready && (
          <div className="drawing" role="status">
            Choosing a future…
          </div>
        )}
        <div className="map-side" onPointerDown={pause} onFocus={pause}>
          {ready ? (
            <DispatchGlobe locations={locations} estimates={estimates} lead={lead} frame={frame} onPick={select} />
          ) : (
            <div className="dispatch-globe" />
          )}
          <div className="map-legend">
            <a href="/p-doom/nations/">P(doom) by 2050 ↗</a>
            <span>&lt;0.5%</span>
            <i />
            <span>≥10%</span>
          </div>
          <div className="country-tool">
            <select aria-label="Follow a place" value={country} onChange={(e) => select(e.target.value)}>
              <option value="">Follow a country…</option>
              {Object.values(locations).map((p) => (
                <option key={p.iso} value={p.iso}>
                  {p.name}
                </option>
              ))}
            </select>
            <a className="odds" href={probabilityURL(selected)}>
              {name(selected)} · <b>{percentage(distribution.median)}</b> ↗
            </a>
          </div>
          {country && (
            <div className="appearances">
              <button onClick={() => select('')} aria-label="Unpin country">
                ×
              </button>
              {stops.length > 0 ? (
                stops.map((l) => (
                  <button key={l.id} aria-current={l.year === year ? 'true' : undefined} onClick={() => playLine(l, selected)}>
                    {l.year}
                  </button>
                ))
              ) : alternatives.length > 0 ? (
                <button onClick={findFilm}>No local event here · Find another film →</button>
              ) : (
                <span>No local story through 2050</span>
              )}
              <a href={locations[selected].url}>Atlas ↗</a>
            </div>
          )}
        </div>
        <div className="event-side">
          <div className="film-picker">
            <button aria-label="Previous future" onClick={() => show(opening({ film: film === 1 ? count : film - 1 }))}>
              ‹
            </button>
            <label>
              Future{' '}
              <select
                aria-label="Choose a future"
                value={film}
                onFocus={pause}
                onChange={(e) => show(opening({ film: Number(e.target.value) }))}
              >
                {Array.from({ length: count }, (_, i) => (
                  <option value={i + 1} key={i}>
                    {i + 1}
                  </option>
                ))}
              </select>{' '}
              of {count}
            </label>
            <button aria-label="Next future" onClick={() => show(opening({ film: (film % count) + 1 }))}>
              ›
            </button>
            <button className="copy" onClick={share}>
              {shared === 'Copied' ? shared : 'Share ↗'}
            </button>
            <button className="new-draw" onClick={shuffle}>
              New future
            </button>
          </div>
          {shared.startsWith('http') && (
            <input readOnly aria-label="Link to this scene" onFocus={(e) => e.target.select()} value={shared} />
          )}
          <div className="big-year">
            <strong>{year}</strong>
            <span>Fiction · GPT-6.3 Astra</span>
            <select value={speed} aria-label="Playback speed" onChange={(e) => setSpeed(Number(e.target.value))}>
              {[2, 3, 5, 8, 12, 20].map((t) => (
                <option value={t} key={t}>
                  {t}s / year
                </option>
              ))}
            </select>
          </div>
          <div className="time-rail">
            <button onClick={play}>{year === end ? 'Replay' : playing ? 'Pause' : 'Play'}</button>
            <button aria-label="Previous year" disabled={year === first} onClick={() => chooseYear(year - 1)}>
              ‹
            </button>
            <div>
              <input
                aria-label="Year"
                type="range"
                min={first}
                max={end}
                value={year}
                onPointerDown={pause}
                onChange={(e) => chooseYear(Number(e.target.value))}
              />
              <div>
                {[first, 2035, 2040, end].map((t) => (
                  <button onClick={() => chooseYear(t)} key={t} style={{ left: (100 * (t - first)) / (end - first) + '%' }}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <button aria-label="Next year" disabled={year === end} onClick={() => chooseYear(year + 1)}>
              ›
            </button>
          </div>
          <div
            className="dispatch-list"
            onFocus={pause}
            onPointerDown={pause}
            onMouseMove={() => {
              if (playing) pause()
            }}
          >
            <div className="year-group">
              <b>{year}</b>
              <ul>
                {!activeWorld && lineItem(lead)}
                <li>
                  <button
                    className="event-title"
                    aria-expanded={activeWorld && expanded}
                    onClick={() => {
                      if (activeWorld) setExpanded(!expanded)
                      else show({ ...scene, country: '', thread: 'world' })
                    }}
                  >
                    <i style={{ background: colours.world }} />
                    <span>
                      <b>World</b> · {issue.headline}
                    </span>
                  </button>
                  {activeWorld && expanded && (
                    <div className="event-detail">
                      <p>{issue.dispatch}</p>
                      <div className="branch-line">
                        Linked events{' '}
                        {issue.sources.map((l) => (
                          <button key={l.id} onClick={() => playLine(l)}>
                            {l.year} · {name(l.origin)} ↗
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </li>
                {ordered.slice(activeWorld ? 0 : 1).map(lineItem)}
              </ul>
            </div>
          </div>
          {year === end && (
            <button className="next-film" onClick={shuffle}>
              End of 2050 · Start another future →
            </button>
          )}
        </div>
      </section>
      <div className="legend-note">
        <span>
          Colours show fixed model estimates. Dots and routes show fiction.{' '}
          <a href={womenURL({ iso: selected })} onFocus={pause} onPointerDown={pause}>
            Women’s lives ↗
          </a>
        </span>
        <a href="#sources" onClick={pause}>
          Sources & rules ↓
        </a>
      </div>
      <Life iso={selected} place={name(selected)} summary={today[selected]} pause={pause} />
      <div className="dispatch-more" onPointerDown={pause} onFocus={pause}>
        <section>
          <h2>{name(selected)} · P(doom) by 2050</h2>
          <p>
            Life expectancy at birth at or below{' '}
            <a href={probabilityURL(selected) + '#baseline'}>{distribution.threshold.toFixed(2)} years</a> for five consecutive years in
            2027–50.
          </p>
          {selected === 'CAF' && (
            <p>
              Unexplained swings in the underlying World Bank series lower this cutoff.{' '}
              <a href={probabilityURL(selected)}>Inspect the warning ↗</a>
            </p>
          )}
          <div className="votes">
            {distribution.values.map((n, i) => (
              <a key={i} href={probabilityURL(selected) + '#judgments'}>
                Run {'ABC'[i]}
                <b>{percentage(n)}</b>
              </a>
            ))}
            <a href={probabilityURL(selected)}>
              Median<b>{percentage(distribution.median)}</b>
            </a>
          </div>
          <p>
            Three judgments from the same model. Calibration unknown. <a href={probabilityURL(selected)}>Inspect the evidence ↗</a>
          </p>
        </section>
        <section>
          <h2>Year by year</h2>
          <div className="dispatch-archive">
            {news
              .slice(0, year - first + 1)
              .reverse()
              .map((n) => (
                <button
                  key={n.year}
                  onClick={() => {
                    show({ film, year: n.year, thread: 'world', country: '' })
                    stage.current?.scrollIntoView()
                  }}
                >
                  <b>{n.year}</b>
                  {n.headline}
                </button>
              ))}
          </div>
        </section>
      </div>
    </article>
  )
}
