import { book } from '../../../data/atlas/society/books.ts'
import type { FranceBook } from '../../../model/society/france.ts'

export function GET() {
  return Response.json(book<FranceBook>({ name: 'france' }))
}
