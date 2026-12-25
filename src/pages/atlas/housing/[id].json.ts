import { places } from '../../../data/atlas/energy.ts'
import { housingHistory } from '../../../data/atlas/housing-history.ts'
export function getStaticPaths() {
  return ['WLD', ...places.map((p) => p.id)].map((id) => ({ params: { id } }))
}
export function GET({ params: { id } }: { params: { id: string } }) {
  return Response.json(housingHistory({ id }))
}
