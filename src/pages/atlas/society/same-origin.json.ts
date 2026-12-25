import { book } from '../../../data/atlas/society/books.ts'
import crime from '../../../data/century/origins-crime.json'
import work from '../../../data/century/origins-work.json'
import type { StockBook } from '../../../model/society/migration.ts'
import { sameOriginView, type CrimeFile, type WorkFile } from '../../../model/society/same-origin.ts'

export function GET() {
  const stock = book<StockBook>({ name: 'migration' })
  return Response.json(sameOriginView({ crime: crime as CrimeFile, work: work as unknown as WorkFile, stock }))
}
