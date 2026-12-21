import { book, profiles } from '../../../../data/atlas/society/books.ts'
import type { CensusBook } from '../../../../model/society/communities.ts'

const data = book<CensusBook>({ name: 'census' })

export function getStaticPaths() {
  return profiles()
}

export function GET({ params: { id } }: { params: { id: string } }) {
  return Response.json(data[id] ?? {})
}
