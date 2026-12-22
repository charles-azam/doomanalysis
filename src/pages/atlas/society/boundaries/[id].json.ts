import { boundaryFile } from '../../../../data/atlas/society/region-files.ts'
import { separateOutline, separateOutlines } from '../../../../data/atlas/society/regional-rights.ts'

export function getStaticPaths() {
  return separateOutlines.map((id) => ({ params: { id } }))
}

export function GET({ params: { id } }: { params: { id: string } }) {
  if (!separateOutline(id)) return new Response(null, { status: 404 })
  return Response.json(boundaryFile({ id }))
}
