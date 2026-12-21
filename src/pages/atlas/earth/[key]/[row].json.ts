import { assetRows, datasets } from '../../../../model/earth/archive.ts'
export function getStaticPaths() {
  return datasets.flatMap((key) => assetRows(key))
}
export function GET({ props }: { props: { content: unknown } }) {
  return new Response(JSON.stringify(props.content), { headers: { 'Content-Type': 'application/json' } })
}
