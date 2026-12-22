import { book } from '../../../data/atlas/society/books.ts'
import type { FranceAreas } from '../../../model/society/france.ts'

export function GET() {
  return Response.json(book<FranceAreas>({ name: 'france-areas' }))
}
