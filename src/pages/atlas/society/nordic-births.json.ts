import { book } from '../../../data/atlas/society/books.ts'
import type { BirthBook } from '../../../model/society/nordic.ts'

export function GET() {
  return Response.json(book<BirthBook>({ name: 'nordic-births' }))
}
