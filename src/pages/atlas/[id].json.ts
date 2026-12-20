import trade from '../../data/atlas/trade.json'
import type { Trade } from '../../data/atlas/metrics.ts'
import observations from '../../data/atlas/observations.json'
export function getStaticPaths() {
  return observations.rows.map(({ id }) => ({ params: { id } }))
}
export function GET({ params }: { params: { id: string } }) {
  return Response.json((trade as unknown as Record<string, Trade>)[params.id] ?? null)
}
