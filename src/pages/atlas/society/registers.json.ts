import { book } from '../../../data/atlas/society/books.ts'

export function GET() {
  return Response.json(book({ name: 'registers' }))
}
