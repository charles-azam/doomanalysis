import { history, trade, other } from '../../../data/atlas/sectors.ts'
import { places } from '../../../data/atlas/energy.ts'
export function getStaticPaths() {
  return ['WLD', ...places.map((p) => p.id), ...Object.keys(other)].map((id) => ({ params: { id } }))
}
export function GET({ params: { id } }: { params: { id: string } }) {
  return Response.json({ history: history[id] ?? {}, trade: trade[id] ?? {} })
}
