import { evidence } from '../atlas/aspirants.ts'

export function GET() {
  return new Response(evidence(), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="aspirants.csv"',
    },
  })
}
