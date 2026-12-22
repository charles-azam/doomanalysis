import { records } from '../../../../model/relations/files.ts'
import type { CoalitionBook } from '../../../../model/relations/coalitions.ts'
import observations from '../../../../data/atlas/observations.json' with { type: 'json' }

export function getStaticPaths() {
  const books = records<CoalitionBook>('coalitions')
  return observations.rows.map(({ id }) => ({
    params: { id },
    props: { book: books[id] ?? { labels: [], polls: [] } },
  }))
}
export function GET({ props }: { props: { book: CoalitionBook } }) {
  return Response.json(props.book)
}
