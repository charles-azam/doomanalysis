import { countries, releases } from '../../../data/atlas/fiscal.ts'
export function getStaticPaths() {
  return Object.keys(countries).map((id) => ({ params: { id } }))
}
export function GET({ params: { id } }: { params: { id: string } }) {
  return Response.json({ ...countries[id], releases })
}
