import { useEffect, useMemo, useRef, useState } from 'react'
import {
  alternate,
  compile,
  count,
  first,
  last,
  newspaper,
  locationStory,
  permalink,
  arrival,
  years,
  type Bookmark,
  type Edition,
  type EventLine,
} from '../../chronicle/story.ts'
import { numberText } from '../../atlas/format.ts'
import { advance, deal, fresh, opening } from '../../chronicle/deal.ts'
import { Planet } from './Planet.tsx'
import '../../styles/century.css'

const digits = (n: number) => String(n).padStart(3, '0')
const draw = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32
const memoryKey = 'doomanalysis.last-film'
function lastDeal() {
  try {
    return Number(sessionStorage.getItem(memoryKey))
  } catch {
    return 0
  }
}
function remember(film: number) {
  try {
    sessionStorage.setItem(memoryKey, String(film))
  } catch {
    /* Playback also works without storage. */
  }
}
const allowsMotion = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches
const labels = { industry: 'Industry', land: 'Food & water', power: 'Labour & electricity', rights: 'Borders & health' }
function dateline({ line, locations }: { line: EventLine; locations: Edition['locations'] }) {
  return locations[line.origin].name + (line.other ? ' → ' + locations[line.other].name : '')
}
type Props = { edition: Edition; national: Record<string, string> }
export function Reader({ edition, national }: Props) {
  const { locations, stories, background, reports } = edition
  const [state, setState] = useState<Bookmark>(opening({ film: 1 }))
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(6)
  const [compare, setCompare] = useState(false)
  const [returnYear, setReturnYear] = useState(0)
  const [shared, setShared] = useState('')
  const [ready, setReady] = useState(false)
  const stage = useRef<HTMLElement>(null)
  const dealt = useRef(false)
  const { film, year, thread, country } = state
  const { frames, byPlace, byArc, news } = useMemo(() => {
    const cuts = compile({ stories, film })
    return { ...cuts, news: newspaper({ film, reports, frames: cuts.frames }) }
  }, [stories, reports, film])
  const frame = frames[year - first],
    issue = news[year - first]
  const selected = frame.find((l) => l.thread === thread)
  const lead = selected ?? issue.sources.find((l) => l.year === year) ?? issue.sources[0]
  const subject = country || lead.origin
  const riskURL = '/p-doom/nations/?country=' + subject
  const world = thread === 'world'
  const openingScene = year === first && !country && !world
  const globeFrame = useMemo(
    () => (!world ? frame : [...frame.filter((l) => !issue.sources.some((item) => item.thread === l.thread)), ...issue.sources]),
    [frame, world, issue],
  )
  const others = byPlace.get(country) ?? []
  const visits = new Set(others.map((l) => l.year))
  const prior = others.filter((l) => l.year < year).at(-1)
  const next = others.find((l) => l.year > year)
  const history = byArc.get(lead.thread + '/' + lead.arc)!
  const previous = history.filter((l) => l.year < year)
  const later = history.find((l) => l.year > year)
  const theme = background[lead.thread]
  const alternateFilm = alternate({ film, thread: lead.thread })
  const second = stories[lead.thread][1 - lead.variant]
  const comparison = second[year - first]
  useEffect(() => {
    function hydrate(initial: boolean) {
      const autoplay = initial && fresh(location)
      const start = autoplay
        ? deal({ previous: lastDeal(), random: draw() })
        : arrival({ search: location.search, edition, draw: 1 + Math.floor(count * draw()) })
      setReturnYear(0)
      setState(start)
      remember(start.film)
      setCompare(false)
      setReady(true)
      setPlaying(autoplay && allowsMotion())
    }
    queueMicrotask(() => {
      if (!dealt.current) {
        dealt.current = true
        hydrate(true)
      }
    })
    let search = location.search
    function restore() {
      setPlaying(false)
      if (search !== location.search && location.search) hydrate(false)
      search = location.search
    }
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [edition])
  useEffect(() => {
    if (!ready) return
    // The bare homepage stays fresh on reload. Share always captures the exact frame.
    if (location.pathname === '/century/' || !fresh({ search: location.search, hash: '' })) {
      window.history.replaceState(null, '', permalink(state) + location.hash)
    }
    remember(state.film)
  }, [state, ready])
  useEffect(() => {
    if (!playing) return
    const timeout = setTimeout(() => {
      if (year >= last) {
        setPlaying(false)
        return
      }
      setState(advance)
      if (year + 1 === last) setPlaying(false)
    }, speed * 1000)
    function pause() {
      if (document.hidden) setPlaying(false)
    }
    document.addEventListener('visibilitychange', pause)
    const hold = () => setPlaying(false)
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    motion.addEventListener('change', hold)
    const view = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.25) hold()
      },
      { threshold: 0.25 },
    )
    if (stage.current) view.observe(stage.current)
    document.addEventListener('selectionchange', pauseSelection)
    function pauseSelection() {
      if (!document.getSelection()?.isCollapsed) hold()
    }
    return () => {
      clearTimeout(timeout)
      motion.removeEventListener('change', hold)
      view.disconnect()
      document.removeEventListener('selectionchange', pauseSelection)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [film, year, playing, speed])
  useEffect(() => {
    function keyPress(e: KeyboardEvent) {
      if (
        !ready ||
        (stage.current?.getBoundingClientRect().bottom ?? 0) < 85 ||
        e.defaultPrevented ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        e.shiftKey
      )
        return
      if (e.target instanceof Element && e.target.closest('input,textarea,button,select,a,summary,dialog,[contenteditable]')) return
      if (e.code === 'Space') {
        e.preventDefault()
        if (year === last) setState((prev) => opening({ film: prev.film }))
        setCompare(false)
        setShared('')
        setReturnYear(0)
        setPlaying((p) => !p)
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        setCompare(false)
        setShared('')
        setPlaying(false)
        setReturnYear(0)
        setState((prev) => (e.key === 'ArrowRight' ? advance(prev) : { ...prev, year: Math.max(first, prev.year - 1) }))
      }
    }
    window.addEventListener('keydown', keyPress)
    return () => window.removeEventListener('keydown', keyPress)
  }, [year, ready])
  function update(change: Partial<Bookmark>, scroll = false) {
    setPlaying(false)
    setCompare(false)
    setReturnYear(0)
    setShared('')
    if (location.hash) window.history.replaceState(null, '', location.pathname + location.search)
    setState((prev) => ({ ...prev, ...change }))
    if (scroll) stage.current?.scrollIntoView({ block: 'start' })
  }
  function open(line: EventLine, scroll = true) {
    update({ year: line.year, thread: line.thread }, scroll)
    if (world && line.year !== year) setReturnYear(year)
  }
  function focus(iso: string, displayed: EventLine[] = []) {
    if (!iso) {
      update({ country: '' })
      return
    }
    const appearances = byPlace.get(iso) ?? []
    const line = locationStory({ iso, year, appearances, displayed })
    update(
      { country: iso, ...(line ? { thread: line.thread, year: line.year } : {}) },
      displayed.length > 0 || (stage.current?.getBoundingClientRect().top ?? 0) < 0,
    )
    if (world && line && line.year !== year && displayed.includes(line)) setReturnYear(year)
  }
  function shuffle() {
    const start = deal({ previous: film, random: draw() })
    update(start)
    if ((stage.current?.getBoundingClientRect().top ?? 0) < 0) stage.current?.parentElement?.scrollIntoView({ block: 'start' })
    setPlaying(allowsMotion())
  }
  async function share() {
    setPlaying(false)
    const url = new URL(permalink(state), location.origin).href
    try {
      await navigator.clipboard.writeText(url)
      setShared('Link copied')
    } catch {
      setShared(url)
    }
  }
  function play() {
    setCompare(false)
    setReturnYear(0)
    setShared('')
    if (!playing && year === last) setState(opening({ film }))
    setPlaying(!playing)
  }
  function placeLink(iso: string, event: EventLine) {
    return (
      <button type="button" className="pin" onClick={() => focus(iso, [event])} title={'Follow ' + locations[iso].name}>
        {locations[iso].name}
      </button>
    )
  }
  function note(line: EventLine) {
    return (
      <>
        <p>{line.dispatch}</p>
        {line.response && (
          <p className="echo">
            {placeLink(line.other, line)} · {line.response}
          </p>
        )}
      </>
    )
  }
  function branch(line: EventLine) {
    const changed = alternate({ film, thread: line.thread })
    const fork = stories[line.thread][1 - line.variant][0]
    const combination = issue.sources.map((source) => (source === line ? 1 - line.variant : source.variant)).join('')
    const story = reports[issue.pair].find((item) => item.combination === combination && item.year === year)!
    return (
      <button className="wire" key={line.id} onClick={() => update({ film: changed }, true)}>
        <small>2027 · {background[line.thread].label}</small>
        <b>{fork.headline}</b>
        <small>World news · {year}</small>
        {story.headline}
        <span>Switch to {digits(changed)} →</span>
      </button>
    )
  }
  function reference(line: EventLine) {
    return (
      <button key={line.id} className="wire" onClick={() => open(line)}>
        <small>
          {line.year} · {background[line.thread].label} · {locations[line.origin].name}
        </small>
        {line.headline}&nbsp;↗
      </button>
    )
  }
  return (
    <article className="century" aria-label="Fictional future" aria-busy={!ready}>
      <header className="film-tools">
        <div>
          <h1>One possible future</h1>
          <a href="#edition" onClick={() => setPlaying(false)}>
            Fiction · GPT-6.3 Astra
          </a>
        </div>
        <div>
          <select
            aria-label="Choose a future"
            value={film}
            onFocus={() => setPlaying(false)}
            onChange={(e) => {
              const film = Number(e.target.value)
              update(openingScene ? opening({ film }) : { film })
            }}
          >
            {Array.from({ length: count }, (_, i) => (
              <option key={i} value={i + 1}>
                Future {digits(i + 1)}
              </option>
            ))}
          </select>
          <button onClick={shuffle} className="deal">
            New future ↻
          </button>
          <button onClick={share}>{shared === 'Link copied' ? shared : 'Share ↗'}</button>
        </div>
      </header>
      {shared.startsWith('http') && <input aria-label="Link to this scene" readOnly value={shared} onFocus={(e) => e.target.select()} />}
      <div role="status" className="film-status">
        {ready ? year + ' · ' + (world ? issue.headline : lead.headline) : 'Choosing a future…'}
      </div>
      <section className="projector" ref={stage}>
        {!ready && (
          <div className="first-frame" aria-hidden="true">
            Choosing a future…
          </div>
        )}
        <div className="transport">
          <button
            className="play-film"
            aria-label={year === last ? 'Replay' : playing ? 'Pause' : 'Play'}
            title={year === last ? 'Replay' : playing ? 'Pause (space)' : 'Play (space)'}
            onClick={play}
          >
            {year === last ? '↻' : playing ? 'Ⅱ' : '▶'}
          </button>
          <button className="step" aria-label="Previous year" disabled={year === first} onClick={() => update({ year: year - 1 })}>
            ‹
          </button>
          <strong>{year}</strong>
          <button className="step" aria-label="Next year" disabled={year === last} onClick={() => update(advance(state))}>
            ›
          </button>
          <div className="film-track">
            <input
              type="range"
              min={first}
              max={last}
              value={year}
              aria-label="Year in this future"
              onChange={(e) => update({ year: Number(e.target.value), ...(openingScene ? { thread: 'world' as const } : {}) })}
            />
            {country && (
              <span className="ticks" aria-hidden="true">
                {Array.from(visits).map((y) => (
                  <i style={{ left: (100 * (y - first)) / (years - 1) + '%' }} key={y} />
                ))}
              </span>
            )}
            <div>
              <span>2027</span>
              <span>2050</span>
              <span>2075</span>
              <span>2100</span>
            </div>
          </div>
          {year === last ? (
            <button className="end-deal" onClick={shuffle}>
              New future ↻
            </button>
          ) : (
            <select aria-label="Playback speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
              {[2, 4, 6, 9, 12, 20].map((n) => (
                <option key={n} value={n}>
                  {n}s / year
                </option>
              ))}
            </select>
          )}
          {playing && (
            <i
              aria-hidden="true"
              key={film + '-' + year + '-' + speed}
              className="running-year"
              style={{ animationDuration: speed + 's' }}
            />
          )}
        </div>
        <div className="broadcast">
          <div className="orbital">
            {ready ? (
              <Planet
                national={national}
                frame={globeFrame}
                locations={locations}
                lead={lead}
                onPick={(iso) => focus(iso, [lead, ...globeFrame])}
              />
            ) : (
              <div className="sphere" />
            )}
            <div className="route" onFocus={() => setPlaying(false)}>
              {world && <>{lead.year} · </>}
              {placeLink(lead.origin, lead)}
              {lead.other && <> → {placeLink(lead.other, lead)}</>}
              <a
                className="mobile-estimate"
                href={riskURL}
                aria-label={locations[subject].name + ' · National estimate ' + national[subject]}
              >
                {subject} · P(doom) by 2050 · {national[subject]} ↗
              </a>
            </div>
          </div>
          <div
            className="lead"
            key={film + '-' + year + '-' + thread}
            onPointerDown={() => setPlaying(false)}
            onFocus={() => setPlaying(false)}
            onClick={() => setPlaying(false)}
          >
            {world ? (
              <>
                <small className="desk">
                  World news · {labels[issue.pair]} · {year}
                </small>
                <h2>{issue.headline}</h2>
                <p>{issue.dispatch}</p>
                <div className="triggers">
                  <div className="lead-tabs">
                    <button onClick={() => setCompare(false)} aria-pressed={!compare}>
                      How it happened
                    </button>
                    <button onClick={() => setCompare(true)} aria-pressed={compare}>
                      Change history ↗
                    </button>
                  </div>
                  {compare ? issue.sources.map(branch) : issue.sources.map(reference)}
                </div>
              </>
            ) : (
              <>
                {!openingScene && (
                  <button className="back" onClick={() => update({ thread: 'world', year: returnYear || year })}>
                    ← World news {returnYear || year}
                  </button>
                )}
                <small className="desk">
                  {theme.label} · {year} · {placeLink(lead.origin, lead)}
                </small>
                <h2>{lead.headline}</h2>
                {note(lead)}
                <div className="thread-links">
                  {openingScene && <button onClick={() => update({ thread: 'world' })}>World news {year} →</button>}
                  {previous.length > 0 && <button onClick={() => open(previous.at(-1)!)}>← {previous.at(-1)!.year} · Earlier</button>}
                  {later && <button onClick={() => open(later)}>Follow to {later.year} →</button>}
                  {openingScene ? (
                    <button className="swap-opening" onClick={() => setCompare(!compare)} aria-expanded={compare}>
                      Change history ↗
                    </button>
                  ) : (
                    <a href="#fork">Change history ↓</a>
                  )}
                </div>
                {openingScene && compare && (
                  <button className="alternate-open" onClick={() => update({ film: alternateFilm })}>
                    <small>Instead in 2027 · Future {digits(alternateFilm)}</small>
                    {comparison.headline} →
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        <div className="follow-place" onFocus={() => setPlaying(false)}>
          <select aria-label="Follow a place" value={country} onChange={(e) => focus(e.target.value)}>
            <option value="">Follow a country…</option>
            {Object.values(locations).map((p) => (
              <option value={p.iso} key={p.iso}>
                {p.name}
              </option>
            ))}
          </select>
          {!country ? (
            <a className="pick-hint" href="/p-doom/nations/">
              P(doom) on a world map ↗
            </a>
          ) : (
            <>
              <span>
                {visits.has(year) ? 'In the news' : 'No local entry this year'} · {visits.size} {visits.size === 1 ? 'year' : 'years'} in
                this film
              </span>
              <div>
                {prior && <button onClick={() => open(prior)}>← {prior.year}</button>}
                {next && <button onClick={() => open(next)}>{next.year} →</button>}
                <a href={locations[country].url}>Atlas ↗</a>
                <button aria-label="Unpin country" onClick={() => focus('')}>
                  ×
                </button>
              </div>
            </>
          )}
          <a className="risk-link" href={riskURL} onFocus={() => setPlaying(false)}>
            <span>
              <b>{locations[subject].name} · P(doom)</b>
              <small>Astra judgment · Health collapse by 2050</small>
            </span>
            <strong>{national[subject]} ↗</strong>
          </a>
        </div>
      </section>
      <nav className="film-context" aria-label="Evidence outside the film" onFocus={() => setPlaying(false)}>
        <a href="#dispatches" onClick={() => setPlaying(false)}>
          All 8 stories ↓
        </a>
        <a href="/atlas/">World atlas ↗</a>
        <a href="/p-doom/nations/">National estimates ↗</a>
        <a href="/p-doom/">Human extinction ↗</a>
        <span>Estimates stay fixed across fictional futures.</span>
      </nav>
      {country && (
        <section className="place-history" onFocus={() => setPlaying(false)} onPointerDown={() => setPlaying(false)}>
          <h3>
            {locations[country].name} through {year}
          </h3>
          {others.some((l) => l.year <= year) ? (
            <div className="place-log">
              {others
                .filter((l) => l.year <= year)
                .reverse()
                .map((line) => (
                  <button key={line.id} onClick={() => open(line)}>
                    <small>
                      {line.year} · {background[line.thread].label} ↗
                    </small>
                    {line.other === country ? line.response : line.dispatch}
                  </button>
                ))}
            </div>
          ) : (
            <p className="note">No entries yet. Jump to the next marked year.</p>
          )}
        </section>
      )}
      <section id="dispatches" className="paper" onPointerDown={() => setPlaying(false)} onFocus={() => setPlaying(false)}>
        <div className="issue-title">
          <h2>Elsewhere in {year}</h2>
          <span>8 stories · 4 cross-border responses</span>
        </div>
        <div className="columns">
          {frame.map((line) => (
            <article key={line.id} data-active={line === selected} data-local={!!country && [line.origin, line.other].includes(country)}>
              <small>
                {background[line.thread].label} · {placeLink(line.origin, line)}
              </small>
              <h3>
                <button onClick={() => open(line)}>{line.headline}</button>
              </h3>
              {note(line)}
              <button className="read-on" onClick={() => open(line)}>
                Trace this story ↗
              </button>
            </article>
          ))}
        </div>
        <div className="turn">
          <button disabled={year === first} onClick={() => update({ year: year - 1, thread: 'world' }, true)}>
            ← {year === first ? 'Previous' : year - 1}
          </button>
          <button onClick={() => update({ thread: 'world' }, true)}>Back to {year} ↑</button>
          {year === last ? (
            <button onClick={shuffle}>Another future ↻</button>
          ) : (
            <button onClick={() => update({ year: year + 1, thread: 'world' }, true)}>Next year · {year + 1} →</button>
          )}
        </div>
      </section>
      {!world && (
        <section className="backstory" id="fork" onFocus={() => setPlaying(false)} onPointerDown={() => setPlaying(false)}>
          <div>
            <h3>How this began</h3>
            <p className="note">
              {theme.label} · This storyline through {year}
            </p>
            {previous.length === 0 ? (
              <p>First entry in this story.</p>
            ) : (
              <div className="old-news">{previous.slice().reverse().map(reference)}</div>
            )}
            <details
              onToggle={(e) => {
                if (e.currentTarget.open) setPlaying(false)
              }}
            >
              <summary>Real background & sources</summary>
              <p>“{theme.context.quote}”</p>
              <small>
                <a className="link" href={'https://en.wikipedia.org/w/index.php?oldid=' + theme.context.source.revision}>
                  {theme.context.source.article} · English Wikipedia contributors · {theme.context.source.date} ↗
                </a>{' '}
                ·{' '}
                <a className="link" href="https://creativecommons.org/licenses/by-sa/4.0/">
                  CC BY-SA 4.0
                </a>
              </small>
              <p>
                {theme.stat.place} · {theme.stat.name} · {theme.stat.year}
              </p>
              <a className="link" href={locations[theme.stat.iso].url + '?indicator=' + theme.stat.metric + '&year=' + theme.stat.year}>
                {numberText(theme.stat.value)} {theme.stat.unit} ↗
              </a>
              <small>
                <a className="link" href={theme.stat.url}>
                  {theme.stat.source} ↗
                </a>
              </small>
              <small>Context for the theme. Every future event is fictional.</small>
            </details>
          </div>
          <div>
            <h3>What if it went differently?</h3>
            <p className="note">
              Future {digits(alternateFilm)} · Only {theme.label.toLowerCase()} and the stories that depend on it change.
            </p>
            <small>Another opening · 2027</small>
            <h4>{second[0].headline}</h4>
            {year !== first && (
              <>
                <small>
                  {year} · {dateline({ line: comparison, locations })}
                </small>
                <h4>{comparison.headline}</h4>
              </>
            )}
            <p>{comparison.dispatch}</p>
            {comparison.response && (
              <p>
                {locations[comparison.other].name} · {comparison.response}
              </p>
            )}
            <button className="switch-story" onClick={() => update({ film: alternateFilm }, true)}>
              Take this path in {year} →
            </button>
          </div>
        </section>
      )}
      <section className="past" onPointerDown={() => setPlaying(false)} onFocus={() => setPlaying(false)}>
        <h3>The front pages</h3>
        <p className="note">2027 through {year} · Choose a headline to revisit that year</p>
        <div className="old-news" key={film + '-' + year}>
          {news
            .slice(0, year - first + 1)
            .reverse()
            .map((report) => (
              <button key={report.year} onClick={() => update({ year: report.year, thread: 'world' }, true)}>
                <b>{report.year}</b>
                <span>{report.headline}&nbsp;↗</span>
              </button>
            ))}
        </div>
      </section>
    </article>
  )
}
