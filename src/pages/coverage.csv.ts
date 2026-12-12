import { inventoryCSV } from '../atlas/availability.ts'
export function GET() {
  return new Response(inventoryCSV(), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="atlas-coverage.csv"' },
  })
}
