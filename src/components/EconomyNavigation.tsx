import type { ReactNode } from 'react'
import { AtlasMenu } from './AtlasMenu.tsx'
export type Country = { id: string; name: string; numeric: string; point?: [number, number] }
const titles = { trade: 'Trade', profile: 'Profile', dependencies: 'Dependencies' }
export type Section = keyof typeof titles
export function EconomyNavigation({
  id,
  active,
  countries,
  choose,
  partner,
  actions,
  children,
}: {
  id: string
  active: Section
  countries: Country[]
  choose: (id: string) => void
  partner?: string
  actions?: ReactNode
  children?: ReactNode
}) {
  const chapters = (['trade', 'profile', 'dependencies'] as const).map((key) => ({
    key,
    title: titles[key],
    href: '/economy/' + (key === 'trade' ? '' : key + '/') + (id ? '?country=' + id : ''),
  }))
  return (
    <AtlasMenu
      active="economy"
      section={active}
      id={id}
      countries={countries}
      choose={choose}
      compare={partner}
      chapters={chapters}
      actions={actions}
    >
      {children}
    </AtlasMenu>
  )
}
