import { load } from '../atlas/data.ts'
import type { OilData } from '../simulation/oil.ts'
export function GET() {
  return Response.json(load<OilData>('oil'))
}
