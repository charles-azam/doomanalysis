import { book } from '../../../data/atlas/society/books.ts'
import { affiliations, type Archive } from '../../../model/society/affiliation.ts'
import type { CensusBook } from '../../../model/society/communities.ts'

export function GET() {
  return Response.json(
    affiliations({
      census: book<CensusBook>({ name: 'census' }),
      archive: book<Archive>({ name: 'affiliation' }),
    }),
  )
}
