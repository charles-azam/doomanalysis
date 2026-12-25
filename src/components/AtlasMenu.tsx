import type { ReactNode } from 'react'
import type { NamedPlace, SearchContext } from '../model/atlas-directory.ts'
import { countryPath } from '../model/country-path.ts'
import { AtlasFinder } from './AtlasFinder.tsx'
import '../styles/atlas-navigation.css'

type MenuProps = SearchContext & {
  choose?: (next: string) => void
  /** The countries to choose from, where only some have a page. */
  choices?: NamedPlace[]
  /** The countries simulated from 1960 to 2100, which each have a page of their own. */
  simulated?: string[]
  /** The address of the same page without a country. */
  world?: string
  children?: ReactNode
  actions?: ReactNode
}

/** The search in the header, and one row: the country of the page, what goes with it, and where it leads. */
export function AtlasMenu({
  section,
  id,
  countries,
  choose,
  choices,
  simulated = [],
  world,
  children,
  actions,
}: MenuProps) {
  const country = countries.find((c) => c.id === id)
  const listed = choices ?? countries
  const selected = listed.some((c) => c.id === id) ? id : ''
  const picker = section === 'trade' ? 'Trading country' : section === 'world' ? 'Selected country' : 'Country'
  const own = country && simulated.includes(id) ? countryPath({ name: country.name }) : undefined
  return (
    <>
      <AtlasFinder section={section} id={id} countries={countries} />
      {(choices || country || children) && (
        <div className="atlas-navigation">
          <div className="atlas-scope">
            {choose && (choices || country) && (
              <label>
                <span>Country</span>
                <select aria-label={picker} value={selected} onChange={(e) => choose(e.target.value)}>
                  {!selected && (
                    <option value="" disabled>
                      Choose a country
                    </option>
                  )}
                  {listed.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {children}
          </div>
          {country && (actions || world || own) && (
            <div className="atlas-actions">
              {actions}
              {world && <a href={world}>← World map</a>}
              {own && <a href={own}>Past and future →</a>}
            </div>
          )}
        </div>
      )}
    </>
  )
}
