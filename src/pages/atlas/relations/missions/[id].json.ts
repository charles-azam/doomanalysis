import { records } from '../../../../model/relations/files.ts'
import type { Missions } from '../../../../model/relations/missions.ts'

export function getStaticPaths() {
  const files = records<Missions>('missions')
  return Object.entries(files).map(([id, entry]) => ({ params: { id }, props: { entry } }))
}
export function GET({ props }: { props: { entry: Missions } }) {
  return Response.json(props.entry)
}
