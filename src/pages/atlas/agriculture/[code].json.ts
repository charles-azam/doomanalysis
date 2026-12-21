import { markets } from '../../../data/atlas/agriculture.ts'
export function getStaticPaths() {
  return Object.keys(markets).map((code) => ({ params: { code } }))
}
export function GET({ params }: { params: { code: string } }) {
  return Response.json(markets[params.code])
}
