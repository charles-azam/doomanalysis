import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { PowerTrace } from '../../../../model/resources/reliability.ts'
export function getStaticPaths() {
  const profiles = JSON.parse(
    gunzipSync(readFileSync('src/data/atlas/resources/reliability.json.gz')).toString(),
  ) as Record<string, PowerTrace>
  return Object.entries(profiles).map(([year, profile]) => ({ params: { year }, props: { profile } }))
}
export function GET({ props }: { props: { profile: PowerTrace } }) {
  return Response.json(props.profile)
}
