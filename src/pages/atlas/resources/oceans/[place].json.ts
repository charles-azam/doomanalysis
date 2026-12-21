import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { SeaProfile } from '../../../../model/resources/oceans.ts'

export function getStaticPaths() {
  const paths = JSON.parse(
    gunzipSync(readFileSync('src/data/atlas/resources/ocean-details.json.gz')).toString(),
  ) as Record<string, SeaProfile>
  return Object.entries(paths).map(([place, profile]) => ({ params: { place }, props: { profile } }))
}
export function GET({ props }: { props: { profile: SeaProfile } }) {
  return Response.json(props.profile)
}
