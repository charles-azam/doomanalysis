import { records } from '../../../../model/relations/files.ts'
import type { Goods } from '../../../../model/relations/pairs.ts'

export function getStaticPaths() {
  const files = records<Goods>('goods')
  return Object.entries(files).map(([id, entry]) => ({ params: { id }, props: { entry } }))
}
export function GET({ props }: { props: { entry: Goods } }) {
  return Response.json(props.entry)
}
