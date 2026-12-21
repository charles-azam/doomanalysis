import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { Structure } from '../../../model/structure.ts'
const entries = JSON.parse(gunzipSync(readFileSync('src/data/atlas/structure.json.gz')).toString()) as Record<
  string,
  Structure
>
export function getStaticPaths() {
  return Object.keys(entries).map((id) => ({ params: { id } }))
}
export function GET({ params: { id } }: { params: { id: string } }) {
  return Response.json(entries[id])
}
