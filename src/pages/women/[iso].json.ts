import { women, profiles } from '../../atlas/women.ts'
export const getStaticPaths = () => women.map((p) => ({ params: { iso: p.iso } }))
export function GET({ params }: { params: { iso: string } }) {
  return Response.json(profiles[params.iso])
}
