import type { ReactNode } from 'react'
import { atlasSections, type AtlasLocation, type AtlasSection } from '../model/atlas-navigation.ts'
import type { NamedPlace, SearchContext } from '../model/atlas-directory.ts'
import { AtlasFinder } from './AtlasFinder.tsx'
import '../styles/atlas-navigation.css'

type Link = { key: string; title: string; href: string }

type MenuProps = SearchContext &
  AtlasLocation & {
    active: AtlasSection
    choose?: (next: string) => void
    /** The countries to choose from, where only some have a page. */
    choices?: NamedPlace[]
    chapters?: Link[]
    children?: ReactNode
    actions?: ReactNode
  }

export function AtlasMenu({
  active,
  section,
  id,
  countries,
  choose,
  choices,
  chapters = [],
  children,
  actions,
  ...location
}: MenuProps) {
  const sections = atlasSections({ id, ...location })
  const title = sections.find((s) => s.key === active)!.title
  const listed = choices ?? countries
  const selected = choices && !choices.some((c) => c.id === id) ? '' : id
  const picker = section === 'trade' ? 'Trading country' : section === 'world' ? 'Selected country' : 'Country'
  return (
    <>
      <AtlasFinder section={section} id={id} countries={countries} />
      <div className={'atlas-navigation atlas-' + active}>
        <nav className="atlas-books" aria-label="World atlas">
          {sections.map((s) =>
            s.key === active ? (
              <strong key={s.key} aria-current="page">
                {s.title}
              </strong>
            ) : (
              <a key={s.key} href={s.href}>
                {s.title}
              </a>
            ),
          )}
        </nav>
        <div className="atlas-scope">
          {choose && (
            <label>
              <span>Country</span>
              <select aria-label={picker} disabled={!choices && !id} value={selected} onChange={(e) => choose(e.target.value)}>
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
          {section === 'lebanon' && <strong>Lebanon</strong>}
          {chapters.length > 3 && (
            <label className="atlas-topic">
              <span>Chapter</span>
              <select
                aria-label={title + ' chapter'}
                disabled={!id}
                value={section}
                onChange={(e) => {
                  const next = chapters.find((c) => c.key === e.target.value)
                  if (next && next.key !== section) window.location.assign(next.href)
                }}
              >
                {chapters.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          {children}
        </div>
      </div>
      {chapters.length > 1 && (
        <nav className={'atlas-chapters chapters-' + active} aria-label={title}>
          {chapters.map((c) =>
            c.key === section ? (
              <strong key={c.key} aria-current="page">
                {c.title}
              </strong>
            ) : (
              <a key={c.key} className={c.key === 'lebanon' ? 'desk-study' : undefined} href={c.href}>
                {c.title}
              </a>
            ),
          )}
          {actions && <div className="atlas-actions">{actions}</div>}
        </nav>
      )}
    </>
  )
}
