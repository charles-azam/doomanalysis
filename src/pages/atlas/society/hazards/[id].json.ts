import { book, profiles } from '../../../../data/atlas/society/books.ts'
import type { HazardBook } from '../../../../model/society/displacement.ts'
const data = book<HazardBook>({ name: 'hazards' })
export function getStaticPaths() {
  return profiles()
}
export function GET({ params: { id } }: { params: { id: string } }) {
  return Response.json(data[id] ?? {})
}
