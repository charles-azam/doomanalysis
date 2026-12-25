import { dossiers } from '../../data/century/files.ts'
import { searchPages } from '../../model/century/divides.ts'

export function GET() {
  return Response.json(searchPages({ dossiers: dossiers }))
}
