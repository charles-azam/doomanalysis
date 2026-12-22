import { europeShapes } from '../../model/europe-shapes.ts'
export function GET() {
  return Response.json(europeShapes())
}
