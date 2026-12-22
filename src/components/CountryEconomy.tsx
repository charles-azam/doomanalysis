import { useState, useEffect, lazy, Suspense } from 'react'
import { EconomyNavigation, type Country } from './EconomyNavigation.tsx'
import './country-economy.css'
const Profile = lazy(() => import('./NationalProfile.tsx'))
const Dependencies = lazy(() => import('./Dependencies.tsx'))

export function CountryEconomy({
  countries,
  view,
  extra,
}: {
  countries: Country[]
  view: 'profile' | 'dependencies'
  extra: Record<string, string>
}) {
  const [id, select] = useState('')
  const country = countries.find((c) => c.id === id)
  useEffect(() => {
    function restore() {
      const key = new URLSearchParams(location.search).get('country')
      select(countries.some((c) => c.id === key) ? key! : 'FRA')
    }
    restore()
    addEventListener('popstate', restore)
    return () => removeEventListener('popstate', restore)
  }, [countries])
  useEffect(() => {
    if (country)
      document.title =
        country.name + (view === 'profile' ? ' · Economic profile' : ' · Dependencies') + ' · Doom Analysis'
  }, [country, view])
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
      <h1 className="sr-only">
        {view === 'profile' ? 'Economic profile' : 'Dependencies'}
        {country && ' · ' + country.name}
      </h1>
      <EconomyNavigation id={id} active={view} countries={countries} choose={change} />
      {country ? (
        <Suspense fallback={<p className="sub">Loading {country.name}…</p>}>
          {view === 'profile' ? (
            <Profile key={id} id={id} name={country.name} />
          ) : (
            <Dependencies key={id} country={country} countries={countries} extra={extra} />
          )}
        </Suspense>
      ) : (
        <p className="sub">Loading {view === 'profile' ? 'country profile' : 'dependencies'}…</p>
      )}
    </div>
  )
}
