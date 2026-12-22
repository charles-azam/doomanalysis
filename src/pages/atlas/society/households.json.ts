import { book } from '../../../data/atlas/society/books.ts'
import type { Households } from '../../../model/society/households.ts'

export function GET() {
  return Response.json(book<Households>({ name: 'households' }))
}
