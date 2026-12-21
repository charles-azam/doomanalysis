import { data, oil, places } from '../../../data/atlas/energy.ts'
export function getStaticPaths() {
  return ['WLD', ...places.map((p) => p.id)].map((id) => ({ params: { id } }))
}
export function GET({ params: { id } }: { params: { id: string } }) {
  return Response.json({ history: data[id] ?? {}, oil: oil[id] ?? {} })
}
