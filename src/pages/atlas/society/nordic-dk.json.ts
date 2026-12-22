import { book } from '../../../data/atlas/society/books.ts'
import type { WorkBook } from '../../../model/society/nordic.ts'

export function GET() {
  return Response.json(book<WorkBook>({ name: 'nordic-dk' }))
}
