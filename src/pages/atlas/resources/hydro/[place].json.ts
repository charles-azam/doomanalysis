import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { HydroPlant } from '../../../../model/resources/hydropower.ts'

export function getStaticPaths() {
  const plants = JSON.parse(
    gunzipSync(readFileSync('src/data/atlas/resources/hydro-plants.json.gz')).toString(),
  ) as Record<string, HydroPlant[]>
  return Object.entries(plants).map(([place, data]) => ({ params: { place }, props: { data } }))
}
export function GET({ props }: { props: { data: HydroPlant[] } }) {
  return Response.json(props.data)
}
