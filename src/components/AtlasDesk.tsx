import { worldSelection } from '../model/atlas-connections.ts'
import { Suspense, useEffect, useLayoutEffect, useState, lazy, type ComponentType } from 'react'
import { AtlasLoading, AtlasPart } from './AtlasPart.tsx'
import { AtlasMenu } from './AtlasMenu.tsx'
import { WorldStart } from './WorldStart.tsx'
import { revealStart } from './useChosen.ts'
import { selectedYear, yearSuffix } from '../model/atlas-period.ts'
import { journeyLinks, type SocialChapter } from '../model/society/links.ts'
import { dividesPath } from '../model/century/divides.ts'
import { pageTitle, tabTitle } from '../model/page-title.ts'
import type { WorldMeasure } from '../model/world-start.ts'
import {
  chapterPath,
  chapterTitle,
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
const WorldField = lazy(() => import('./earth/WorldField.tsx'))
/** These three pages show one pair of countries at the same date: a link between them carries both. */
const social = ['population', 'migration', 'relations'] as const
const parts: Partial<Record<Chapter, ComponentType<DeskProps>>> = {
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
  start,
}: {
  chapter: Chapter
  countries: Place[]
  /** The countries simulated from 1960 to 2100. */
  studied: string[]
  /** What the world map shows before a country is chosen. The study of Lebanon has none. */
  start?: WorldMeasure
}) {
  const [id, select] = useState('')
  const [turn, reset] = useState(0)
  const [ready, mount] = useState(false)
  const [statistics, setStatistics] = useState('')
  const [date, setDate] = useState(0)
  const [links, setLinks] = useState({ population: '', migration: '', relations: '' })
  const title = chapterTitle(chapter)
  const country = countries.find((p) => p.id === id)
  useEffect(() => {
    function record() {
      const q = new URL(location.href).searchParams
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
  useLayoutEffect(() => {
    const restore = () => {
      const requested = placeInUrl({ url: new URL(location.href), countries, key: chapter })
      // Browsers also fire popstate on fragment navigation. Remounting
      // the country page for an in-page link loses both data and position.
      if (requested === id) return
      select(requested)
      if (id) reset((n) => n + 1)
    }
    if (!id) restore()
    mount(true)
    revealStart()
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [chapter, countries, id])
  useEffect(() => {
    document.title =
      (country && chapter !== 'lebanon' ? country.name + ' · ' : '') +
      tabTitle({ path: chapterPath({ key: chapter }) }) +
      ' · Doom Analysis'
  }, [country, chapter])
  function choose(next: string) {
    if (next === id || chapter === 'lebanon' || !countries.some((p) => p.id === next)) return
    const url = changePlace({ url: new URL(location.href), id: next })
    if (!id) {
      for (const [key, value] of Object.entries(start?.keep ?? {}))
        if (!url.searchParams.has(key)) url.searchParams.set(key, value)
      window.scrollTo(0, 0)
    }
    history.pushState(null, '', url)
    select(next)
  }
  const Component = parts[chapter]
  const divides = studied.includes(id) ? dividesPath({ iso3: id }) : undefined
  const journey = (to: SocialChapter) =>
    chapterPath({ key: to, id }) + links[to] + (links[to].includes('&year=') ? '' : yearSuffix({ to, year: date }))
  const field = chapter === 'climate' || chapter === 'exposure' ? chapter : undefined
  const waiting = <div className="start-field" />
  return (
    <div className="present atlas-desk">
      <AtlasMenu
        id={id}
        section={chapter}
        countries={countries}
        choose={chapter === 'lebanon' ? undefined : choose}
        simulated={studied}
        world={start && chapterPath({ key: chapter })}
      >
        {chapter === 'lebanon' && <strong>Lebanon</strong>}
      </AtlasMenu>
      {start && !country ? (
        <WorldStart
          title={title}
          measure={start}
          countries={countries}
          choose={choose}
          map={
            field &&
            (ready ? (
              <Suspense fallback={waiting}>
                <WorldField chapter={field} measure={start} countries={countries} choose={choose} />
              </Suspense>
            ) : (
              waiting
            ))
          }
        />
      ) : (
        <>
          <h1 className="sr-only">
            {title}
            {country && chapter !== 'lebanon' ? ' · ' + country.name : ''}
          </h1>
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
        </>
      )}
      {country && (
        <div className="chapter desk-return">
          <a href={'/world/?country=' + id + statistics + yearSuffix({ to: 'world', year: date })}>
            World statistics →
          </a>
          {social
            .filter((to) => to !== chapter && social.some((key) => key === chapter))
            .map((to) => (
              <a key={to} href={journey(to)}>
                {chapterTitle(to)} →
              </a>
            ))}
          {divides && <a href={divides}>{country.name} · What divides it →</a>}
          <a href={'/economy/dependencies/?country=' + id}>{pageTitle({ path: '/economy/dependencies/' })} →</a>
        </div>
      )}
    </div>
  )
}
