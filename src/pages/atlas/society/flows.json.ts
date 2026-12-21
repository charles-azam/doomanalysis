import { book } from '../../../data/atlas/society/books.ts'
import type { FlowBook } from '../../../model/society/flows.ts'

export function GET() {
  return Response.json(book<FlowBook>({ name: 'flows' }))
}
