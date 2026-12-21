import { records } from '../../../../model/relations/files.ts'
import type { Government } from '../../../../model/relations/politics.ts'

export function getStaticPaths() {
  const files = records<Government>('governments')
  return Object.entries(files).map(([id, entry]) => ({ params: { id }, props: { entry } }))
}
export function GET({ props }: { props: { entry: Government } }) {
  return Response.json(props.entry)
}
