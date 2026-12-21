import { useEffect } from 'react'
export type Country = { id: string; name: string; numeric: string; point?: [number, number] }
const titles = { trade: 'Trade', profile: 'Profile', dependencies: 'Dependencies' }
export type Section = keyof typeof titles
export function EconomyNavigation({ id, active }: { id: string; active: Section }) {
  const suffix = '?country=' + id
  useEffect(() => {
    for (const link of document.querySelectorAll<HTMLAnchorElement>('header nav a[href^="/economy/"]'))
      link.href = '/economy/' + suffix
    for (const link of document.querySelectorAll<HTMLAnchorElement>('header nav a[href^="/world/"]'))
      link.href = '/world/' + suffix
  }, [suffix])
  return (
    <>
      {(['trade', 'profile', 'dependencies'] as const).map((key) =>
        active === key ? (
          <strong key={key} aria-current="page">
            {titles[key]}
          </strong>
        ) : (
          <a key={key} href={'/economy/' + (key === 'trade' ? '' : key + '/') + suffix}>
            {titles[key]}
          </a>
        ),
      )}
      <a href={'/world/' + suffix}>Atlas →</a>
    </>
  )
}
