import { readFileSync, existsSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import observations from '../../../data/atlas/observations.json'
export function getStaticPaths() {
  return observations.rows.map(({ id }) => ({ params: { id } }))
}
export function GET({ params }: { params: { id: string } }) {
  const path = 'src/data/atlas/products/' + params.id + '.json.gz'
  if (!existsSync(path)) return Response.json(null)
  return new Response(gunzipSync(readFileSync(path)).toString(), { headers: { 'Content-Type': 'application/json' } })
}
