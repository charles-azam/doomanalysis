import { locked } from '../atlas/mobilization.ts'
export function GET() {
  return new Response(locked(), { headers: { 'Content-Type': 'application/json' } })
}
