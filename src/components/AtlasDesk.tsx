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
  oceans: lazy(() => import('./resources/Oceans.tsx')),
  population: lazy(() => import('./society/Population.tsx')),
  conflict: lazy(() => import('./relations/Conflict.tsx')),
}
export function AtlasDesk({ chapter, countries }: { chapter: Chapter; countries: Place[] }) {
  const [id, select] = useState('')
  const [turn, reset] = useState(0)
  const [where, setWhere] = useState('')
  useEffect(() => {
    function record() {
      const q = new URL(location.href).searchParams
      const result = new URLSearchParams()
      for (const k of ['lat', 'lon', 'view']) {
        const v = q.get(k)
        if (v) result.set(k, v)
      }
      setWhere(result.size ? '&' + result.toString() : '')
    }
    record()
    window.addEventListener('atlas-position', record)
    return () => window.removeEventListener('atlas-position', record)
  }, [id, turn])
  const [book, title] = chapters[chapter]
  const country = countries.find((p) => p.id === id)
  useEffect(() => {
    const restore = () => {
      select(placeInUrl({ url: new URL(location.href), countries, key: chapter }))
      reset((n) => n + 1)
    }
    restore()
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [chapter, countries])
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
              href={
                chapterPath({ key, id }) +
                (['climate', 'population', 'water', 'land', 'forests', 'energy'].includes(key) ? where : '')
              }
            >
              {chapters[key][1]}
            </a>
          ),
        )}
      </nav>
      <Suspense fallback={<p className="sub">Loading {title.toLowerCase()}…</p>}>
        {country && Component ? (
          <Component key={turn} id={id} choose={choose} countries={countries} />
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
