import { book } from '../../../../data/atlas/society/books.ts'
import type { LocalBoundaries } from '../../../../model/society/local.ts'

const historic = book<Record<string, LocalBoundaries>>({ name: 'historic-india' })

export function getStaticPaths() {
  return Object.keys(historic).map((division) => ({ params: { division } }))
}

export function GET({ params }: { params: { division: string } }) {
  if (!Object.hasOwn(historic, params.division)) return new Response(null, { status: 404 })
  return Response.json(historic[params.division])
}
