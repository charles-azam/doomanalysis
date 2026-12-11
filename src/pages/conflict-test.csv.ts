import { histories } from '../atlas/conflict.ts'
import { countries } from '../atlas/data.ts'
import { evidence } from '../atlas/conflict-test.ts'

export function GET() {
  return new Response(evidence({ histories, countries }), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="conflict-test.csv"' },
  })
}
