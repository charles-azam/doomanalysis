import { yearSuffix } from './atlas-period.ts'
import { books, published } from './atlas-sections.ts'

const sections = ['world', 'economy', 'planet', 'societies'] as const
const labels = { ...books, economy: 'Economy' }
export type AtlasSection = (typeof sections)[number]

export type AtlasLocation = {
  id: string
  where?: string
  year?: number
  compare?: string
  statistics?: string
}

// The site-wide World link always opens /world/. Only the atlas section
// links carry a selection, and only to a page that can read it.
export function atlasSections({ id, where = '', year = 0, compare = '', statistics = '' }: AtlasLocation) {
  const other = compare || new URLSearchParams(statistics).get('compare')
  const paired = other && other !== id
  function href(key: AtlasSection) {
    const path = '/' + key + '/'
    if (!id) return path
    const base = path + '?country=' + id
    const partner = paired ? '&partner=' + other : ''
    switch (key) {
      case 'world':
        return base + (statistics || (paired ? '&compare=' + other : '')) + yearSuffix({ to: 'world', year })
      case 'economy':
        return base + partner
      case 'societies':
        return base + where + partner + yearSuffix({ to: 'population', year })
      case 'planet':
        return base + where + yearSuffix({ to: 'climate', year })
    }
  }
  return sections
    .filter(
      (key) =>
        (key !== 'planet' || published.includes('climate')) &&
        (key !== 'societies' || published.includes('population')),
    )
    .map((key) => ({ key, title: labels[key], href: href(key) }))
}
