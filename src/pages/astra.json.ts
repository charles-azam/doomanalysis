import { release } from '../atlas/astra.ts'
export function GET() {
  return Response.json(release)
}
