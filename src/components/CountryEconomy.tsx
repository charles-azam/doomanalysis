import { useEffect, lazy, Suspense } from 'react'
import { AtlasMenu } from './AtlasMenu.tsx'
import { WorldStart } from './WorldStart.tsx'
import { useChosen } from './useChosen.ts'
import { pageTitle, tabTitle } from '../model/page-title.ts'
import type { Place } from '../model/atlas-sections.ts'
import type { WorldMeasure } from '../model/world-start.ts'
import './country-economy.css'
const Profile = lazy(() => import('./NationalProfile.tsx'))
const Dependencies = lazy(() => import('./Dependencies.tsx'))

export function CountryEconomy({
  countries,
  view,
  extra,
  simulated,
  start,
}: {
  countries: Place[]
  view: 'profile' | 'dependencies'
  extra: Record<string, string>
  simulated: string[]
  start: WorldMeasure
}) {
  const [id, select] = useChosen({ countries })
  const path = '/economy/' + view + '/'
  const title = pageTitle({ path })
  const country = countries.find((c) => c.id === id)
  useEffect(() => {
    document.title = (country ? country.name + ' · ' : '') + tabTitle({ path }) + ' · Doom Analysis'
  }, [country, path])
  function change(next: string) {
    if (next === id) return
    const url = new URL(location.href)
    url.searchParams.set('country', next)
    url.searchParams.delete('partner')
    url.hash = ''
    history.pushState(null, '', url)
    select(next)
    window.scrollTo(0, 0)
  }
  return (
    <div className="present economics country-economy">
      <AtlasMenu id={id} section={view} countries={countries} choose={change} simulated={simulated} world={path} />
      {country ? (
        <>
          <h1 className="sr-only">
            {title} · {country.name}
          </h1>
          <Suspense fallback={<p className="sub">Loading {country.name}…</p>}>
            {view === 'profile' ? (
              <Profile key={id} id={id} name={country.name} />
            ) : (
              <Dependencies key={id} country={country} countries={countries} extra={extra} />
            )}
          </Suspense>
        </>
      ) : (
        <WorldStart title={title} measure={start} countries={countries} choose={change} />
      )}
    </div>
  )
}
