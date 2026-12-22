import { AtlasFinder } from './AtlasFinder.tsx'
import { useEffect, useState, lazy, Suspense, type ComponentType } from 'react'
import { AtlasMenu } from './AtlasMenu.tsx'
import {
  published,
  chapterPath,
  chapters,
  changePlace,
  placeInUrl,
  type Chapter,
  type Place,
} from '../model/atlas-sections.ts'
import '../styles/atlas-desk.css'
export type DeskProps = { id: string; choose: (next: string) => void; countries: Place[] }
const subjects: Partial<Record<Chapter, ComponentType<DeskProps>>> = {
  climate: lazy(() => import('./earth/Climate.tsx')),
  exposure: lazy(() => import('./earth/Exposure.tsx')),
  water: lazy(() => import('./earth/Water.tsx')),
  storage: lazy(() => import('./earth/Storage.tsx')),
  land: lazy(() => import('./earth/Land.tsx')),
  forests: lazy(() => import('./earth/Forests.tsx')),
  oceans: lazy(() => import('./resources/Oceans.tsx')),
  minerals: lazy(() => import('./resources/Minerals.tsx')),
  fuels: lazy(() => import('./resources/Fuels.tsx')),
  energy: lazy(() => import('./resources/Energy.tsx')),
  population: lazy(() => import('./society/Population.tsx')),
  migration: lazy(() => import('./society/Migration.tsx')),
  communities: lazy(() => import('./society/Communities.tsx')),
  politics: lazy(() => import('./relations/Politics.tsx')),
  conflict: lazy(() => import('./relations/Conflict.tsx')),
  relations: lazy(() => import('./relations/Relations.tsx')),
  lebanon: lazy(() => import('./relations/Lebanon.tsx')),
}
// A direct link can arrive before the chapter and its country data. Keep
// its section aligned while the panels above it acquire their final height.
function FollowChapterLink() {
  useEffect(() => {
    let stop = () => {}
    function follow() {
      stop()
      const key = location.hash.slice(1)
      if (!key) return
      const events = ['wheel', 'touchstart', 'pointerdown', 'keydown']
      const align = () => {
        const node = document.getElementById(key)
        if (!node || location.hash !== '#' + key) return
        if (node instanceof HTMLDetailsElement) node.open = true
        node.scrollIntoView({ block: 'start', behavior: 'instant' })
      }
      const observer = new ResizeObserver(align)
      observer.observe(document.body)
      const expire = window.setTimeout(() => stop(), 6000)
      function cancel() {
        clearTimeout(expire)
        observer.disconnect()
        for (const event of events) window.removeEventListener(event, cancel)
      }
      stop = cancel
      for (const event of events) window.addEventListener(event, cancel, { passive: true })
      align()
    }
    follow()
    window.addEventListener('hashchange', follow)
    return () => {
      stop()
      window.removeEventListener('hashchange', follow)
    }
  }, [])
  return null
}
export function AtlasDesk({ chapter, countries }: { chapter: Chapter; countries: Place[] }) {
  const [id, select] = useState('')
  const [turn, reset] = useState(0)
  const [where, setWhere] = useState('')
  const [pair, setPair] = useState('')
  useEffect(() => {
    function record() {
      const q = new URL(location.href).searchParams
      const result = new URLSearchParams()
      for (const k of ['lat', 'lon', 'view']) {
        const v = q.get(k)
        if (v) result.set(k, v)
      }
      setWhere(result.size ? '&' + result.toString() : '')
      const linked = new URLSearchParams()
      if (chapter === 'relations' || chapter === 'migration') {
        const peer = q.get('partner')
        if (peer && peer !== id && countries.some((c) => c.id === peer)) linked.set('partner', peer)
        const year = q.get('year')
        if (year && ['1990', '1995', '2000', '2005', '2010', '2015', '2020', '2024'].includes(year))
          linked.set('year', year)
        const product = q.get('product'),
          flow = q.get('flow')
        if (product && /^\d{4}$/.test(product)) linked.set('product', product)
        if (flow === 'exports' || flow === 'imports') linked.set('flow', flow)
      }
      setPair(linked.size ? '&' + linked.toString() : '')
    }
    record()
    const events = ['atlas-position', 'society:location', 'popstate']
    for (const name of events) window.addEventListener(name, record)
    return () => {
      for (const name of events) window.removeEventListener(name, record)
    }
  }, [id, turn, chapter, countries])
  const [book, title] = chapters[chapter]
  const country = countries.find((p) => p.id === id)
  useEffect(() => {
    const restore = () => {
      const requested = placeInUrl({ url: new URL(location.href), countries, key: chapter })
      // Browsers also fire popstate on fragment navigation. Remounting
      // the country page for an in-page link loses both data and position.
      if (requested === id) return
      select(requested)
      if (id) reset((n) => n + 1)
    }
    if (!id) restore()
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [chapter, countries, id])
  useEffect(() => {
    if (!id) return
    document.title =
      (chapter === 'lebanon' ? 'Lebanon · Societies' : country?.name + ' · ' + title) + ' · Doom Analysis'
    for (const key of ['world', 'economy', 'industries']) {
      for (const a of document.querySelectorAll<HTMLAnchorElement>('header nav a[href^="/' + key + '/"]'))
        a.href = '/' + key + '/?country=' + id
    }
  }, [country, id, chapter, title])
  function choose(next: string) {
    if (next === id || chapter === 'lebanon' || !countries.some((p) => p.id === next)) return
    const url = changePlace({ url: new URL(location.href), id: next })
    history.pushState(null, '', url)
    select(next)
  }
  const Component = subjects[chapter]
  const topicList = published.filter((key) => chapters[key][0] === book)
  return (
    <div className="present atlas-desk">
      <div className="country-title desk-heading">
        <h1>
          {chapter === 'lebanon' ? (
            'Lebanon'
          ) : (
            <label>
              <span>{country?.name ?? title}</span>
              <select aria-label="Country" value={id} onChange={(e) => choose(e.target.value)}>
                {countries.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </h1>
        <AtlasFinder section={chapter} id={id} countries={countries} />
        <div>
          <AtlasMenu active={book} id={id} where={where} />
          <a href={'/economy/profile/?country=' + id}>Economy →</a>
        </div>
      </div>
      <nav hidden={topicList.length < 2} className="desk-index" aria-label={book === 'planet' ? 'Planet' : 'Societies'}>
        {topicList.map((key) =>
          key === chapter ? (
            <strong key={key} aria-current="page">
              {chapters[key][1]}
            </strong>
          ) : (
            <a
              key={key}
              className={key === 'lebanon' ? 'desk-study' : undefined}
              href={
                chapterPath({ key, id }) +
                (['climate', 'population', 'exposure', 'water', 'storage', 'land', 'forests', 'energy'].includes(key)
                  ? where
                  : key === 'relations' || key === 'migration'
                    ? pair
                    : '')
              }
            >
              {key === 'lebanon' ? 'Lebanon study' : chapters[key][1]}
            </a>
          ),
        )}
      </nav>
      <Suspense fallback={<p className="sub">Loading {title.toLowerCase()}…</p>}>
        {country && Component ? (
          <>
            <Component key={turn} id={id} choose={choose} countries={countries} />
            <FollowChapterLink key={'link' + turn} />
          </>
        ) : (
          <p className="sub">Loading {title.toLowerCase()}…</p>
        )}
      </Suspense>
      <div className="chapter desk-return">
        <a href={'/world/?country=' + id}>{country?.name} · Statistics →</a>
        <a href={'/economy/dependencies/?country=' + id}>Dependencies →</a>
        <a href={'/industries/?country=' + id}>Industries →</a>
      </div>
    </div>
  )
}
