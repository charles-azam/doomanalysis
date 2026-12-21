import { book } from '../../../data/atlas/society/books.ts'
import type { ExecutiveBook } from '../../../model/society/executive.ts'

export function GET() {
  return Response.json(book<ExecutiveBook>({ name: 'executive' }), {
    headers: { Link: '<https://creativecommons.org/licenses/by-nc-sa/4.0/>; rel="license"' },
  })
}
