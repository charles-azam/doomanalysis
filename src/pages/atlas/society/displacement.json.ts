import { book } from '../../../data/atlas/society/books.ts'
import { hazardTotals, type DisplacementBook, type HazardBook } from '../../../model/society/displacement.ts'
export function GET() {
  return Response.json({
    ...book<DisplacementBook>({ name: 'displacement' }),
    archived: hazardTotals(book<HazardBook>({ name: 'hazards' })),
  })
}
