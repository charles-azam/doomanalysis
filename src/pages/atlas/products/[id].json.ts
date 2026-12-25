import { economyPurchases } from '../../../data/atlas/product-routes.ts'
import observations from '../../../data/atlas/observations.json'
export function getStaticPaths() {
  return observations.rows.map(({ id }) => ({ params: { id } }))
}
export function GET({ params }: { params: { id: string } }) {
  return Response.json(economyPurchases(params.id))
}
