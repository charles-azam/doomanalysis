import { searchBooks } from '../../components/century/shelf.ts'
import { offered } from '../../components/century/opened.ts'

/** The histories written in full, for the search of the site. */
export function GET() {
  return Response.json(searchBooks({ written: offered() }))
}
