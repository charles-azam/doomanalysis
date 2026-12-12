import { evidence, replay } from '../atlas/replacement-data.ts'

export function GET() {
  return new Response(evidence(replay), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="replacement.csv"' },
  })
}
