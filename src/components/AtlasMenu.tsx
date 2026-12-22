import { yearSuffix } from '../model/atlas-period.ts'
import { books, published, type Book } from '../model/atlas-sections.ts'
export function AtlasMenu({
  active,
  id,
  short = false,
  where = '',
  year = 0,
  compare = '',
  statistics = '',
}: {
  active: Book | 'world'
  id: string
  short?: boolean
  where?: string
  year?: number
  compare?: string
  statistics?: string
}) {
  return (
    <nav className="atlas-books" aria-label="World atlas">
      {(['world', 'planet', 'societies'] as const).map((key) => {
        if (
          (short && active === key) ||
          (key === 'planet' && !published.includes('climate')) ||
          (key === 'societies' && !published.includes('population'))
        )
          return null
        const to = key === 'planet' ? 'climate' : key === 'societies' ? 'population' : 'world'
        return key === active ? (
          <strong key={key} aria-current="page">
            {books[key]}
          </strong>
        ) : (
          <a
            key={key}
            href={
              '/' +
              key +
              '/' +
              (id
                ? '?country=' +
                  id +
                  (key === 'world'
                    ? statistics
                    : where + (key === 'societies' && compare ? '&partner=' + compare : '')) +
                  yearSuffix({ to, year })
                : '')
            }
          >
            {books[key]}
          </a>
        )
      })}
    </nav>
  )
}
