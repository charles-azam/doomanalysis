import { worldSelection } from '../model/atlas-connections.ts'
import { useEffect, useState, lazy, type ComponentType } from 'react'
import { AtlasLoading, AtlasPart } from './AtlasPart.tsx'
import { AtlasMenu } from './AtlasMenu.tsx'
import { positionSuffix, selectedYear, sharedMap, yearSuffix } from '../model/atlas-period.ts'
import { journeyLinks } from '../model/society/links.ts'
import { dividesPath } from '../model/century/divides.ts'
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
export type DeskProps = {
  id: string
  choose: (next: string) => void
  countries: Place[]
  /** The page on who acts in this country and what divides them, where there is one. */
  divides?: string
}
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
export function AtlasDesk({
  chapter,
  countries,
  studied,
}: {
  chapter: Chapter
  countries: Place[]
  studied: string[]
}) {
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
  }, [country, id, chapter, title])
  function choose(next: string) {
    if (next === id || chapter === 'lebanon' || !countries.some((p) => p.id === next)) return
    const url = changePlace({ url: new URL(location.href), id: next })
    history.pushState(null, '', url)
    select(next)
  }
  const Component = subjects[chapter]
  const divides = studied.includes(id) ? dividesPath({ iso3: id }) : undefined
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
      <h1 className="sr-only">
        {title}
        {country && chapter !== 'lebanon' ? ' · ' + country.name : ''}
      </h1>
      <AtlasMenu
        active={book}
        id={id}
        section={chapter}
        countries={countries}
        choose={chapter === 'lebanon' ? undefined : choose}
        where={where}
        year={date}
        statistics={statistics}
        chapters={topicList.map((key) => ({
          key,
          title: key === 'lebanon' ? 'Lebanon study' : chapters[key][1],
          href: chapterLink(key),
        }))}
      />
      <AtlasPart key={chapter} title={title}>
        {country && Component ? (
          <>
            <Component key={turn} id={id} choose={choose} countries={countries} divides={divides} />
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
        {book === 'societies' && divides && <a href={divides}>Divides →</a>}
        <a href={'/economy/dependencies/?country=' + id}>Dependencies →</a>
        <a href={'/industries/?country=' + id}>Industries →</a>
      </div>
    </div>
  )
}
