import { records } from '../../../../model/relations/files.ts'
import type { Expert } from '../../../../model/relations/politics.ts'

export function getStaticPaths() {
  const files = records<Expert>('expert')
  return Object.entries(files).map(([id, entry]) => ({ params: { id }, props: { entry } }))
}
export function GET({ props }: { props: { entry: Expert } }) {
  return Response.json(props.entry)
}
