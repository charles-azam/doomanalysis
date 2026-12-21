import { books, published, type Book } from '../model/atlas-sections.ts'
export function AtlasMenu({
  active,
  id,
  short = false,
  where = '',
}: {
  active: Book | 'world'
  id: string
  short?: boolean
  where?: string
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
        return key === active ? (
          <strong key={key} aria-current="page">
            {books[key]}
          </strong>
        ) : (
          <a key={key} href={'/' + key + '/' + (id ? '?country=' + id + (key === 'world' ? '' : where) : '')}>
            {books[key]}
          </a>
        )
      })}
    </nav>
  )
}
