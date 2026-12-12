import { worldInputs } from '../simulation/world.ts'
export function GET() {
  return Response.json(worldInputs())
}
