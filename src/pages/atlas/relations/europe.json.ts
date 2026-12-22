import { europeShapes } from '../../../model/europe-shapes.ts'
import type { SilcData } from '../../../model/relations/europe.ts'
import { archiveText } from '../../../model/relations/files.ts'
export function GET() {
  const shapes = europeShapes()
  const data = JSON.parse(archiveText('silc')) as Omit<SilcData, 'shapes'>
  return Response.json({ ...data, shapes })
}
