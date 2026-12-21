import { book, profiles } from '../../../../data/atlas/society/books.ts'
import { stockProfile, type StockBook } from '../../../../model/society/migration.ts'

const data = book<StockBook>({ name: 'migration' })
export function getStaticPaths() {
  return profiles()
}
export function GET({ params: { id } }: { params: { id: string } }) {
  return Response.json(stockProfile({ book: data, id }))
}
