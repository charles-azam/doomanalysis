import { book } from '../../../../data/atlas/society/books.ts'
import { divisions } from '../../../../data/atlas/society/local.ts'
import type { LocalBook } from '../../../../model/society/local.ts'

const acs = book<Record<string, LocalBook>>({ name: 'communities-acs' })

export function getStaticPaths() {
  return Object.keys(divisions).map((division) => ({ params: { division } }))
}
export function GET({ params }: { params: { division: string } }) {
  if (!Object.hasOwn(divisions, params.division)) return new Response(null, { status: 404 })
  if (Object.hasOwn(acs, params.division)) return Response.json(acs[params.division])
  return Response.json(book<LocalBook>({ name: 'communities-' + params.division }))
}
