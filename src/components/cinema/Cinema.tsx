import { useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import type { Analogue } from '../../cinema/analogues.ts'
import { motifs, type Plot, type Scene } from '../../cinema/story.ts'
import { unfold, type Reel } from '../../cinema/reels.ts'
import { simulate, type Atlas, type Result } from '../../cinema/model.ts'
import { short, type Point } from '../../atlas/format.ts'
import type { Reference, ReferenceKey } from '../../atlas/frequencies.ts'
import { Paths, Receivers, Threads } from './Paths.tsx'
import Planet from './Planet.tsx'
import '../../styles/cinema.css'

type Props = {
  counts: number[]
  ways: number[]
  matches: Record<string, Analogue>
  library: Plot[]
  atlas: Atlas
  reels: Reel[]
  rates: Record<ReferenceKey, Reference>
}
const num = (n: number) => String(n).padStart(3, '0')
const sign = (n: number) => (n < 0 ? '−' : n > 0 ? '+' : '')
const percent = (n?: number) =>
  n === undefined
    ? '—'
    : sign(n) + (n !== 0 && Math.abs(n) < 0.05 ? '<0.1' : Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 1 })) + '%'
const dollars = (n: number) => sign(n) + '$' + short(Math.abs(n))
const listen = (cb: () => void) => {
  window.addEventListener('popstate', cb)
  return () => window.removeEventListener('popstate', cb)
}
function drawId({ total, omit = 0 }: { total: number; omit?: number }) {
  const size = total - (omit ? 1 : 0)
  const limit = 2 ** 32 - (2 ** 32 % size)
  let i = 0
  do {
    i = crypto.getRandomValues(new Uint32Array(1))[0]
  } while (i >= limit)
  const n = 1 + (i % size)
  return omit && n >= omit ? n + 1 : n
}
function contextFor(scene: Scene) {
  const section = motifs[scene.motif][2]
  if (section === 'struggles') return '/struggles/?country=' + scene.iso
  if (section === 'systems' || section === 'goods') return '/' + section + '/'
  return '/chains/' + section + '/?country=' + scene.iso
}
function rateKey(s: Scene): ReferenceKey | undefined {
  if (Math.abs(s.change) < 5) return
  if (s.measure === 'income') return s.change > 0 ? 'growth' : 'contraction'
  if (s.measure === 'diet') return s.change > 0 ? 'foodGain' : 'foodDrop'
}
function label(scene: Scene, atlas: Atlas) {
  return scene.measure === 'income'
    ? 'Real GDP per person'
    : scene.measure === 'diet'
      ? 'Calories available per person'
      : 'Exports · ' + atlas.goods[scene.measure]
}
type Layer = 'event' | 'income' | 'diet'
function getView({
  scene,
  frame,
  atlas,
  focus,
  scenes,
  layer,
}: {
  layer: Layer
  scene: Scene
  frame: Result
  atlas: Atlas
  focus: string
  scenes: Scene[]
}) {
  const host = atlas.places[scene.iso]
  const tracked = atlas.places[focus]
  const here = tracked?.point ? tracked : host
  const links = frame.channel
    ? frame.channel.buyers
        .map((b) => atlas.places[b[0]])
        .filter((p) => p?.point)
        .slice(0, 12)
    : [...new Set(scenes.filter((s) => s.thread === scene.thread && s.year < scene.year && s.iso !== scene.iso).map((s) => s.iso))].map(
        (iso) => atlas.places[iso],
      )
  if (tracked?.point && frame.rows[focus]?.flow !== undefined && !links.includes(tracked)) links.unshift(tracked)
  const tone = motifs[scene.motif][1]
  const shades: Record<string, string> = {}
  if (frame.channel)
    for (const [iso, r] of Object.entries(frame.rows)) {
      const id = atlas.places[iso].numeric
      if (id && r.share !== undefined)
        shades[id] =
          tone +
          Math.round(20 + Math.min(1, Math.abs(r.share / scene.change)) * 112)
            .toString(16)
            .padStart(2, '0')
    }
  if (host.numeric) shades[host.numeric] = tone + '82'
  if (tracked?.numeric && tracked !== host) shades[tracked.numeric] = '#ffffff4d'
  if (layer !== 'event' && frame.source)
    for (const [iso, r] of Object.entries(frame.rows)) {
      const id = atlas.places[iso].numeric,
        change = r[layer]
      if (id)
        shades[id] =
          change === undefined
            ? '#92a2b636'
            : change <= -5
              ? '#ff5749cd'
              : change < 0
                ? '#ffa77c7d'
                : change >= 5
                  ? '#27e4afcc'
                  : '#6bbeaa68'
    }
  return {
    tracked: tracked?.point && (tracked !== host || !frame.source) ? tracked : undefined,
    focus: host,
    center: here.point ?? ([15, 20] as Point),
    tone,
    motif: scene.motif,
    links,
    delta: scene.change,
    year: frame.year,
    shades: frame.source ? shades : {},
    places: atlas.places,
  }
}
export default function Cinema({ counts, ways, matches, library, atlas, reels, rates }: Props) {
  const query = useSyncExternalStore(
    listen,
    () => location.search,
    () => '',
  )
  const p = new URLSearchParams(query)
  const reel = reels[Number(p.get('future')) - 1] ?? reels[0]
  const scenes = useMemo(() => unfold({ reel, library }), [reel, library])
  const frames = useMemo(() => simulate({ atlas, scenes, seed: reel.seed }), [atlas, scenes, reel])
  const current = Number(p.get('year')) - 2026
  const index = Number.isInteger(current) && current >= 0 && current <= 24 ? current : 1
  const frame = frames[index],
    scene = scenes[Math.max(index - 1, 0)]
  const iso = atlas.places[p.get('country') ?? '']?.iso ?? ''
  const [playing, play] = useState(false)
  const [speed, pace] = useState(1)
  const [copied, copy] = useState('')
  const [queryText, filter] = useState('')
  const catalogue = useRef<HTMLDialogElement>(null)
  const [wide, expand] = useState(false)
  const initialized = useRef(false)
  const [layer, setLayer] = useState<Layer>('event')
  const view = useMemo(() => getView({ scene, frame, atlas, focus: iso, scenes, layer }), [scene, frame, atlas, iso, scenes, layer])
  const host = atlas.places[scene.iso],
    local = atlas.places[iso] ?? host
  const r = frame.rows[local.iso],
    rate = rateKey(scene),
    reference = rate && rates[rate]
  const match = matches[scene.measure + '@' + scene.change]
  const last = index === 24,
    first = index === 0
  function goto({
    id = reel.id,
    year = frame.year,
    country = iso,
    keep = false,
    push = false,
    top = false,
  }: {
    id?: number
    year?: number
    country?: string
    keep?: boolean
    push?: boolean
    top?: boolean
  }) {
    if (!keep) play(false)
    const q = new URLSearchParams({ future: String(id), year: String(year) })
    if (country) q.set('country', country)
    history[push ? 'pushState' : 'replaceState'](null, '', '?' + q)
    window.dispatchEvent(new Event('popstate'))
    copy('')
    if (top) window.scrollTo({ top: 0 })
  }
  const start = useEffectEvent(() => {
    const params = new URLSearchParams(location.search)
    if (!params.has('year') && !location.hash && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) play(true)
    if (!params.has('future')) {
      params.set('future', String(drawId({ total: reels.length })))
      history.replaceState(null, '', '?' + params + location.hash)
      window.dispatchEvent(new Event('popstate'))
    }
  })
  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true
      start()
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') expand(false)
    }
    const pause = () => {
      if (document.hidden) play(false)
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) play(false)
    })
    observer.observe(document.querySelector('.scene-body')!)
    window.addEventListener('keydown', escape)
    document.addEventListener('visibilitychange', pause)
    return () => {
      observer.disconnect()
      window.removeEventListener('keydown', escape)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [])
  const tick = useEffectEvent(() => {
    if (last) {
      play(false)
      return
    }
    goto({ year: frame.year + 1, keep: !last && index !== 23 })
  })
  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(tick, 6200 / speed)
    return () => window.clearInterval(timer)
  }, [playing, speed])
  function toggle() {
    if (!playing && last) goto({ year: 2026 })
    play(!playing)
  }
  function another() {
    goto({ id: drawId({ total: reels.length, omit: reel.id }), year: 2027, push: true, top: true })
  }
  function selectYear(year: number) {
    goto({ year, top: true })
  }
  const yearly = frames.slice(1)
  const affected = yearly.filter((f) => f.rows[local.iso].flow !== undefined)
  const joint = yearly.reduce((n, f) => n + f.both, 0)
  const nextChapter = scenes.find((s) => s.thread === scene.thread && s.year > scene.year)
  const baseCount = yearly.reduce((n, f) => n + counts[f.source! - 2011], 0)
  const extreme = ways.slice(baseCount).reduce((a, b) => a + b, 0)
  const all = ways.reduce((a, b) => a + b, 0)
  const cases = yearly.flatMap((f) =>
    Object.entries(f.rows).flatMap(([code, row]) => {
      if (row.income === undefined || row.diet === undefined) return []
      const place = atlas.places[code],
        k = f.source! - 2011
      const before = place.income![k] <= -5 && place.diet![k] <= -5
      const after = row.income <= -5 && row.diet <= -5
      return before || after ? [{ place, row, before, after, year: f.year, source: f.source }] : []
    }),
  )
  const peak = yearly.reduce((a, b) => (b.people > a.people ? b : a))
  const named = Object.values(atlas.places)
  const focusMenu = (name: string) => (
    <select aria-label={name} value={iso} onChange={(e) => goto({ country: e.target.value })}>
      <option value="">Follow the story</option>
      {named.map((t) => (
        <option key={t.iso} value={t.iso}>
          {t.name}
        </option>
      ))}
    </select>
  )
  return (
    <>
      <section className={'screening' + (wide ? ' theatre' : '')} id="watch" style={{ '--tone': view.tone } as CSSProperties}>
        <div className="space" />
        <div className="reel-top">
          <button
            className="choice"
            onClick={() => {
              play(false)
              filter('')
              catalogue.current?.showModal()
            }}
          >
            Future {num(reel.id)} <span>/ {reels.length} ⌄</span>
          </button>
          <strong>{reel.title}</strong>
          <div className="reel-tools">
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.href)
                  copy('Copied')
                } catch {
                  copy('Copy URL above')
                }
              }}
            >
              {copied || 'Share'}
            </button>
            <button onClick={another}>Another future ↗</button>
            <button className="theatre-switch" aria-label={wide ? 'Exit theatre' : 'Theatre view'} onClick={() => expand(!wide)}>
              {wide ? '✕' : '⛶'}
            </button>
          </div>
        </div>
        <div className="scene-body">
          <div className="scene-art">
            <Planet view={view} onPick={(country) => goto({ country })} />
            {!first && (
              <select value={layer} className="film-layer" aria-label="Map layer" onChange={(e) => setLayer(e.target.value as Layer)}>
                <option value="event">This event</option>
                <option value="income">GDP / person</option>
                <option value="diet">Food / person</option>
              </select>
            )}
            <div className="scene-compass">
              N<span>↑</span>
            </div>
            <div className="art-key">
              {layer !== 'event' && !first ? (
                <>
                  <b style={{ color: '#ff8270' }}>↓ 5%+</b> · <b style={{ color: '#ffbc94' }}>Down</b> ·{' '}
                  <b style={{ color: '#97d3c4' }}>0 to &lt;5%</b> · <b style={{ color: '#4af1c6' }}>↑ 5%+</b> · Grey missing
                </>
              ) : (
                <>
                  {iso ? local.name + (local.point ? ' · ' : ' · Unmapped · ') : ''}
                  {frame.channel ? 'Export links · 2024 partners' : first ? '2026 · Starting conditions' : 'Story locations'} · Drag to
                  rotate
                </>
              )}
            </div>
          </div>
          <article className="story-card" key={reel.id + '-' + index}>
            <div className="film-meta">
              <span /> Fiction · {first ? 'Prologue' : motifs[scene.motif][0]} {last ? ' · Finale' : ''}
            </div>
            <div className="film-date">
              {frame.year}
              <i></i>
              <span>{first ? 'World' : host.name}</span>
            </div>
            <h1>{first ? reel.title : scene.headline}</h1>
            <p>
              {first
                ? 'Four stories unfold across the world. Follow the film or choose a country to see each year from there.'
                : scene.story}
            </p>
            {!first && (
              <div className="cue-change">
                <b>{percent(scene.change)}</b>
                <span>
                  {label(scene, atlas)}
                  <small>
                    Assumed · {host.name} · {frame.channel ? 'vs 2024' : 'one year'}
                  </small>
                </span>
              </div>
            )}
            {!first && match && (
              <a
                className="comparison"
                href="#scene"
                onClick={() => {
                  play(false)
                  expand(false)
                }}
              >
                Changes this large · {match.events.toLocaleString('en-US')} of {match.n.toLocaleString('en-US')} {match.unit} ↓
              </a>
            )}
            <div className="cue-bottom">
              <a
                href={last ? '#end' : '#scene'}
                onClick={() => {
                  play(false)
                  expand(false)
                }}
              >
                {last ? 'See the outcome' : 'Inside this year'} ↓
              </a>
              {!first && (
                <span>
                  {nextChapter ? (
                    <button
                      type="button"
                      className="thread-next"
                      onClick={() => selectYear(nextChapter.year)}
                      title={'Next chapter · ' + nextChapter.headline}
                    >
                      {scene.thread} · {scene.chapter}/6 → {nextChapter.year}
                    </button>
                  ) : (
                    scene.thread + ' · 6/6'
                  )}
                </span>
              )}
            </div>
          </article>
        </div>
        <div className="console">
          {playing && <div className="elapse" key={frame.year + '-' + speed} style={{ animationDuration: 6200 / speed + 'ms' }} />}
          <div className="controls">
            <button aria-label="Previous year" disabled={first} onClick={() => selectYear(frame.year - 1)}>
              ❮
            </button>
            <button className="roll" onClick={toggle}>
              {playing ? 'Ⅱ Pause' : last ? '↻ Replay' : '▶ Play'}
            </button>
            <button aria-label="Next year" disabled={last} onClick={() => selectYear(frame.year + 1)}>
              ❯
            </button>
            <button aria-label="Playback speed" onClick={() => pace(speed === 1 ? 2 : speed === 2 ? 0.5 : 1)}>
              {speed}×
            </button>
          </div>
          <div className="scrub" aria-label="Timeline">
            {frames.map((f, i) => {
              const event = scenes[i - 1]
              return (
                <button
                  aria-current={index === i ? 'date' : undefined}
                  aria-label={String(f.year)}
                  title={f.year + ' · ' + (event?.headline ?? 'Prologue')}
                  key={i}
                  onClick={() => selectYear(f.year)}
                >
                  <i style={{ background: event ? motifs[event.motif][1] : '#fff' }}></i>
                  <span>{i === 0 || i === 24 || f.year % 5 === 0 ? f.year : ''}</span>
                </button>
              )
            })}
          </div>
          {focusMenu('Follow a country')}
        </div>
        {iso && (
          <div className="follow">
            <b>
              {local.name} · {frame.year}
            </b>
            <span>{r.pop ? short(r.pop) + ' people · UN' : 'Population —'}</span>
            <span>GDP/person {percent(r.income)}</span>
            <span>Food/person {percent(r.diet)}</span>
            <span>
              {r.flow !== undefined
                ? dollars(r.flow) + ' imports'
                : !first && scene.iso === iso
                  ? 'Story location'
                  : 'No direct trade change'}
            </span>
            <button onClick={() => goto({ country: '' })}>Return to story ×</button>
          </div>
        )}
        <dialog
          ref={catalogue}
          className="catalogue"
          onClick={(e) => {
            if (e.target === e.currentTarget) catalogue.current?.close()
          }}
        >
          <div>
            <div className="between">
              <h2>Choose a future</h2>
              <button aria-label="Close" onClick={() => catalogue.current?.close()}>
                ✕
              </button>
            </div>
            <input
              placeholder="Title, country or theme"
              type="search"
              aria-label="Find a future"
              value={queryText}
              onChange={(e) => filter(e.target.value)}
            />
            <div className="reel-list">
              {reels
                .filter((t) => {
                  const search = queryText.toLowerCase().trim()
                  return (
                    !search ||
                    [
                      num(t.id),
                      t.title,
                      ...unfold({ reel: t, library }).flatMap((s) => [
                        s.thread,
                        s.headline,
                        s.iso,
                        atlas.places[s.iso].name,
                        motifs[s.motif][0],
                      ]),
                    ]
                      .join(' ')
                      .toLowerCase()
                      .includes(search)
                  )
                })
                .map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      catalogue.current?.close()
                      goto({ id: t.id, year: 2027, push: true, top: true })
                    }}
                  >
                    <b>{num(t.id)}</b>
                    <span>
                      {t.title}
                      <small>
                        {t.threads
                          .slice(2)
                          .map((i) => library[i].name)
                          .join(' · ')}
                      </small>
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </dialog>
      </section>
      <section className="yearbook block" id="scene">
        <div className="between">
          <h2>
            {frame.year} · {local.name}
          </h2>
          <a href={local.url} className="action">
            Country dossier →
          </a>
        </div>
        <div className="film-readings">
          {(
            [
              ['Population', r.pop ? short(r.pop) : '—', 'UN medium path', '/population/'],
              [
                'Real GDP per person',
                percent(r.income),
                first
                  ? 'No change drawn'
                  : (scene.iso === iso && scene.measure === 'income') || (!iso && scene.measure === 'income')
                    ? 'Story assumption'
                    : 'Replay of ' + frame.source,
                '/indicator/gdp-per-capita-growth/',
              ],
              [
                'Food supply per person',
                percent(r.diet),
                first
                  ? 'No change drawn'
                  : local.iso === host.iso && scene.measure === 'diet'
                    ? 'Story assumption'
                    : 'Replay of ' + frame.source,
                '/supply-test/',
              ],
              ['Both down 5% or more', first ? '—' : frame.both + ' / ' + frame.sample, 'Across all eligible places', '#end'],
            ] as const
          ).map(([k, v, s, href]) => (
            <a href={href} key={k}>
              {k}
              <b>{v}</b>
              <small>{v === '—' && !first ? 'Missing series' : s} ↗</small>
            </a>
          ))}
        </div>
        {!first && (
          <div className="film-detail">
            <div>
              <h3>{host.name} · Story assumption</h3>
              <p>
                {label(scene, atlas)} {percent(scene.change)}.{' '}
                {frame.channel
                  ? 'Apply the change to every recorded 2024 export route for one year.'
                  : 'Use this annual change in place of the historical draw for ' + host.name + '.'}{' '}
                All narrative connections are fictional.
              </p>
              {match && (
                <p>
                  <a className="link" href={frame.channel ? '/analogues/?change=' + scene.change + '#' + scene.measure : '#rules'}>
                    {match.label} ↗
                  </a>{' '}
                  in {match.events.toLocaleString('en-US')} of {match.n.toLocaleString('en-US')} {match.unit} (
                  {((match.events * 100) / match.n).toFixed(2)}%) · {match.period}.{' '}
                  {frame.channel ? 'Prior-year top 20 exporters. Nominal values include price changes.' : 'All available observations.'}{' '}
                  This measures the size of the change, irrespective of cause.
                </p>
              )}
              <a className="link" href={contextFor(scene)}>
                Explore the real system →
              </a>
            </div>
            <div>
              {frame.channel ? (
                <>
                  <h3>{dollars((frame.channel.total * scene.change) / 100)} in exports</h3>
                  <p>
                    {'$' + short(frame.channel.total)} × {percent(scene.change)} · {frame.channel.buyers.length} destinations · Fixed 2024
                    prices and routes
                  </p>
                  {r.flow !== undefined && (
                    <p>
                      {local.name} · {dollars(r.flow)} in imports, equivalent to {percent(r.share)} of its recorded imports of this product.
                    </p>
                  )}
                  <a className="link" href={'/goods/' + scene.measure + '/'}>
                    HS {scene.measure} · See recorded trade →
                  </a>
                </>
              ) : reference ? (
                <>
                  <h3>{reference.label}</h3>
                  <p>
                    {reference.events.toLocaleString('en-US')} / {reference.n.toLocaleString('en-US')} historical place-years ·{' '}
                    {((reference.events / reference.n) * 100).toFixed(2)}% · {reference.period}. The fictional event has no assigned chance.
                  </p>
                  <a className="link" href={'/frequencies/#' + rate}>
                    Sample and forecast errors →
                  </a>
                </>
              ) : (
                <>
                  <h3>Historical background · {frame.source}</h3>
                  <p>
                    Annual changes in all other places come from this same year. Other countries’ experiences can coincide for many reasons.
                  </p>
                  <a className="link" href="/frequencies/">
                    Historical event frequencies →
                  </a>
                </>
              )}
            </div>
          </div>
        )}
        {frame.channel && (
          <Receivers
            key={reel.id + '-' + index}
            atlas={atlas}
            channel={frame.channel}
            scene={scene}
            pick={(country) => goto({ country, top: true })}
          />
        )}
        <div className="strip">
          <span>
            Future {num(reel.id)} · Seed {reel.seed}
          </span>
          <a href="#rules">Model and credits ↓</a>
          <a href="#end">Compare outcomes ↓</a>
          <a href="/frequencies/">Historical frequencies →</a>
        </div>
      </section>
      <section className="block" id="chronicle">
        <div className="between">
          <h2>{iso ? local.name + ' through 2050' : 'Year by year'}</h2>
          <button
            className="action"
            onClick={() => {
              play(false)
              catalogue.current?.showModal()
            }}
          >
            Choose a future ↗
          </button>
        </div>
        <p className="note">
          Select a year to watch · Annual changes in real GDP and calories available per person · {iso ? local.name : 'Story location'} ·
          Fictional changes marked *
        </p>
        <Threads scenes={scenes} year={frame.year} select={selectYear} />
        <details>
          <summary>All years in order · GDP, food and trade</summary>
          <div className="chapters">
            {scenes.map((s, i) => {
              const f = frames[i + 1],
                place = atlas.places[iso || s.iso],
                row = f.rows[place.iso]
              return (
                <button key={s.year} onClick={() => selectYear(s.year)} aria-current={s.year === frame.year ? 'date' : undefined}>
                  <b>{s.year}</b>
                  <span>
                    {atlas.places[s.iso].name}
                    <small>{s.thread}</small>
                  </span>
                  <strong>
                    {s.headline}
                    <small>{row.flow !== undefined ? place.name + ' · ' + dollars(row.flow) + ' imports' : motifs[s.motif][0]}</small>
                  </strong>
                  <span>
                    {percent(row.income)}
                    {place.iso === s.iso && s.measure === 'income' ? ' *' : ''}
                    <small>GDP</small>
                  </span>
                  <span>
                    {percent(row.diet)}
                    {place.iso === s.iso && s.measure === 'diet' ? ' *' : ''}
                    <small>Food</small>
                  </span>
                </button>
              )
            })}
          </div>
        </details>
      </section>
      <section className="block" id="end">
        <div className="between">
          <h2>What changed by 2050?</h2>
          <button onClick={another} className="action">
            Another future ↗
          </button>
        </div>
        <div className="between">
          <span>Choose a country for the whole film</span>
          {focusMenu('Compare a country')}
        </div>
        <Paths frames={frames} scenes={scenes} place={local} year={frame.year} choose={selectYear} />
        <h3>Concurrent declines across the world</h3>
        <p className="note">
          All 24 years · One joint decline when both GDP and food supply per person fall at least 5% in one place in the same year
        </p>
        <div className="impact-chart">
          {yearly.map((f) => (
            <button
              key={f.year}
              onClick={() => selectYear(f.year)}
              title={f.year + ' · ' + f.both + ' places · ' + short(f.people) + ' residents'}
            >
              <span>{f.both}</span>
              <i style={{ height: Math.max(1, (100 * f.both) / Math.max(1, ...yearly.map((t) => t.both))) + 'px' }} />
              <small>{String(f.year).slice(-2)}</small>
            </button>
          ))}
        </div>
        <p>
          {joint} joint declines across {yearly[0].sample} eligible places.{' '}
          {peak.people > 0 && (
            <>
              In {peak.year}, the peak year by exposed population, {short(peak.people)} people live in those places.{' '}
            </>
          )}
          This measures national conditions. It cannot count people personally harmed or estimate extinction.
        </p>
        <p>
          Without the fictional changes, this same sequence gives <b>{baseCount} joint declines</b>. In a random replay of twelve historical
          pairs, the probability of at least {baseCount} is <b>{((100 * extreme) / all).toFixed(2)}%</b> ({extreme.toLocaleString('en-US')}{' '}
          of {all.toLocaleString('en-US')} possible sequences). This probability applies only to the{' '}
          <a className="link" href="#draws">
            drawing rule
          </a>
          .
        </p>
        {cases.length > 0 && (
          <details>
            <summary>Which places experienced those declines?</summary>
            <p className="note">
              Countries can repeat in different years · GDP and food show annual changes per person in the film · Choose a row to visit that
              year
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Place</th>
                    <th>Year</th>
                    <th>Source year</th>
                    <th>GDP</th>
                    <th>Food</th>
                    <th>Joint decline</th>
                  </tr>
                </thead>
                <tbody>
                  {cases.map(({ place, row, before, after, year, source }) => (
                    <tr key={place.iso + year}>
                      <td>
                        <button className="link" onClick={() => goto({ year, country: place.iso, top: true })}>
                          {place.name} ↗
                        </button>
                      </td>
                      <td>{year}</td>
                      <td>{source}</td>
                      <td>{percent(row.income)}</td>
                      <td>{percent(row.diet)}</td>
                      <td>{before && after ? 'Both paths' : after ? 'Story only' : 'Replay only'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
        {iso && (
          <p>
            {local.name} · {affected.length} direct import changes in this film.{' '}
            {r.pop && (
              <>
                UN population path from {short(frames[0].rows[iso].pop!)} to {short(frames[24].rows[iso].pop!)}.
              </>
            )}
          </p>
        )}
      </section>
    </>
  )
}
