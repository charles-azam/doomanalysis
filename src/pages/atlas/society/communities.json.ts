import { book } from '../../../data/atlas/society/books.ts'
import {
  catalogue,
  type CensusBook,
  type Eurobarometer,
  type CensusSources,
} from '../../../model/society/communities.ts'

export function GET() {
  return Response.json({
    index: catalogue({ book: book<CensusBook>({ name: 'census' }) }),
    surveys: book<Eurobarometer>({ name: 'eurobarometer' }),
    sources: book<CensusSources>({ name: 'census-sources' }),
  })
}
