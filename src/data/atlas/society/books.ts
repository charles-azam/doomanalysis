import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import observations from '../observations.json' with { type: 'json' }

// Build-time access only. The client requests one chart or country at a time.
export function book<T>({ name }: { name: string }): T {
  return JSON.parse(gunzipSync(readFileSync('src/data/atlas/society/' + name + '.json.gz')).toString()) as T
}

export function profiles() {
  return observations.rows.map(({ id }) => ({ params: { id } }))
}
