import { records } from '../../../../model/relations/files.ts'
import type { Resolution } from '../../../../model/relations/pairs.ts'

export function getStaticPaths() {
  const files = records<Resolution[]>('vote-register')
  return Object.entries(files).map(([year, rows]) => ({ params: { year }, props: { rows } }))
}
export function GET({ props }: { props: { rows: Resolution[] } }) {
  return Response.json(props.rows)
}
