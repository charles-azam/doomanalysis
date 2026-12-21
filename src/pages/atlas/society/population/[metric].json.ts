import { population } from '../../../../data/atlas/society/population.ts'
import { metricIds, type Metric } from '../../../../model/society/population.ts'

export function getStaticPaths() {
  return metricIds.map((metric) => ({ params: { metric } }))
}
export function GET({ params: { metric } }: { params: { metric: Metric } }) {
  return Response.json(
    Object.fromEntries(
      Object.entries(population)
        .filter(([id, table]) => table.region || id === 'WLD')
        .map(([id, table]) => [id, table.stats[metric]]),
    ),
  )
}
