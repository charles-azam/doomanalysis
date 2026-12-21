import { profiles } from '../../../../data/atlas/society/books.ts'
import { population } from '../../../../data/atlas/society/population.ts'

export function getStaticPaths() {
  return profiles()
}
export function GET({ params: { id } }: { params: { id: string } }) {
  const local = population[id]
  return Response.json({ local, region: population[local.region] })
}
