import { reliance } from '../../../data/atlas/reliance.ts'
import { places } from '../../../data/atlas/energy.ts'
export function getStaticPaths() {
  return places.map(({ id }) => ({ params: { id } }))
}
export function GET({ params: { id } }: { params: { id: string } }) {
  return Response.json(reliance(id))
}
