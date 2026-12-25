import type { NamedPlace } from '../../model/atlas-directory.ts'
import { chapterPath, chapters, published } from '../../model/atlas-sections.ts'
import { dividesPath } from '../../model/century/divides.ts'
import { AtlasMenu } from '../AtlasMenu.tsx'
import { useCountry } from './useCountry.ts'

/** The Societies menu above these pages. The world page learns its country from the address, a country page is given its own. */
export function DividesMenu({ id, countries, studied }: { id: string; countries: NamedPlace[]; studied: NamedPlace[] }) {
  const requested = useCountry()
  const place = id || (countries.some((c) => c.id === requested) ? requested : '')
  return (
    <AtlasMenu
      active="societies"
      section="divides"
      id={place}
      countries={countries}
      choices={studied}
      choose={(next) => location.assign(dividesPath({ iso3: next }))}
      chapters={published
        .filter((key) => chapters[key][0] === 'societies')
        .map((key) => ({
          key,
          title: key === 'lebanon' ? 'Lebanon study' : chapters[key][1],
          href: chapterPath({ key, id: place }),
        }))}
    />
  )
}
