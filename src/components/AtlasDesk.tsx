import { worldSelection } from '../model/atlas-connections.ts'
import { AtlasFinder } from './AtlasFinder.tsx'
import { useEffect, useState, lazy, type ComponentType } from 'react'
import { AtlasLoading, AtlasPart } from './AtlasPart.tsx'
import { AtlasMenu } from './AtlasMenu.tsx'
import { positionSuffix, selectedYear, sharedMap, yearSuffix } from '../model/atlas-period.ts'
import { journeyLinks } from '../model/society/links.ts'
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
  emissions: lazy(() => import('./earth/Emissions.tsx')),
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
  const [statistics, setStatistics] = useState('')
  const [date, setDate] = useState(0)
  const [links, setLinks] = useState({ population: '', migration: '', relations: '' })
  useEffect(() => {
    function record() {
      const q = new URL(location.href).searchParams
      setWhere(positionSuffix({ query: q }))
      setStatistics(worldSelection({ chapter, query: q, id, countries }))
      setDate(selectedYear({ from: chapter, query: q, hash: location.hash }))
      const next = journeyLinks({ from: chapter, id, query: q, countries })
      setLinks((previous) =>
        previous.population === next.population &&
        previous.migration === next.migration &&
        previous.relations === next.relations
          ? previous
          : next,
      )
    }
    record()
    const events = ['atlas-position', 'society:location', 'popstate', 'hashchange']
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
        a.href =
          '/' + key + '/?country=' + id + (key === 'world' ? statistics + yearSuffix({ to: key, year: date }) : '')
    }
  }, [country, id, chapter, title, date, statistics])
  function choose(next: string) {
    if (next === id || chapter === 'lebanon' || !countries.some((p) => p.id === next)) return
    const url = changePlace({ url: new URL(location.href), id: next })
    history.pushState(null, '', url)
    select(next)
  }
  const Component = subjects[chapter]
  const topicList = published.filter((key) => chapters[key][0] === book)
  function chapterLink(to: Chapter) {
    const start = chapterPath({ key: to, id })
    if (!id) return start
    const location = sharedMap.includes(to) ? where : ''
    // These pages already carry the pair, product and the separate
    // dates of migrant stocks and population estimates.
    if (
      (to === 'migration' || to === 'relations' || to === 'population') &&
      ['migration', 'relations', 'population'].includes(chapter)
    ) {
      return start + location + links[to] + (links[to].includes('&year=') ? '' : yearSuffix({ to, year: date }))
    }
    const year = to === 'lebanon' && id !== 'LBN' ? 0 : date
    return start + location + yearSuffix({ to, year })
  }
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
          <AtlasMenu active={book} id={id} where={where} year={date} statistics={statistics} />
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
            <a key={key} className={key === 'lebanon' ? 'desk-study' : undefined} href={chapterLink(key)}>
              {key === 'lebanon' ? 'Lebanon study' : chapters[key][1]}
            </a>
          ),
        )}
      </nav>
      <AtlasPart key={chapter} title={title}>
        {country && Component ? (
          <>
            <Component key={turn} id={id} choose={choose} countries={countries} />
            <FollowChapterLink key={'link' + turn} />
          </>
        ) : (
          <AtlasLoading title={title} />
        )}
      </AtlasPart>
      <div className="chapter desk-return">
        <a href={'/world/?country=' + id + statistics + yearSuffix({ to: 'world', year: date })}>
          {country?.name} · Statistics →
        </a>
        <a href={'/economy/dependencies/?country=' + id}>Dependencies →</a>
        <a href={'/industries/?country=' + id}>Industries →</a>
      </div>
    </div>
  )
}
