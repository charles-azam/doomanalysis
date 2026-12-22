import { book } from '../../../data/atlas/society/books.ts'
import type { BirthBook } from '../../../model/society/mothers.ts'

export function GET() {
  return Response.json(book<BirthBook>({ name: 'mothers' }))
}
