import { jsonArchive } from '../../../model/relations/files.ts'

export function GET() {
  return jsonArchive('representation')
}
