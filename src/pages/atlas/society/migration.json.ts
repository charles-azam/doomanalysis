import { book } from '../../../data/atlas/society/books.ts'
import type { StockBook } from '../../../model/society/migration.ts'

export function GET() {
  const { years, places } = book<StockBook>({ name: 'migration' })
  return Response.json({ years, places })
}
