import { book } from '../../../data/atlas/society/books.ts'
import type { OutcomeBook } from '../../../model/society/outcomes.ts'

export function GET() {
  return Response.json(book<OutcomeBook>({ name: 'outcomes' }))
}
