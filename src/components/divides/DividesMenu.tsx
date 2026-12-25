import type { NamedPlace } from '../../model/atlas-directory.ts'
import { chapterPath } from '../../model/atlas-sections.ts'
import { dividesPath } from '../../model/century/divides.ts'
import { AtlasMenu } from '../AtlasMenu.tsx'
import { useCountry } from './useCountry.ts'

/** The row above these pages. The world page learns its country from the address, a country page is given its own. */
export function DividesMenu({ id, countries, studied }: { id: string; countries: NamedPlace[]; studied: NamedPlace[] }) {
  const requested = useCountry()
  const place = id || (countries.some((c) => c.id === requested) ? requested : '')
  return (
    <AtlasMenu
      section="divides"
      id={place}
      countries={countries}
      choices={studied}
      choose={(next) => location.assign(dividesPath({ iso3: next }))}
      simulated={studied.map((country) => country.id)}
      world={id && chapterPath({ key: 'divides' })}
    />
  )
}
